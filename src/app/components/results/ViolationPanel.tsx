import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button, EmptyState, MonoLabel, Panel, SeverityPill } from '../../../design';
import { useGraphContext } from '../../hooks/useGraphContext';

const ENGINES = ['All Engines', 'Zero-Trust', 'Quantum Risk', 'Supply Chain', 'Compliance'];
const SEVERITIES = ['All Severities', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const PAGE_SIZE = 20;
const SEVERITY_LEVELS = ['critical', 'high', 'medium', 'low', 'info'] as const;

function severityLevel(value: unknown) {
  const normalized = String(value || 'info').toLowerCase();
  return (SEVERITY_LEVELS.includes(normalized as typeof SEVERITY_LEVELS[number]) ? normalized : 'info') as typeof SEVERITY_LEVELS[number];
}

export function ViolationPanel() {
  const [engineFilter, setEngineFilter] = useState('All Engines');
  const [severityFilter, setSeverityFilter] = useState('All Severities');
  const [search, setSearch] = useState('');
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const { violationDetails } = useGraphContext();
  const normalizedSearch = search.toLowerCase();

  const filtered = violationDetails.filter((violation) => {
    const matchEngine = engineFilter === 'All Engines' || violation.engine === engineFilter;
    const matchSeverity = severityFilter === 'All Severities' || violation.severity === severityFilter;
    const matchSearch = !normalizedSearch || [violation.id, violation.node, violation.mitreId, violation.mitreName, violation.remediation].some((value) => String(value || '').toLowerCase().includes(normalizedSearch));
    return matchEngine && matchSeverity && matchSearch;
  });
  useEffect(() => { setPage(1); }, [engineFilter, severityFilter, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleRowClick = (id: string, node: string) => {
    setHighlighted(id);
    toast.success(`Node highlighted in Graph view: ${node}`, { duration: 2500 });
  };

  return (
    <div className="qa-findings-workspace">
      <Panel eyebrow="Analysis / findings" title="Findings registry" description="Filter the evidence set, then select a row to carry the affected node into the graph view." actions={<MonoLabel tone="copper">{filtered.length} visible</MonoLabel>}>
        <div className="qa-findings-toolbar"><label className="qa-data-select-wrap"><MonoLabel>Severity</MonoLabel><select aria-label="Finding severity filter" value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}>{SEVERITIES.map((severity) => <option key={severity}>{severity}</option>)}</select></label><label className="qa-data-select-wrap"><MonoLabel>Engine</MonoLabel><select aria-label="Finding engine filter" value={engineFilter} onChange={(event) => setEngineFilter(event.target.value)}>{ENGINES.map((engine) => <option key={engine}>{engine}</option>)}</select></label><label className="qa-data-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Search findings</span><input aria-label="Search findings" placeholder="Search rule, node, or technique…" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
        {pageRows.length === 0 ? <EmptyState title="No findings match" description="Adjust the filters or clear the search to inspect the full evidence set." action={<Button type="button" variant="secondary" onClick={() => { setSearch(''); setEngineFilter('All Engines'); setSeverityFilter('All Severities'); }}>Clear filters</Button>} /> : <div className="qa-data-table-scroll"><table className="qa-data-table qa-findings-table"><thead><tr>{['Rule ID', 'Severity', 'MITRE technique', 'Affected node', 'Engine', 'Remediation'].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{pageRows.map((finding) => <tr key={finding.id} className={highlighted === finding.id ? 'is-highlighted' : ''} tabIndex={0} aria-selected={highlighted === finding.id} onClick={() => handleRowClick(finding.id, finding.node)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') handleRowClick(finding.id, finding.node); }}><td><strong className="qa-data-primary qa-findings-rule">{finding.id}</strong></td><td><SeverityPill level={severityLevel(finding.severity)} /></td><td>{finding.mitreId !== '—' ? <span><strong className="qa-findings-link">{finding.mitreId}</strong> {finding.mitreName}</span> : '—'}</td><td className="qa-findings-node">{finding.node}</td><td><span className="qa-findings-engine">{finding.engine}</span></td><td>{finding.remediation}</td></tr>)}</tbody></table></div>}
        <div className="qa-findings-footer"><span>{filtered.length} finding{filtered.length === 1 ? '' : 's'} · select a row to highlight its node</span><div className="qa-findings-pagination"><Button type="button" variant="secondary" aria-label="Previous findings page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ArrowLeft size={14} aria-hidden="true" />Previous</Button><span aria-live="polite">Page {Math.min(page, pageCount)} of {pageCount}</span><Button type="button" variant="secondary" aria-label="Next findings page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next<ArrowRight size={14} aria-hidden="true" /></Button></div></div>
      </Panel>
    </div>
  );
}
