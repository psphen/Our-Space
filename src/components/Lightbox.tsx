import { getPhotoPublicUrl } from '../storage';
import type { Photo, Role } from '../types';

interface LightboxProps {
  photo: Photo;
  myRole: Role | null;
  onClose: () => void;
  onDelete: (photo: Photo) => void;
}

/** Full-screen photo viewer. Escape/scroll-lock handling lives in useLightbox. */
export function Lightbox({ photo, myRole, onClose, onDelete }: LightboxProps) {
  return (
    <div className="lightbox" role="dialog" aria-modal="true" onClick={onClose}>
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Cerrar">
        ✕
      </button>
      <img
        src={getPhotoPublicUrl(photo.path)}
        alt="Recuerdo de la pareja"
        className="lightbox-img"
        onClick={(e) => e.stopPropagation()}
      />
      <div className="lightbox-footer" onClick={(e) => e.stopPropagation()}>
        <p className="lightbox-caption">
          {photo.uploadedBy === myRole ? 'Subida por vos 💗' : 'Subida por tu pareja 💗'}
        </p>
        {photo.uploadedBy === myRole && (
          <button type="button" className="lightbox-delete" onClick={() => onDelete(photo)}>
            Eliminar
          </button>
        )}
      </div>
    </div>
  );
}
