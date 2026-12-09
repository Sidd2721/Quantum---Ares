import { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { useGraphContext } from '../../hooks/useGraphContext';

type Fix = { fix_id: string; title: string; description: string; target_rule_id?: string };

export function AutoFixPanel() {
  const { sessionId } = useGraphContext();
  const [fixes, setFixes] = useState<Fix[]>([]);
  const [selected, setSelected] = useState('');
  const [delta, setDelta] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/autofix').then((response) => setFixes(response.data.fixes || [])).catch(() => setError('AutoFix options are unavailable.'));
  }, []);

  const simulate = async () => {
    if (!sessionId || !selected) return;
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/autofix', { session_id: sessionId, fix_ids: [selected] });
      setDelta(response.data.delta);
    } catch {
      setError('The selected fix could not be simulated.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-label="AutoFix simulation" style={{ padding: 24, background: 'var(--c-bg-card)', border: '1px solid var(--c-border)', borderRadius: 12 }}>
      <h2 style={{ marginTop: 0, color: 'var(--c-primary)' }}>AutoFix what-if</h2>
      <p style={{ color: 'var(--c-text-sub)' }}>Project a remediation without mutating the stored session.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <select aria-label="Select an AutoFix" value={selected} onChange={(event) => setSelected(event.target.value)} style={{ minWidth: 280, padding: 10 }}>
          <option value="">Choose a remediation</option>
          {fixes.map((fix) => <option key={fix.fix_id} value={fix.fix_id}>{fix.fix_id} — {fix.description}</option>)}
        </select>
        <button type="button" onClick={simulate} disabled={!selected || loading} style={{ padding: '10px 18px', background: 'var(--c-primary)', color: '#fff', border: 0, borderRadius: 8, cursor: 'pointer' }}>
          {loading ? 'Simulating…' : 'Simulate fix'}
        </button>
      </div>
      {delta !== null && <p data-testid="autofix-delta" style={{ color: delta >= 0 ? '#15803d' : '#b91c1c', fontWeight: 700 }}>Projected Security Index change: {delta > 0 ? '+' : ''}{delta}</p>}
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
    </section>
  );
}
