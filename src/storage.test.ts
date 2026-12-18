import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_DATA } from './lib/room';
import { createRoomInDb } from './storage';

// Replace the Supabase client so no network request can happen.
const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({ insert })),
  })),
}));

describe('createRoomInDb', () => {
  beforeEach(() => {
    insert.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('returns ok when the insert succeeds', async () => {
    insert.mockResolvedValue({ error: null });

    await expect(createRoomInDb('ABCD2345', EMPTY_DATA)).resolves.toEqual({ ok: true });
    expect(insert).toHaveBeenCalledWith({ code: 'ABCD2345', data: EMPTY_DATA, linked: false });
  });

  it('flags a unique violation (23505) as a duplicate code', async () => {
    insert.mockResolvedValue({ error: { code: '23505', message: 'duplicate key' } });

    await expect(createRoomInDb('ABCD2345', EMPTY_DATA)).resolves.toEqual({
      ok: false,
      duplicate: true,
    });
  });

  it('reports any other error as a non-duplicate failure', async () => {
    insert.mockResolvedValue({ error: { code: '42501', message: 'permission denied' } });

    await expect(createRoomInDb('ABCD2345', EMPTY_DATA)).resolves.toEqual({
      ok: false,
      duplicate: false,
    });
  });

  it('reports a thrown network error as a non-duplicate failure', async () => {
    insert.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(createRoomInDb('ABCD2345', EMPTY_DATA)).resolves.toEqual({
      ok: false,
      duplicate: false,
    });
  });
});
