import { NavLink, useNavigate } from 'react-router';
import { Clock, FileText, Home, LayoutDashboard, LogOut, Settings, Upload } from 'lucide-react';
import { MonoLabel } from '../../../design';
import { useAuth } from '../../hooks/useAuth';
import logo from '../../../assets/logo.png';

const NAV_ITEMS = [
  { icon: Home, label: 'Home', detail: 'Product overview', to: '/', end: true },
  { icon: LayoutDashboard, label: 'Overview', detail: 'Posture', to: '/dashboard', end: true },
  { icon: Clock, label: 'History', detail: 'Evidence trail', to: '/dashboard/history' },
  { icon: Upload, label: 'Upload', detail: 'New validation', to: '/dashboard/upload' },
  { icon: FileText, label: 'Reports', detail: 'Signed evidence', to: '/dashboard/reports' },
  { icon: Settings, label: 'Settings', detail: 'Workspace', to: '/dashboard/settings' },
];

export function Sidebar({ mobileOpen = false, onNavigate }: { mobileOpen?: boolean; onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate('/login', { replace: true }); };
  const displayName = user?.fullName ?? user?.name ?? user?.email ?? 'User';
  const initials = displayName.split(' ').map((name: string) => name[0]).join('').toUpperCase().slice(0, 2);

  return (
    <aside className={`qa-sidebar${mobileOpen ? ' open' : ''}`}>
      <div className="qa-sidebar-brand"><div className="qa-sidebar-brand-line"><img src={logo} alt="QUANTUM Logo" width="26" height="26" /><div><strong translate="no">QUANTUM·ARES</strong><MonoLabel>security instrument</MonoLabel></div></div><span className="qa-sidebar-version">v1.0 checkpoint</span></div>
      <nav className="qa-sidebar-nav" aria-label="Workspace navigation">{NAV_ITEMS.map((item) => { const Icon = item.icon; return <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `qa-nav-item${isActive ? ' active' : ''}`} onClick={onNavigate}><span className="qa-nav-icon"><Icon size={17} aria-hidden="true" /></span><span><strong>{item.label}</strong><small>{item.detail}</small></span></NavLink>; })}</nav>
      <div className="qa-sidebar-user"><div className="qa-user-card"><span className="qa-user-avatar">{initials}</span><div><strong>{displayName}</strong><MonoLabel tone="copper">{user?.role ?? 'CISO'}</MonoLabel></div></div><button type="button" className="qa-logout-btn" onClick={handleLogout}><LogOut size={15} aria-hidden="true" />Logout</button></div>
    </aside>
  );
}
