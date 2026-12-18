import { createClient } from '@supabase/supabase-js';
import type { Photo, Role, RoomData, RoomRow } from './types';

const PHOTO_BUCKET = 'photos';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseKey);

export async function getRoom(code: string): Promise<RoomRow | null> {
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', code)
    .single<RoomRow>();

  if (error || !data) return null;
  return data;
}

/** Postgres unique_violation, returned by PostgREST when the code already exists. */
const UNIQUE_VIOLATION = '23505';

export type CreateRoomResult = { ok: true } | { ok: false; duplicate: boolean };

export async function createRoomInDb(
  code: string,
  initialData: RoomData,
): Promise<CreateRoomResult> {
  try {
    const { error } = await supabase
      .from('rooms')
      .insert({ code, data: initialData, linked: false });
    if (!error) return { ok: true };
    console.error('Error creando sala:', error);
    return { ok: false, duplicate: error.code === UNIQUE_VIOLATION };
  } catch (error) {
    console.error('Error creando sala:', error);
    return { ok: false, duplicate: false };
  }
}

export async function updateRoomInDb(
  code: string,
  newData: RoomData,
  linked?: boolean,
): Promise<void> {
  const payload: Record<string, unknown> = { data: newData };
  if (linked !== undefined) payload.linked = linked;

  const { error } = await supabase
    .from('rooms')
    .update(payload)
    .eq('code', code);
  if (error) console.error('Error actualizando sala:', error);
}

export function getPhotoPublicUrl(path: string): string {
  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadPhoto(
  file: File,
  roomCode: string,
  role: Role,
): Promise<Photo | null> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${roomCode}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false });

  if (error) {
    console.error('Error subiendo foto:', error);
    return null;
  }

  return { id: Date.now(), path, uploadedBy: role };
}

export async function deletePhotoFromStorage(path: string): Promise<void> {
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  if (error) console.error('Error eliminando foto:', error);
}
