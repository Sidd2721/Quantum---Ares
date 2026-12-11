import { useEffect, useState } from 'react';
import { useGraphContext } from '../../hooks/useGraphContext';
import { normalizeApiError } from '../../../services/api';
import { scanService } from '../../../services/scan.service';
import { scoreBand, securityIndex } from '../../data/scoring';

type Fix = { id?: string; fix_id?: string; title?: string; description: string; rule_id?: string; target_rule_id?: string };

export function AutoFixPanel() {
  const { sessionId } = useGraphContext();
  const [fixes, setFixes] = useState<Fix[]>([]);
  const [selected, setSelected] = useState('');
  const [delta, setDelta] = useState<number | null>(null);
  const [projectedScore, setProjectedScore] = useState<number | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    scanService.fixes()
      .then((response) => setFixes(response.patches as Fix[]))
      .catch((error) => setError(normalizeApiError(error).message));
  }, [sessionId]);

  const simulate = async () => {
    if (!sessionId || !selected) return;
    setLoading(true);
    setError('');
    try {
      const response = await scanService.autoFix(sessionId, [selected]);
      const deltaValue = typeof response.delta === 'number' ? response.delta : response.delta?.security_index ?? response.delta?.score ?? 0;
      setDelta(typeof deltaValue === 'number' ? deltaValue : 0);
      const updated = response.updated_scores as Record<string, number> | undefined;
      if (updated) setProjectedScore(securityIndex({ zeroTrust: updated.zt_score || 0, quantumVuln: updated.qvi || 0, attackPath: updated.attack_path_score || 0, supplyChain: updated.supply_chain_score || 0, compliance: updated.compliance_score || 0 }));
      setRemaining(typeof response.remaining_violations === 'number' ? response.remaining_violations : null);
    } catch (error) {
      setError(normalizeApiError(error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-label="AutoFix simulation" style={{ padding: 24, background: 'var(--c-bg-card)', border: '1px solid var(--c-border)', borderRadius: 12 }}>
      <h2 style={{ marginTop: 0, color: 'var(--c-primary)' }}>AutoFix what-if</h2>
      <p style={{ color: 'var(--c-text-sub)' }}>Project a remediation without mutating the stored session.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <select aria-label="Select an AutoFix" value={selected} onChange={(event) => { setSelected(event.target.value); setDelta(null); setProjectedScore(null); setRemaining(null); }} style={{ minWidth: 280, padding: 10 }}>
          <option value="">Choose a remediation</option>
          {fixes.map((fix) => { const id = fix.id || fix.fix_id || ''; return <option key={id} value={id}>{id} — {fix.title || fix.description}</option>; })}
        </select>
        <button type="button" onClick={simulate} disabled={!selected || loading} style={{ padding: '10px 18px', background: 'var(--c-primary)', color: '#fff', border: 0, borderRadius: 8, cursor: 'pointer' }}>
          {loading ? 'Simulating…' : 'Simulate fix'}
        </button>
      </div>
      {selected && <p style={{ color: 'var(--c-text-sub)', fontSize: 13 }}>Impact preview: this patch targets <strong>{fixes.find((fix) => (fix.id || fix.fix_id) === selected)?.target_rule_id || 'the selected rule'}</strong>. The stored scan is unchanged until an explicit apply action exists.</p>}
      {delta !== null && <div data-testid="autofix-delta" style={{ padding: 14, borderRadius: 10, background: delta >= 0 ? 'rgba(22,163,74,0.08)' : 'rgba(185,28,28,0.08)', color: delta >= 0 ? '#15803d' : '#b91c1c' }}><strong>Projected Security Index change: {delta > 0 ? '+' : ''}{delta}</strong>{projectedScore !== null && <div style={{ marginTop: 6 }}>Projected band: <strong>{scoreBand(projectedScore).name}</strong> ({Math.round(projectedScore)}/100)</div>}{remaining !== null && <div style={{ marginTop: 4, fontSize: 12 }}>Remaining findings after projection: {remaining}</div>}</div>}
      {delta !== null && <button type="button" onClick={() => { setDelta(null); setProjectedScore(null); setRemaining(null); }} style={{ marginTop: 10, padding: '8px 12px' }}>Reset projection</button>}
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
    </section>
  );
}
