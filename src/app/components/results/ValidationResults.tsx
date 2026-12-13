import { lazy, Suspense, useState } from 'react';
import { Download, FileDown } from 'lucide-react';
import { Button, ErrorState, MonoLabel, ScoreDial, Surface, Tabs } from '../../../design';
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
  { id: 'graph3d', label: '3D Graph' },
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
  return <div className="qa-results-export" aria-label="Export scan findings"><MonoLabel tone="ion">Export findings</MonoLabel><Button type="button" variant="secondary" onClick={() => downloadText(`quantum-ares-${sessionId}.json`, JSON.stringify({ session_id: sessionId, findings: exportRows }, null, 2), 'application/json')}><FileDown size={14} aria-hidden="true" />JSON</Button><Button type="button" variant="secondary" onClick={() => downloadText(`quantum-ares-${sessionId}.csv`, ['id,severity,title,nodes', ...exportRows.map((row) => [row.id, row.severity, JSON.stringify(row.title), JSON.stringify(row.nodes)].join(','))].join('\n'), 'text/csv')}><FileDown size={14} aria-hidden="true" />CSV</Button><Button type="button" variant="secondary" onClick={() => downloadText(`quantum-ares-${sessionId}.sarif`, JSON.stringify({ version: '2.1.0', runs: [{ tool: { driver: { name: 'QUANTUM-ARES' } }, results: exportRows.map((row) => ({ ruleId: row.id, level: String(row.severity).toLowerCase(), message: { text: row.title } })) }] }, null, 2), 'application/sarif+json')}><FileDown size={14} aria-hidden="true" />SARIF</Button></div>;
}

export function ValidationResults({ sessionName: propName, initialTab = 'graph3d' }: ValidationResultsProps) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const { sessionName: loadedSessionName, sessionId, scores, nodes, violations, loading: graphLoading, error: graphError } = useGraphContext();
  const totalScore = securityIndex(scores);
  const band = scoreBand(totalScore);

  if (graphLoading) return <div role="status" className="qa-results-state"><div className="qa-design-skeleton" style={{ height: 72, marginBottom: 16 }} /><div className="qa-design-skeleton" style={{ height: 300, marginBottom: 12 }} />Loading scan results…</div>;
  if (graphError) return <ErrorState title="Unable to load this scan" description={graphError} />;
  if (!sessionId) return <div role="status" className="qa-results-state">Choose a completed scan to view its graph, score, findings, opinion, and remediation options.</div>;

  return (
    <div className="qa-results-workspace">
      <Surface variant="raised" className="qa-results-header">
        <div className="qa-results-header-main"><ScoreDial score={totalScore} size={108} /><div className="qa-results-header-copy"><MonoLabel tone="primary">Validation / completed</MonoLabel><h2>{loadedSessionName || propName}</h2><p>Entities: {nodes.length} · Findings: {violations.length} · <span className="qa-results-session-id">{sessionId}</span></p><strong style={{ color: band.color }}>Security posture: {band.name}</strong></div></div>
        <Button type="button" loading={reportLoading} disabled={!sessionId} onClick={async () => { if (!sessionId || reportLoading) return; setReportLoading(true); setReportError(null); try { const report = await scanService.createReport(sessionId); const blob = await scanService.downloadReport(report.report_id); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `quantum-ares-${sessionId}.pdf`; anchor.click(); URL.revokeObjectURL(url); } catch (error) { setReportError(normalizeApiError(error).message); } finally { setReportLoading(false); } }}><Download size={15} aria-hidden="true" />Download Report</Button>
      </Surface>
      {reportError && <div className="qa-results-alert" role="alert">{reportError}</div>}
      <ExportButtons sessionId={sessionId} findings={violations} />

      <Tabs items={INNER_TABS} active={activeTab} onChange={setActiveTab} />
      <Suspense fallback={<div role="status" className="qa-results-state">Loading visualization…</div>}>
        <div className="qa-result-content">
          {activeTab === 'graph3d' && <ThreeDGraph />}
          {activeTab === 'graph' && <GraphView />}
          {activeTab === 'score' && <ScoreDashboard />}
          {activeTab === 'violations' && <ViolationPanel />}
          {activeTab === 'quantum' && <QuantumPanel />}
          {activeTab === 'autofix' && <AutoFixPanel />}
          {activeTab === 'chat' && <ChatInterface sessionId={sessionId} />}
          {activeTab === 'compliance' && <CompliancePanel />}
        </div>
      </Suspense>
    </div>
  );
}
