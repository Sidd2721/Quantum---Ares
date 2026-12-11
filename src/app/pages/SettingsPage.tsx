import { useState } from 'react';
import { useNavigate } from 'react-router';
import { authService } from '../../services/auth.service';
import { useAuth } from '../hooks/useAuth';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const remove = async () => {
    if (!window.confirm('Delete this account, scans, and signed report metadata? This cannot be undone.')) return;
    setBusy(true); setError('');
    try { await authService.deleteAccount(); navigate('/login', { replace: true }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Account deletion failed.'); }
    finally { setBusy(false); }
  };
  return <main className="qa-page qa-liquid-page"><p className="qa-page-kicker">Workspace controls</p><h1 className="qa-page-title">Workspace settings</h1><p className="qa-page-subtitle">Signed in as {user?.email || 'workspace user'}.</p><section className="qa-panel" style={{ padding: 24, marginTop: 28 }}><h2 className="qa-panel-title">Delete workspace</h2><p style={{ color: 'var(--c-text-sub)', lineHeight: 1.6 }}>This permanently removes your organization’s scans, graphs, reports, and account record from the configured database.</p><button className="qa-danger-action" type="button" onClick={() => void remove()} disabled={busy}>{busy ? 'Deleting…' : 'Delete account and data'}</button>{error && <p role="alert" style={{ color: 'var(--c-danger)' }}>{error}</p>}</section></main>;
}
