import { useEffect, useState } from 'react';
import { normalizeApiError } from '../../services/api';
import { scanService } from '../../services/scan.service';

export type HealthState = 'checking' | 'online' | 'degraded' | 'offline';

export function useBackendHealth() {
  const [state, setState] = useState<HealthState>('checking');
  const [message, setMessage] = useState('Checking backend health…');

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    const check = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        const health = await scanService.health(controller.signal);
        if (!active) return;
        const healthy = health.status === 'ok' && health.db === 'ok';
        setState(healthy ? 'online' : 'degraded');
        setMessage(healthy ? `Backend online · FTS ${health.fts}` : `Backend degraded · database ${health.db}`);
      } catch (error) {
        if (!active) return;
        setState('offline');
        setMessage(normalizeApiError(error).message);
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 30_000);
    return () => { active = false; controller?.abort(); window.clearInterval(timer); };
  }, []);

  return { state, message };
}
