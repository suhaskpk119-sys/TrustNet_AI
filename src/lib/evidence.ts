import { extractFromText } from './extraction';
import type { ExtractedData } from './types';

export const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'pdf', 'txt', 'csv'] as const;
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export interface ProcessResult {
  status: 'processed' | 'failed';
  extractedText: string | null;
  extractedData: ExtractedData | null;
  error: string | null;
}

export function validateFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
    return `"${file.name}" has an unsupported type. Allowed: PNG, JPG, JPEG, PDF, TXT, CSV.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `"${file.name}" is larger than 10 MB.`;
  }
  // Verify actual content roughly matches the claimed type (magic numbers).
  return null;
}

async function checkMagicNumbers(file: File): Promise<string | null> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!['png', 'jpg', 'jpeg', 'pdf'].includes(ext ?? '')) return null;
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const startsWith = (sig: number[]) => sig.every((b, i) => header[i] === b);
  if (ext === 'png' && !startsWith([0x89, 0x50, 0x4e, 0x47])) {
    return 'This file claims to be a PNG but its content does not match.';
  }
  if ((ext === 'jpg' || ext === 'jpeg') && !startsWith([0xff, 0xd8, 0xff])) {
    return 'This file claims to be a JPG but its content does not match.';
  }
  if (ext === 'pdf' && !startsWith([0x25, 0x50, 0x44, 0x46])) {
    return 'This file claims to be a PDF but its content does not match.';
  }
  return null;
}

async function ocrImage(file: File): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const result = await worker.recognize(file);
    return result.data.text ?? '';
  } finally {
    await worker.terminate();
  }
}

async function pdfText(file: File): Promise<{ text: string; needsOcr: boolean }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item) => ('str' in item ? item.str : '')).join(' ') + '\n';
  }
  return { text: text.trim(), needsOcr: text.trim().length < 20 };
}

export async function processEvidenceFile(file: File): Promise<ProcessResult> {
  const validation = validateFile(file);
  if (validation) {
    return { status: 'failed', extractedText: null, extractedData: null, error: validation };
  }
  const magicError = await checkMagicNumbers(file);
  if (magicError) {
    return { status: 'failed', extractedText: null, extractedData: null, error: magicError };
  }

  const ext = file.name.split('.').pop()?.toLowerCase();
  try {
    let text = '';
    if (ext === 'txt' || ext === 'csv') {
      text = await file.text();
      if (text.length > 100_000) text = text.slice(0, 100_000);
    } else if (ext === 'pdf') {
      const { text: pdfTextValue, needsOcr } = await pdfText(file);
      if (needsOcr) {
        // Scanned PDF without embedded text: report clearly rather than fail silently.
        text = pdfTextValue;
        const data = extractFromText(text);
        return {
          status: 'processed',
          extractedText: text || null,
          extractedData: isEmpty(data) ? null : data,
          error:
            'This PDF appears to be a scanned document with little or no embedded text. Only limited extraction was possible.',
        };
      }
      text = pdfTextValue;
    } else {
      text = await ocrImage(file);
    }

    const trimmed = text.trim();
    const data = extractFromText(trimmed);
    return {
      status: 'processed',
      extractedText: trimmed || null,
      extractedData: isEmpty(data) ? null : data,
      error: trimmed ? null : 'No readable text could be extracted from this file.',
    };
  } catch (err) {
    return {
      status: 'failed',
      extractedText: null,
      extractedData: null,
      error: err instanceof Error ? `Processing failed: ${err.message}` : 'Processing failed for an unknown reason.',
    };
  }
}

function isEmpty(data: ExtractedData): boolean {
  return (
    data.upi_ids.length === 0 &&
    data.phones.length === 0 &&
    data.urls.length === 0 &&
    data.emails.length === 0 &&
    data.references.length === 0 &&
    data.dates.length === 0 &&
    data.amounts.length === 0
  );
}

export async function decodeQrImage(file: File): Promise<{ text: string; error?: string }> {
  const { default: jsQR } = await import('jsqr');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return { text: '', error: 'This image could not be read.' };
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(imageData.data, imageData.width, imageData.height);
  if (!result) {
    return { text: '', error: 'No QR code was found in this image. Try a clearer, well-lit screenshot of the QR code.' };
  }
  return { text: result.data };
}

export interface QrPayload {
  isUpiUri: boolean;
  pa?: string;
  pn?: string;
  am?: string;
  cu?: string;
  tn?: string;
  raw: string;
  url?: string;
}

export function parseQrPayload(raw: string): QrPayload {
  if (raw.startsWith('upi://')) {
    try {
      const url = new URL(raw.replace(/^upi:/i, 'https://upi'));
      const params = url.searchParams;
      return {
        isUpiUri: true,
        pa: params.get('pa') ?? undefined,
        pn: params.get('pn') ?? undefined,
        am: params.get('am') ?? undefined,
        cu: params.get('cu') ?? undefined,
        tn: params.get('tn') ?? undefined,
        raw,
      };
    } catch {
      return { isUpiUri: true, raw };
    }
  }
  return { isUpiUri: false, raw, url: /^https?:\/\//i.test(raw) ? raw : undefined };
}
