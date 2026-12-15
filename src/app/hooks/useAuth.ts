import { useState, useCallback, useEffect } from 'react';
import { authService, type AuthUser } from '../../services/auth.service';
import { authStorage, normalizeApiError } from '../../services/api';
import { useClerkBridge } from '../auth/clerk';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'submitting' | 'error';

export type ClerkExchangeError = {
  code: string;
  message: string;
};

const CLERK_ERROR_KEY = 'qa_clerk_exchange_error';

function readClerkError(): ClerkExchangeError | null {
  try {
    const raw = sessionStorage.getItem(CLERK_ERROR_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ClerkExchangeError;
  } catch {
    return null;
  }
}

function writeClerkError(value: ClerkExchangeError | null) {
  try {
    if (value) sessionStorage.setItem(CLERK_ERROR_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(CLERK_ERROR_KEY);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function announceAuthChange() {
  window.dispatchEvent(new Event('qa-auth-changed'));
}

export const useAuth = () => {
  const clerk = useClerkBridge();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [error, setError] = useState<string | null>(null);
  const [clerkExchangeError, setClerkExchangeError] = useState<ClerkExchangeError | null>(() => readClerkError());

  const clearClerkError = useCallback(() => {
    writeClerkError(null);
    setClerkExchangeError(null);
  }, []);

  const exchangeClerkSession = useCallback(async () => {
    if (!clerk.enabled || !clerk.isSignedIn) return null;
    const token = await clerk.getToken();
    if (!token) return null;
    const response = await authService.exchangeClerkToken(token);
    writeClerkError(null);
    setClerkExchangeError(null);
    return response.user;
  }, [clerk]);

  useEffect(() => {
    let active = true;
    const syncStoredSession = () => {
      if (!active) return;
      const stored = authStorage.user as AuthUser | null;
      setUser(stored);
      setStatus(stored ? 'authenticated' : 'unauthenticated');
      setError(null);
      setClerkExchangeError(readClerkError());
    };
    const onExpired = () => {
      authService.logout();
      if (active) {
        setUser(null);
        setStatus('unauthenticated');
        setError('Your session expired. Please sign in again.');
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === 'qa_token'
        || event.key === 'qa_refresh_token'
        || event.key === 'qa_user'
        || event.key === 'qa_guest_mode'
        || event.key === null
      ) {
        syncStoredSession();
      }
    };
    window.addEventListener('qa-auth-expired', onExpired);
    window.addEventListener('qa-auth-changed', syncStoredSession);
    window.addEventListener('storage', onStorage);

    const restoreSession = async () => {
      const restored = await authService.restore();
      if (restored) {
        writeClerkError(null);
        if (active) setClerkExchangeError(null);
        return restored;
      }
      if (clerk.enabled && !clerk.isLoaded) {
        return undefined;
      }
      if (clerk.enabled && clerk.isSignedIn && !readClerkError()) {
        try {
          return await exchangeClerkSession();
        } catch (exchangeError) {
          const normalized = normalizeApiError(exchangeError);
          const payload: ClerkExchangeError = {
            code: normalized.code,
            message: normalized.message,
          };
          writeClerkError(payload);
          if (active) setClerkExchangeError(payload);
          throw exchangeError;
        }
      }
      return null;
    };

    void restoreSession()
      .then((restored) => {
        if (!active || restored === undefined) return;
        setUser(restored);
        setStatus(restored ? 'authenticated' : 'unauthenticated');
      })
      .catch((restoreError) => {
        if (!active) return;
        authService.logout();
        setUser(null);
        setStatus('unauthenticated');
        setError(normalizeApiError(restoreError).message);
      });

    return () => {
      active = false;
      window.removeEventListener('qa-auth-expired', onExpired);
      window.removeEventListener('qa-auth-changed', syncStoredSession);
      window.removeEventListener('storage', onStorage);
    };
  }, [clerk.enabled, clerk.isLoaded, clerk.isSignedIn, exchangeClerkSession]);

  const retryClerkExchange = useCallback(async () => {
    setStatus('submitting');
    setError(null);
    try {
      const resolved = await exchangeClerkSession();
      if (resolved) {
        setUser(resolved);
        setStatus('authenticated');
        announceAuthChange();
        return true;
      }
      setStatus('unauthenticated');
      return false;
    } catch (exchangeError) {
      const normalized = normalizeApiError(exchangeError);
      const payload: ClerkExchangeError = { code: normalized.code, message: normalized.message };
      writeClerkError(payload);
      setClerkExchangeError(payload);
      setStatus('unauthenticated');
      setError(normalized.message);
      return false;
    }
  }, [exchangeClerkSession]);

  const signOutClerk = useCallback(async () => {
    clearClerkError();
    if (clerk.enabled && clerk.isSignedIn) {
      await clerk.signOut().catch(() => undefined);
    }
  }, [clearClerkError, clerk]);

  const login = useCallback(async (email: string, password: string) => {
    setStatus('submitting');
    setError(null);
    try {
      const response = await authService.login(email, password);
      writeClerkError(null);
      setClerkExchangeError(null);
      setUser(response.user);
      setStatus('authenticated');
      announceAuthChange();
      return true;
    } catch (loginError) {
      setStatus('error');
      setError(normalizeApiError(loginError).message);
      throw loginError;
    }
  }, []);

  const logout = useCallback(async () => {
    authService.logout();
    clearClerkError();
    if (clerk.enabled && clerk.isSignedIn) await clerk.signOut().catch(() => undefined);
    setUser(null);
    setStatus('unauthenticated');
    setError(null);
    announceAuthChange();
  }, [clearClerkError, clerk]);

  const signup = useCallback(async (email: string, password: string, fullName: string) => {
    setStatus('submitting');
    setError(null);
    try {
      const response = await authService.register(email, password, fullName);
      writeClerkError(null);
      setClerkExchangeError(null);
      setUser(response.user);
      setStatus('authenticated');
      announceAuthChange();
      return true;
    } catch (signupError) {
      setStatus('error');
      setError(normalizeApiError(signupError).message);
      throw signupError;
    }
  }, []);

  const guest = useCallback(async () => {
    setStatus('submitting');
    setError(null);
    try {
      const response = await authService.guest();
      writeClerkError(null);
      setClerkExchangeError(null);
      setUser(response.user);
      setStatus('authenticated');
      announceAuthChange();
      return true;
    } catch (guestError) {
      setStatus('error');
      setError(normalizeApiError(guestError).message);
      throw guestError;
    }
  }, []);

  return {
    user,
    login,
    logout,
    signup,
    guest,
    status,
    error,
    clerkExchangeError,
    retryClerkExchange,
    clearClerkError,
    signOutClerk,
    loading: status === 'checking' || status === 'submitting',
    isAuthenticated: status === 'authenticated' && !!user,
  };
};
