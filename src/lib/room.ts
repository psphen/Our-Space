import type { RoomData } from '../types';

export const EMPTY_DATA: RoomData = {
  metDate: '',
  anniversaryDate: '',
  songsForHer: [],
  songsForHim: [],
  dates: [],
  photos: [],
};

export function normalizeData(raw: RoomData): RoomData {
  return {
    ...EMPTY_DATA,
    ...raw,
    songsForHer: raw.songsForHer ?? [],
    songsForHim: raw.songsForHim ?? [],
    dates: raw.dates ?? [],
    photos: raw.photos ?? [],
  };
}
