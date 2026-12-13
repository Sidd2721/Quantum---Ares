import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Shield, Zap, Package, FileCheck, Upload, GitBranch, BarChart3, FileText } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { scanService } from '../../services/scan.service';
import { JudgeTour } from '../components/home/JudgeTour';
import { DemoTopology } from '../components/home/DemoTopology';
import { ProjectSyncPanel } from '../components/home/ProjectSyncPanel';
import { ArchitectureField } from '../components/home/ArchitectureField';
import { GlassFeatureCard } from '../components/home/GlassFeatureCard';
import { HomeGlassNav } from '../components/home/HomeGlassNav';
import { SignalCore3D } from '../components/home/SignalCore3D';
import { SignalFieldBackdrop } from '../components/home/SignalFieldBackdrop';

const FEATURES = [
  {
    icon: Shield,
    title: 'Zero-Trust Validation',
    desc: '20 deterministic rules mapped to trust boundaries. Every finding explains the evidence and fix.',
  },
  {
    icon: Zap,
    title: 'Quantum Risk (HNDL)',
    desc: 'Detects cryptography broken by 2030. Migrate before harvest-now-decrypt-later attacks hit.',
  },
  {
    icon: GitBranch,
    title: 'Attack Path Intelligence',
    desc: 'Trace exposed routes through your topology so teams can close the path that matters first.',
  },
  {
    icon: Package,
    title: 'Supply Chain Security',
    desc: 'SBOM generation + CVE scanning for every dependency in your stack.',
  },
  {
    icon: FileCheck,
    title: 'Compliance Mapping',
    desc: 'Translate findings into control evidence for audits, governance reviews, and release decisions.',
  },
  {
    icon: FileText,
    title: 'Signed Reports',
    desc: 'RSA-signed, hash-verifiable evidence for auditors and regulators; optional anchoring is explicit.',
  },
];

const STEPS = [
  { num: '01', icon: Upload, title: 'Upload', desc: 'Drop your infrastructure file (JSON, YAML, Terraform)' },
  { num: '02', icon: GitBranch, title: 'Graph', desc: 'We build a live topology graph of your entire system' },
  { num: '03', icon: BarChart3, title: 'Score', desc: '5 engines score your design. Zero-Trust, Quantum, Supply Chain, Compliance, Attack Path.' },
  { num: '04', icon: FileText, title: 'Report', desc: 'Get a signed, verifiable PDF report your CISO can show regulators.' },
];

const INDIA_STATS = [
  { value: '₹8,500 Cr', label: 'lost to infra-level breaches annually' },
  { value: '₹380 Cr', label: 'in DPDP fines issued in Q1 2026 alone' },
  { value: '1.5M+', label: 'attacks per year targeting Indian infrastructure' },
];

/* ── Colour palette mapping to CSS variables ── */
const C = {
  bg: 'var(--c-bg)',
  bgAlt: 'var(--c-bg-alt)',
  bgCard: 'var(--c-bg-card)',
  navy: 'var(--c-primary)',
  navyMid: 'var(--c-primary-mid)',
  navyLight: 'var(--c-primary-light)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  textMain: 'var(--c-text-main)',
  textMuted: 'var(--c-text-muted)',
  textSub: 'var(--c-text-sub)',
  border: 'var(--c-border)',
  borderNav: 'var(--c-border-nav)',
  accent: 'var(--c-accent)',      // links / highlights
  danger: 'var(--c-danger)',
};

