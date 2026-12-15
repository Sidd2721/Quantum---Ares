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
  is_guest?: boolean;
  clerkLinked?: boolean;
}

export interface AuthSession extends AuthResponseV1 {
  user: AuthUser;
  refreshToken?: string;
  accessToken?: string;
}

export interface WorkspaceMember {
  id: string;
  email: string;
  fullName: string;
  role: string;
  clerkLinked: boolean;
}

export interface WorkspaceInvitation {
  id: string;
  email: string;
  role: 'ADMIN' | 'ANALYST' | 'VIEWER';
  status: string;
  created_at?: string | null;
  expires_at?: string | null;
}

export interface CreatedInvitation extends WorkspaceInvitation {
  invite_token: string;
  invite_path: string;
}

export interface InvitationPreview {
  valid: boolean;
  status: string;
  email: string;
  role: 'ADMIN' | 'ANALYST' | 'VIEWER';
  org_name: string;
  expires_at?: string | null;
}

function accessTokenOf(response: AuthResponseV1) {
  return response.access_token || response.accessToken || '';
}

function persist(response: AuthSession, isGuest = false) {
  authStorage.accessToken = accessTokenOf(response);
  authStorage.refreshToken = response.refreshToken || null;
  authStorage.guestMode = isGuest;
  authStorage.user = isGuest ? { ...response.user, is_guest: true } : response.user;
}

function guestIdentity() {
  const suffix = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return {
    email: `guest-${suffix}@example.invalid`,
    password: `Guest-${suffix}-Qa9!`,
  };
}

export const authService = {
  async login(email: string, password: string) {
    const response = await api.post<AuthSession>('/auth/login', { email, password });
    persist(response);
    return response;
  },
  async exchangeClerkToken(token: string) {
    const response = await api.postWithToken<AuthSession>('/auth/clerk', token);
    persist(response);
    return response;
  },
  async linkClerkAccount(clerkToken: string) {
    const user = await api.post<AuthUser>('/auth/clerk/link', { clerk_token: clerkToken });
    const updated = authStorage.guestMode ? { ...user, is_guest: true } : user;
    authStorage.user = updated;
    return updated;
  },
  async register(email: string, password: string, name: string) {
    const response = await api.post<AuthSession>('/auth/register', { email, password, name });
    persist(response);
    return response;
  },
  async guest() {
    const identity = guestIdentity();
    const response = await api.post<AuthSession>('/auth/register', {
      ...identity,
      name: 'Guest demo viewer',
    });
    const guestResponse = {
      ...response,
      user: { ...response.user, fullName: 'Guest demo viewer', is_guest: true },
    };
    persist(guestResponse, true);
    return guestResponse;
  },
  async me() {
    const user = await api.get<AuthUser>('/auth/me');
    const restored = authStorage.guestMode ? { ...user, is_guest: true } : user;
    authStorage.user = restored;
    return restored;
  },
  async deleteAccount() {
    await api.delete('/auth/me');
    authStorage.clear();
  },
  async restore() {
    if (!authStorage.accessToken && !authStorage.refreshToken) return null;
    return this.me();
  },
  async listInvitations() {
    return api.get<{ invitations: WorkspaceInvitation[]; members: WorkspaceMember[] }>('/invitations');
  },
  async createInvitation(email: string, role: 'ADMIN' | 'ANALYST' | 'VIEWER') {
    return api.post<CreatedInvitation>('/invitations', { email, role });
  },
  async revokeInvitation(invitationId: string) {
    await api.delete(`/invitations/${encodeURIComponent(invitationId)}`);
  },
  async previewInvitation(token: string) {
    return api.get<InvitationPreview>(`/invitations/preview/${encodeURIComponent(token)}`);
  },
  async acceptInvitation(payload: { token: string; clerk_token?: string; password?: string; name?: string }) {
    const response = await api.post<AuthSession>('/invitations/accept', payload);
    persist(response);
    window.dispatchEvent(new Event('qa-auth-changed'));
    return response;
  },
  logout() { authStorage.clear(); },
};
