import { useEffect, useState } from 'react';
import { API_BASE_URL, ApiError, normalizeApiError } from '../../services/api';
import { scanService } from '../../services/scan.service';

export type HealthState = 'checking' | 'online' | 'degraded' | 'offline';
export type HealthErrorClass = 'none' | 'cors/network' | 'timeout' | '5xx';

function classifyHealthError(error: unknown): HealthErrorClass {
  if (error instanceof ApiError) {
    if (error.code === 'TIMEOUT') return 'timeout';
    if (error.status >= 500) return '5xx';
    if (error.code === 'NETWORK_ERROR') return 'cors/network';
  }
  return 'cors/network';
}

export function useBackendHealth() {
  const [state, setState] = useState<HealthState>('checking');
  const [message, setMessage] = useState('Checking backend health…');
  const [lastErrorClass, setLastErrorClass] = useState<HealthErrorClass>('none');
  const [lastErrorMessage, setLastErrorMessage] = useState('');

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
        setLastErrorClass('none');
        setLastErrorMessage('');
        setMessage(healthy ? `Backend online · FTS ${health.fts}` : `Backend degraded · database ${health.db}`);
      } catch (error) {
        if (!active) return;
        const normalized = normalizeApiError(error);
        setState('offline');
        setLastErrorClass(classifyHealthError(error));
        setLastErrorMessage(normalized.message);
        setMessage(normalized.message);
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 30_000);
    return () => { active = false; controller?.abort(); window.clearInterval(timer); };
  }, []);

  return { state, message, apiBaseUrl: API_BASE_URL, lastErrorClass, lastErrorMessage };
}
