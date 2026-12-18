import { useRoom } from './hooks/useRoom';
import { LoadingScreen } from './components/LoadingScreen';
import { LinkScreen } from './components/LinkScreen';
import { WaitingScreen } from './components/WaitingScreen';
import { HomeScreen } from './components/HomeScreen';
import './App.css';

export default function App() {
  const { loading, roomCode, myRole, view, data, createRoom, joinRoom, updateData } = useRoom();

  if (loading) return <LoadingScreen />;

  if (view === 'link') return <LinkScreen onCreate={createRoom} onJoin={joinRoom} />;

  if (view === 'waiting') return <WaitingScreen roomCode={roomCode} />;

  return <HomeScreen data={data} roomCode={roomCode} myRole={myRole} updateData={updateData} />;
}
