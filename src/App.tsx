import { useState, useEffect, useRef } from 'react';
import type { ChangeEvent } from 'react';
import {
  getRoom,
  createRoomInDb,
  updateRoomInDb,
  uploadPhoto,
  deletePhotoFromStorage,
  getPhotoPublicUrl,
} from './storage';
import type { RoomData, Role, View, Song, DateItem, Photo } from './types';
import './App.css';

const EMPTY_DATA: RoomData = {
  metDate: '',
  anniversaryDate: '',
  songsForHer: [],
  songsForHim: [],
  dates: [],
  photos: [],
};

function normalizeData(raw: RoomData): RoomData {
  return {
    ...EMPTY_DATA,
    ...raw,
    songsForHer: raw.songsForHer ?? [],
    songsForHim: raw.songsForHim ?? [],
    dates: raw.dates ?? [],
    photos: raw.photos ?? [],
  };
}

function genCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function daysSince(dateStr: string): number | null {
  if (!dateStr) return null;
  const start = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff : 0;
}

function timeUntil(dateTimeStr: string): string {
  if (!dateTimeStr) return '';
  const target = new Date(dateTimeStr);
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return '¡Ya llegó! 🎉';
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diffMs / (1000 * 60)) % 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [linked, setLinked] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<Role | null>(null);
  const [inputCode, setInputCode] = useState('');
  const [view, setView] = useState<View>('link');

  const [data, setData] = useState<RoomData>(EMPTY_DATA);

  const [newSong, setNewSong] = useState('');
  const [newDatePlace, setNewDatePlace] = useState('');
  const [newDateTime, setNewDateTime] = useState('');
  const [tempMet, setTempMet] = useState('');
  const [tempAnniv, setTempAnniv] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  async function joinRoom() {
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

  async function updateData(updater: (d: RoomData) => RoomData) {
    const newData = updater(data);
    setData(newData);
    await updateRoomInDb(roomCode!, newData);
  }

  async function saveDates() {
    await updateData((d) => ({
      ...d,
      metDate: tempMet || d.metDate,
      anniversaryDate: tempAnniv || d.anniversaryDate,
    }));
    setTempMet('');
    setTempAnniv('');
  }

  async function addSong() {
    if (!newSong.trim()) return;
    const key = myRole === 'a' ? 'songsForHer' : 'songsForHim';
    await updateData((d) => ({
      ...d,
      [key]: [...d[key], { text: newSong.trim(), id: Date.now() }],
    }));
    setNewSong('');
  }

  async function removeSong(key: keyof Pick<RoomData, 'songsForHer' | 'songsForHim'>, id: number) {
    await updateData((d) => ({
      ...d,
      [key]: d[key].filter((s: Song) => s.id !== id),
    }));
  }

  async function addDate() {
    if (!newDatePlace.trim() || !newDateTime) return;
    await updateData((d) => ({
      ...d,
      dates: [
        ...d.dates,
        { place: newDatePlace.trim(), datetime: newDateTime, id: Date.now() },
      ],
    }));
    setNewDatePlace('');
    setNewDateTime('');
  }

  async function removeDate(id: number) {
    await updateData((d) => ({
      ...d,
      dates: d.dates.filter((dt: DateItem) => dt.id !== id),
    }));
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length || !roomCode || !myRole) return;

    setUploading(true);
    setUploadError('');

    const uploaded: Photo[] = [];
    let hadError = false;

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        hadError = true;
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        setUploadError('Cada foto debe pesar menos de 10 MB.');
        continue;
      }
      const photo = await uploadPhoto(file, roomCode, myRole);
      if (photo) {
        uploaded.push(photo);
      } else {
        hadError = true;
      }
    }

    if (uploaded.length > 0) {
      await updateData((d) => ({
        ...d,
        photos: [...uploaded, ...d.photos],
      }));
    }
    if (hadError) {
      setUploadError('Algunas fotos no se pudieron subir. Revisá tu conexión.');
    }
    setUploading(false);
  }

  async function handleDeletePhoto(photo: Photo) {
    await deletePhotoFromStorage(photo.path);
    await updateData((d) => ({
      ...d,
      photos: d.photos.filter((p) => p.id !== photo.id),
    }));
    setSelectedPhoto(null);
  }

  useEffect(() => {
    if (!selectedPhoto) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSelectedPhoto(null);
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [selectedPhoto]);

  // ---- Loading ----
  if (loading) {
    return (
      <div className="screen-center">
        <p className="loading-text">Cargando... 💕</p>
      </div>
    );
  }

  // ---- Link (landing) ----
  if (view === 'link') {
    return (
      <div className="screen-center">
        <div className="card">
          <h1 className="title">Nuestro Espacio 💕</h1>
          <p className="subtitle">Vincula a tu pareja para empezar</p>

          <button onClick={createRoom} className="btn btn-pink">
            Generar mi código
          </button>

          <div className="divider">— o —</div>

          <input
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Ingresa el código de 6 dígitos"
            className="input input-code"
            maxLength={6}
            inputMode="numeric"
            autoComplete="off"
          />
          <button
            onClick={joinRoom}
            disabled={inputCode.length !== 6}
            className={inputCode.length === 6 ? 'btn btn-blue' : 'btn btn-disabled'}
          >
            Vincular pareja
          </button>
        </div>
      </div>
    );
  }

  // ---- Waiting ----
  if (view === 'waiting') {
    return (
      <div className="screen-center">
        <div className="card text-center">
          <h2 className="title-sm">Tu código es:</h2>
          <div className="code-display">{roomCode}</div>
          <p className="hint">
            Compártelo con tu pareja para que lo ingrese y quedar vinculados 💌
          </p>
          <p className="waiting-text">Esperando a que se conecte...</p>
        </div>
      </div>
    );
  }

  // ---- Home ----
  const daysMet = daysSince(data.metDate);
  const daysAnniv = daysSince(data.anniversaryDate);
  const mySongKey = myRole === 'a' ? 'songsForHer' : 'songsForHim';
  const partnerSongKey = myRole === 'a' ? 'songsForHim' : 'songsForHer';
  const upcomingDates = [...data.dates].sort(
    (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime(),
  );
  const sortedPhotos = [...data.photos].sort((a, b) => b.id - a.id);

  return (
    <div className="app-bg">
      <div className="container">
        <h1 className="title">Nuestro Espacio 💕</h1>

        {/* Counters */}
        <div className="counters-row">
          <div className="counter-card">
            <p className="counter-label blue">Nos conocimos</p>
            {daysMet !== null ? (
              <p className="counter-value">
                {daysMet} <span className="counter-unit">días</span>
              </p>
            ) : (
              <p className="empty-hint">Sin fecha aún</p>
            )}
          </div>
          <div className="counter-card">
            <p className="counter-label pink">Somos novios</p>
            {daysAnniv !== null ? (
              <p className="counter-value">
                {daysAnniv} <span className="counter-unit">días</span>
              </p>
            ) : (
              <p className="empty-hint">Sin fecha aún</p>
            )}
          </div>
        </div>

        {/* Dates config */}
        <div className="section-card">
          <p className="section-label">Configurar fechas</p>
          <label className="field-label blue">Fecha en que se conocieron</label>
          <input
            type="date"
            value={tempMet || data.metDate}
            onChange={(e) => setTempMet(e.target.value)}
            className="input"
          />
          <label className="field-label pink">Fecha en que fueron novios</label>
          <input
            type="date"
            value={tempAnniv || data.anniversaryDate}
            onChange={(e) => setTempAnniv(e.target.value)}
            className="input"
          />
          <button onClick={saveDates} className="btn btn-light-pink">
            Guardar fechas
          </button>
        </div>

        {/* Songs */}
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

        {/* Dates */}
        <div className="section-card">
          <p className="section-title blue">📅 Próximas citas</p>

          <input
            value={newDatePlace}
            onChange={(e) => setNewDatePlace(e.target.value)}
            placeholder="Lugar de la cita"
            className="input"
          />
          <input
            type="datetime-local"
            value={newDateTime}
            onChange={(e) => setNewDateTime(e.target.value)}
            className="input"
          />
          <button onClick={addDate} className="btn btn-light-pink">
            Agregar cita
          </button>

          {upcomingDates.length > 0 ? (
            upcomingDates.map((dt) => (
              <div key={dt.id} className="date-item">
                <div>
                  <p className="date-place">{dt.place}</p>
                  <p className="date-time">
                    {new Date(dt.datetime).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="date-countdown">{timeUntil(dt.datetime)}</p>
                  <button
                    onClick={() => removeDate(dt.id)}
                    className="remove-link"
                  >
                    quitar
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-hint">No hay citas programadas aún</p>
          )}
        </div>

        {/* Photos */}
        <div className="section-card">
          <div className="photos-header">
            <p className="section-title pink">📸 Nuestros recuerdos</p>
            {sortedPhotos.length > 0 && (
              <span className="photo-count">{sortedPhotos.length}</span>
            )}
          </div>
          <p className="field-label">Subí fotos de ustedes para que las vean los dos</p>

          <div className="photo-grid">
            <button
              type="button"
              className="photo-tile photo-add-tile"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Subir fotos"
            >
              {uploading ? (
                <span className="photo-spinner" />
              ) : (
                <>
                  <span className="photo-add-icon">+</span>
                  <span className="photo-add-label">Subir foto</span>
                </>
              )}
            </button>

            {sortedPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                className="photo-tile"
                onClick={() => setSelectedPhoto(photo)}
                aria-label="Ver foto"
              >
                <img
                  src={getPhotoPublicUrl(photo.path)}
                  alt="Recuerdo de la pareja"
                  loading="lazy"
                  className="photo-img"
                />
              </button>
            ))}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handlePhotoUpload}
          />

          {uploadError && <p className="photo-error">{uploadError}</p>}

          {sortedPhotos.length === 0 && !uploading && (
            <p className="empty-hint">Todavía no hay fotos. Subí la primera 💗</p>
          )}
        </div>

        <p className="room-code-footer">Código de vinculación: {roomCode}</p>
      </div>

      {selectedPhoto && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setSelectedPhoto(null)}
            aria-label="Cerrar"
          >
            ✕
          </button>
          <img
            src={getPhotoPublicUrl(selectedPhoto.path)}
            alt="Recuerdo de la pareja"
            className="lightbox-img"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="lightbox-footer" onClick={(e) => e.stopPropagation()}>
            <p className="lightbox-caption">
              {selectedPhoto.uploadedBy === myRole
                ? 'Subida por vos 💗'
                : 'Subida por tu pareja 💗'}
            </p>
            {selectedPhoto.uploadedBy === myRole && (
              <button
                type="button"
                className="lightbox-delete"
                onClick={() => handleDeletePhoto(selectedPhoto)}
              >
                Eliminar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
