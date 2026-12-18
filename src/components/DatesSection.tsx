import { useState } from 'react';
import type { DateItem, RoomData } from '../types';
import type { UpdateData } from '../hooks/useRoom';
import { timeUntil } from '../lib/dates';

interface DatesSectionProps {
  data: RoomData;
  updateData: UpdateData;
}

export function DatesSection({ data, updateData }: DatesSectionProps) {
  const [newDatePlace, setNewDatePlace] = useState('');
  const [newDateTime, setNewDateTime] = useState('');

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

  const upcomingDates = [...data.dates].sort(
    (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime(),
  );

  return (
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
              <p className="date-time">{new Date(dt.datetime).toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="date-countdown">{timeUntil(dt.datetime)}</p>
              <button onClick={() => removeDate(dt.id)} className="remove-link">
                quitar
              </button>
            </div>
          </div>
        ))
      ) : (
        <p className="empty-hint">No hay citas programadas aún</p>
      )}
    </div>
  );
}
