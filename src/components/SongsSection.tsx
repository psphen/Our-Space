import { useState } from 'react';
import type { Role, RoomData, Song } from '../types';
import type { UpdateData } from '../hooks/useRoom';

type SongKey = keyof Pick<RoomData, 'songsForHer' | 'songsForHim'>;

interface SongsSectionProps {
  data: RoomData;
  myRole: Role | null;
  updateData: UpdateData;
}

export function SongsSection({ data, myRole, updateData }: SongsSectionProps) {
  const [newSong, setNewSong] = useState('');

  async function addSong() {
    if (!newSong.trim()) return;
    const key = myRole === 'a' ? 'songsForHer' : 'songsForHim';
    await updateData((d) => ({
      ...d,
      [key]: [...d[key], { text: newSong.trim(), id: Date.now() }],
    }));
    setNewSong('');
  }

  async function removeSong(key: SongKey, id: number) {
    await updateData((d) => ({
      ...d,
      [key]: d[key].filter((s: Song) => s.id !== id),
    }));
  }

  const mySongKey = myRole === 'a' ? 'songsForHer' : 'songsForHim';
  const partnerSongKey = myRole === 'a' ? 'songsForHim' : 'songsForHer';

  return (
    <div className="section-card">
      <p className="section-title pink">🎵 Me recuerda a ti</p>

      <p className="field-label">Tus canciones para tu pareja</p>
      <div className="song-input-row">
        <input
          value={newSong}
          onChange={(e) => setNewSong(e.target.value)}
          placeholder="Nombre de la canción"
          className="input flex-1"
          onKeyDown={(e) => e.key === 'Enter' && addSong()}
        />
        <button onClick={addSong} className="btn-add" aria-label="Agregar canción">
          +
        </button>
      </div>
      {data[mySongKey].length > 0 ? (
        <ul className="song-list">
          {data[mySongKey].map((s) => (
            <li key={s.id} className="song-item mine">
              <span>{s.text}</span>
              <button
                onClick={() => removeSong(mySongKey, s.id)}
                className="remove-x"
                aria-label="Quitar canción"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-hint">Aún no has agregado canciones</p>
      )}

      <p className="field-label divider-top">Sus canciones para ti</p>
      {data[partnerSongKey].length > 0 ? (
        <ul className="song-list">
          {data[partnerSongKey].map((s) => (
            <li key={s.id} className="song-item theirs">
              {s.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-hint">Tu pareja aún no ha agregado canciones</p>
      )}
    </div>
  );
}
