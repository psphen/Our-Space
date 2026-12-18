import { useState } from 'react';
import { isValidJoinCode, normalizeCodeInput } from '../lib/code';

interface LinkScreenProps {
  onCreate: () => void;
  onJoin: (code: string) => void;
  creating?: boolean;
  createError?: string | null;
}

export function LinkScreen({ onCreate, onJoin, creating = false, createError }: LinkScreenProps) {
  const [inputCode, setInputCode] = useState('');
  const canJoin = isValidJoinCode(inputCode);

  return (
    <div className="screen-center">
      <div className="card">
        <h1 className="title">Nuestro Espacio 💕</h1>
        <p className="subtitle">Vincula a tu pareja para empezar</p>

        <button onClick={onCreate} disabled={creating} className="btn btn-pink">
          Generar mi código
        </button>
        {createError && (
          <p className="photo-error" role="alert">
            {createError}
          </p>
        )}

        <div className="divider">— o —</div>

        <input
          value={inputCode}
          // No native maxLength: it would cut pasted text (e.g. "abcd 2345") before
          // spaces are stripped. normalizeCodeInput already caps the value at 8.
          onChange={(e) => setInputCode(normalizeCodeInput(e.target.value))}
          placeholder="Ingresa el código"
          className="input input-code"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <button
          onClick={() => onJoin(inputCode)}
          disabled={!canJoin}
          className={canJoin ? 'btn btn-blue' : 'btn btn-disabled'}
        >
          Vincular pareja
        </button>
      </div>
    </div>
  );
}
