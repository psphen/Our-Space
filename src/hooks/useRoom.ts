import { useEffect, useState } from 'react';
import { createRoomInDb, getRoom, updateRoomInDb } from '../storage';
import type { Role, RoomData, View } from '../types';
import { EMPTY_DATA, normalizeData } from '../lib/room';
import { generateRoomCode, isValidJoinCode, normalizeCodeInput } from '../lib/code';

export type UpdateData = (updater: (d: RoomData) => RoomData) => Promise<void>;

/** Retries after the first insert when the code is already taken (4 attempts total). */
export const MAX_CREATE_RETRIES = 3;
export const CREATE_ROOM_ERROR =
  'No pudimos crear la sala. Revisa tu conexión e inténtalo de nuevo.';

/**
 * Owns the room session: restore from localStorage, create/join a room,
 * poll the partner's changes every 4 s, and persist data updates.
 */
export function useRoom() {
  const [loading, setLoading] = useState(true);
  const [linked, setLinked] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<Role | null>(null);
  const [view, setView] = useState<View>('link');
  const [data, setData] = useState<RoomData>(EMPTY_DATA);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Init: check localStorage for existing session
  useEffect(() => {
    async function init() {
      const savedCode = localStorage.getItem('roomCode');
      const savedRole = localStorage.getItem('role') as Role | null;

      if (savedCode && savedRole) {
        const room = await getRoom(savedCode);
        if (room && room.linked) {
          setRoomCode(savedCode);
          setMyRole(savedRole);
          setData(normalizeData(room.data));
          setLinked(true);
          setView('home');
        } else if (room) {
          setRoomCode(savedCode);
          setMyRole(savedRole);
          setData(normalizeData(room.data));
          setView('waiting');
        }
      }
      setLoading(false);
    }
    init();
  }, []);

  // Polling: check if partner linked
  useEffect(() => {
    if (!roomCode) return;
    const interval = setInterval(async () => {
      const room = await getRoom(roomCode);
      if (room) {
        setData(normalizeData(room.data));
        if (room.linked && !linked) {
          setLinked(true);
          setView('home');
        }
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [roomCode, linked]);

  async function createRoom() {
    if (creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      for (let attempt = 0; attempt <= MAX_CREATE_RETRIES; attempt++) {
        const code = generateRoomCode();
        const result = await createRoomInDb(code, EMPTY_DATA);
        if (result.ok) {
          localStorage.setItem('roomCode', code);
          localStorage.setItem('role', 'a');
          setRoomCode(code);
          setMyRole('a');
          setData(EMPTY_DATA);
          setView('waiting');
          return;
        }
        // Only a taken code is worth retrying; any other error is final.
        if (!result.duplicate) break;
      }
      setCreateError(CREATE_ROOM_ERROR);
    } finally {
      setCreating(false);
    }
  }

  async function joinRoom(rawCode: string) {
    const inputCode = normalizeCodeInput(rawCode);
    if (!isValidJoinCode(inputCode)) return;
    const room = await getRoom(inputCode);
    if (!room) {
      alert('Código no encontrado. Verifica que esté bien escrito.');
      return;
    }
    await updateRoomInDb(inputCode, room.data, true);
    localStorage.setItem('roomCode', inputCode);
    localStorage.setItem('role', 'b');
    setRoomCode(inputCode);
    setMyRole('b');
    setData(normalizeData(room.data));
    setLinked(true);
    setView('home');
  }

  const updateData: UpdateData = async (updater) => {
    const newData = updater(data);
    setData(newData);
    await updateRoomInDb(roomCode!, newData);
  };

  return {
    loading,
    linked,
    roomCode,
    myRole,
    view,
    data,
    creating,
    createError,
    createRoom,
    joinRoom,
    updateData,
  };
}
