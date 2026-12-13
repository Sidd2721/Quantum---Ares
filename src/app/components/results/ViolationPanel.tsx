import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useGraphContext } from '../../hooks/useGraphContext';

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
  textMuted: 'var(--c-text-muted)',
};

const SEVERITY_CONFIG: Record<string, { bg: string; color: string }> = {
  CRITICAL: { bg: 'var(--c-danger-bg)', color: 'var(--c-danger)' },
  HIGH: { bg: 'var(--c-warning-bg)', color: 'var(--c-warning)' },
  MEDIUM: { bg: 'color-mix(in srgb, var(--qa-warning) 12%, transparent)', color: 'var(--qa-warning)' },
  LOW: { bg: 'var(--c-accent-hover)', color: 'var(--c-accent)' },
  REMEDIATED: { bg: 'var(--c-success-bg)', color: 'var(--c-success)' },
};

const ENGINES = ['All Engines', 'Zero-Trust', 'Quantum Risk', 'Supply Chain', 'Compliance'];
const SEVERITIES = ['All Severities', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const PAGE_SIZE = 20;

export function ViolationPanel() {
  const [engineFilter, setEngineFilter] = useState('All Engines');
  const [severityFilter, setSeverityFilter] = useState('All Severities');
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const { violationDetails } = useGraphContext();

  const filtered = violationDetails.filter((v) => {
    const matchEngine = engineFilter === 'All Engines' || v.engine === engineFilter;
    const matchSeverity = severityFilter === 'All Severities' || v.severity === severityFilter;
    const matchSearch = !search || String(v.id || '').toLowerCase().includes(search.toLowerCase()) || String(v.node || '').toLowerCase().includes(search.toLowerCase());
    return matchEngine && matchSeverity && matchSearch;
  });
  useEffect(() => { setPage(1); }, [engineFilter, severityFilter, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleRowClick = (id: string, node: string) => {
    setHighlighted(id);
    toast.success(`Node highlighted in Graph view: ${node}`, {
      style: { background: 'var(--c-bg-card)', border: '1px solid var(--c-border-accent)', color: 'var(--c-text-main)' },
      duration: 2500,
    });
  };

  return (
    <div className="qa-liquid-page" style={{ fontFamily: "var(--qa-font-body)" }}>
      <style>{`
        .qa-viol-row { transition: background 0.15s; cursor: pointer; }
        .qa-viol-row:hover { background: ${C.blueLight} !important; }
        .qa-viol-row.highlighted { background: ${C.blueLight} !important; outline: 1px solid color-mix(in srgb, var(--qa-primary) 20%, transparent); }
        .qa-filter-select {
          background: var(--c-bg-elevated);
          border: 1.5px solid color-mix(in srgb, var(--qa-void) 15%, transparent);
          color: ${C.navy};
          padding: 8px 12px;
          border-radius: 7px;
          outline: none;
          font-size: 13px;
          font-family: var(--qa-font-body);
          cursor: pointer;
        }
        .qa-filter-input {
          background: var(--c-bg-elevated);
          border: 1.5px solid color-mix(in srgb, var(--qa-void) 15%, transparent);
          color: ${C.navy};
          padding: 8px 12px;
          border-radius: 7px;
          outline: none;
          font-size: 13px;
          font-family: var(--qa-font-body);
          width: 180px;
        }
        .qa-filter-input::placeholder { color: ${C.textSub}; }
        .qa-filter-input:focus, .qa-filter-select:focus { border-color: ${C.blue}; box-shadow: 0 0 0 3px color-mix(in srgb, var(--qa-primary) 8%, transparent); }
      `}</style>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <select className="qa-filter-select" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="qa-filter-select" value={engineFilter} onChange={(e) => setEngineFilter(e.target.value)}>
          {ENGINES.map((e) => <option key={e}>{e}</option>)}
        </select>
        <input
          className="qa-filter-input"
          placeholder="Search rule or node..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: '0 2px 8px color-mix(in srgb, var(--qa-void) 5%, transparent)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="qa-table" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {['Rule ID', 'Severity', 'MITRE Technique', 'Affected Node', 'Engine', 'Remediation'].map((h) => (
                  <th key={h} style={{ padding: '12px 20px', textAlign: 'left', color: C.textSub, fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
                    {h.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((v) => {
                const sev = SEVERITY_CONFIG[v.severity] || { bg: 'var(--c-bg-alt)', color: C.textSub };
                return (
                  <tr
                    key={v.id}
                    className={`qa-viol-row${highlighted === v.id ? ' highlighted' : ''}`}
                    style={{ borderBottom: `1px solid color-mix(in srgb, var(--qa-void) 6%, transparent)` }}
                    onClick={() => handleRowClick(v.id, v.node)}
                  >
                    <td style={{ padding: '12px 20px' }}>
                      <span style={{ fontFamily: "var(--qa-font-display)", fontWeight: 700, color: C.blue, fontSize: 13 }}>{v.id}</span>
                    </td>
                    <td style={{ padding: '12px 20px' }}>
                      <span style={{ padding: '3px 9px', borderRadius: 10, background: sev.bg, color: sev.color, fontSize: 11, fontWeight: 700, letterSpacing: '0.05em' }}>
                        {v.severity}
                      </span>
                    </td>
                    <td style={{ padding: '12px 20px', color: C.textMuted, fontSize: 13 }}>
                      {v.mitreId !== '—' ? (
                        <span>
                          <span style={{ color: C.blue }}>{v.mitreId}</span>{' '}{v.mitreName}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '12px 20px', color: C.navy, fontSize: 13, fontWeight: 500 }}>{v.node}</td>
                    <td style={{ padding: '12px 20px' }}>
                      <span style={{ color: C.textSub, fontSize: 12, background: 'var(--qa-panel)', padding: '2px 8px', borderRadius: 6 }}>
                        {v.engine}
                      </span>
                    </td>
                    <td style={{ padding: '12px 20px', color: C.textMuted, fontSize: 13 }}>{v.remediation}</td>
                  </tr>
                );
              })}
              {pageRows.length === 0 && <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: C.textMuted }}>No findings match the current filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '12px 20px', borderTop: `1px solid ${C.border}`, background: 'var(--c-accent-light)' }}>
          <span style={{ color: C.textSub, fontSize: 12 }}>
            <span>{filtered.length} violation{filtered.length !== 1 ? 's' : ''} shown · Click a row to highlight node in Graph view</span>
            <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', marginLeft: 12 }}>
              <button type="button" aria-label="Previous findings page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
              <span aria-live="polite">Page {Math.min(page, pageCount)} of {pageCount}</span>
              <button type="button" aria-label="Next findings page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