export function HomePage() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, signup } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [demoBusy, setDemoBusy] = useState(false);
  const [backendState, setBackendState] = useState<'checking' | 'ready' | 'offline'>('checking');
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const alignHashTarget = () => {
      const targetId = window.location.hash.slice(1);
      if (!targetId) return;
      const target = document.getElementById(targetId);
      if (!target) return;
      window.requestAnimationFrame(() => target.scrollIntoView({ behavior: 'auto', block: 'start' }));
    };

    alignHashTarget();
    window.addEventListener('hashchange', alignHashTarget);
    return () => window.removeEventListener('hashchange', alignHashTarget);
  }, [backendState]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => { if (active && backendState === 'checking') setBackendState('offline'); }, 3_000);
    void scanService.health().then(() => { if (active) setBackendState('ready'); }).catch(() => { if (active) setBackendState('offline'); });
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  const handleCTA = () => {
    if (isAuthenticated) navigate('/dashboard');
    else navigate('/login');
  };

  const tryBankDemo = async () => {
    setDemoBusy(true);
    try {
      if (!isAuthenticated) {
        const suffix = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
        await signup(`demo-${suffix}@example.invalid`, `Demo-${suffix}-Qa9!`, 'Bank demo viewer');
      }
      navigate('/dashboard/upload?demo=bank');
    } catch {
      navigate('/login?demo=bank');
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="qa-home-shell" style={{ background: C.bg, color: C.textMain, fontFamily: "var(--qa-font-body)", minHeight: '100vh' }}>
      <style>{`
        .grid-dots-home {
          background-image: radial-gradient(circle, color-mix(in srgb, var(--qa-primary) 8%, transparent) 1px, transparent 1px);
          background-size: 28px 28px;
        }
        .qa-nav-link {
          color: var(--qa-hero-text);
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          transition: color 0.2s, transform 0.2s;
          cursor: pointer;
          background: none;
          border: none;
          padding: 0;
        }
        .qa-nav-link:hover { color: ${C.blue}; transform: translateY(-1px); }
        .qa-btn-navy {
          background: linear-gradient(135deg, ${C.navy} 0%, ${C.navyMid} 58%, ${C.blue} 140%);
          color: var(--qa-on-primary);
          border: 1px solid color-mix(in srgb, var(--qa-text) 8%, transparent);
          padding: 12px 28px;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 700;
          font-family: var(--qa-font-display);
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
          box-shadow: 0 12px 30px var(--c-glow);
          letter-spacing: 0.02em;
          position: relative;
          z-index: 2;
        }
        .qa-btn-navy:hover { background: linear-gradient(135deg, ${C.navyMid} 0%, ${C.blue} 100%); box-shadow: 0 16px 36px var(--c-shadow-hover); transform: translateY(-2px); }
        .qa-btn-navy:active { transform: scale(0.97); }
        .qa-btn-outline-navy {
          background: transparent;
          color: ${C.navy};
          border: 1px solid ${C.borderNav};
          padding: 12px 28px;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 600;
          font-family: var(--qa-font-body);
          cursor: pointer;
          transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
          position: relative;
          z-index: 2;
        }
        .qa-btn-outline-navy:hover { background: ${C.blueLight}; border-color: ${C.blue}; color: ${C.blue}; transform: translateY(-2px); box-shadow: 0 10px 24px var(--c-glow); }
        .qa-btn-outline-navy:active { transform: scale(0.97); }
        .feature-card {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background: ${C.bgCard};
          border: 1px solid ${C.border};
          border-top: 2px solid ${C.blue};
          border-radius: 16px;
          padding: 28px;
          transition: background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease;
          cursor: default;
          box-shadow: 0 12px 28px var(--c-shadow);
          backdrop-filter: blur(16px);
        }
        .feature-card::before {
          position: absolute;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          content: '';
          background: radial-gradient(260px circle at var(--glass-x, 50%) var(--glass-y, 20%), color-mix(in srgb, var(--qa-primary) 16%, transparent), transparent 70%);
          opacity: 0;
          transition: opacity 260ms ease;
        }
        .feature-card::after { position: absolute; top: 18px; right: 18px; width: 44px; height: 44px; border: 1px solid color-mix(in srgb, var(--qa-primary) 20%, transparent); border-radius: 50%; content: ''; opacity: .7; transform: translateZ(0); }
        .feature-card > * { position: relative; z-index: 1; }
        .feature-card:hover::before { opacity: 1; }
        .feature-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 22px 46px var(--c-shadow-hover);
          border-color: var(--c-border-accent);
        }
        .feature-card-icon {
          color: var(--qa-primary);
          background: var(--qa-primary-soft);
          box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--qa-primary) 18%, transparent), 0 10px 24px color-mix(in srgb, var(--qa-primary) 12%, transparent);
        }
        .feature-card-2 { border-top-color: var(--qa-secondary); }
        .feature-card-2 .feature-card-icon { color: var(--qa-secondary); background: var(--qa-secondary-soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--qa-secondary) 18%, transparent), 0 10px 24px color-mix(in srgb, var(--qa-secondary) 12%, transparent); }
        .feature-card-3 { border-top-color: var(--qa-ion); }
        .feature-card-3 .feature-card-icon { color: var(--qa-ion); background: var(--qa-ion-soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--qa-ion) 18%, transparent), 0 10px 24px color-mix(in srgb, var(--qa-ion) 12%, transparent); }
        .feature-card-4 { border-top-color: var(--qa-warning); }
        .feature-card-4 .feature-card-icon { color: var(--qa-warning); background: var(--qa-warning-soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--qa-warning) 18%, transparent), 0 10px 24px color-mix(in srgb, var(--qa-warning) 12%, transparent); }
        .feature-card-5 { border-top-color: var(--qa-success); }
        .feature-card-5 .feature-card-icon { color: var(--qa-success); background: var(--qa-success-soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--qa-success) 18%, transparent), 0 10px 24px color-mix(in srgb, var(--qa-success) 12%, transparent); }
        .feature-card-6 { border-top-color: var(--qa-danger); }
        .feature-card-6 .feature-card-icon { color: var(--qa-danger); background: var(--qa-danger-soft); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--qa-danger) 18%, transparent), 0 10px 24px color-mix(in srgb, var(--qa-danger) 12%, transparent); }
        .feature-card-index { position: absolute !important; right: 30px; top: 34px; color: color-mix(in srgb, var(--qa-text) 34%, transparent); font-family: var(--qa-font-mono); font-size: 10px; letter-spacing: .08em; }
        .stat-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 18px;
          border-radius: 24px;
          border: 1px solid ${C.border};
          background: color-mix(in srgb, ${C.blueLight} 78%, transparent);
          color: ${C.textMuted};
          font-size: 13px;
          font-weight: 500;
        }
        .qa-signal-metric-rail { display: flex; gap: 12px; flex-wrap: wrap; }
        .qa-signal-metric-rail .stat-pill span { color: var(--qa-primary); font-size: 16px; line-height: 1; }
        .pulsing-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--c-success);
          animation: pulse-green 2s ease-in-out infinite;
        }
        @keyframes pulse-green {
          0%, 100% { box-shadow: 0 0 0 0 var(--c-success-border); }
          50% { box-shadow: 0 0 0 6px transparent; }
        }
        @keyframes qa-fade-in {
          from { opacity: 1; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .qa-animate-in { animation: qa-fade-in 0.7s ease forwards; }

        /* ── Creative background animations ── */
        @keyframes orb-drift-1 {
          0%   { transform: translate(0px, 0px) scale(1); }
          33%  { transform: translate(60px, -40px) scale(1.08); }
          66%  { transform: translate(-30px, 60px) scale(0.95); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes orb-drift-2 {
          0%   { transform: translate(0px, 0px) scale(1); }
          33%  { transform: translate(-50px, 40px) scale(1.1); }
          66%  { transform: translate(40px, -60px) scale(0.92); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes orb-drift-3 {
          0%   { transform: translate(0px, 0px) scale(1); }
          50%  { transform: translate(30px, 50px) scale(1.05); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes float-ring {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.25; }
          50%       { transform: translateY(-20px) rotate(180deg); opacity: 0.5; }
        }
        @keyframes float-ring-slow {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.15; }
          50%       { transform: translateY(16px) rotate(-120deg); opacity: 0.35; }
        }
        @keyframes hero-particle-float {
          0%   { transform: translateY(0) translateX(0); opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 0.6; }
          100% { transform: translateY(-80vh) translateX(30px); opacity: 0; }
        }
        @keyframes aurora-shift {
          0%, 100% { background-position: 0% 50%; }
          50%       { background-position: 100% 50%; }
        }
        @keyframes grid-line-glow {
          0%, 100% { opacity: 0.04; }
          50%       { opacity: 0.12; }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        .hero-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
          will-change: transform;
        }
        .hero-ring {
          position: absolute;
          border-radius: 50%;
          border: 1.5px solid color-mix(in srgb, var(--qa-primary) 18%, transparent);
          pointer-events: none;
        }
        .hero-particle {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          animation: hero-particle-float linear infinite;
        }
        .hero-aurora {
          position: absolute;
          bottom: -2px;
          left: 0;
          right: 0;
          height: 220px;
          background: linear-gradient(90deg, color-mix(in srgb, var(--qa-primary) 8%, transparent), color-mix(in srgb, var(--qa-secondary) 7%, transparent), color-mix(in srgb, var(--qa-primary) 6%, transparent), color-mix(in srgb, var(--qa-ion) 9%, transparent), color-mix(in srgb, var(--qa-primary) 7%, transparent));
          background-size: 400% 400%;
          animation: aurora-shift 8s ease-in-out infinite;
          mask-image: linear-gradient(to top, color-mix(in srgb, var(--qa-void) 40%, transparent) 0%, transparent 100%);
          -webkit-mask-image: linear-gradient(to top, color-mix(in srgb, var(--qa-void) 40%, transparent) 0%, transparent 100%);
          pointer-events: none;
        }
        .qa-home-shell { overflow-x: hidden; }
        .qa-home-section { scroll-margin-top: 104px; }
        .qa-home-nav {
          position: fixed;
          top: 16px;
          left: 50%;
          z-index: 100;
          display: block;
          width: min(1400px, calc(100% - 32px));
          height: 64px;
          padding: 0 18px;
          border: 1px solid color-mix(in srgb, var(--qa-text) 16%, transparent);
          border-radius: 999px;
          background: color-mix(in srgb, var(--qa-void) 78%, transparent);
          box-shadow: 0 16px 44px color-mix(in srgb, var(--qa-void) 28%, transparent), inset 0 1px color-mix(in srgb, var(--qa-text) 14%, transparent);
          backdrop-filter: blur(22px) saturate(150%);
          transform: translateX(-50%);
          transition: background-color 300ms ease, border-color 300ms ease, box-shadow 300ms ease;
        }
        .qa-home-nav.is-scrolled { background: color-mix(in srgb, var(--qa-void) 92%, transparent); box-shadow: 0 18px 46px color-mix(in srgb, var(--qa-void) 36%, transparent), inset 0 1px color-mix(in srgb, var(--qa-text) 16%, transparent); }
        .qa-home-nav.is-light.is-scrolled { background: color-mix(in srgb, var(--qa-raised) 94%, transparent); box-shadow: 0 18px 46px color-mix(in srgb, var(--qa-text) 14%, transparent), inset 0 1px color-mix(in srgb, var(--qa-text) 22%, transparent); }
        .qa-home-nav-inner { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 20px; width: 100%; height: 100%; min-width: 0; }
        .qa-home-brand-link { display: inline-flex; align-items: center; gap: 9px; min-width: 0; justify-self: start; color: inherit; text-decoration: none; }
        .qa-home-brand-mark { flex: 0 0 auto; filter: drop-shadow(0 0 12px color-mix(in srgb, var(--qa-primary) 28%, transparent)); }
        .qa-home-brand { display: block; overflow: hidden; color: var(--qa-hero-text); font-family: var(--qa-font-display); font-size: 20px; font-weight: 800; letter-spacing: .1em; text-overflow: ellipsis; white-space: nowrap; }
        .qa-home-nav-links { display: flex; align-items: center; justify-content: center; gap: clamp(18px, 2.2vw, 32px); min-width: 0; }
        .qa-home-hero-content { flex: 1; max-width: 600px; min-width: 0; }
        .qa-home-hero-model { position: absolute; right: 5%; top: 100px; transform: translateY(0); z-index: 1; pointer-events: auto; }
        .qa-home-nav-actions { display: flex; align-items: center; justify-self: end; gap: 10px; min-width: 0; }
        .qa-home-theme-toggle, .qa-home-menu-toggle { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; flex: 0 0 auto; border: 1px solid transparent; border-radius: 50%; color: var(--qa-hero-text); background: transparent; cursor: pointer; transition: background-color 180ms ease, border-color 180ms ease, color 180ms ease, box-shadow 180ms ease; }
        .qa-home-theme-toggle:hover, .qa-home-menu-toggle:hover { border-color: color-mix(in srgb, var(--qa-primary) 38%, transparent); background: var(--qa-primary-soft); box-shadow: 0 0 0 4px color-mix(in srgb, var(--qa-primary) 10%, transparent); }
        .qa-home-dashboard-button { padding: 8px 20px; font-size: 14px; white-space: nowrap; }
        .qa-home-menu-toggle { display: none; }
        .qa-home-mobile-menu { display: none; }
        .qa-home-feature-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
        .qa-index-cards { display: flex; gap: 24px; align-items: center; }
        @media (max-width: 760px) {
          .qa-home-nav { width: calc(100% - 24px) !important; }
          .qa-home-brand { font-size: 16px !important; letter-spacing: 0.04em !important; }
          .qa-home-nav-links { display: none; }
          .qa-home-nav-actions { gap: 6px !important; }
          .qa-home-nav-actions .qa-btn-navy { padding: 8px 12px !important; font-size: 12px !important; }
          .qa-home-hero { min-height: auto !important; flex-direction: column !important; align-items: stretch !important; padding: 96px 20px 56px !important; gap: 20px !important; overflow: hidden !important; }
          .qa-home-hero-model { position: relative; right: auto; top: auto; transform: none; width: 100%; height: auto; order: 1; }
          .qa-home-hero-content { order: 0; max-width: none; }
          .qa-hero-heading { font-size: clamp(34px, 10.5vw, 52px) !important; letter-spacing: -0.035em !important; max-width: 100%; overflow-wrap: anywhere; }
          .qa-home-section { padding: 64px 20px !important; }
          .qa-home-section > div, .qa-home-section > div > div { min-width: 0 !important; width: 100%; }
          .qa-index-cards { min-width: 0 !important; flex-direction: column; align-items: stretch; }
          .qa-index-cards > div { min-width: 0 !important; }
          .qa-home-feature-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 900px) {
          .qa-home-hero { min-height: auto !important; flex-direction: column !important; align-items: stretch !important; padding: 112px 32px 56px !important; gap: 28px !important; overflow: hidden !important; }
          .qa-home-hero-model { position: relative; right: auto; top: auto; width: 100%; height: auto; order: 1; transform: none; }
          .qa-home-hero-content { order: 0; max-width: none; }
          .qa-home-nav-links { display: none; }
          .qa-home-nav-inner { grid-template-columns: minmax(0, 1fr) auto; }
          .qa-home-menu-toggle { display: inline-flex; }
          .qa-home-mobile-menu { display: none; position: absolute; top: calc(100% + 10px); right: 0; left: 0; padding: 10px; border: 1px solid color-mix(in srgb, var(--qa-text) 16%, transparent); border-radius: 18px; background: color-mix(in srgb, var(--qa-void) 94%, transparent); box-shadow: 0 18px 46px color-mix(in srgb, var(--qa-void) 36%, transparent); backdrop-filter: blur(22px) saturate(150%); }
          .qa-home-mobile-menu.is-open { display: grid; gap: 4px; }
          .qa-home-mobile-link { padding: 12px 14px; border-radius: 10px; color: var(--qa-hero-text); font-size: 14px; text-decoration: none; }
          .qa-home-mobile-link:hover { color: var(--qa-primary); background: var(--qa-primary-soft); }
        }
        @media (max-width: 1100px) and (min-width: 761px) {
          .qa-home-feature-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 1100px) and (min-width: 901px) {
          .qa-home-hero-content { max-width: 470px !important; }
          .qa-home-hero-model { width: min(440px, 38vw); }
        }
        @media (max-width: 1360px) and (min-width: 901px) {
          .qa-home-hero { min-height: max(100vh, 1160px) !important; }
          .qa-home-hero-content { max-width: 520px; }
          .qa-home-hero-model { top: 140px; right: 3%; width: min(500px, 39vw); }
          .qa-hero-heading { font-size: clamp(40px, 4.45vw, 60px) !important; }
        }
        @media (max-height: 820px) and (min-width: 761px) {
          .qa-home-hero-model { top: 140px; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .qa-home-nav, .qa-home-theme-toggle, .qa-home-menu-toggle { transition: none; }
        }
      `}</style>

      <HomeGlassNav
        theme={theme}
        scrolled={scrolled}
        isAuthenticated={isAuthenticated}
        menuOpen={menuOpen}
        onToggleTheme={toggleTheme}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        onNavigate={() => setMenuOpen(false)}
        onDashboard={handleCTA}
      />

      {/* HERO */}
      <section
        className="grid-dots-home qa-home-hero"
        style={{
          minHeight: 'max(100vh, 1040px)',
          display: 'flex',
          alignItems: 'center',
          padding: '100px 80px 60px',
          gap: 60,
          position: 'relative',
          overflow: 'visible',
          background: theme === 'dark'
            ? 'linear-gradient(160deg, var(--qa-void) 0%, var(--qa-base) 50%, var(--qa-panel) 100%)'
            : 'linear-gradient(160deg, var(--qa-text) 0%, var(--qa-panel) 50%, var(--qa-raised) 100%)',
        }}
      >
        <ArchitectureField />
        {/* ── LARGE DRIFTING ORBS ── */}
        <div className="hero-orb" style={{
          width: 700, height: 700,
          top: '-15%', right: '-5%',
          background: 'radial-gradient(circle at 40% 40%, color-mix(in srgb, var(--qa-primary) 13%, transparent), color-mix(in srgb, var(--qa-secondary) 7%, transparent) 50%, transparent 70%)',
          animation: 'orb-drift-1 18s ease-in-out infinite',
        }} />
        <div className="hero-orb" style={{
          width: 500, height: 500,
          bottom: '-10%', left: '-8%',
          background: 'radial-gradient(circle at 60% 60%, color-mix(in srgb, var(--qa-ion) 12%, transparent), color-mix(in srgb, var(--qa-primary) 6%, transparent) 50%, transparent 70%)',
          animation: 'orb-drift-2 22s ease-in-out infinite',
        }} />
        <div className="hero-orb" style={{
          width: 350, height: 350,
          top: '50%', left: '40%',
          background: 'radial-gradient(circle, color-mix(in srgb, var(--qa-secondary) 8%, transparent), transparent 70%)',
          animation: 'orb-drift-3 28s ease-in-out infinite',
        }} />

        {/* ── ANIMATED GEOMETRIC RINGS ── */}
        <div className="hero-ring" style={{
          width: 480, height: 480,
          top: '50%', right: '5%',
          marginTop: -240,
          animation: 'float-ring 12s ease-in-out infinite',
        }} />
        <div className="hero-ring" style={{
          width: 320, height: 320,
          top: '50%', right: '12%',
          marginTop: -160,
          border: '1px solid color-mix(in srgb, var(--qa-secondary) 12%, transparent)',
          animation: 'float-ring-slow 16s ease-in-out infinite',
        }} />
        <div className="hero-ring" style={{
          width: 160, height: 160,
          top: '15%', left: '20%',
          border: '1.5px solid color-mix(in srgb, var(--qa-primary) 10%, transparent)',
          animation: 'float-ring 20s ease-in-out infinite reverse',
        }} />
        <div className="hero-ring" style={{
          width: 90, height: 90,
          bottom: '20%', left: '35%',
          border: '1px solid color-mix(in srgb, var(--qa-ion) 15%, transparent)',
          animation: 'float-ring-slow 14s ease-in-out infinite 2s',
        }} />

        {/* ── SPINNING LARGE RING (background accent) ── */}
        <div style={{
          position: 'absolute',
          width: 800, height: 800,
          top: '50%', right: '-20%',
          marginTop: -400,
          borderRadius: '50%',
          border: '1px solid color-mix(in srgb, var(--qa-primary) 5%, transparent)',
          animation: 'spin-slow 60s linear infinite',
          pointerEvents: 'none',
        }}>
          {/* Ring notch dot */}
          <div style={{
            position: 'absolute', top: 8, left: '50%',
            width: 8, height: 8, borderRadius: '50%',
            background: 'color-mix(in srgb, var(--qa-primary) 30%, transparent)',
            transform: 'translateX(-50%)',
          }} />
        </div>

        {/* ── ANIMATED SVG GRID LINES ── */}
        <svg style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%',
          opacity: 1, pointerEvents: 'none',
        }} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="gridGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--qa-primary)" stopOpacity="0.06" />
              <stop offset="100%" stopColor="var(--qa-secondary)" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <g stroke="url(#gridGrad)" strokeWidth="1" fill="none" style={{ animation: 'grid-line-glow 4s ease-in-out infinite' }}>
            {/* Horizontal lines */}
            {[150, 300, 450, 600, 750].map(y => (
              <line key={`h${y}`} x1="0" y1={y} x2="1440" y2={y} />
            ))}
            {/* Vertical lines */}
            {[240, 480, 720, 960, 1200].map(x => (
              <line key={`v${x}`} x1={x} y1="0" x2={x} y2="900" />
            ))}
            {/* Diagonal accent lines */}
            <line x1="0" y1="900" x2="600" y2="0" strokeOpacity="0.04" />
            <line x1="840" y1="900" x2="1440" y2="0" strokeOpacity="0.04" />
          </g>
          {/* Glowing intersection dots */}
          {[[240, 150], [480, 300], [720, 450], [960, 150], [1200, 300], [480, 600], [960, 600]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="2.5"
              fill="color-mix(in srgb, var(--qa-primary) 18%, transparent)"
              style={{ animation: `grid-line-glow ${3 + i * 0.4}s ease-in-out infinite ${i * 0.3}s` }}
            />
          ))}
        </svg>

        {/* ── FLOATING PARTICLES ── */}
        {[
          { left: '8%', delay: 0, dur: 12, size: 4, color: 'color-mix(in srgb, var(--qa-primary) 40%, transparent)' },
          { left: '15%', delay: 2, dur: 15, size: 3, color: 'color-mix(in srgb, var(--qa-secondary) 35%, transparent)' },
          { left: '25%', delay: 4, dur: 10, size: 5, color: 'color-mix(in srgb, var(--qa-ion) 50%, transparent)' },
          { left: '55%', delay: 1, dur: 14, size: 3, color: 'color-mix(in srgb, var(--qa-primary) 30%, transparent)' },
          { left: '70%', delay: 6, dur: 11, size: 4, color: 'color-mix(in srgb, var(--qa-secondary) 40%, transparent)' },
          { left: '80%', delay: 3, dur: 16, size: 3, color: 'color-mix(in srgb, var(--qa-ion) 45%, transparent)' },
          { left: '90%', delay: 7, dur: 13, size: 5, color: 'color-mix(in srgb, var(--qa-primary) 35%, transparent)' },
        ].map((p, i) => (
          <div key={i} className="hero-particle" style={{
            width: p.size, height: p.size,
            left: p.left, bottom: '10%',
            background: p.color,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
          }} />
        ))}

        {/* ── AURORA WAVE ── */}
        <div className="hero-aurora" />

        {/* ── 3D HERO MODEL (RIGHT) ── */}
        <div className="qa-home-hero-model">
          <DemoTopology />
          <ProjectSyncPanel backendState={backendState} demoBusy={demoBusy} />
        </div>

        {/* LEFT */}
        <div className="qa-home-hero-content qa-animate-in">
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 24,
            padding: '6px 14px', borderRadius: 20, background: 'color-mix(in srgb, var(--qa-success) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--qa-success) 35%, transparent)'
          }}>
            <div className="pulsing-dot" />
            <span style={{ color: 'var(--qa-success)', fontSize: 13, fontWeight: 600 }}>v7.45 Ship-Ready</span>
          </div>

          <h1 className="qa-hero-heading" style={{ fontFamily: "var(--qa-font-display)", fontSize: 'clamp(42px,5vw,68px)', fontWeight: 800, lineHeight: 1.1, margin: 0, marginBottom: 8, color: C.navy }}>
            Architecture is the
          </h1>
          <h1 className="qa-hero-heading" style={{ fontFamily: "var(--qa-font-display)", fontSize: 'clamp(42px,5vw,68px)', fontWeight: 800, lineHeight: 1.1, margin: 0, marginBottom: 28, color: C.navy }}>
            new{' '}
            <span style={{ color: C.blue, textShadow: '0 0 30px color-mix(in srgb, var(--qa-primary) 25%, transparent)' }}>perimeter.</span>
          </h1>

          <p style={{ fontSize: 18, color: C.textMuted, lineHeight: 1.7, maxWidth: 520, marginBottom: 36 }}>
            Validate your infrastructure design before attackers exploit it. QUANTUM-ARES gives your CISO a Security Index — like CIBIL for your tech stack.
          </p>

          <div style={{ display: 'flex', gap: 16, marginBottom: 40, flexWrap: 'wrap' }}>
            <button className="qa-btn-navy" onClick={() => void tryBankDemo()} disabled={demoBusy}>{demoBusy ? 'Preparing demo…' : 'Try the Bank demo →'}</button>
            <button className="qa-btn-outline-navy" onClick={() => setTourOpen(true)}>Take the 90-second tour</button>
          </div>

          <div className="qa-signal-metric-rail" aria-label="Platform capability highlights">
            {['20 Zero-Trust Rules', '5 Validation Engines', 'RSA-Signed Reports'].map((s) => (
              <div key={s} className="stat-pill"><span aria-hidden="true">●</span>{s}</div>
            ))}
          </div>
        </div>
      </section>

      <JudgeTour open={tourOpen} onClose={() => setTourOpen(false)} />

      {backendState === 'offline' && <section aria-label="Offline sample" style={{ padding: '16px 80px', background: C.bgAlt, borderTop: `1px solid ${C.border}` }}><div style={{ maxWidth: 900, margin: '0 auto', padding: 16, borderRadius: 10, border: `1px solid ${C.border}`, background: C.bgCard, color: C.textSub }}><strong style={{ color: C.navy }}>Offline sample</strong> — the live backend did not answer within 3 seconds. This illustrative 0–100 flow is not a user scan; retry the Bank demo when the backend is ready.</div></section>}

      {/* SECTION 2 — CIBIL ANALOGY */}
      <section id="security-index" className="grid-dots-home qa-home-section" style={{ padding: '100px 80px', background: C.bgAlt }}>
        <div style={{ display: 'flex', gap: 80, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 300 }}>
            <div style={{ color: C.blue, fontSize: 12, fontWeight: 700, letterSpacing: '0.15em', marginBottom: 12 }}>
              THE SECURITY INDEX
            </div>
            <h2 style={{ fontFamily: "var(--qa-font-display)", fontSize: 'clamp(28px,3vw,42px)', fontWeight: 800, color: C.navy, margin: 0, marginBottom: 20, lineHeight: 1.2 }}>
              Your infrastructure gets a score. Just like your credit.
            </h2>
            <p style={{ color: C.textMuted, fontSize: 16, lineHeight: 1.8 }}>
              Just as CIBIL turns your financial history into one trusted number, QUANTUM-ARES turns your infrastructure design into a Security Index (0–100) that every CISO, auditor, and regulator can understand and verify.
            </p>
          </div>

          <div className="qa-index-cards" style={{ flex: 1, minWidth: 300, display: 'flex', gap: 24, alignItems: 'center', justifyContent: 'center' }}>
            {/* CIBIL Card */}
            <div style={{ background: C.bgCard, borderRadius: 12, padding: 24, border: `1px solid ${C.border}`, textAlign: 'center', flex: 1, boxShadow: '0 4px 16px color-mix(in srgb, var(--qa-void) 8%, transparent)' }}>
              <div style={{ color: C.textSub, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', marginBottom: 12 }}>CIBIL SCORE</div>
              <div style={{ fontSize: 48, fontFamily: "var(--qa-font-display)", fontWeight: 800, color: 'var(--qa-success)', lineHeight: 1 }}>742</div>
              <div style={{ color: C.textSub, fontSize: 12 }}>/900</div>
              <div style={{ marginTop: 12, padding: '6px 12px', background: 'color-mix(in srgb, var(--qa-success) 10%, transparent)', borderRadius: 20, color: 'var(--qa-success)', fontSize: 12, fontWeight: 600 }}>
                Financial Trustworthiness
              </div>
            </div>

            <div style={{ color: C.navy, fontSize: 24, fontWeight: 800 }}>→</div>

            {/* QA Index Card */}
            <div style={{ background: C.bgCard, borderRadius: 12, padding: 24, border: `1px solid ${C.border}`, textAlign: 'center', flex: 1, boxShadow: '0 4px 16px color-mix(in srgb, var(--qa-void) 8%, transparent)' }}>
              <div style={{ color: C.textSub, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', marginBottom: 12 }}>QUANTUM-ARES INDEX</div>
              <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 12px' }}>
                <svg viewBox="0 0 80 80" style={{ transform: 'rotate(-90deg)', position: 'absolute', inset: 0 }}>
                  <circle cx="40" cy="40" r="32" fill="none" stroke="color-mix(in srgb, var(--qa-primary) 15%, transparent)" strokeWidth="8" />
                  <circle cx="40" cy="40" r="32" fill="none" stroke={C.blue} strokeWidth="8" strokeDasharray={`${(84 / 100) * 201} 201`} strokeLinecap="round" />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "var(--qa-font-display)", fontSize: 22, fontWeight: 800, color: C.blue }}>
                  84
                </div>
              </div>
              <div style={{ color: C.textSub, fontSize: 12 }}>/100</div>
              <div style={{ marginTop: 8, padding: '6px 12px', background: C.blueLight, borderRadius: 20, color: C.blue, fontSize: 12, fontWeight: 600 }}>
                Infrastructure Security
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — FEATURES */}
      <section id="features" className="grid-dots-home qa-home-section qa-feature-section" style={{ padding: '100px 80px', background: C.bg }}>
        <SignalFieldBackdrop />
        <div className="qa-feature-intro">
          <div>
            <span className="qa-feature-intro-kicker">DIMENSIONAL ASSURANCE / LIVE CORE</span>
            <h2>Six Signals of Infrastructure Assurance</h2>
            <p>Five engines and one evidence chain converge into a single readable control surface.</p>
          </div>
          <SignalCore3D />
        </div>
        <div className="qa-home-feature-grid">
          {FEATURES.map((f, index) => <GlassFeatureCard key={f.title} index={index + 1} icon={f.icon} title={f.title} description={f.desc} />)}
        </div>
      </section>

      {/* SECTION 4 — HOW IT WORKS */}
      <section id="how-it-works" className="qa-home-section" style={{ padding: '100px 80px', background: C.bgAlt }}>
        <div style={{ textAlign: 'center', marginBottom: 60 }}>
          <h2 style={{ fontFamily: "var(--qa-font-display)", fontSize: 'clamp(28px,3vw,42px)', fontWeight: 800, color: C.navy, margin: 0 }}>
            How It Works
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 0, position: 'relative' }}>
          {STEPS.map((step, i) => (
            <div key={step.num} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '0 24px', position: 'relative' }}>
              {i < STEPS.length - 1 && (
                <div style={{
                  position: 'absolute', top: 28, left: '60%', right: '-40%', height: 2,
                  borderTop: `2px dashed color-mix(in srgb, var(--qa-primary) 30%, transparent)`, zIndex: 0,
                }} />
              )}
              <div style={{
                width: 56, height: 56, borderRadius: '50%', border: `2px solid ${C.blue}`,
                background: C.bgCard, display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 16, position: 'relative', zIndex: 1,
                fontFamily: "var(--qa-font-display)", fontSize: 18, fontWeight: 800, color: C.blue,
                boxShadow: '0 4px 12px color-mix(in srgb, var(--qa-primary) 15%, transparent)',
              }}>
                {step.num}
              </div>
              <div style={{ width: 36, height: 36, background: C.blueLight, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <step.icon size={18} color={C.blue} />
              </div>
              <h3 style={{ fontFamily: "var(--qa-font-display)", color: C.navy, fontWeight: 700, fontSize: 18, margin: 0, marginBottom: 8 }}>{step.title}</h3>
              <p style={{ color: C.textMuted, fontSize: 13, lineHeight: 1.7, margin: 0 }}>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5 — INDIA IMPACT */}
      <section id="why-india" className="qa-home-section" style={{ padding: '80px', background: C.bgAlt, borderTop: `1px solid ${C.border}` }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ color: C.blue, fontSize: 12, fontWeight: 700, letterSpacing: '0.15em', marginBottom: 40 }}>
            THE INDIA IMPACT
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 32, marginBottom: 48 }}>
            {INDIA_STATS.map((s) => (
              <div key={s.value} style={{ padding: '28px', background: C.bgCard, borderRadius: 12, border: `1px solid ${C.border}`, boxShadow: '0 4px 16px color-mix(in srgb, var(--qa-void) 6%, transparent)' }}>
                <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 36, fontWeight: 800, color: 'var(--qa-danger)', marginBottom: 8 }}>{s.value}</div>
                <div style={{ color: C.textSub, fontSize: 14 }}>{s.label}</div>
              </div>
            ))}
          </div>
          <p style={{ color: C.navy, fontSize: 20, fontWeight: 700, marginBottom: 28 }}>
            Don't be the next breach.
          </p>
          <button className="qa-btn-navy" onClick={handleCTA}>
            Validate now →
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: C.bgAlt, padding: '60px 80px 30px', borderTop: `1px solid ${C.border}` }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 40, marginBottom: 40 }}>
          <div>
            <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 20, fontWeight: 800, color: C.navy, letterSpacing: '0.1em', marginBottom: 12 }}>
              QUANTUM·ARES
            </div>
            <p style={{ color: C.textMuted, fontSize: 13, lineHeight: 1.7 }}>Architecture is the new perimeter.</p>
          </div>
          <div>
            <div style={{ color: C.navy, fontWeight: 600, fontSize: 14, marginBottom: 16 }}>Links</div>
            {['GitHub', 'Docs', 'Contact'].map((l) => (
              <div key={l} style={{ marginBottom: 8 }}>
                <a href="#" style={{ color: C.textMuted, fontSize: 13, textDecoration: 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.blue)}
                  onMouseLeave={e => (e.currentTarget.style.color = C.textMuted)}>{l}</a>
              </div>
            ))}
          </div>
          <div>
            <div style={{ color: C.navy, fontWeight: 600, fontSize: 14, marginBottom: 16 }}>Legal</div>
            {['Privacy Policy', 'Terms of Service'].map((l) => (
              <div key={l} style={{ marginBottom: 8 }}>
                <a href="#" style={{ color: C.textMuted, fontSize: 13, textDecoration: 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.blue)}
                  onMouseLeave={e => (e.currentTarget.style.color = C.textMuted)}>{l}</a>
              </div>
            ))}
          </div>
        </div>
        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 24, color: C.textSub, fontSize: 12, textAlign: 'center' }}>
          © 2026 QUANTUM-ARES. v1.0 release candidate. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
