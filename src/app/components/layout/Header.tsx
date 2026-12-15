import { Bell, Home, Menu, Moon, Sun } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { IconButton, MonoLabel } from '../../../design';
import { useTheme } from '../../hooks/useTheme';
import { useBackendHealth } from '../../hooks/useBackendHealth';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/history': 'Validation History',
  '/dashboard/upload': 'New Validation',
  '/dashboard/reports': 'Generated Reports',
  '/dashboard/settings': 'Workspace Settings',
};

export function Header({ onMenuToggle }: { onMenuToggle?: () => void }) {
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] ?? 'Dashboard';
  const { theme, toggleTheme } = useTheme();
  const health = useBackendHealth();
  const healthColor = health.state === 'online' ? 'var(--qa-success)' : health.state === 'checking' ? 'var(--qa-warning)' : 'var(--qa-danger)';
  const healthTooltip = import.meta.env.DEV ? `${health.message}\nAPI base: ${health.apiBaseUrl}\nLast error: ${health.lastErrorClass}${health.lastErrorMessage ? `\nDetails: ${health.lastErrorMessage}` : ''}` : health.message;

  return (
    <header className="qa-app-header">
      <div className="qa-app-header-inner">
        <div className="qa-app-header-title">
          <button type="button" aria-label="Open navigation" className="qa-mobile-menu" onClick={onMenuToggle}>
            <Menu size={20} aria-hidden="true" />
          </button>
          <Link to="/dashboard" className="qa-header-home-control" aria-label="Back to dashboard" title="Back to dashboard">
            <Home size={17} aria-hidden="true" />
          </Link>
          <div>
            <MonoLabel tone="primary">QUANTUM·ARES / workspace</MonoLabel>
            <h1>{title}</h1>
          </div>
        </div>
        <div className="qa-app-header-actions">
          <div className="qa-health-status" role="status" aria-live="polite" aria-label={healthTooltip} title={healthTooltip}>
            <span className="qa-health-dot" aria-hidden="true" style={{ background: healthColor, boxShadow: `0 0 12px ${healthColor}` }} />
            <span style={{ color: healthColor }}>{health.state === 'online' ? 'Backend online' : health.state}</span>
          </div>
          <IconButton type="button" label="Toggle theme" className="qa-header-control" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </IconButton>
          <IconButton type="button" label="Notifications" className="qa-header-control qa-notification-control">
            <Bell size={17} aria-hidden="true" />
            <span className="qa-notification-dot" aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </header>
  );
}
