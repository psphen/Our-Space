import { useEffect, useState } from 'react';
import type { Photo } from '../types';

/**
 * Selected photo for the lightbox. While a photo is open, Escape closes it
 * and page scroll is locked.
 */
export function useLightbox() {
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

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

  return { selectedPhoto, setSelectedPhoto };
}
