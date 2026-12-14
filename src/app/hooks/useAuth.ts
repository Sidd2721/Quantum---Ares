import { useState, useCallback, useEffect } from 'react';
import { authService, type AuthUser } from '../../services/auth.service';
import { authStorage, normalizeApiError } from '../../services/api';
import { useClerkBridge } from '../auth/clerk';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'submitting' | 'error';

function announceAuthChange() {
  window.dispatchEvent(new Event('qa-auth-changed'));
}

export const useAuth = () => {
  const clerk = useClerkBridge();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const syncStoredSession = () => {
      if (!active) return;
      const stored = authStorage.user as AuthUser | null;
      setUser(stored);
      setStatus(stored ? 'authenticated' : 'unauthenticated');
      setError(null);
    };
    const onExpired = () => {
      authService.logout();
      if (active) { setUser(null); setStatus('unauthenticated'); setError('Your session expired. Please sign in again.'); }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'qa_token' || event.key === 'qa_refresh_token' || event.key === 'qa_user' || event.key === 'qa_guest_mode' || event.key === null) syncStoredSession();
    };
    window.addEventListener('qa-auth-expired', onExpired);
    window.addEventListener('qa-auth-changed', syncStoredSession);
    window.addEventListener('storage', onStorage);
    const restoreSession = async () => {
      let restored = await authService.restore();
      if (!restored && clerk.enabled && clerk.isSignedIn) {
        const token = await clerk.getToken();
        if (token) restored = (await authService.exchangeClerkToken(token)).user;
      }
      return restored;
    };
    void restoreSession()
      .then((restored) => { if (active) { setUser(restored); setStatus(restored ? 'authenticated' : 'unauthenticated'); } })
      .catch((restoreError) => { if (active) { authService.logout(); setUser(null); setStatus('unauthenticated'); setError(normalizeApiError(restoreError).message); } })
      .finally(() => { if (active && status === 'checking') setStatus(authStorage.user ? 'authenticated' : 'unauthenticated'); });
    return () => { active = false; window.removeEventListener('qa-auth-expired', onExpired); window.removeEventListener('qa-auth-changed', syncStoredSession); window.removeEventListener('storage', onStorage); };
  }, [clerk.enabled, clerk.getToken, clerk.isSignedIn]);

  const login = useCallback(async (email: string, password: string) => {
    setStatus('submitting'); setError(null);
    try {
      const response = await authService.login(email, password);
      setUser(response.user); setStatus('authenticated'); announceAuthChange(); return true;
    } catch (loginError) {
      setStatus('error'); setError(normalizeApiError(loginError).message); throw loginError;
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    if (clerk.enabled && clerk.isSignedIn) void clerk.signOut().catch(() => undefined);
    setUser(null); setStatus('unauthenticated'); setError(null); announceAuthChange();
  }, [clerk.enabled, clerk.isSignedIn, clerk.signOut]);

  const signup = useCallback(async (email: string, password: string, fullName: string) => {
    setStatus('submitting'); setError(null);
    try {
      const response = await authService.register(email, password, fullName);
      setUser(response.user); setStatus('authenticated'); announceAuthChange(); return true;
    } catch (signupError) {
      setStatus('error'); setError(normalizeApiError(signupError).message); throw signupError;
    }
  }, []);

  const guest = useCallback(async () => {
    setStatus('submitting'); setError(null);
    try {
      const response = await authService.guest();
      setUser(response.user); setStatus('authenticated'); announceAuthChange(); return true;
    } catch (guestError) {
      setStatus('error'); setError(normalizeApiError(guestError).message); throw guestError;
    }
  }, []);

  return { user, login, logout, signup, guest, status, error, loading: status === 'checking' || status === 'submitting', isAuthenticated: status === 'authenticated' && !!user };
};

