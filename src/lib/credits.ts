export const RAZORPAY_PAYMENT_URL = 'https://u.payu.in/PAYUMN/SrR73cab3vfz';
export const BUY_CREDITS_LABEL = 'Buy Credits (₹399 for 4 Queries)';
export const ADMIN_EMAIL = 'samarjeetjamwal@gmail.com';
export const CREDITS_KV_NAMESPACE_ID = '72a7d3caa7384cfdbdec0ff8dad2f71a';

export interface ParsedCreditRecord {
  credits: number;
  code?: string;
  email?: string;
  rawObject?: Record<string, unknown>;
}

/**
 * Constant-time string comparison safe for both Node.js and Cloudflare Workers.
 */
export function timingSafeEqualStr(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0 && a.length > 0;
}

/**
 * Parses a KV credit value stored either as an integer string ("4")
 * or as a JSON object ({ credits, code?, accessCode?, email? }).
 */
export function parseCreditRecord(raw: string | null | undefined): ParsedCreditRecord | null {
  if (raw == null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  if (/^-?\d+$/.test(trimmed)) {
    const credits = Number.parseInt(trimmed, 10);
    return Number.isFinite(credits) ? { credits } : null;
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    const rawCount =
      typeof obj.credits === 'number'
        ? obj.credits
        : typeof obj.remaining === 'number'
          ? obj.remaining
          : typeof obj.balance === 'number'
            ? obj.balance
            : typeof obj.credits === 'string' && /^-?\d+$/.test(obj.credits.trim())
              ? Number.parseInt(obj.credits.trim(), 10)
              : NaN;
    if (!Number.isFinite(rawCount)) return null;

    const codeVal =
      typeof obj.accessCode === 'string'
        ? obj.accessCode.trim()
        : typeof obj.code === 'string'
          ? obj.code.trim()
          : undefined;

    const emailVal =
      typeof obj.email === 'string' && obj.email.trim()
        ? obj.email.trim().toLowerCase()
        : undefined;

    return {
      credits: Math.floor(rawCount),
      code: codeVal || undefined,
      email: emailVal,
      rawObject: obj,
    };
  } catch {
    return null;
  }
}

export function isCreditOrAuthErrorStatus(status: number | null): boolean {
  return status === 401 || status === 403;
}
