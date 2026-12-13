import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, ErrorState, MonoLabel, PageHeader, Panel } from '../../design';
import { authService } from '../../services/auth.service';
import { useAuth } from '../hooks/useAuth';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const remove = async () => { if (!window.confirm('Delete this account, scans, and signed report metadata? This cannot be undone.')) return; setBusy(true); setError(''); try { await authService.deleteAccount(); navigate('/login', { replace: true }); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Account deletion failed.'); } finally { setBusy(false); } };
  return <main className="qa-page qa-settings-page"><PageHeader eyebrow="Workspace / controls" title="Workspace settings" description={`Signed in as ${user?.email || 'workspace user'}.`} /><Panel eyebrow="Destructive action" title="Delete workspace" description="This permanently removes your organization’s scans, graphs, reports, and account record from the configured database." className="qa-settings-danger"><div className="qa-settings-warning"><ShieldAlert size={19} aria-hidden="true" /><MonoLabel tone="copper">This action cannot be undone</MonoLabel></div><Button type="button" variant="danger" loading={busy} onClick={() => void remove()}>Delete account and data</Button>{error && <ErrorState description={error} />}</Panel></main>;
}
