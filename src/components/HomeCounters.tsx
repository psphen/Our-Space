import { useState } from 'react';
import type { RoomData } from '../types';
import type { UpdateData } from '../hooks/useRoom';
import { daysSince } from '../lib/dates';

interface HomeCountersProps {
  data: RoomData;
  updateData: UpdateData;
}

/** Day counters plus the form to set the met / anniversary dates. */
export function HomeCounters({ data, updateData }: HomeCountersProps) {
  const [tempMet, setTempMet] = useState('');
  const [tempAnniv, setTempAnniv] = useState('');

  async function saveDates() {
    await updateData((d) => ({
      ...d,
      metDate: tempMet || d.metDate,
      anniversaryDate: tempAnniv || d.anniversaryDate,
    }));
    setTempMet('');
    setTempAnniv('');
  }

  const daysMet = daysSince(data.metDate);
  const daysAnniv = daysSince(data.anniversaryDate);

  return (
    <>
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
    </>
  );
}
