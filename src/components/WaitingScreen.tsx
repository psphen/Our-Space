interface WaitingScreenProps {
  roomCode: string | null;
}

export function WaitingScreen({ roomCode }: WaitingScreenProps) {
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
