import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react';
import { useGraphContext } from '../../hooks/useGraphContext';
import { scoreBand, securityIndex } from '../../data/scoring';
import { BandChip, MonoLabel, Meter, Panel, ScoreDial, SeverityPill, Surface } from '../../../design';

const SEVERITY_RANK: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, INFO: 4 };
const SEVERITY_LEVELS = ['critical', 'high', 'medium', 'low', 'info'] as const;

function severityLevel(value: unknown) {
  const normalized = String(value || 'info').toLowerCase();
  return (SEVERITY_LEVELS.includes(normalized as typeof SEVERITY_LEVELS[number]) ? normalized : 'info') as typeof SEVERITY_LEVELS[number];
}

export function ScoreDashboard() {
  const { scores, violationDetails } = useGraphContext();
  const engines = [
    { name: 'Zero-Trust', score: scores.zeroTrust, label: 'Boundary assurance' },
    { name: 'Quantum Vuln', score: scores.quantumVuln, label: 'Post-quantum exposure' },
    { name: 'Attack Path', score: scores.attackPath, label: 'Path containment' },
    { name: 'Supply Chain', score: scores.supplyChain, label: 'Dependency integrity' },
    { name: 'Compliance', score: scores.compliance, label: 'Control evidence' },
  ];
  const radarData = engines.map((engine) => ({ subject: engine.name, score: engine.name === 'Quantum Vuln' ? 100 - engine.score : engine.score }));
  const index = securityIndex(scores);
  const band = scoreBand(index);
  const priority = engines.slice().sort((left, right) => (left.name === 'Quantum Vuln' ? 100 - left.score : left.score) - (right.name === 'Quantum Vuln' ? 100 - right.score : right.score))[0];
  const topRisks = violationDetails.slice().sort((left, right) => (SEVERITY_RANK[String(left.severity).toUpperCase()] ?? 9) - (SEVERITY_RANK[String(right.severity).toUpperCase()] ?? 9)).slice(0, 3);

  return (
    <div className="qa-score-workspace">
      <Panel eyebrow="Decision brief" title="CISO executive summary" description="A weighted view across the five validation engines, with quantum exposure inverted so higher is safer." className="qa-score-summary-panel">
        <div className="qa-score-summary-layout">
          <ScoreDial score={index} size={174} />
          <div className="qa-score-summary-copy">
            <BandChip score={index} />
            <h2>Security Index: {index}/100 · {band.name}</h2>
            <p>The first remediation conversation should focus on <strong>{priority.name}</strong>. This scan contains {violationDetails.length} findings and does not assume blockchain anchoring.</p>
            <div className="qa-score-summary-meta"><span><ShieldCheck size={14} aria-hidden="true" />Evidence weighted</span><span><AlertTriangle size={14} aria-hidden="true" />{violationDetails.length} findings</span></div>
          </div>
        </div>
      </Panel>

      <div className="qa-score-grid">
        <Panel eyebrow="Five engines" title="Risk surface mapping" description="Relative posture by engine; the outer shape is a directional comparison, not a certification.">
          <div className="qa-score-radar"><ResponsiveContainer width="100%" height="100%"><RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}><PolarGrid stroke="var(--qa-line)" /><PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--qa-muted)', fontSize: 11, fontFamily: 'var(--qa-font-body)' }} /><Radar name="Score" dataKey="score" stroke="var(--qa-primary)" fill="var(--qa-primary)" fillOpacity={0.14} strokeWidth={2} /><Tooltip contentStyle={{ background: 'var(--qa-panel)', border: '1px solid var(--qa-line-strong)', borderRadius: 8, color: 'var(--qa-text)' }} formatter={(value) => [`${value}/100`, 'Score']} /></RadarChart></ResponsiveContainer></div>
          <div className="qa-score-radar-note"><MonoLabel tone="primary">Reading the surface</MonoLabel><span>Higher coverage expands the shape. Review the smallest edge first.</span></div>
        </Panel>

        <Panel eyebrow="Engine telemetry" title="Individual scores" description="Every score stays traceable to a distinct control conversation.">
          <div className="qa-engine-grid">
            {engines.map((engine) => {
              const effectiveScore = engine.name === 'Quantum Vuln' ? 100 - engine.score : engine.score;
              return <Surface key={engine.name} as="article" variant="raised" className="qa-engine-card"><div className="qa-engine-card-header"><MonoLabel>{engine.name}</MonoLabel><ArrowRight size={14} aria-hidden="true" /></div><ScoreDial score={effectiveScore} size={106} label="assurance" /><p>{engine.label}</p><Meter value={effectiveScore} label={`${Math.round(effectiveScore)}/100`} tone={effectiveScore < 60 ? 'danger' : effectiveScore < 80 ? 'copper' : 'primary'} /></Surface>;
            })}
          </div>
        </Panel>
      </div>

      <Panel eyebrow="Prioritization" title="Top risks" description="The highest-severity findings currently shaping the score.">
        <div className="qa-score-risk-list" aria-label="Top risks">
          {topRisks.length ? topRisks.map((risk: any, index: number) => <div className="qa-score-risk-row" key={`${risk.id || risk.rule_id || 'risk'}-${index}`}><SeverityPill level={severityLevel(risk.severity)} /><div><strong>{risk.title || risk.description || risk.rule_id || 'Unclassified finding'}</strong><span>{risk.node || risk.node_id || 'Node not specified'}</span></div><ArrowRight size={15} aria-hidden="true" /></div>) : <div className="qa-score-no-risks"><ShieldCheck size={18} aria-hidden="true" />No findings are recorded for this scan.</div>}
        </div>
      </Panel>
    </div>
  );
}
