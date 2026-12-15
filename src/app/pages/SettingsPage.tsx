import { useState } from 'react';
import { SignInButton } from '@clerk/react';
import { CheckCircle2, Link2, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, ErrorState, MonoLabel, PageHeader, Panel } from '../../design';
import { authService } from '../../services/auth.service';
import { normalizeApiError } from '../../services/api';
import { useAuth } from '../hooks/useAuth';
import { useClerkBridge } from '../auth/clerk';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, clearClerkError } = useAuth();
  const clerk = useClerkBridge();
  const [busy, setBusy] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [error, setError] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkSuccess, setLinkSuccess] = useState('');

  const remove = async () => {
    if (!window.confirm('Delete this account, scans, and signed report metadata? This cannot be undone.')) return;
    setBusy(true);
    setError('');
    try {
      await authService.deleteAccount();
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
    } catch (reason) {
      setLinkError(normalizeApiError(reason).message);
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <main className="qa-page qa-settings-page">
      <PageHeader
        eyebrow="Workspace / controls"
        title="Workspace settings"
        description={`Signed in as ${user?.email || 'workspace user'}.`}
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
                <Button type="button" variant="secondary" loading={linkBusy} onClick={() => void linkClerk()}>
                  <Link2 size={15} aria-hidden="true" /> Link Clerk account ({clerk.email || user?.email})
                </Button>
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
