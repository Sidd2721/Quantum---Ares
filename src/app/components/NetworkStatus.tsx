import { useEffect, useState } from 'react';

export function NetworkStatus() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => { window.removeEventListener('offline', onOffline); window.removeEventListener('online', onOnline); };
  }, []);
  if (!offline) return null;
  return <div role="status" style={{ position: 'fixed', inset: '0 0 auto 0', zIndex: 100, padding: '10px 16px', textAlign: 'center', background: 'var(--qa-danger)', color: 'var(--qa-text)', fontSize: 13, fontWeight: 700 }}>You are offline. Changes will resume when the connection returns.</div>;
}
