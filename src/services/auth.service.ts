import type { AuthResponseV1 } from '../types/api.types';
import { api, authStorage } from './api';

export interface AuthUser {
  id?: string;
  user_id?: string;
  email: string;
  name?: string;
  fullName?: string;
  role?: string;
  org_id?: string;
}

export interface AuthSession extends AuthResponseV1 {
  user: AuthUser;
  refreshToken?: string;
  accessToken?: string;
}

function accessTokenOf(response: AuthResponseV1) {
  return response.access_token || response.accessToken || '';
}

function persist(response: AuthSession) {
  authStorage.accessToken = accessTokenOf(response);
  authStorage.refreshToken = response.refreshToken || null;
  authStorage.user = response.user;
}

export const authService = {
  async login(email: string, password: string) {
    const response = await api.post<AuthSession>('/auth/login', { email, password });
    persist(response);
    return response;
  },
  async register(email: string, password: string, name: string) {
    const response = await api.post<AuthSession>('/auth/register', { email, password, name });
    persist(response);
    return response;
  },
  async me() {
    const user = await api.get<AuthUser>('/auth/me');
    authStorage.user = user;
    return user;
  },
  async deleteAccount() {
    await api.delete('/auth/me');
    authStorage.clear();
  },
  async restore() {
    if (!authStorage.accessToken && !authStorage.refreshToken) return null;
    return this.me();
  },
  logout() { authStorage.clear(); },
};
