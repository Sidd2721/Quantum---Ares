import { useCallback, useEffect, useRef, useState } from 'react';
import { SignInButton } from '@clerk/react';
import { ArrowRight, Link2, RefreshCw, Shield, Users, Zap } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button, ErrorState, Input, MonoLabel, PasswordInput } from '../../design';
import { normalizeApiError } from '../../services/api';
import { authService, type InvitationPreview } from '../../services/auth.service';
import { useClerkBridge } from '../auth/clerk';
import { useAuth } from '../hooks/useAuth';

export function InviteAcceptPage() {
  const { token = '' } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const clerk = useClerkBridge();
  const { signOutClerk } = useAuth();
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [acceptError, setAcceptError] = useState('');
  const autoAcceptedRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoadingPreview(true);
    setPreviewError('');
    void authService
      .previewInvitation(token)
      .then((data) => {
        if (!active) return;
        setPreview(data);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setPreviewError(normalizeApiError(reason).message || 'This invitation link is invalid or unavailable.');
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const acceptWithClerk = useCallback(async () => {
    if (!clerk.enabled || !clerk.isSignedIn || !token) return;
    setSubmitting(true);
    setAcceptError('');
    try {
      const clerkToken = await clerk.getToken();
      if (!clerkToken) {
        setAcceptError('Your Clerk session could not be read. Retry or switch accounts.');
        return;
      }
      await authService.acceptInvitation({ token, clerk_token: clerkToken });
      navigate('/dashboard', { replace: true });
    } catch (reason: unknown) {
      setAcceptError(normalizeApiError(reason).message);
    } finally {
      setSubmitting(false);
    }
  }, [clerk, navigate, token]);

  useEffect(() => {
    if (
      preview?.valid
      && clerk.enabled
      && clerk.isLoaded
      && clerk.isSignedIn
      && !autoAcceptedRef.current
    ) {
      autoAcceptedRef.current = true;
      void acceptWithClerk();
    }
  }, [acceptWithClerk, clerk.enabled, clerk.isLoaded, clerk.isSignedIn, preview?.valid]);

  const handlePasswordAccept = async (event: React.FormEvent) => {
    event.preventDefault();
    setAcceptError('');
    setSubmitting(true);
    try {
      await authService.acceptInvitation({ token, password, name });
      navigate('/dashboard', { replace: true });
    } catch (reason: unknown) {
      setAcceptError(normalizeApiError(reason).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchClerk = async () => {
    setAcceptError('');
    autoAcceptedRef.current = false;
    await signOutClerk();
  };

  const redirectPath = `/invite/${encodeURIComponent(token)}`;

  return (
    <div className="qa-login-shell">
      <section className="qa-login-brand" aria-label="QUANTUM-ARES workspace invitation">
        <div className="qa-login-circuit" aria-hidden="true"><span /><span /><span /><span /></div>
        <div className="qa-login-brand-copy">
          <MonoLabel tone="ion">Team invitation / workspace access</MonoLabel>
          <h1>QUANTUM·ARES</h1>
          <p>Architecture is the new perimeter.</p>
          <div className="qa-login-signal-list">
            <div><Users size={16} aria-hidden="true" /><span>Role-scoped workspace membership</span></div>
            <div><Shield size={16} aria-hidden="true" /><span>Verified identity onboarding</span></div>
            <div><Zap size={16} aria-hidden="true" /><span>Shared scans, posture &amp; evidence</span></div>
          </div>
          <div className="qa-login-brand-footer">
            <span>Signal clarity for critical systems.</span>
            <span className="qa-login-brand-line" />
          </div>
        </div>
      </section>

      <section className="qa-login-form-shell is-mounted">
        <div className="qa-login-card">
          <MonoLabel tone="primary">Workspace invitation</MonoLabel>

          {loadingPreview ? (
            <>
              <h2>Verifying invitation…</h2>
              <p className="qa-login-intro">Checking workspace membership and role assignment.</p>
            </>
          ) : previewError || !preview ? (
            <>
              <h2>Invitation unavailable</h2>
              <ErrorState title="Cannot open invitation" description={previewError || 'Invitation not found.'} />
              <Link className="qa-login-home-link" to="/login">
                Go to sign in <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </>
          ) : !preview.valid ? (
            <>
              <h2>Invitation {preview.status.toLowerCase()}</h2>
              <ErrorState
                title="Invitation is no longer active"
                description={`This invitation for ${preview.email} is ${preview.status.toLowerCase()}. Ask a workspace administrator for a new invite link.`}
              />
              <Link className="qa-login-home-link" to="/login">
                Go to sign in <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <h2>Join {preview.org_name}</h2>
              <p className="qa-login-intro">
                You were invited as <strong>{preview.role}</strong> using <strong>{preview.email}</strong>.
              </p>

              {clerk.enabled && (
                <div className="qa-login-clerk">
                  <MonoLabel>Verify with Clerk</MonoLabel>
                  {clerk.isLoaded && clerk.isSignedIn ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <p>
                        Signed in to Clerk as <strong>{clerk.email || 'verified user'}</strong>.
                      </p>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Button type="button" variant="secondary" loading={submitting} onClick={() => void acceptWithClerk()}>
                          <RefreshCw size={14} aria-hidden="true" /> Accept &amp; enter workspace
                        </Button>
                        <Button type="button" variant="secondary" disabled={submitting} onClick={() => void handleSwitchClerk()}>
                          Switch Clerk account
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <SignInButton fallbackRedirectUrl={redirectPath} signUpFallbackRedirectUrl={redirectPath}>
                      <button type="button" className="qa-design-button qa-design-button-secondary">
                        <Link2 size={15} aria-hidden="true" /> Verify with Clerk &amp; join
                      </button>
                    </SignInButton>
                  )}
                </div>
              )}

              <form className="qa-login-form" onSubmit={handlePasswordAccept}>
                <MonoLabel>Or set a workspace password</MonoLabel>
                <Input
                  label="Invited email"
                  type="email"
                  value={preview.email}
                  readOnly
                  disabled
                />
                <Input
                  label="Full name"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => { setName(event.target.value); setAcceptError(''); }}
                  autoComplete="name"
                />
                <PasswordInput
                  label="Create password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(event) => { setPassword(event.target.value); setAcceptError(''); }}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                {acceptError && <ErrorState title="Could not accept invitation" description={acceptError} />}
                <Button type="submit" loading={submitting} className="qa-login-submit">
                  Accept invitation &amp; enter workspace <ArrowRight size={15} aria-hidden="true" />
                </Button>
              </form>

              <Link className="qa-login-home-link" to="/login">
                Already a member? Sign in <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
