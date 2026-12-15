import { useCallback, useEffect, useState } from 'react';
import { SignInButton } from '@clerk/react';
import { CheckCircle2, Copy, Link2, ShieldAlert, Trash2, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, ErrorState, Input, MonoLabel, PageHeader, Panel } from '../../design';
import { authService, type WorkspaceInvitation, type WorkspaceMember } from '../../services/auth.service';
import { normalizeApiError } from '../../services/api';
import { useAuth } from '../hooks/useAuth';
import { useClerkBridge } from '../auth/clerk';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, clearClerkError, signOutClerk } = useAuth();
  const clerk = useClerkBridge();
  const [busy, setBusy] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [error, setError] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkSuccess, setLinkSuccess] = useState('');

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'ANALYST' | 'VIEWER'>('ANALYST');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [createdInviteUrl, setCreatedInviteUrl] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const loadTeam = useCallback(async () => {
    try {
      const data = await authService.listInvitations();
      setMembers(data.members);
      setInvitations(data.invitations);
    } catch {
      // Non-fatal if workspace team list cannot be loaded.
    }
  }, []);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const remove = async () => {
    if (!window.confirm('Delete this account, scans, and signed report metadata? This cannot be undone.')) return;
    setBusy(true);
    setError('');
    try {
      await authService.deleteAccount();
      await signOutClerk();
      navigate('/login', { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Account deletion failed.');
    } finally {
      setBusy(false);
    }
  };

  const linkClerk = async () => {
    setLinkBusy(true);
    setLinkError('');
    setLinkSuccess('');
    try {
      const token = await clerk.getToken();
      if (!token) {
        setLinkError('No active Clerk session found. Sign in with Clerk first.');
        return;
      }
      await authService.linkClerkAccount(token);
      clearClerkError();
      window.dispatchEvent(new Event('qa-auth-changed'));
      setLinkSuccess('Clerk identity linked. You can now sign in with Clerk or email/password.');
      void loadTeam();
    } catch (reason) {
      setLinkError(normalizeApiError(reason).message);
    } finally {
      setLinkBusy(false);
    }
  };

  const createInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    setInviteBusy(true);
    setInviteError('');
    setCreatedInviteUrl('');
    setCopiedInvite(false);
    try {
      const created = await authService.createInvitation(inviteEmail, inviteRole);
      const url = `${window.location.origin}${created.invite_path}`;
      setCreatedInviteUrl(url);
      setInviteEmail('');
      await loadTeam();
    } catch (reason) {
      setInviteError(normalizeApiError(reason).message);
    } finally {
      setInviteBusy(false);
    }
  };

  const revokeInvite = async (invitationId: string) => {
    setInviteError('');
    try {
      await authService.revokeInvitation(invitationId);
      await loadTeam();
    } catch (reason) {
      setInviteError(normalizeApiError(reason).message);
    }
  };

  const copyInviteUrl = async () => {
    if (!createdInviteUrl) return;
    try {
      await navigator.clipboard.writeText(createdInviteUrl);
      setCopiedInvite(true);
    } catch {
      setCopiedInvite(false);
    }
  };

  return (
    <main className="qa-page qa-settings-page">
      <PageHeader
        eyebrow="Workspace / controls"
        title="Workspace settings"
        description={`Signed in as ${user?.email || 'workspace user'} (${user?.role || 'ANALYST'}).`}
      />

      {clerk.enabled && (
        <Panel
          eyebrow="Identity provider"
          title="Connected Clerk identity"
          description="Link your verified Clerk account (email code or Google) to preserve your existing workspace and role."
        >
          {user?.clerkLinked ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--qa-success)' }}>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Clerk identity is linked to {user.email}.</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'flex-start' }}>
              {clerk.isSignedIn ? (
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Button type="button" variant="secondary" loading={linkBusy} onClick={() => void linkClerk()}>
                    <Link2 size={15} aria-hidden="true" /> Link Clerk account ({clerk.email || user?.email})
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={linkBusy}
                    onClick={() => {
                      setLinkError('');
                      setLinkSuccess('');
                      void signOutClerk();
                    }}
                  >
                    Switch Clerk account
                  </Button>
                </div>
              ) : (
                <SignInButton fallbackRedirectUrl="/dashboard/settings" signUpFallbackRedirectUrl="/dashboard/settings">
                  <button type="button" className="qa-design-button qa-design-button-secondary">
                    <Link2 size={15} aria-hidden="true" /> Sign in with Clerk to link
                  </button>
                </SignInButton>
              )}
              {linkSuccess && <p style={{ color: 'var(--qa-success)' }}>{linkSuccess}</p>}
              {linkError && <ErrorState description={linkError} />}
            </div>
          )}
        </Panel>
      )}

      <Panel
        eyebrow="Team access"
        title="Team members & invitations"
        description="Invite teammates to join this workspace with a specific role. Invited members verify their identity via Clerk or set a password."
      >
        {isAdmin && (
          <form onSubmit={createInvite} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '1rem' }}>
            <div style={{ flex: '1 1 220px' }}>
              <Input
                label="Teammate email"
                type="email"
                placeholder="teammate@company.com"
                value={inviteEmail}
                onChange={(event) => { setInviteEmail(event.target.value); setInviteError(''); }}
                required
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label htmlFor="qa-invite-role" className="qa-mono-label">Role</label>
              <select
                id="qa-invite-role"
                aria-label="Invitation role"
                className="qa-design-input"
                value={inviteRole}
                onChange={(event) => setInviteRole(event.target.value as 'ADMIN' | 'ANALYST' | 'VIEWER')}
              >
                <option value="ANALYST">ANALYST</option>
                <option value="VIEWER">VIEWER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <Button type="submit" variant="secondary" loading={inviteBusy}>
              <UserPlus size={15} aria-hidden="true" /> Create invitation
            </Button>
          </form>
        )}

        {inviteError && <ErrorState description={inviteError} />}

        {createdInviteUrl && (
          <div style={{ marginBottom: '1rem', padding: '0.75rem', border: '1px solid var(--qa-border)', borderRadius: 'var(--qa-radius-md)' }}>
            <MonoLabel tone="primary">Invitation link ready (share with teammate)</MonoLabel>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.4rem', flexWrap: 'wrap' }}>
              <code style={{ wordBreak: 'break-all', flex: '1 1 260px' }}>{createdInviteUrl}</code>
              <Button type="button" variant="secondary" onClick={() => void copyInviteUrl()}>
                <Copy size={14} aria-hidden="true" /> {copiedInvite ? 'Copied' : 'Copy link'}
              </Button>
            </div>
          </div>
        )}

        {members.length > 0 && (
          <div style={{ marginBottom: invitations.length > 0 ? '1rem' : 0 }}>
            <MonoLabel>Workspace members ({members.length})</MonoLabel>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0.5rem 0 0', display: 'grid', gap: '0.4rem' }}>
              {members.map((member) => (
                <li key={member.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span>{member.fullName ? `${member.fullName} (${member.email})` : member.email}</span>
                  <MonoLabel tone="ion">{member.role}</MonoLabel>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isAdmin && invitations.length > 0 && (
          <div>
            <MonoLabel>Invitations ({invitations.length})</MonoLabel>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0.5rem 0 0', display: 'grid', gap: '0.4rem' }}>
              {invitations.map((item) => (
                <li key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span>{item.email} — {item.role} ({item.status})</span>
                  {item.status === 'PENDING' && (
                    <Button type="button" variant="secondary" aria-label={`Revoke invitation for ${item.email}`} onClick={() => void revokeInvite(item.id)}>
                      <Trash2 size={14} aria-hidden="true" /> Revoke
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel
        eyebrow="Destructive action"
        title="Delete workspace"
        description="This permanently removes your organization’s scans, graphs, reports, and account record from the configured database."
        className="qa-settings-danger"
      >
        <div className="qa-settings-warning">
          <ShieldAlert size={19} aria-hidden="true" />
          <MonoLabel tone="copper">This action cannot be undone</MonoLabel>
        </div>
        <Button type="button" variant="danger" loading={busy} onClick={() => void remove()}>
          Delete account and data
        </Button>
        {error && <ErrorState description={error} />}
      </Panel>
    </main>
  );
}
