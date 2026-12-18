import { useEffect, useState } from 'react';
import { createRoomInDb, getRoom, updateRoomInDb } from '../storage';
import type { Role, RoomData, View } from '../types';
import { EMPTY_DATA, normalizeData } from '../lib/room';

export type UpdateData = (updater: (d: RoomData) => RoomData) => Promise<void>;

function genCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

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
    const code = genCode();
    await createRoomInDb(code, EMPTY_DATA);
    localStorage.setItem('roomCode', code);
    localStorage.setItem('role', 'a');
    setRoomCode(code);
    setMyRole('a');
    setData(EMPTY_DATA);
    setView('waiting');
  }

  async function joinRoom(inputCode: string) {
    if (inputCode.length !== 6) return;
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

  return { loading, linked, roomCode, myRole, view, data, createRoom, joinRoom, updateData };
}
