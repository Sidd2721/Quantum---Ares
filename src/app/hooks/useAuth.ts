import { useState, useCallback, useEffect } from 'react';
import { authService, type AuthUser } from '../../services/auth.service';

export const useAuth = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const onExpired = () => { if (active) setUser(null); };
    window.addEventListener('qa-auth-expired', onExpired);
    void authService.restore()
      .then((restored) => { if (active) setUser(restored); })
      .catch(() => { if (active) { authService.logout(); setUser(null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.removeEventListener('qa-auth-expired', onExpired); };
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authService.login(email, password);
    setUser(response.user);
    return true;
  };

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const signup = async (email: string, password: string, fullName: string) => {
    const response = await authService.register(email, password, fullName);
    setUser(response.user);
    return true;
  };

  const guest = async () => {
    const response = await authService.guest();
    setUser(response.user);
    return true;
  };

  return { user, login, logout, signup, guest, loading, isAuthenticated: !!user };
};

