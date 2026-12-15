import { useEffect, useRef, useState } from 'react';
import { SignInButton } from '@clerk/react';
import { ArrowRight, Link2, RefreshCw, Shield, Zap } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Button, ErrorState, MonoLabel, PasswordInput, Input } from '../../design';
import { useAuth } from '../hooks/useAuth';
import { normalizeApiError } from '../../services/api';
import { useClerkBridge } from '../auth/clerk';

function redirectTarget(location: ReturnType<typeof useLocation>) {
  const from = (location.state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard';
}

function ClerkLoginOption({
  target,
  onRetry,
  onSwitchAccount,
  exchangeError,
  busy,
}: {
  target: string;
  onRetry: () => void;
  onSwitchAccount: () => void;
  exchangeError: { code: string; message: string } | null;
  busy: boolean;
}) {
  const clerk = useClerkBridge();
  if (!clerk.enabled) return null;

  if (clerk.isLoaded && clerk.isSignedIn) {
    return (
      <div className="qa-login-clerk">
        <MonoLabel>Clerk identity verified</MonoLabel>
        <ErrorState
          title="Workspace access could not be completed"
          description={
            exchangeError?.message
              ? `Your Clerk sign-in${clerk.email ? ` (${clerk.email})` : ''} succeeded, but workspace access failed: ${exchangeError.message}`
              : `Your Clerk sign-in${clerk.email ? ` (${clerk.email})` : ''} is active. Retry connecting to your QUANTUM-ARES workspace or switch accounts.`
          }
        />
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <Button type="button" variant="secondary" disabled={busy} onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" /> Retry workspace access
          </Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onSwitchAccount}>
            Switch Clerk account
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="qa-login-clerk">
      <MonoLabel>Or use your identity provider</MonoLabel>
      <SignInButton fallbackRedirectUrl={target} signUpFallbackRedirectUrl={target}>
        <button type="button" className="qa-design-button qa-design-button-secondary">
          Continue with Clerk <ArrowRight size={15} aria-hidden="true" />
        </button>
      </SignInButton>
      <p>Sign in with an email verification code or Google via Clerk. Your QUANTUM-ARES workspace session opens after verification.</p>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const target = redirectTarget(location);
  const clerk = useClerkBridge();
  const {
    login,
    signup,
    guest,
    isAuthenticated,
    error: authError,
    clerkExchangeError,
    retryClerkExchange,
    signOutClerk,
  } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const prefilledForLinkRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(target, { replace: true });
      return;
    }
    setMounted(true);
  }, [isAuthenticated, navigate, target]);

  useEffect(() => {
    if (clerkExchangeError?.code === 'ACCOUNT_LINK_REQUIRED') {
      setIsSignUp(false);
      if (!prefilledForLinkRef.current && clerk.email) {
        setEmail((prev) => prev || clerk.email || '');
        prefilledForLinkRef.current = true;
      }
    } else {
      prefilledForLinkRef.current = false;
    }
  }, [clerk.email, clerkExchangeError]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const success = isSignUp ? await signup(email, password, name) : await login(email, password);
      if (!success) {
        setError(isSignUp ? 'Could not create account. Email might already be registered.' : 'Invalid email or password.');
      } else {
        navigate(target, { replace: true });
      }
    } catch (reason: unknown) {
      setError(normalizeApiError(reason).message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setLoading(true);
    try {
      await guest();
      navigate(target, { replace: true });
    } catch (reason: unknown) {
      setError(normalizeApiError(reason).message || 'Guest demo is temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetryClerk = async () => {
    setError('');
    setLoading(true);
    try {
      const ok = await retryClerkExchange();
      if (ok) navigate(target, { replace: true });
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchClerk = async () => {
    setError('');
    setLoading(true);
    try {
      await signOutClerk();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="qa-login-shell">
      <section className="qa-login-brand" aria-label="QUANTUM-ARES product overview">
        <div className="qa-login-circuit" aria-hidden="true"><span /><span /><span /><span /></div>
        <div className="qa-login-brand-copy">
          <MonoLabel tone="ion">Architecture assurance / 01</MonoLabel>
          <h1>QUANTUM·ARES</h1>
          <p>Architecture is the new perimeter.</p>
          <div className="qa-login-signal-list">
            <div><Shield size={16} aria-hidden="true" /><span>Zero-Trust validation</span></div>
            <div><Zap size={16} aria-hidden="true" /><span>Quantum risk / HNDL</span></div>
            <div><Link2 size={16} aria-hidden="true" /><span>Verifiable report evidence</span></div>
          </div>
          <div className="qa-login-brand-footer">
            <span>Signal clarity for critical systems.</span>
            <span className="qa-login-brand-line" />
          </div>
        </div>
      </section>
      <section className={`qa-login-form-shell${mounted ? ' is-mounted' : ''}`}>
        <div className="qa-login-card">
          <MonoLabel tone="primary">Secure workspace access</MonoLabel>
          <h2>{isSignUp ? 'Create an Account' : 'Welcome Back'}</h2>
          <p className="qa-login-intro">
            {isSignUp ? 'Sign up for a new QUANTUM-ARES workspace' : 'Sign in to your QUANTUM-ARES workspace'}
          </p>
          <form className="qa-login-form" onSubmit={handleSubmit}>
            {isSignUp && (
              <Input
                label="Full name"
                placeholder="Your name"
                value={name}
                onChange={(event) => { setName(event.target.value); setError(''); }}
                required
                autoComplete="name"
              />
            )}
            <Input
              label="Email address"
              type="email"
              placeholder="admin@bank.com"
              value={email}
              onChange={(event) => { setEmail(event.target.value); setError(''); }}
              required
              autoComplete="email"
            />
            <PasswordInput
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(''); }}
              required
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
            />
            {(error || (authError && !clerk.isSignedIn)) && (
              <ErrorState title="Authentication issue" description={error || authError || ''} />
            )}
            <Button type="submit" loading={loading} className="qa-login-submit">
              {loading ? (isSignUp ? 'Creating Account…' : 'Authenticating…') : (isSignUp ? 'Sign Up' : 'Sign In')}
              <ArrowRight size={15} aria-hidden="true" />
            </Button>
          </form>
          <ClerkLoginOption
            target={target}
            onRetry={() => void handleRetryClerk()}
            onSwitchAccount={() => void handleSwitchClerk()}
            exchangeError={clerkExchangeError}
            busy={loading}
          />
          {!isSignUp && (
            <div className="qa-login-guest">
              <MonoLabel>Or try the demo</MonoLabel>
              <Button type="button" variant="secondary" data-testid="guest-login" disabled={loading} onClick={() => void handleGuest()}>
                Continue as guest
              </Button>
              <p>Creates a disposable demo workspace. Do not upload sensitive data.</p>
            </div>
          )}
          <button
            type="button"
            className="qa-login-switch"
            onClick={() => { setIsSignUp(!isSignUp); setError(''); setName(''); }}
          >
            {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
          </button>
          <Link className="qa-login-home-link" to="/">
            Return to the product overview <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
