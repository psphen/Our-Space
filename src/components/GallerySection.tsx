import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { getPhotoPublicUrl, uploadPhoto } from '../storage';
import type { Photo, Role, RoomData } from '../types';
import type { UpdateData } from '../hooks/useRoom';

interface GallerySectionProps {
  data: RoomData;
  roomCode: string | null;
  myRole: Role | null;
  updateData: UpdateData;
  onSelectPhoto: (photo: Photo) => void;
}

export function GallerySection({
  data,
  roomCode,
  myRole,
  updateData,
  onSelectPhoto,
}: GallerySectionProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const sortedPhotos = [...data.photos].sort((a, b) => b.id - a.id);

  return (
    <div className="section-card">
      <div className="photos-header">
        <p className="section-title pink">📸 Nuestros recuerdos</p>
        {sortedPhotos.length > 0 && <span className="photo-count">{sortedPhotos.length}</span>}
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
            onClick={() => onSelectPhoto(photo)}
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
  );
}
