import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoomInDb, getRoom, updateRoomInDb } from '../storage';
import type { RoomData, RoomRow } from '../types';
import { EMPTY_DATA } from '../lib/room';
import { useRoom } from './useRoom';

vi.mock('../storage', () => ({
  getRoom: vi.fn(async () => null),
  createRoomInDb: vi.fn(async () => undefined),
  updateRoomInDb: vi.fn(async () => undefined),
  uploadPhoto: vi.fn(async () => null),
  deletePhotoFromStorage: vi.fn(async () => undefined),
  getPhotoPublicUrl: vi.fn((path: string) => path),
}));

const mockedGetRoom = vi.mocked(getRoom);
const mockedCreateRoom = vi.mocked(createRoomInDb);
const mockedUpdateRoom = vi.mocked(updateRoomInDb);

const SAMPLE: RoomData = {
  ...EMPTY_DATA,
  metDate: '2024-01-01',
  songsForHer: [{ id: 1, text: 'Song' }],
};

function row(data: RoomData, linked: boolean, code = '123456'): RoomRow {
  return { code, data, linked, created_at: '2024-01-01T00:00:00Z' };
}

/** Lets pending promises (async init, awaited storage calls) settle inside act. */
async function flush() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

describe('useRoom', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.clearAllMocks();
    mockedGetRoom.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('starts on the link view when there is no saved room', async () => {
    const { result } = renderHook(() => useRoom());
    await flush();

    expect(result.current.loading).toBe(false);
    expect(result.current.view).toBe('link');
    expect(result.current.roomCode).toBeNull();
    expect(result.current.myRole).toBeNull();
    expect(result.current.linked).toBe(false);
    expect(result.current.data).toEqual(EMPTY_DATA);
    expect(mockedGetRoom).not.toHaveBeenCalled();
  });

  it('restores a saved linked room into the home view', async () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'b');
    mockedGetRoom.mockResolvedValue(row(SAMPLE, true));

    const { result } = renderHook(() => useRoom());
    expect(result.current.loading).toBe(true);
    await flush();

    expect(mockedGetRoom).toHaveBeenCalledWith('123456');
    expect(result.current.loading).toBe(false);
    expect(result.current.view).toBe('home');
    expect(result.current.linked).toBe(true);
    expect(result.current.roomCode).toBe('123456');
    expect(result.current.myRole).toBe('b');
    expect(result.current.data).toEqual(SAMPLE);
  });

  it('restores a saved unlinked room into the waiting view', async () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'a');
    mockedGetRoom.mockResolvedValue(row(SAMPLE, false));

    const { result } = renderHook(() => useRoom());
    await flush();

    expect(result.current.view).toBe('waiting');
    expect(result.current.linked).toBe(false);
    expect(result.current.roomCode).toBe('123456');
    expect(result.current.myRole).toBe('a');
  });

  it('createRoom stores the room as role a and moves to waiting', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { result } = renderHook(() => useRoom());
    await flush();

    await act(async () => {
      await result.current.createRoom();
    });

    expect(mockedCreateRoom).toHaveBeenCalledWith('100000', EMPTY_DATA);
    expect(localStorage.getItem('roomCode')).toBe('100000');
    expect(localStorage.getItem('role')).toBe('a');
    expect(result.current.roomCode).toBe('100000');
    expect(result.current.myRole).toBe('a');
    expect(result.current.view).toBe('waiting');
  });

  it('joinRoom ignores codes that are not 6 digits long', async () => {
    const { result } = renderHook(() => useRoom());
    await flush();

    await act(async () => {
      await result.current.joinRoom('12345');
    });

    expect(mockedGetRoom).not.toHaveBeenCalled();
    expect(result.current.view).toBe('link');
  });

  it('joinRoom alerts and stays on link when the code is unknown', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const { result } = renderHook(() => useRoom());
    await flush();

    await act(async () => {
      await result.current.joinRoom('654321');
    });

    expect(mockedGetRoom).toHaveBeenCalledWith('654321');
    expect(alertSpy).toHaveBeenCalledWith('Código no encontrado. Verifica que esté bien escrito.');
    expect(mockedUpdateRoom).not.toHaveBeenCalled();
    expect(result.current.view).toBe('link');
    expect(result.current.roomCode).toBeNull();
    expect(localStorage.getItem('roomCode')).toBeNull();
  });

  it('joinRoom links an existing room as role b and moves to home', async () => {
    const { result } = renderHook(() => useRoom());
    await flush();
    mockedGetRoom.mockResolvedValue(row(SAMPLE, false, '654321'));

    await act(async () => {
      await result.current.joinRoom('654321');
    });

    expect(mockedUpdateRoom).toHaveBeenCalledWith('654321', SAMPLE, true);
    expect(localStorage.getItem('roomCode')).toBe('654321');
    expect(localStorage.getItem('role')).toBe('b');
    expect(result.current.roomCode).toBe('654321');
    expect(result.current.myRole).toBe('b');
    expect(result.current.linked).toBe(true);
    expect(result.current.view).toBe('home');
    expect(result.current.data).toEqual(SAMPLE);
  });

  it('polls getRoom every 4 s and switches from waiting to home once linked', async () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'a');
    mockedGetRoom.mockResolvedValue(row(EMPTY_DATA, false));

    const { result } = renderHook(() => useRoom());
    await flush();
    expect(result.current.view).toBe('waiting');
    expect(mockedGetRoom).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3999);
    });
    expect(mockedGetRoom).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(mockedGetRoom).toHaveBeenCalledTimes(2);
    expect(result.current.view).toBe('waiting');

    mockedGetRoom.mockResolvedValue(row(SAMPLE, true));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    expect(mockedGetRoom).toHaveBeenCalledTimes(3);
    expect(mockedGetRoom).toHaveBeenLastCalledWith('123456');
    expect(result.current.view).toBe('home');
    expect(result.current.linked).toBe(true);
    expect(result.current.data).toEqual(SAMPLE);
  });

  it('keeps polling after linking and refreshes data', async () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'a');
    mockedGetRoom.mockResolvedValue(row(EMPTY_DATA, true));

    const { result } = renderHook(() => useRoom());
    await flush();
    expect(result.current.view).toBe('home');

    mockedGetRoom.mockResolvedValue(row(SAMPLE, true));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    expect(result.current.data).toEqual(SAMPLE);
  });

  it('stops polling on unmount', async () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'a');
    mockedGetRoom.mockResolvedValue(row(EMPTY_DATA, false));

    const { unmount } = renderHook(() => useRoom());
    await flush();
    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(12000);
    });
    expect(mockedGetRoom).toHaveBeenCalledTimes(1);
  });

  it('updateData applies the updater, updates state and persists it', async () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'a');
    mockedGetRoom.mockResolvedValue(row(SAMPLE, true));

    const { result } = renderHook(() => useRoom());
    await flush();

    await act(async () => {
      await result.current.updateData((d) => ({ ...d, anniversaryDate: '2024-06-01' }));
    });

    const expected = { ...SAMPLE, anniversaryDate: '2024-06-01' };
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', expected);
    expect(result.current.data).toEqual(expected);
  });
});
