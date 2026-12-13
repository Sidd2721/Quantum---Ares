import { Link } from 'react-router';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

const NAV_LINKS = ['Home', 'Features', 'How It Works', 'Why India'];

type HomeGlassNavProps = {
  theme: 'dark' | 'light';
  scrolled: boolean;
  isAuthenticated: boolean;
  menuOpen: boolean;
  onToggleTheme: () => void;
  onToggleMenu: () => void;
  onNavigate: () => void;
  onDashboard: () => void;
};

function anchorFor(label: string) {
  if (label === 'Home') return '/';
  return `#${label.toLowerCase().replace(/ /g, '-')}`;
}

/** Liquid Dimensional Nav-inspired glass rail with a bounded desktop grid and mobile sheet. */
export function HomeGlassNav({
  theme,
  scrolled,
  isAuthenticated,
  menuOpen,
  onToggleTheme,
  onToggleMenu,
  onNavigate,
  onDashboard,
}: HomeGlassNavProps) {
  return (
    <nav
      className={`qa-home-nav${scrolled ? ' is-scrolled' : ''}${theme === 'light' ? ' is-light' : ''}`}
      aria-label="Primary navigation"
    >
      <div className="qa-home-nav-inner">
        <Link to="/" className="qa-home-brand-link" onClick={onNavigate}>
          <BrandMark size={30} className="qa-home-brand-mark" />
          <span className="qa-home-brand" translate="no">QUANTUM·ARES</span>
        </Link>

        <div className="qa-home-nav-links">
          {NAV_LINKS.map((link) => (
            <a key={link} href={anchorFor(link)} className="qa-nav-link" onClick={onNavigate}>{link}</a>
          ))}
        </div>

        <div className="qa-home-nav-actions">
          <button
            className="qa-home-theme-toggle"
            type="button"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
          <button type="button" className="qa-btn-navy qa-home-dashboard-button" onClick={onDashboard}>
            {isAuthenticated ? 'Dashboard' : 'Sign In'}
          </button>
          <button
            type="button"
            className="qa-home-menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="qa-home-mobile-menu"
            onClick={onToggleMenu}
          >
            {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="qa-home-mobile-menu" className={`qa-home-mobile-menu${menuOpen ? ' is-open' : ''}`}>
        {NAV_LINKS.map((link) => (
          <a key={link} href={anchorFor(link)} className="qa-home-mobile-link" onClick={onNavigate}>{link}</a>
        ))}
      </div>
    </nav>
  );
}
