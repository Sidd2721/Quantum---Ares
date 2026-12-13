import { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import { useGraphContext } from '../../hooks/useGraphContext';

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
  textMuted: 'var(--c-text-muted)',
};

function getQviColor(qvi: number) {
  if (qvi >= 80) return 'var(--c-danger)';
  if (qvi >= 60) return 'var(--c-warning)';
  return 'var(--qa-warning)';
}

function getPriorityColor(p: string) {
  if (p?.includes('CRITICAL') || p?.includes('Critical')) return { bg: 'color-mix(in srgb, var(--qa-danger) 10%, transparent)', color: 'var(--qa-danger)' };
  return { bg: 'color-mix(in srgb, var(--qa-warning) 10%, transparent)', color: 'var(--qa-warning)' };
}

export function QuantumPanel() {
  const { scores, qviDetails } = useGraphContext();
  const [hndlYears, setHndlYears] = useState(5);

  const baseRisk = scores.quantumVuln;
  const chartData = useMemo(() => [
    { year: '2024', current: Math.max(5, baseRisk - 60), migration: 8 },
    { year: '2025', current: Math.max(10, baseRisk - 50), migration: 8 },
    { year: '2026', current: Math.max(15, baseRisk - 40), migration: 7 },
    { year: '2027', current: Math.max(25, baseRisk - 30), migration: 7 },
    { year: '2028', current: Math.max(40, baseRisk - 15), migration: 6 },
    { year: '2029', current: Math.max(60, baseRisk), migration: 6 },
    { year: '2030', current: Math.min(100, baseRisk + 15), migration: 5 },
    { year: '2031', current: Math.min(100, baseRisk + 25), migration: 5 },
    { year: '2032', current: Math.min(100, baseRisk + 30), migration: 4 },
    { year: '2033', current: Math.min(100, baseRisk + 35), migration: 4 },
    { year: '2034', current: Math.min(100, baseRisk + 40), migration: 4 },
    { year: '2035', current: 100, migration: 3 },
  ], [baseRisk]);

  return (
    <div className="qa-liquid-page" style={{ fontFamily: "var(--qa-font-body)" }}>
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 18, fontWeight: 800, color: C.navy, marginBottom: 6 }}>
          Harvest-Now-Decrypt-Later (HNDL) Risk Timeline
        </div>
        <p style={{ color: C.textSub, fontSize: 13 }}>
          Cryptographic risk exposure as quantum computing approaches practical capability by 2029.
        </p>
        <div className="qa-panel" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', padding: 14 }}>
          <label htmlFor="hndl-years" style={{ color: C.navy, fontWeight: 700, fontSize: 13 }}>How many years must data stay confidential?</label>
          <input id="hndl-years" type="number" min={0} max={30} value={hndlYears} onChange={(event) => setHndlYears(Math.max(0, Math.min(30, Number(event.target.value) || 0)))} style={{ width: 76, padding: 8 }} />
          <span style={{ color: hndlYears >= 5 ? 'var(--qa-danger)' : 'var(--qa-success)', fontWeight: 700 }}>{hndlYears >= 5 ? 'HNDL exposure is actionable now.' : 'Short retention window; still inventory keys.'}</span>
        </div>
      </div>

      <div className="qa-panel" style={{ padding: 20, marginBottom: 28 }}>
        <h3 style={{ margin: '0 0 8px', color: C.navy }}>Migration plan</h3>
        <p style={{ color: C.textSub, fontSize: 13, marginTop: 0 }}>Prioritize algorithms with a confidentiality horizon longer than {hndlYears} years. This is a planning aid, not a cryptographic certification.</p>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{['Phase', 'Action', 'Owner signal'].map((heading) => <th key={heading} style={{ textAlign: 'left', padding: 10, borderBottom: `1px solid ${C.border}`, color: C.textSub, fontSize: 12 }}>{heading}</th>)}</tr></thead><tbody>
          {['Inventory RSA/ECDH and long-lived ciphertext', 'Pilot ML-KEM for key establishment', 'Pilot ML-DSA for signatures', 'Rotate and verify signed reports'].map((action, index) => <tr key={action}><td style={{ padding: 10, borderBottom: `1px solid ${C.border}`, color: C.navy, fontWeight: 700 }}>Q{index + 1}</td><td style={{ padding: 10, borderBottom: `1px solid ${C.border}`, color: C.textSub }}>{action}</td><td style={{ padding: 10, borderBottom: `1px solid ${C.border}`, color: index < 2 && hndlYears >= 5 ? 'var(--qa-danger)' : 'var(--qa-success)' }}>{index < 2 && hndlYears >= 5 ? 'Start now' : 'Track'}</td></tr>)}
        </tbody></table>
      </div>

      <div className="qa-panel" style={{ padding: '24px', marginBottom: 28, height: 350 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="currentRisk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--qa-danger)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--qa-danger)" stopOpacity={0.03} />
              </linearGradient>
              <linearGradient id="migrationGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--qa-success)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--qa-success)" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            < CartesianGrid strokeDasharray="3 3" stroke="color-mix(in srgb, var(--qa-void) 7%, transparent)" />
            <XAxis dataKey="year" tick={{ fill: C.textSub, fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: C.textSub, fontSize: 12 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip
              contentStyle={{ background: 'var(--c-bg-elevated)', border: `1px solid ${C.border}`, borderRadius: 8, color: C.navy }}
              formatter={(val, name) => [`${val}`, name === 'current' ? 'Current Crypto Risk' : 'Post-Quantum Migration']}
            />
            <Legend
              formatter={(val) => val === 'current' ? 'Current Cryptography Risk' : 'Post-Quantum Migration'}
              wrapperStyle={{ color: C.textMuted, fontSize: 12 }}
            />
            <ReferenceLine y={60} stroke="var(--qa-warning)" strokeDasharray="5 5" label={{ value: 'Harvest Window', fill: 'var(--qa-warning)', fontSize: 11, position: 'insideTopRight' }} />
            <ReferenceLine x="2029" stroke="var(--qa-danger)" strokeDasharray="6 3" label={{ value: 'Quantum Threat Horizon', fill: 'var(--qa-danger)', fontSize: 11, position: 'insideTopLeft' }} />
            <Area type="monotone" dataKey="current" stroke="var(--qa-danger)" strokeWidth={2} fill="url(#currentRisk)" name="current" />
            <Area type="monotone" dataKey="migration" stroke="var(--qa-success)" strokeWidth={2} fill="url(#migrationGrad)" name="migration" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="qa-table-shell" style={{ background: C.card }}>
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`, background: 'var(--c-accent-light)' }}>
          <div style={{ fontFamily: "var(--qa-font-display)", fontWeight: 700, color: C.navy, fontSize: 15 }}>
            Quantum Vulnerability Index by Node
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {['Node', 'Algorithm', 'QVI Score', 'Migration Recommendation', 'Priority'].map((h) => (
                  <th key={h} style={{ padding: '10px 20px', textAlign: 'left', color: C.textSub, fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
                    {h.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {qviDetails.map((n: any, idx: number) => {
                const pri = getPriorityColor(n.priority);
                return (
                  <tr key={idx} style={{ borderBottom: `1px solid color-mix(in srgb, var(--qa-void) 6%, transparent)` }}>
                    <td style={{ padding: '12px 20px', color: C.navy, fontSize: 14, fontWeight: 600 }}>{n.node}</td>
                    <td style={{ padding: '12px 20px' }}>
                      <span style={{ color: 'var(--qa-warning)', fontFamily: "var(--qa-font-display)", fontSize: 13, fontWeight: 700 }}>{n.algo}</span>
                    </td>
                    <td style={{ padding: '12px 20px' }}>
                      <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 10, background: `${getQviColor(n.qvi)}18`, color: getQviColor(n.qvi), fontSize: 13, fontWeight: 700, fontFamily: "var(--qa-font-display)" }}>
                        {n.qvi}
                      </span>
                    </td>
                    <td style={{ padding: '12px 20px', color: C.textMuted, fontSize: 13 }}>{n.rec}</td>
                    <td style={{ padding: '12px 20px' }}>
                      <span style={{ padding: '3px 9px', borderRadius: 10, background: pri.bg, color: pri.color, fontSize: 11, fontWeight: 700 }}>
                        {n.priority}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {qviDetails.length === 0 && (
                <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: C.textMuted }}>No quantum vulnerability details available.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
