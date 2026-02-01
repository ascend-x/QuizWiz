import React, { useState } from 'react';
import { SocketProvider } from './context/SocketContext';
import HostApp from './HostApp';
import PlayerApp from './PlayerApp';

function App() {
  const [mode, setMode] = useState(null); // 'HOST' | 'PLAYER'

  // Simple routing based on initial choice
  // In a real app, use react-router, but keeping it simple as per prompt "Stack: React" without heavy router deps
  // Or check URL path? prompt said "Single-command local run", host/player urls.
  // Let's use URL path for host: /host

  React.useEffect(() => {
    if (window.location.pathname === '/host') {
      setMode('HOST');
    } else {
      setMode('PLAYER');
    }
  }, []);

  if (!mode) return <div className="min-h-screen bg-quiz-bg text-white flex items-center justify-center">Loading...</div>;

  return (
    <SocketProvider>
      {mode === 'HOST' ? <HostApp /> : <PlayerApp />}
    </SocketProvider>
  );
}

export default App;
