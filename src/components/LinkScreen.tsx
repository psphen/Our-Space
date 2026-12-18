import { useState } from 'react';

interface LinkScreenProps {
  onCreate: () => void;
  onJoin: (code: string) => void;
}

export function LinkScreen({ onCreate, onJoin }: LinkScreenProps) {
  const [inputCode, setInputCode] = useState('');

  return (
    <div className="screen-center">
      <div className="card">
        <h1 className="title">Nuestro Espacio 💕</h1>
        <p className="subtitle">Vincula a tu pareja para empezar</p>

        <button onClick={onCreate} className="btn btn-pink">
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
          onClick={() => onJoin(inputCode)}
          disabled={inputCode.length !== 6}
          className={inputCode.length === 6 ? 'btn btn-blue' : 'btn btn-disabled'}
        >
          Vincular pareja
        </button>
      </div>
    </div>
  );
}
