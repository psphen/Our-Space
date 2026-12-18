/**
 * Room codes: 8 characters from an alphabet without look-alike symbols
 * (no 0/O, 1/I/L). 31^8 ≈ 8.5e11 combinations, generated with the
 * Web Crypto CSPRNG so codes cannot be predicted.
 */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;

const LEGACY_CODE = /^\d{6}$/;
const NEW_CODE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

// Largest multiple of the alphabet size that fits in a byte (31 * 8 = 248).
// Bytes at or above it are discarded so every symbol is equally likely.
const UNBIASED_LIMIT = 256 - (256 % CODE_ALPHABET.length);

export function generateRoomCode(): string {
  let code = '';
  const bytes = new Uint8Array(CODE_LENGTH);
  while (code.length < CODE_LENGTH) {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte >= UNBIASED_LIMIT) continue;
      code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
      if (code.length === CODE_LENGTH) break;
    }
  }
  return code;
}

/** Uppercases and keeps only A-Z / 0-9, up to the code length. */
export function normalizeCodeInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
}

/** A join code is either a new 8-character code or a legacy 6-digit one. */
export function isValidJoinCode(code: string): boolean {
  return NEW_CODE.test(code) || LEGACY_CODE.test(code);
}
