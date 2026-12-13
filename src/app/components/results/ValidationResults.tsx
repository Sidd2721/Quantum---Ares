import { lazy, Suspense, useState } from 'react';
import { Download } from 'lucide-react';
import { ScoreDashboard } from './ScoreDashboard';
import { ViolationPanel } from './ViolationPanel';
import { QuantumPanel } from './QuantumPanel';
import { ChatInterface } from './ChatInterface';
import { AutoFixPanel } from './AutoFixPanel';
import { CompliancePanel } from './CompliancePanel';
import { useGraphContext } from '../../hooks/useGraphContext';
import { normalizeApiError } from '../../../services/api';
import { scanService } from '../../../services/scan.service';
import { scoreBand, securityIndex } from '../../data/scoring';

const INNER_TABS = [
  { id: 'graph3d', label: '⬡ 3D Graph' },
  { id: 'graph', label: 'Graph' },
  { id: 'score', label: 'Score' },
  { id: 'violations', label: 'Violations' },
  { id: 'quantum', label: 'Quantum Risk' },
  { id: 'autofix', label: 'AutoFix' },
  { id: 'chat', label: 'AI Chat' },
  { id: 'compliance', label: 'Compliance' },
];
const GraphView = lazy(() => import('./GraphView').then((module) => ({ default: module.GraphView })));
const ThreeDGraph = lazy(() => import('./ThreeDGraph').then((module) => ({ default: module.ThreeDGraph })));

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
};

interface ValidationResultsProps { sessionName?: string; initialTab?: string; }

