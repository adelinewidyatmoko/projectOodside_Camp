/**
 * Generates a cryptographically strong unique code
 * 8 uppercase alphanumeric characters (A-Z, 0-9)
 * 36^8 = ~2.8 trillion combinations
 */
export function generateUniqueCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // removed confusable chars (0,O,1,I)
  const array = new Uint8Array(8);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((byte) => chars[byte % chars.length])
    .join("");
}

// Percent chance an entry instantly wins. Lives here (not .env) since it's
// fixed campaign business logic, not an environment-specific setting.
export const WIN_RATE_PERCENT = 5;

/**
 * Run the RNG engine
 * Returns true if user wins based on WIN_RATE_PERCENT
 */
export function runRNG(winRatePercent: number = WIN_RATE_PERCENT): boolean {
  const roll = Math.random() * 100;
  const won = roll < winRatePercent;
  console.log(`[RNG] roll=${roll.toFixed(4)}, threshold=${winRatePercent}%, won=${won}`);
  return won;
}

// WhatsApp number validation — shared between client (page.tsx, for instant
// feedback) and server (route.ts, so a request that skips the client can't
// bypass these rules).
export const PHONE_MIN_LENGTH = 10; // e.g. "0812345678"
export const PHONE_MAX_LENGTH = 14; // e.g. "08123456789012"

export interface PhoneValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePhoneNumber(raw: string): PhoneValidationResult {
  const cleaned = raw.replace(/\D/g, "");

  if (!cleaned) {
    return { valid: false, error: "Nomor WhatsApp wajib diisi." };
  }
  if (!cleaned.startsWith("0")) {
    return { valid: false, error: "Nomor WhatsApp harus diawali angka 0, bukan 62." };
  }
  if (cleaned.length < PHONE_MIN_LENGTH) {
    return { valid: false, error: `Nomor WhatsApp terlalu pendek (minimal ${PHONE_MIN_LENGTH} digit).` };
  }
  if (cleaned.length > PHONE_MAX_LENGTH) {
    return { valid: false, error: `Nomor WhatsApp terlalu panjang (maksimal ${PHONE_MAX_LENGTH} digit).` };
  }
  return { valid: true };
}
