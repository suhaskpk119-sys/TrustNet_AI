import type { IdentifierType } from './types';

export interface NormalizedIdentifier {
  type: IdentifierType;
  normalized: string;
  display: string;
  valid: boolean;
  error?: string;
}

const UPI_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]{1,60})@[a-zA-Z]{2,20}$/;

export function normalizeUpi(raw: string): NormalizedIdentifier {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { type: 'upi', normalized: '', display: '', valid: false, error: 'Please enter a UPI ID.' };
  }
  const normalized = trimmed.toLowerCase();
  if (!UPI_RE.test(normalized)) {
    return {
      type: 'upi',
      normalized,
      display: trimmed,
      valid: false,
      error:
        'This does not look like a valid UPI ID. A UPI ID usually looks like "name@bank" — letters or numbers, optionally with dots, underscores or hyphens, followed by @ and a bank handle.',
    };
  }
  return { type: 'upi', normalized, display: normalized, valid: true };
}

export function normalizePhone(raw: string): NormalizedIdentifier {
  const digits = raw.replace(/[^\d+]/g, '');
  let normalized = digits.replace(/^\+91/, '');
  normalized = normalized.replace(/\D/g, '');
  if (/^0\d{10}$/.test(normalized)) normalized = normalized.slice(1);
  if (!normalized) {
    return { type: 'phone', normalized: '', display: '', valid: false, error: 'Please enter a phone number.' };
  }
  if (!/^[6-9]\d{9}$/.test(normalized)) {
    return {
      type: 'phone',
      normalized,
      display: raw.trim(),
      valid: false,
      error:
        'This does not look like a valid Indian mobile number. Expected 10 digits starting with 6-9 (a +91 country code is optional).',
    };
  }
  return { type: 'phone', normalized, display: `+91 ${normalized}`, valid: true };
}

export function normalizeUrl(raw: string): NormalizedIdentifier {
  let value = raw.trim();
  if (!value) {
    return { type: 'url', normalized: '', display: '', valid: false, error: 'Please enter a website address.' };
  }
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  try {
    const url = new URL(value);
    if (!url.hostname || !url.hostname.includes('.')) {
      throw new Error('bad host');
    }
    const normalized = url.hostname.toLowerCase().replace(/^www\./, '');
    return { type: 'url', normalized, display: url.hostname.toLowerCase(), valid: true };
  } catch {
    return {
      type: 'url',
      normalized: raw.trim().toLowerCase(),
      display: raw.trim(),
      valid: false,
      error: 'This does not look like a valid website address (for example: example.com or https://example.com/pay).',
    };
  }
}

export function normalizeEmail(raw: string): NormalizedIdentifier {
  const normalized = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { type: 'email', normalized, display: raw.trim(), valid: false, error: 'This does not look like a valid email address.' };
  }
  return { type: 'email', normalized, display: normalized, valid: true };
}

export function normalizeIdentifier(raw: string, type: IdentifierType): NormalizedIdentifier {
  switch (type) {
    case 'upi':
      return normalizeUpi(raw);
    case 'phone':
      return normalizePhone(raw);
    case 'url':
      return normalizeUrl(raw);
    case 'email':
      return normalizeEmail(raw);
    default:
      return { type: 'other', normalized: raw.trim().toLowerCase(), display: raw.trim(), valid: raw.trim().length > 0 };
  }
}
