import { Bell, Sun, Moon, Menu } from 'lucide-react';
import { useLocation } from 'react-router';
import { useTheme } from '../../hooks/useTheme';
import { useBackendHealth } from '../../hooks/useBackendHealth';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/history': 'Validation History',
  '/dashboard/upload': 'New Validation',
  '/dashboard/reports': 'Generated Reports',
};

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
};

export function Header({ onMenuToggle }: { onMenuToggle?: () => void }) {
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] ?? 'Dashboard';
  const { theme, toggleTheme } = useTheme();
  const health = useBackendHealth();
  const healthColor = health.state === 'online' ? 'var(--c-success)' : health.state === 'checking' ? 'var(--c-warning)' : 'var(--c-danger)';
  const healthTooltip = import.meta.env.DEV
    ? `${health.message}\nAPI base: ${health.apiBaseUrl}\nLast error: ${health.lastErrorClass}${health.lastErrorMessage ? `\nDetails: ${health.lastErrorMessage}` : ''}`
    : health.message;

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 40,
      background: 'color-mix(in srgb, var(--c-bg-card) 88%, transparent)',
      borderBottom: `1px solid ${C.border}`,
      padding: '0 28px', height: 68,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      fontFamily: "'Manrope', sans-serif",
      boxShadow: '0 12px 32px var(--c-shadow)',
      backdropFilter: 'blur(18px)',
    }}>
      <h1 style={{
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: 20, fontWeight: 700,
        color: C.navy, margin: 0,
      }}>
        <button type="button" aria-label="Open navigation" className="qa-mobile-menu" onClick={onMenuToggle}><Menu size={20} /></button>
        {title}
      </h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div aria-label={healthTooltip} title={healthTooltip} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '5px 14px',
          background: 'var(--c-accent-light)',
          border: `1px solid ${C.border}`,
          borderRadius: 999,
          boxShadow: 'inset 0 0 0 1px var(--c-border)',
        }}>
          <div aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: healthColor, boxShadow: `0 0 6px ${healthColor}` }} />
          <span style={{ color: healthColor, fontSize: 12, fontWeight: 600 }}>{health.state === 'online' ? 'Backend online' : health.state}</span>
        </div>

        {/* Right nav */}
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <button
            aria-label="Toggle theme"
            onClick={toggleTheme}
            className="qa-header-control"
            style={{
              position: 'relative', width: 36, height: 36,
              borderRadius: '50%', background: 'transparent', border: `1px solid ${C.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              transition: 'background 0.2s', padding: 0,
              color: C.navy
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--c-bg-alt)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <button aria-label="Notifications" className="qa-header-control" style={{
            position: 'relative', width: 36, height: 36,
            borderRadius: '50%', background: 'transparent', border: `1px solid ${C.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            transition: 'background 0.2s', padding: 0
          }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--c-bg-alt)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
            <Bell size={18} color={C.navy} />
            <span style={{
              position: 'absolute', top: 8, right: 10,
              width: 6, height: 6, borderRadius: '50%',
              background: 'var(--c-danger)', boxShadow: '0 0 6px var(--c-danger)'
            }} />
          </button>
        </div>
      </div>
      <style>{`.qa-header-control { color: ${C.navy}; } .qa-header-control:hover { border-color: var(--c-border-accent) !important; color: var(--c-accent) !important; box-shadow: 0 8px 20px var(--c-glow); } .qa-mobile-menu { display: none; border: 0; background: transparent; color: ${C.navy}; padding: 8px; margin-right: 8px; } @media (max-width: 760px) { .qa-mobile-menu { display: inline-flex; align-items: center; } .qa-dashboard-main { margin-left: 0 !important; } }`}</style>
    </header>
  );
}
