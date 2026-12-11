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
  return <main style={{ padding: 32, maxWidth: 760, fontFamily: "'DM Sans', sans-serif" }}><h1 style={{ color: 'var(--c-primary)' }}>Workspace settings</h1><p style={{ color: 'var(--c-text-sub)' }}>Signed in as {user?.email || 'workspace user'}.</p><section style={{ padding: 20, border: '1px solid var(--c-border)', borderRadius: 12, background: 'var(--c-bg-card)' }}><h2 style={{ color: 'var(--c-primary)', fontSize: 18 }}>Delete workspace</h2><p style={{ color: 'var(--c-text-sub)', lineHeight: 1.6 }}>This permanently removes your organization’s scans, graphs, reports, and account record from the configured database.</p><button type="button" onClick={() => void remove()} disabled={busy} style={{ padding: '10px 14px', borderRadius: 8, border: 0, background: '#b91c1c', color: '#fff' }}>{busy ? 'Deleting…' : 'Delete account and data'}</button>{error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}</section></main>;
}
