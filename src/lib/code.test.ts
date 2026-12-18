import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  generateRoomCode,
  isValidJoinCode,
  normalizeCodeInput,
} from './code';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CODE_ALPHABET', () => {
  it('has 31 unique characters without ambiguous ones', () => {
    expect(CODE_ALPHABET).toBe('ABCDEFGHJKMNPQRSTUVWXYZ23456789');
    expect(new Set(CODE_ALPHABET).size).toBe(31);
    for (const ambiguous of ['0', 'O', '1', 'I', 'L']) {
      expect(CODE_ALPHABET).not.toContain(ambiguous);
    }
  });
});

describe('generateRoomCode', () => {
  it('returns 8 characters', () => {
    expect(CODE_LENGTH).toBe(8);
    expect(generateRoomCode()).toHaveLength(8);
  });

  it('only uses characters from the alphabet over many samples', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const code = generateRoomCode();
      expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/);
      for (const ch of code) seen.add(ch);
    }
    // 16 000 draws from 31 symbols: every symbol should show up.
    expect(seen.size).toBe(CODE_ALPHABET.length);
  });

  it('does not repeat codes across many samples', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 2000; i++) codes.add(generateRoomCode());
    expect(codes.size).toBe(2000);
  });

  it('uses crypto.getRandomValues and never Math.random', () => {
    const cryptoSpy = vi.spyOn(crypto, 'getRandomValues');
    const mathSpy = vi.spyOn(Math, 'random');
    generateRoomCode();
    expect(cryptoSpy).toHaveBeenCalled();
    expect(mathSpy).not.toHaveBeenCalled();
  });

  it('maps random bytes onto the alphabet', () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((arr) => {
      const bytes = arr as Uint8Array;
      bytes.set([0, 1, 2, 30, 31, 32, 61, 62].slice(0, bytes.length));
      return arr;
    });
    // 31 -> 0 (A), 32 -> 1 (B), 61 -> 30 (9), 62 -> 0 (A)
    expect(generateRoomCode()).toBe('ABC9AB9A');
  });

  it('rejects bytes >= 248 to avoid modulo bias', () => {
    // First call: only biased bytes (248..255). Later calls: zeros.
    let call = 0;
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((arr) => {
      const bytes = arr as Uint8Array;
      for (let i = 0; i < bytes.length; i++) bytes[i] = call === 0 ? 248 + (i % 8) : 0;
      call++;
      return arr;
    });
    expect(generateRoomCode()).toBe('AAAAAAAA');
    expect(call).toBeGreaterThan(1);
  });
});

describe('normalizeCodeInput', () => {
  it('uppercases lowercase input', () => {
    expect(normalizeCodeInput('abcd2345')).toBe('ABCD2345');
  });

  it('strips spaces and non alphanumeric characters', () => {
    expect(normalizeCodeInput(' ab cd-23\t45 ')).toBe('ABCD2345');
    expect(normalizeCodeInput('12-34-56')).toBe('123456');
    expect(normalizeCodeInput('ñá!@#')).toBe('');
  });

  it('caps the length at 8 characters', () => {
    expect(normalizeCodeInput('ABCDEFGHJK')).toBe('ABCDEFGH');
  });
});

describe('isValidJoinCode', () => {
  it('accepts 8 characters of the new alphabet', () => {
    expect(isValidJoinCode('ABCD2345')).toBe(true);
    expect(isValidJoinCode('ZZZZ9999')).toBe(true);
  });

  it('accepts legacy codes of exactly 6 digits', () => {
    expect(isValidJoinCode('123456')).toBe(true);
    expect(isValidJoinCode('100000')).toBe(true);
  });

  it('rejects wrong lengths', () => {
    expect(isValidJoinCode('')).toBe(false);
    expect(isValidJoinCode('12345')).toBe(false);
    expect(isValidJoinCode('1234567')).toBe(false);
    expect(isValidJoinCode('ABCD234')).toBe(false);
    expect(isValidJoinCode('ABCD23456')).toBe(false);
  });

  it('rejects 8-character codes with ambiguous characters', () => {
    for (const ch of ['0', 'O', '1', 'I', 'L']) {
      expect(isValidJoinCode(`ABCD234${ch}`)).toBe(false);
    }
  });

  it('rejects lowercase and 6-character codes with letters', () => {
    expect(isValidJoinCode('abcd2345')).toBe(false);
    expect(isValidJoinCode('ABC234')).toBe(false);
  });
});
