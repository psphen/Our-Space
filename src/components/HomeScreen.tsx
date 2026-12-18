import { deletePhotoFromStorage } from '../storage';
import type { Photo, Role, RoomData } from '../types';
import type { UpdateData } from '../hooks/useRoom';
import { useLightbox } from '../hooks/useLightbox';
import { HomeCounters } from './HomeCounters';
import { SongsSection } from './SongsSection';
import { DatesSection } from './DatesSection';
import { GallerySection } from './GallerySection';
import { Lightbox } from './Lightbox';

interface HomeScreenProps {
  data: RoomData;
  roomCode: string | null;
  myRole: Role | null;
  updateData: UpdateData;
}

export function HomeScreen({ data, roomCode, myRole, updateData }: HomeScreenProps) {
  const { selectedPhoto, setSelectedPhoto } = useLightbox();

  async function handleDeletePhoto(photo: Photo) {
    await deletePhotoFromStorage(photo.path);
    await updateData((d) => ({
      ...d,
      photos: d.photos.filter((p) => p.id !== photo.id),
    }));
    setSelectedPhoto(null);
  }

  return (
    <div className="app-bg">
      <div className="container">
        <h1 className="title">Nuestro Espacio 💕</h1>

        <HomeCounters data={data} updateData={updateData} />
        <SongsSection data={data} myRole={myRole} updateData={updateData} />
        <DatesSection data={data} updateData={updateData} />
        <GallerySection
          data={data}
          roomCode={roomCode}
          myRole={myRole}
          updateData={updateData}
          onSelectPhoto={setSelectedPhoto}
        />

        <p className="room-code-footer">Código de vinculación: {roomCode}</p>
      </div>

      {selectedPhoto && (
        <Lightbox
          photo={selectedPhoto}
          myRole={myRole}
          onClose={() => setSelectedPhoto(null)}
          onDelete={handleDeletePhoto}
        />
      )}
    </div>
  );
}
