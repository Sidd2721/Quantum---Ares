import { useEffect, useState } from 'react';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import { useGraphContext } from '../../hooks/useGraphContext';
import { scoreBand, securityIndex } from '../../data/scoring';

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
};

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const [displayed, setDisplayed] = useState(0);
  const circumference = 2 * Math.PI * (size / 2 - 10);

  useEffect(() => {
    let current = 0;
    const step = score / 60;
    const timer = setInterval(() => {
      current += step;
      if (current >= score) { setDisplayed(score); clearInterval(timer); return; }
      setDisplayed(Math.floor(current));
    }, 16);
    return () => clearInterval(timer);
  }, [score]);

  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 10} fill="none" stroke="color-mix(in srgb, var(--qa-primary) 12%, transparent)" strokeWidth={10} />
        <circle
          cx={size / 2} cy={size / 2} r={size / 2 - 10}
          fill="none" stroke={C.blue} strokeWidth={10}
          strokeDasharray={`${(displayed / 100) * circumference} ${circumference}`}
          strokeLinecap="round"
          style={{ transition: 'none' }}
        />
      </svg>
      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
        <div style={{ fontFamily: "var(--qa-font-display)", fontSize: size > 100 ? 32 : 20, fontWeight: 800, color: C.blue, lineHeight: 1 }}>
          {displayed}
        </div>
        <div style={{ color: C.textSub, fontSize: 11 }}>/100</div>
      </div>
    </div>
  );
}

function getBarColor(score: number) {
  if (score >= 80) return 'var(--qa-success)';
  if (score >= 70) return 'var(--qa-warning)';
  return 'var(--qa-danger)';
}

const SEVERITY_RANK: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, INFO: 4 };

export function ScoreDashboard() {
  const { scores, violationDetails } = useGraphContext();

  const engines = [
    { name: 'Zero-Trust', score: scores.zeroTrust, label: 'Zero-Trust Score' },
    { name: 'Quantum Vuln', score: scores.quantumVuln, label: 'Quantum Vuln Index' },
    { name: 'Attack Path', score: scores.attackPath, label: 'Attack Path Score' },
    { name: 'Supply Chain', score: scores.supplyChain, label: 'Supply Chain Score' },
    { name: 'Compliance', score: scores.compliance, label: 'Compliance Score' },
  ];

  const radarData = engines.map((e) => ({ subject: e.name, score: e.name === 'Quantum Vuln' ? 100 - e.score : e.score }));
  const index = securityIndex(scores);
  const band = scoreBand(index);
  const priority = engines.slice().sort((left, right) => (left.name === 'Quantum Vuln' ? 100 - left.score : left.score) - (right.name === 'Quantum Vuln' ? 100 - right.score : right.score))[0];
  const topRisks = violationDetails.slice().sort((left, right) => (SEVERITY_RANK[String(left.severity).toUpperCase()] ?? 9) - (SEVERITY_RANK[String(right.severity).toUpperCase()] ?? 9)).slice(0, 3);

  return (
    <div style={{ padding: 16 }}>
      <section className="qa-panel" aria-label="CISO executive summary" style={{ marginBottom: 24, padding: 20 }}>
        <div style={{ color: C.blue, fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', marginBottom: 8 }}>CISO EXECUTIVE SUMMARY</div>
        <h2 style={{ margin: 0, color: C.navy, fontFamily: "var(--qa-font-display)", fontSize: 20 }}>Security Index: {index}/100 · {band.name}</h2>
        <p style={{ margin: '8px 0 0', color: C.textSub, lineHeight: 1.6 }}>The first remediation conversation should focus on <strong>{priority.name}</strong>. This summary uses the five measured engine scores and {violationDetails.length} findings; blockchain anchoring is not assumed.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}><span style={{ color: band.color, fontWeight: 800 }}>{band.name}</span><span style={{ color: C.textSub }}>Higher is safer; Quantum Vuln is inverted because higher QVI is risk.</span></div>
        <div aria-label="Top risks" style={{ marginTop: 16, display: 'grid', gap: 6 }}>
          <strong style={{ color: C.navy }}>Top risks</strong>
          {topRisks.length ? topRisks.map((risk: any, index: number) => <div key={`${risk.id || risk.rule_id || 'risk'}-${index}`} style={{ color: C.textSub, fontSize: 13 }}><span style={{ color: risk.severity === 'CRITICAL' ? 'var(--qa-danger)' : 'var(--qa-warning)', fontWeight: 800 }}>{risk.severity || 'RISK'}</span> · {risk.description || risk.title || risk.rule_id}</div>) : <div style={{ color: C.textSub, fontSize: 13 }}>No findings are recorded for this scan.</div>}
        </div>
      </section>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
      {/* Radar Chart side */}
      <div className="qa-panel" style={{ flex: 1, minWidth: 320, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 24 }}>
        <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 16, fontWeight: 700, color: C.navy, marginBottom: 16 }}>
          Risk Surface Mapping
        </div>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid stroke="color-mix(in srgb, var(--qa-void) 8%, transparent)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: C.textSub, fontSize: 12, fontFamily: 'var(--qa-font-body)' }} />
              <Radar name="Score" dataKey="score" stroke={C.blue} fill={C.blue} fillOpacity={0.15} strokeWidth={2} />
              <Tooltip
                contentStyle={{ background: 'var(--qa-text)', border: `1px solid ${C.border}`, borderRadius: 8, color: C.navy }}
                formatter={(val) => [`${val}/100`, 'Score']}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
      {/* Individual Scores side */}
      <div className="qa-panel" style={{ flex: 1, padding: 24 }}>
        <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 16, fontWeight: 700, color: C.navy, marginBottom: 16 }}>
          Individual Scores
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center' }}>
          {engines.map((engine) => (
            <div key={engine.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <ScoreRing score={engine.score} size={100} />
              <div style={{ fontSize: 14, color: C.navy, fontWeight: 500 }}>{engine.label}</div>
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}
