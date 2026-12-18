import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { daysSince, timeUntil } from './dates';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('daysSince', () => {
  it('returns null for an empty string', () => {
    expect(daysSince('')).toBeNull();
  });

  it('returns 0 on the same day', () => {
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
    expect(daysSince('2024-01-01')).toBe(0);
  });

  it('counts whole days elapsed since the date', () => {
    vi.setSystemTime(new Date('2024-01-11T00:00:00Z'));
    expect(daysSince('2024-01-01')).toBe(10);
  });

  it('rounds partial days down', () => {
    vi.setSystemTime(new Date('2024-01-11T23:59:59Z'));
    expect(daysSince('2024-01-01')).toBe(10);
  });

  it('counts across a leap day', () => {
    vi.setSystemTime(new Date('2024-03-01T00:00:00Z'));
    expect(daysSince('2024-02-28')).toBe(2);
  });

  it('returns 0 for a date in the future', () => {
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
    expect(daysSince('2024-12-31')).toBe(0);
  });

  // Current behavior: a 'YYYY-MM-DD' string is parsed as UTC midnight, so the
  // counter ticks at 00:00 UTC (19:00 the previous day in America/Bogota).
  it('increments at UTC midnight, not local midnight (current behavior)', () => {
    vi.setSystemTime(new Date('2024-01-10T23:59:59Z'));
    expect(daysSince('2024-01-01')).toBe(9);
    vi.setSystemTime(new Date('2024-01-11T00:00:00Z'));
    expect(daysSince('2024-01-01')).toBe(10);
  });

  it.todo(
    'counts days by the local calendar date: in America/Bogota (UTC-5) the counter must not increase before local midnight (timezone bug, fixed in T-13)',
  );
});

describe('timeUntil', () => {
  // Both the target ('YYYY-MM-DDTHH:mm', as produced by <input type="datetime-local">)
  // and the fake "now" are local times, so these tests do not depend on the machine timezone.
  const NOW = new Date(2024, 0, 1, 10, 0, 0);

  beforeEach(() => {
    vi.setSystemTime(NOW);
  });

  it('returns an empty string for an empty input', () => {
    expect(timeUntil('')).toBe('');
  });

  it('returns the arrival message when the target is in the past', () => {
    expect(timeUntil('2023-12-31T10:00')).toBe('¡Ya llegó! 🎉');
  });

  it('returns the arrival message when the target is exactly now', () => {
    expect(timeUntil('2024-01-01T10:00')).toBe('¡Ya llegó! 🎉');
  });

  it('shows days and hours when at least one day remains', () => {
    expect(timeUntil('2024-01-03T12:30')).toBe('2d 2h');
  });

  it('shows hours and minutes when less than a day remains', () => {
    expect(timeUntil('2024-01-01T13:15')).toBe('3h 15m');
  });

  it('shows only minutes when less than an hour remains', () => {
    expect(timeUntil('2024-01-01T10:45')).toBe('45m');
  });

  it('shows 0m when less than a minute remains', () => {
    vi.setSystemTime(new Date(2024, 0, 1, 9, 59, 30));
    expect(timeUntil('2024-01-01T10:00')).toBe('0m');
  });
});
