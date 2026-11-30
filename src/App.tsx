import { useState } from 'react';
import { ZaraProvider, useZara } from '@/context/ZaraContext';
import Welcome from '@/screens/Welcome';
import Login from '@/screens/Login';
import Chat from '@/screens/Chat';
import Settings from '@/screens/Settings';
import Dashboard from '@/screens/Dashboard';

type Screen = 'welcome' | 'login' | 'chat' | 'settings' | 'dashboard';

function Shell() {
  const { session, loading } = useZara();
  const [screen, setScreen] = useState<Screen>('welcome');
  const [welcomed, setWelcomed] = useState(false);

  function handleContinue() {
    setWelcomed(true);
    setScreen(session ? 'chat' : 'login');
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-app flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!welcomed && screen === 'welcome') {
    return <Welcome onContinue={handleContinue} />;
  }

  if (!session) {
    return <Login />;
  }

  const key = session.key;
  const isAdmin = key.key_type === 'admin' || key.key_type === 'owner';

  switch (screen) {
    case 'settings':
      return <Settings onBack={() => setScreen('chat')} />;
    case 'dashboard':
      if (!isAdmin) return <Chat onOpenSettings={() => setScreen('settings')} onOpenDashboard={() => setScreen('dashboard')} />;
      return <Dashboard onBack={() => setScreen('chat')} />;
    default:
      return (
        <Chat
          onOpenSettings={() => setScreen('settings')}
          onOpenDashboard={() => setScreen('dashboard')}
        />
      );
  }
}

export default function App() {
  return (
    <ZaraProvider>
      <Shell />
    </ZaraProvider>
  );
}
