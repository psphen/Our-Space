import { describe, expect, it } from 'vitest';
import { EMPTY_DATA, normalizeData } from './room';
import type { RoomData } from '../types';

const FULL_DATA: RoomData = {
  metDate: '2023-05-10',
  anniversaryDate: '2023-08-20',
  songsForHer: [{ id: 1, text: 'Song A' }],
  songsForHim: [{ id: 2, text: 'Song B' }],
  dates: [{ id: 3, place: 'Park', datetime: '2024-02-14T19:00' }],
  photos: [{ id: 4, path: '123456/photo.jpg', uploadedBy: 'a' }],
};

describe('normalizeData', () => {
  it('returns the empty shape for an empty object', () => {
    expect(normalizeData({} as RoomData)).toEqual(EMPTY_DATA);
  });

  it('fills missing lists with empty arrays and keeps existing fields', () => {
    const raw = { metDate: '2023-05-10' } as RoomData;
    expect(normalizeData(raw)).toEqual({
      metDate: '2023-05-10',
      anniversaryDate: '',
      songsForHer: [],
      songsForHim: [],
      dates: [],
      photos: [],
    });
  });

  it('replaces null lists with empty arrays', () => {
    const raw = {
      ...FULL_DATA,
      songsForHer: null,
      songsForHim: null,
      dates: null,
      photos: null,
    } as unknown as RoomData;
    const result = normalizeData(raw);
    expect(result.songsForHer).toEqual([]);
    expect(result.songsForHim).toEqual([]);
    expect(result.dates).toEqual([]);
    expect(result.photos).toEqual([]);
  });

  it('keeps complete data unchanged', () => {
    expect(normalizeData(FULL_DATA)).toEqual(FULL_DATA);
  });

  it('returns a new object without mutating the input', () => {
    const raw = { metDate: '2023-05-10' } as RoomData;
    const result = normalizeData(raw);
    expect(result).not.toBe(raw);
    expect(raw).toEqual({ metDate: '2023-05-10' });
  });

  it('keeps an explicit undefined date field as undefined (current behavior)', () => {
    const raw = { metDate: undefined } as unknown as RoomData;
    expect(normalizeData(raw).metDate).toBeUndefined();
  });
});
