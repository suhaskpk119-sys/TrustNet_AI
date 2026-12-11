import type { ExtractedData } from './types';

const RE = {
  upi: /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,60})@[a-zA-Z]{2,20}\b/g,
  phone: /(?:\+?91[\s-]?)?\b[6-9]\d{9}\b/g,
  url: /https?:\/\/[^\s"'<>()]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s"'<>]*/gi,
  email: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
  reference: /\b(?:ref(?:erence)?|txn|utr|rrn|id)\s*(?:no\.?|number|#|:|-)?\s*([A-Z0-9]{8,20})\b/gi,
  date: /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2})\b/g,
  amount: /(?:\u20b9|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)|\b([\d,]+(?:\.\d{1,2})?)\s*(?:\u20b9|rs\.?|inr)\b/gi,
};

function dedupe(values: string[]): string[] {
  return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean)));
}

export function extractFromText(text: string): ExtractedData {
  const urls: string[] = [];
  for (const m of text.matchAll(RE.url)) {
    const candidate = m[0];
    // Keep URLs out of the UPI bucket (a@b in a URL) and filter obvious files.
    if (/@/.test(candidate) && !/^https?:/i.test(candidate)) continue;
    if (/\.(png|jpe?g|pdf|gif|css|js)$/i.test(candidate)) continue;
    urls.push(candidate.replace(/[.,;)]+$/, ''));
  }

  const refs: string[] = [];
  for (const m of text.matchAll(RE.reference)) {
    refs.push(m[1]);
  }

  return {
    upi_ids: dedupe(text.match(RE.upi) ?? []),
    phones: dedupe((text.match(RE.phone) ?? []).map((p) => p.replace(/[\s-]/g, ''))),
    urls: dedupe(urls),
    emails: dedupe(text.match(RE.email) ?? []),
    references: dedupe(refs),
    dates: dedupe(text.match(RE.date) ?? []),
    amounts: dedupe(
      (text.match(RE.amount) ?? []).map((a) => a.replace(/^[\s\u20b9]+|[\s\u20b9]+$/g, '')),
    ),
  };
}

export function isEmptyExtraction(data: ExtractedData): boolean {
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
