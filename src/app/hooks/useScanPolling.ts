import { useEffect, useState } from 'react';
import { normalizeApiError } from '../../services/api';
import { scanService } from '../../services/scan.service';
import type { ScanDetailV1, ScanStatus } from '../../types/api.types';

const POLL_INTERVAL_MS = 2_000;
const MAX_ATTEMPTS = 300;
const ENGINES = ['zero_trust', 'quantum', 'attack_path', 'supply_chain', 'compliance'];

export interface ScanPollingState {
  progress: number;
  status: ScanStatus | null;
  engineStatuses: Record<string, string>;
  isComplete: boolean;
  timedOut: boolean;
  error: string | null;
  detail: ScanDetailV1 | null;
  attempts: number;
}

const initialEngines = () => Object.fromEntries(ENGINES.map((engine) => [engine, 'PENDING']));

export function useScanPolling(sessionId: string | null): ScanPollingState {
  const [state, setState] = useState<ScanPollingState>({
    progress: 0,
    status: null,
    engineStatuses: initialEngines(),
    isComplete: false,
    timedOut: false,
    error: null,
    detail: null,
    attempts: 0,
  });

  useEffect(() => {
    if (!sessionId) {
      setState({ progress: 0, status: null, engineStatuses: initialEngines(), isComplete: false, timedOut: false, error: null, detail: null, attempts: 0 });
      return;
    }

    const controller = new AbortController();
    let timer: number | undefined;
    let active = true;
    let attempts = 0;
    let lastUsefulError: string | null = null;

    setState({ progress: 0, status: 'pending', engineStatuses: initialEngines(), isComplete: false, timedOut: false, error: null, detail: null, attempts: 0 });

    const poll = async () => {
      attempts += 1;
      if (!active) return;
      if (attempts > MAX_ATTEMPTS) {
        setState((current) => ({ ...current, timedOut: true, error: `Scan polling timed out after ${MAX_ATTEMPTS} attempts.`, attempts }));
        return;
      }
      try {
        const status = await scanService.status(sessionId, controller.signal);
        if (!active) return;
        const isTerminal = status.status === 'complete' || status.status === 'failed';
        const engineStatus = status.status === 'complete' ? 'COMPLETE' : status.status === 'failed' ? 'FAILED' : status.status.toUpperCase();
        const next = { ...initialEngines(), ...Object.fromEntries(ENGINES.map((engine) => [engine, engineStatus])) };
        if (status.status === 'complete') {
          const detail = await scanService.detail(sessionId, controller.signal);
          if (!active) return;
          setState({ progress: 100, status: 'complete', engineStatuses: next, isComplete: true, timedOut: false, error: null, detail, attempts });
          return;
        }
        if (status.status === 'failed') {
          lastUsefulError = status.error?.message || 'The scan failed. Review the scan details and try again.';
          setState({ progress: status.progress || 0, status: 'failed', engineStatuses: next, isComplete: false, timedOut: false, error: lastUsefulError, detail: null, attempts });
          return;
        }
        setState((current) => ({ ...current, progress: status.progress || 0, status: status.status, engineStatuses: next, error: lastUsefulError, attempts }));
        if (!isTerminal) timer = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        const normalized = normalizeApiError(error);
        lastUsefulError = normalized.message || lastUsefulError;
        if (normalized.status === 401 || normalized.code === 'SESSION_EXPIRED') {
          setState((current) => ({ ...current, error: lastUsefulError, attempts }));
          return;
        }
        setState((current) => ({ ...current, error: lastUsefulError, attempts }));
        timer = window.setTimeout(() => void poll(), POLL_INTERVAL_MS);
      }
    };

    void poll();
    return () => {
      active = false;
      controller.abort();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [sessionId]);

  return state;
}