function downloadText(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function ExportButtons({ sessionId, findings }: { sessionId: string; findings: any[] }) {
  const exportRows = findings.map((finding) => ({ id: finding.rule_id || finding.id, severity: finding.severity, title: finding.title || finding.description || finding.rule_id, nodes: finding.affected_node_ids || finding.node_id || [] }));
  return <div aria-label="Export scan findings" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
    <span style={{ color: C.textSub, fontSize: 12, fontWeight: 700 }}>Export</span>
    <button type="button" onClick={() => downloadText(`quantum-ares-${sessionId}.json`, JSON.stringify({ session_id: sessionId, findings: exportRows }, null, 2), 'application/json')} style={{ padding: '8px 10px' }}>JSON</button>
    <button type="button" onClick={() => downloadText(`quantum-ares-${sessionId}.csv`, ['id,severity,title,nodes', ...exportRows.map((row) => [row.id, row.severity, JSON.stringify(row.title), JSON.stringify(row.nodes)].join(','))].join('\n'), 'text/csv')} style={{ padding: '8px 10px' }}>CSV</button>
    <button type="button" onClick={() => downloadText(`quantum-ares-${sessionId}.sarif`, JSON.stringify({ version: '2.1.0', runs: [{ tool: { driver: { name: 'QUANTUM-ARES' } }, results: exportRows.map((row) => ({ ruleId: row.id, level: String(row.severity).toLowerCase(), message: { text: row.title } })) }] }, null, 2), 'application/sarif+json')} style={{ padding: '8px 10px' }}>SARIF</button>
  </div>;
}

export function ValidationResults({ sessionName: propName, initialTab = 'graph3d' }: ValidationResultsProps) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const { sessionName, sessionId, scores, nodes, violations } = useGraphContext();
  const { loading: graphLoading, error: graphError } = useGraphContext();

  const totalScore = securityIndex(scores);
  const band = scoreBand(totalScore);

  if (graphLoading) return <div role="status" style={{ padding: 32, color: C.textSub }}><div className="qa-skeleton" style={{ height: 72, marginBottom: 16 }} /><div className="qa-skeleton" style={{ height: 300, marginBottom: 12 }} />Loading scan results…</div>;
  if (graphError) return <div role="alert" style={{ padding: 32, color: 'var(--qa-danger)' }}>Unable to load this scan: {graphError}</div>;
  if (!sessionId) return <div role="status" style={{ padding: 32, color: C.textSub }}>Choose a completed scan to view its graph, score, findings, opinion, and remediation options.</div>;

  return (
    <div className="qa-liquid-page" style={{ fontFamily: "var(--qa-font-body)" }}>
      {/* Header bar */}
      <div style={{
        background: 'var(--c-gradient-surface)',
        borderRadius: 12,
        border: `1px solid ${C.border}`,
        boxShadow: '0 18px 50px var(--c-shadow)',
        padding: '24px',
        marginBottom: 4,
        display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap',
      }}>
        {/* Score ring */}
        <div style={{ position: 'relative', width: 72, height: 72, flexShrink: 0 }}>
          <svg width={72} height={72} style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
            <circle cx="36" cy="36" r="28" fill="none" stroke="color-mix(in srgb, var(--qa-primary) 12%, transparent)" strokeWidth={8} />
            <circle cx="36" cy="36" r="28" fill="none" stroke={C.blue} strokeWidth={8}
              strokeDasharray={`${(totalScore / 100) * 175.9} 175.9`} strokeLinecap="round" />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
            <span style={{ fontFamily: "var(--qa-font-display)", fontSize: 20, fontWeight: 800, color: C.blue, lineHeight: 1 }}>{totalScore}</span>
            <span style={{ color: C.textSub, fontSize: 9 }}>/100</span>
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 18, fontWeight: 800, color: C.navy, marginBottom: 4 }}>
            {sessionName || propName}
          </div>
          <div style={{ color: C.textSub, fontSize: 13 }}>
            Entities: {nodes.length} · Findings: {violations.length} · ID: {sessionId || 'NEW'}
          </div>
          <div style={{ marginTop: 6, color: band.color, fontSize: 12, fontWeight: 800 }}>Security posture: {band.name}</div>
        </div>

        <button
          onClick={async () => {
            if (!sessionId || reportLoading) return;
            setReportLoading(true);
            setReportError(null);
            try {
              const report = await scanService.createReport(sessionId);
              const blob = await scanService.downloadReport(report.report_id);
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement('a');
              anchor.href = url;
              anchor.download = `quantum-ares-${sessionId}.pdf`;
              anchor.click();
              URL.revokeObjectURL(url);
            } catch (error) {
              setReportError(normalizeApiError(error).message);
            } finally {
              setReportLoading(false);
            }
          }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 18px', borderRadius: 8,
            background: 'var(--c-gradient-brand)', color: 'var(--qa-text)',
            border: 'none', cursor: 'pointer',
            fontFamily: "var(--qa-font-display)", fontSize: 13, fontWeight: 700,
            transition: 'all 0.2s', boxShadow: '0 4px 12px color-mix(in srgb, var(--qa-void) 20%, transparent)',
          }}
          disabled={!sessionId || reportLoading}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--qa-text)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = C.navy)}
        >
          <Download size={14} /> {reportLoading ? 'Generating…' : 'Download Report'}
        </button>
      </div>
      {reportError && <div role="alert" style={{ margin: '12px 0', padding: '10px 14px', borderRadius: 8, color: 'var(--qa-danger)', background: 'color-mix(in srgb, var(--qa-danger) 6%, transparent)', border: '1px solid color-mix(in srgb, var(--qa-danger) 20%, transparent)' }}>{reportError}</div>}
      {sessionId && <div style={{ margin: '12px 0 20px' }}><ExportButtons sessionId={sessionId} findings={violations} /></div>}

      {/* Tab bar */}
      <div style={{
        display: 'flex', gap: 0, marginBottom: 20,
        background: 'var(--c-gradient-surface)',
        borderRadius: 10,
        border: `1px solid ${C.border}`,
        padding: 4, overflowX: 'auto',
        boxShadow: '0 1px 4px color-mix(in srgb, var(--qa-void) 4%, transparent)',
      }}>
        {INNER_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
            aria-label={tab.label.replace('⬡ ', '')}
            style={{
              flex: 1, minWidth: 'max-content',
              padding: '9px 18px', borderRadius: 8, border: 'none',
              cursor: 'pointer', fontFamily: "var(--qa-font-body)",
              fontSize: 13, fontWeight: 600, transition: 'all 0.2s',
              background: activeTab === tab.id ? C.blueLight : 'transparent',
              color: activeTab === tab.id ? C.blue : C.textSub,
              borderBottom: activeTab === tab.id ? `2px solid ${C.blue}` : '2px solid transparent',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <Suspense fallback={<div role="status" style={{ padding: 32, color: C.textSub }}>Loading visualization…</div>}>
        <div className="qa-result-content">
          {activeTab === 'graph3d' && <ThreeDGraph />}
          {activeTab === 'graph' && <GraphView />}
        {activeTab === 'score' && <ScoreDashboard />}
        {activeTab === 'violations' && <ViolationPanel />}
        {activeTab === 'quantum' && <QuantumPanel />}
        {activeTab === 'autofix' && <AutoFixPanel />}
          {activeTab === 'chat' && <ChatInterface sessionId={sessionId || ''} />}
          {activeTab === 'compliance' && <CompliancePanel />}
        </div>
      </Suspense>
    </div>
  );
}
