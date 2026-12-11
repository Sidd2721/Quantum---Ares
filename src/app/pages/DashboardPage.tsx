import { useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';

export function DashboardPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--c-bg-alt)', fontFamily: "'Manrope', sans-serif" }}>
      <style>{`
        .grid-dots-dash {
          background-image: radial-gradient(circle, var(--c-border-accent) 1px, transparent 1px);
          background-size: 28px 28px;
        }
      `}</style>

      {/* Fixed sidebar */}
      <Sidebar mobileOpen={mobileNavOpen} onNavigate={() => setMobileNavOpen(false)} />
      {mobileNavOpen && <button aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="qa-nav-overlay" />}

      {/* Main content */}
      <div
        className="grid-dots-dash qa-dashboard-main"
        style={{ flex: 1, marginLeft: 240, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
      >
        <Header onMenuToggle={() => setMobileNavOpen((open) => !open)} />
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
