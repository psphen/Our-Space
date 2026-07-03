import { createClient } from '@supabase/supabase-js';
import type { RoomData, RoomRow } from './types';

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

export async function createRoomInDb(
  code: string,
  initialData: RoomData,
): Promise<void> {
  const { error } = await supabase
    .from('rooms')
    .insert({ code, data: initialData, linked: false });
  if (error) console.error('Error creando sala:', error);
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
