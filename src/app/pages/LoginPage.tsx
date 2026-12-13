import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router';
import { Eye, EyeOff, Shield, Zap, Link2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { normalizeApiError } from '../../services/api';

// ── Palette ──────────────────────────────────────────────────────────────────
const C = {
  navy: 'var(--c-primary)',
  navyMid: 'var(--c-primary-mid)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  bg: 'var(--c-bg)',
  bgLeft: 'var(--c-bg-alt)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  text: 'var(--c-text-main)',
  textMuted: 'var(--c-text-muted)',
  textSub: 'var(--c-text-sub)',
};

function redirectTarget(location: ReturnType<typeof useLocation>) {
  const from = (location.state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard';
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup, guest, isAuthenticated } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (isAuthenticated) { navigate(redirectTarget(location), { replace: true }); return; }
    setMounted(true);
  }, [isAuthenticated, location.state, navigate]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));

    try {
      let success = false;
      if (isSignUp) {
        success = await signup(email, password, name);
        if (!success) setError('Could not create account. Email might already be registered.');
      } else {
        success = await login(email, password);
        if (!success) setError('Invalid email or password.');
      }

      if (success) navigate(redirectTarget(location), { replace: true });
    } catch (err: unknown) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }

  };

  const handleGuest = async () => {
    setError('');
    setLoading(true);
    try {
      await guest();
      navigate(redirectTarget(location), { replace: true });
    } catch (err: unknown) {
      setError(normalizeApiError(err).message || 'Guest demo is temporarily unavailable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="qa-login-shell" style={{ minHeight: '100vh', display: 'flex', background: C.bg, fontFamily: "var(--qa-font-body)" }}>
      <style>{`
        @keyframes float-particle {
          0%   { transform: translateY(0) rotate(0deg);   opacity: 0.35; }
          50%  { opacity: 0.7; }
          100% { transform: translateY(-100vh) rotate(360deg); opacity: 0; }
        }
        @keyframes scan-line {
          0%   { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        .login-particle {
          position: absolute;
          border-radius: 50%;
          animation: float-particle linear infinite;
        }
        .qa-login-enter { animation: qa-fade-up 0.6s ease forwards; }
        @keyframes qa-fade-up {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .qa-btn-login:active { transform: scale(0.97); }
        .qa-btn-login:hover { filter: brightness(1.08); box-shadow: 0 14px 30px var(--c-shadow-hover) !important; }
        .qa-input-light {
          background: var(--c-bg-elevated) !important;
          border: 1px solid var(--c-border) !important;
          color: ${C.navy} !important;
          padding: 10px 14px;
          border-radius: 8px;
          width: 100%;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          font-family: var(--qa-font-body);
          font-size: 15px;
        }
        .qa-input-light:focus {
          border-color: ${C.blue} !important;
          box-shadow: 0 0 0 4px var(--c-accent-light);
        }
        .qa-input-light::placeholder { color: ${C.textSub}; }
        .qa-feature-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          border-radius: 20px;
          border: 1px solid color-mix(in srgb, var(--qa-text) 20%, transparent);
          background: color-mix(in srgb, var(--qa-text) 12%, transparent);
          color: ${C.navy};
          font-size: 13px;
          backdrop-filter: blur(6px);
        }
        .grid-dots-login {
          background-image: radial-gradient(circle, color-mix(in srgb, var(--qa-primary) 9%, transparent) 1px, transparent 1px);
          background-size: 28px 28px;
        }
        .qa-feature-pill { transition: transform .2s ease, background .2s ease, border-color .2s ease; }
        .qa-feature-pill:hover { transform: translateX(4px); background: color-mix(in srgb, var(--qa-text) 18%, transparent); border-color: color-mix(in srgb, var(--qa-ion) 55%, transparent); }
        @media (max-width: 760px) {
          .qa-login-shell { flex-direction: column !important; }
          .qa-login-brand { min-height: 330px; padding: 48px 24px 36px !important; }
          .qa-login-brand > div { max-width: 100% !important; }
          .qa-login-brand > div > div:first-child { font-size: clamp(27px, 8vw, 36px) !important; letter-spacing: .08em !important; }
          .qa-login-brand > div > p { margin-bottom: 24px !important; font-size: 15px !important; }
          .qa-login-form-shell { padding: 24px 16px !important; align-items: flex-start !important; }
          .qa-login-card { padding: 28px 22px !important; }
        }
      `}</style>

      {/* LEFT — brand panel */}
      <div
        className="grid-dots-login qa-login-brand"
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--c-gradient-brand)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 40px',
        }}
      >
        {/* Floating particles */}
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="login-particle"
            style={{
              width: i % 3 === 0 ? 6 : i % 3 === 1 ? 3 : 4,
              height: i % 3 === 0 ? 6 : i % 3 === 1 ? 3 : 4,
              background: i % 2 === 0 ? 'color-mix(in srgb, var(--qa-text) 60%, transparent)' : 'color-mix(in srgb, var(--qa-ion) 70%, transparent)',
              left: `${(i * 8.3) % 100}%`,
              bottom: '-10px',
              animationDuration: `${8 + i * 1.5}s`,
              animationDelay: `${i * 0.7}s`,
            }}
          />
        ))}

        {/* Scan line */}
        <div style={{
          position: 'absolute', left: 0, right: 0, height: 2,
          background: 'linear-gradient(90deg, transparent, color-mix(in srgb, var(--qa-text) 15%, transparent), transparent)',
          animation: 'scan-line 6s linear infinite',
          pointerEvents: 'none',
        }} />

        {/* Circuit SVG */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.08 }}
          viewBox="0 0 500 700" preserveAspectRatio="xMidYMid slice">
          <g stroke="var(--qa-text)" strokeWidth="1" fill="none">
            <path d="M50 100 L200 100 L200 200 L350 200 L350 350" strokeDasharray="4 4" />
            <path d="M100 300 L100 450 L300 450 L300 600" strokeDasharray="6 3" />
            <path d="M400 50 L400 250 L250 250 L250 400 L450 400" strokeDasharray="3 6" />
            <circle cx="200" cy="100" r="4" fill="var(--qa-text)" />
            <circle cx="350" cy="200" r="4" fill="var(--qa-text)" />
            <circle cx="300" cy="450" r="4" fill="var(--qa-ion)" />
            <circle cx="400" cy="250" r="4" fill="var(--qa-text)" />
          </g>
        </svg>

        {/* Content */}
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 480 }}>
          <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 36, fontWeight: 800, color: 'var(--qa-text)', letterSpacing: '0.12em', marginBottom: 16 }}>
            QUANTUM·ARES
          </div>
          <p style={{ color: 'color-mix(in srgb, var(--qa-text) 65%, transparent)', fontSize: 18, marginBottom: 40, fontStyle: 'italic' }}>
            "Architecture is the new perimeter."
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <div className="qa-feature-pill">
              <Shield size={14} color={C.blue} /> Zero-Trust Validation
            </div>
            <div className="qa-feature-pill">
              <Zap size={14} color={C.blue} /> Quantum Risk (HNDL)
            </div>
            <div className="qa-feature-pill">
              <Link2 size={14} color={C.blue} /> Blockchain Reports
            </div>
          </div>

        </div>
      </div>

      {/* RIGHT — login form */}
      <div className="qa-login-form-shell" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', background: C.bg }}>
        <div
          className={`qa-login-card${mounted ? ' qa-login-enter' : ''}`}
          style={{
            width: '100%', maxWidth: 420,
            background: C.card,
            borderRadius: 16,
            padding: '40px',
            border: `1px solid ${C.border}`,
            boxShadow: '0 8px 40px color-mix(in srgb, var(--qa-void) 10%, transparent)',
          }}
        >
          <div style={{ marginBottom: 32 }}>
            <h1 style={{ fontFamily: "var(--qa-font-display)", fontSize: 28, fontWeight: 700, color: C.navy, margin: 0, marginBottom: 8 }}>
              {isSignUp ? 'Create an Account' : 'Welcome Back'}
            </h1>
            <p style={{ color: C.textSub, fontSize: 14, margin: 0 }}>
              {isSignUp ? 'Sign up for a new QUANTUM-ARES workspace' : 'Sign in to your QUANTUM-ARES workspace'}
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {isSignUp && (
              <div>
                <label style={{ display: 'block', color: C.textMuted, fontSize: 13, marginBottom: 6, fontWeight: 500 }}>
                  Full Name
                </label>
                <input
                  type="text"
                  className="qa-input-light"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(''); }}
                  required
                  autoComplete="name"
                />
              </div>
            )}
            <div>
              <label style={{ display: 'block', color: C.textMuted, fontSize: 13, marginBottom: 6, fontWeight: 500 }}>
                Email Address
              </label>
              <input
                type="email"
                className="qa-input-light"
                placeholder="admin@bank.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label style={{ display: 'block', color: C.textMuted, fontSize: 13, marginBottom: 6, fontWeight: 500 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="qa-input-light"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  required
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: C.textSub, padding: 0,
                    display: 'flex', alignItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{
                color: 'var(--qa-danger)', fontSize: 13, padding: '10px 14px',
                background: 'color-mix(in srgb, var(--qa-danger) 6%, transparent)', borderRadius: 6, border: '1px solid color-mix(in srgb, var(--qa-danger) 20%, transparent)',
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="qa-btn-login"
              style={{
                width: '100%', padding: '12px',
                background: loading ? 'var(--qa-muted)' : 'var(--c-gradient-brand)',
                color: 'var(--qa-text)', border: 'none', borderRadius: 8,
                fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
                fontFamily: "var(--qa-font-display)", letterSpacing: '0.05em', transition: 'all 0.2s',
                boxShadow: loading ? 'none' : '0 4px 16px color-mix(in srgb, var(--qa-void) 25%, transparent)',
              }}
            >
              {loading ? (isSignUp ? 'Creating Account…' : 'Authenticating…') : (isSignUp ? 'Sign Up →' : 'Sign In →')}
            </button>
          </form>

          {!isSignUp && (
            <div style={{ marginTop: 20, textAlign: 'center' }}>
              <div style={{ color: C.textSub, fontSize: 12, marginBottom: 10 }}>or</div>
              <button
                type="button"
                data-testid="guest-login"
                disabled={loading}
                onClick={() => void handleGuest()}
                style={{
                  width: '100%', padding: '11px 12px',
                  background: loading ? 'transparent' : C.blueLight,
                  color: C.navy, border: `1px solid ${C.blue}`,
                  borderRadius: 8, fontSize: 14, fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontFamily: "var(--qa-font-body)", transition: 'all 0.2s',
                }}
              >
                Continue as guest
              </button>
              <p style={{ color: C.textSub, fontSize: 11, lineHeight: 1.5, margin: '9px 0 0' }}>
                Creates a disposable demo workspace. Do not upload sensitive data.
              </p>
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <button
              type="button"
              onClick={() => { setIsSignUp(!isSignUp); setError(''); setName(''); }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: C.navyMid, fontSize: 13, fontWeight: 600, padding: '8px 16px'
              }}
            >
              {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <Link
              to="/"
              style={{ color: C.textSub, fontSize: 13, textDecoration: 'none', transition: 'color 0.2s' }}
              onMouseEnter={(e) => (e.currentTarget.style.color = C.blue)}
              onMouseLeave={(e) => (e.currentTarget.style.color = C.textSub)}
            >
              Learn more about QUANTUM-ARES →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
