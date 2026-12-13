import { useState } from 'react';
import { Search, Eye, FileText, ArrowLeft, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useSessions } from '../../hooks/useSessions';
import { useGraphContext } from '../../hooks/useGraphContext';
import { ValidationResults } from '../results/ValidationResults';

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
  textMuted: 'var(--c-text-muted)',
};

function getScoreColor(score: number) {
  if (score >= 80) return 'var(--c-success)';
  if (score >= 60) return 'var(--c-warning)';
  if (score >= 40) return 'var(--qa-warning)';
  return 'var(--c-danger)';
}

const SEVERITY_FILTER_OPTIONS = ['All Severities', 'Critical', 'High', 'Medium', 'Low'];

export function HistoryTab() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('All Severities');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const { sessions, isLoading, error, fetchSessions } = useSessions();
  const { loadSession } = useGraphContext();

  const filtered = sessions.filter((s: any) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleViewResults = async (sessionId: string) => {
    await loadSession(sessionId);
    setSelectedSessionId(sessionId);
  };

  const handleDelete = async (sessionId: string) => {
    if (!window.confirm('Delete this scan and its derived report evidence? This cannot be undone.')) return;
    try { await (await import('../../../services/scan.service')).scanService.delete(sessionId); await fetchSessions(search); }
    catch { /* the hook's next refresh keeps the row visible if deletion fails */ }
  };

  if (selectedSessionId) {
    const session = sessions.find((s: any) => s.id === selectedSessionId) as any;
    return (
      <div className="qa-page qa-liquid-page" style={{ fontFamily: "var(--qa-font-body)" }}>
        <button
          onClick={() => setSelectedSessionId(null)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'none', border: 'none', color: C.blue,
            cursor: 'pointer', fontSize: 14, fontWeight: 600,
            marginBottom: 24, fontFamily: "var(--qa-font-body)", padding: 0,
          }}
        >
          <ArrowLeft size={16} /> Back to History
        </button>
        <ValidationResults sessionName={session?.name ?? 'Validation Results'} />
      </div>
    );
  }

  return (
    <div className="qa-page qa-liquid-page" style={{ fontFamily: "var(--qa-font-body)" }}>
      <style>{`
        .qa-table-row { transition: background 0.15s; }
        .qa-table-row:hover { background: ${C.blueLight} !important; }
        .qa-history-input {
          background: var(--qa-text);
          border: 1.5px solid color-mix(in srgb, var(--qa-void) 15%, transparent);
          color: ${C.navy};
          padding: 9px 14px 9px 36px;
          border-radius: 8px;
          outline: none;
          font-size: 13px;
          font-family: var(--qa-font-body);
          transition: border-color 0.2s;
          width: 220px;
        }
        .qa-history-input:focus { border-color: ${C.blue}; box-shadow: 0 0 0 3px color-mix(in srgb, var(--qa-primary) 8%, transparent); }
        .qa-history-input::placeholder { color: ${C.textSub}; }
        .qa-select-light {
          background: var(--qa-text);
          border: 1.5px solid color-mix(in srgb, var(--qa-void) 15%, transparent);
          color: ${C.navy};
          padding: 9px 14px;
          border-radius: 8px;
          outline: none;
          font-size: 13px;
          font-family: var(--qa-font-body);
          cursor: pointer;
        }
        .qa-action-btn {
          padding: 5px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          font-family: var(--qa-font-body);
          border: 1px solid color-mix(in srgb, var(--qa-primary) 25%, transparent);
          background: transparent;
          color: ${C.blue};
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .qa-action-btn:hover { background: ${C.blueLight}; }
      `}</style>

      {/* Filters */}
      <div className="qa-panel-header" style={{ marginBottom: 20, border: '1px solid var(--c-border)', borderRadius: 16, background: 'var(--c-gradient-surface)' }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: C.textSub }} />
          <input
            className="qa-history-input"
            placeholder="Search sessions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="qa-select-light" value={severity} onChange={(e) => setSeverity(e.target.value)}>
          {SEVERITY_FILTER_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="qa-table-shell" style={{ background: C.card }}>
        <div style={{ overflowX: 'auto' }}>
          {error ? (
            <div role="alert" style={{ padding: 40, textAlign: 'center', color: 'var(--qa-danger)' }}>{error}</div>
          ) : isLoading ? (
            <div style={{ padding: 40, textAlign: 'center', color: C.textMuted }}>Loading historical sessions...</div>
          ) : (
            <table className="qa-table" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  {['#', 'Session Name', 'Date', 'Security Index', 'Violations', 'Status', 'Actions'].map((h) => (
                    <th key={h} style={{ padding: '12px 20px', textAlign: 'left', color: C.textSub, fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
                      {h.toUpperCase()}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s: any, i: number) => (
                  <tr key={s.id} className="qa-table-row" style={{ borderBottom: `1px solid color-mix(in srgb, var(--qa-void) 6%, transparent)` }}>
                    <td style={{ padding: '13px 20px', color: C.textSub, fontSize: 13 }}>{String(i + 1).padStart(2, '0')}</td>
                    <td style={{ padding: '13px 20px', color: C.navy, fontSize: 14, fontWeight: 500 }}>{s.name}</td>
                    <td style={{ padding: '13px 20px', color: C.textSub, fontSize: 13, whiteSpace: 'nowrap' }}>{new Date(s.date).toLocaleDateString()}</td>
                    <td style={{ padding: '13px 20px' }}>
                      <span style={{
                        display: 'inline-block', padding: '3px 10px', borderRadius: 12,
                        background: `${getScoreColor(s.score)}18`,
                        color: getScoreColor(s.score),
                        fontSize: 13, fontWeight: 700, fontFamily: "var(--qa-font-display)",
                      }}>
                        {Math.round(s.score)}
                      </span>
                    </td>
                    <td style={{ padding: '13px 20px', color: (s.violations_count || 0) > 20 ? 'var(--qa-danger)' : (s.violations_count || 0) > 10 ? 'var(--qa-warning)' : 'var(--qa-success)', fontSize: 13, fontWeight: 600 }}>
                      {s.violations_count || 0}
                    </td>
                    <td style={{ padding: '13px 20px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '3px 10px', borderRadius: 12,
                        background: s.status === 'COMPLETE' ? 'color-mix(in srgb, var(--qa-success) 10%, transparent)' : 'color-mix(in srgb, var(--qa-warning) 10%, transparent)',
                        color: s.status === 'COMPLETE' ? 'var(--qa-success)' : 'var(--qa-warning)',
                        fontSize: 11, fontWeight: 600,
                      }}>
                        <div style={{ width: 5, height: 5, borderRadius: '50%', background: s.status === 'COMPLETE' ? 'var(--qa-success)' : 'var(--qa-warning)' }} />
                        {s.status}
                      </span>
                    </td>
                    <td style={{ padding: '13px 20px' }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="qa-action-btn" onClick={() => handleViewResults(s.id)}><Eye size={11} />View Results</button>
                        <button className="qa-action-btn" onClick={() => navigate('/dashboard/reports')}><FileText size={11} />Reports</button>
                        <button className="qa-action-btn" aria-label={`Delete ${s.name}`} onClick={() => void handleDelete(s.id)}><Trash2 size={11} />Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: C.textMuted }}>No validation history found.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ padding: '16px 20px', borderTop: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'color-mix(in srgb, var(--c-accent-light) 50%, transparent)' }}>
          <span style={{ color: C.textSub, fontSize: 12 }}>Showing {filtered.length} sessions</span>
        </div>
      </div>
    </div>
  );
}
