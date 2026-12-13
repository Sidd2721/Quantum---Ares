import { useState } from 'react';
import { ArrowLeft, Eye, FileText, Search, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, EmptyState, ErrorState, MonoLabel, PageHeader, Panel, SeverityPill, Skeleton, Surface } from '../../../design';
import { useSessions } from '../../hooks/useSessions';
import { useGraphContext } from '../../hooks/useGraphContext';
import { ValidationResults } from '../results/ValidationResults';

const SEVERITY_FILTER_OPTIONS = ['All Severities', 'Critical', 'High', 'Medium', 'Low'];

function scoreTone(score: number) {
  if (score >= 80) return 'primary';
  if (score >= 60) return 'copper';
  return 'danger';
}

function statusLevel(status: string) {
  return status === 'COMPLETE' ? 'pass' : status === 'FAILED' ? 'critical' : 'medium';
}

export function HistoryTab() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('All Severities');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const { sessions, isLoading, error, fetchSessions } = useSessions();
  const { loadSession } = useGraphContext();

  const filtered = sessions.filter((session: any) => session.name.toLowerCase().includes(search.toLowerCase()));

  const handleViewResults = async (sessionId: string) => {
    await loadSession(sessionId);
    setSelectedSessionId(sessionId);
  };

  const handleDelete = async (sessionId: string) => {
    if (!window.confirm('Delete this scan and its derived report evidence? This cannot be undone.')) return;
    try { await (await import('../../../services/scan.service')).scanService.delete(sessionId); await fetchSessions(search); } catch { /* the next refresh keeps the row visible if deletion fails */ }
  };

  if (selectedSessionId) {
    const session = sessions.find((item: any) => item.id === selectedSessionId) as any;
    return <div className="qa-page qa-history-page"><Button type="button" variant="ghost" onClick={() => setSelectedSessionId(null)}><ArrowLeft size={15} aria-hidden="true" />Back to history</Button><div className="qa-history-result"><ValidationResults sessionName={session?.name ?? 'Validation Results'} /></div></div>;
  }

  return (
    <div className="qa-page qa-history-page">
      <PageHeader eyebrow="Workspace / history" title="Validation history" description="Search the evidence trail, compare security indices, and reopen any completed scan without losing context." actions={<Button type="button" onClick={() => navigate('/dashboard/upload')}>New validation</Button>} />
      <Surface variant="raised" className="qa-history-toolbar"><label className="qa-data-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Search sessions</span><input aria-label="Search sessions" placeholder="Search sessions…" value={search} onChange={(event) => setSearch(event.target.value)} /></label><label className="qa-data-select-wrap"><MonoLabel>Severity view</MonoLabel><select aria-label="Severity filter" value={severity} onChange={(event) => setSeverity(event.target.value)}>{SEVERITY_FILTER_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></label></Surface>

      <Panel title="Evidence archive" eyebrow={`${filtered.length} sessions`} description="Rows remain intentionally bounded here; the API can add cursor pagination before virtualization is needed." className="qa-history-panel">
        {error ? <ErrorState description={error} action={<Button type="button" variant="secondary" onClick={() => window.location.reload()}>Retry archive</Button>} /> : isLoading ? <div className="qa-history-loading" role="status"><Skeleton height={18} /><Skeleton height={18} /><Skeleton height={18} /></div> : filtered.length === 0 ? <EmptyState title="No matching sessions" description={search ? 'Try a different session name or clear the search.' : 'Completed validation runs will appear here.'} action={search ? <Button type="button" variant="secondary" onClick={() => setSearch('')}>Clear search</Button> : <Button type="button" onClick={() => navigate('/dashboard/upload')}>Start validation</Button>} icon={<Search size={25} aria-hidden="true" />} /> : (
          <div className="qa-data-table-scroll"><table className="qa-data-table"><thead><tr>{['#', 'Session name', 'Date', 'Security index', 'Findings', 'Status', 'Actions'].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{filtered.map((session: any, index: number) => { const score = Math.round(session.score || 0); return <tr key={session.id}><td className="qa-data-index">{String(index + 1).padStart(2, '0')}</td><td><strong className="qa-data-primary">{session.name}</strong><span className="qa-data-secondary">{session.id}</span></td><td>{new Date(session.date).toLocaleDateString()}</td><td><span className={`qa-dashboard-score qa-dashboard-score-${scoreTone(score)}`}>{score}<small>/100</small></span></td><td><span className="qa-findings-count">{session.violations_count || 0}</span></td><td><SeverityPill level={statusLevel(session.status)} label={session.status} /></td><td><div className="qa-data-actions"><Button type="button" variant="ghost" onClick={() => void handleViewResults(session.id)}><Eye size={14} aria-hidden="true" />View</Button><Button type="button" variant="ghost" onClick={() => navigate('/dashboard/reports')}><FileText size={14} aria-hidden="true" />Reports</Button><Button type="button" variant="danger" aria-label={`Delete ${session.name}`} onClick={() => void handleDelete(session.id)}><Trash2 size={14} aria-hidden="true" />Delete</Button></div></td></tr>; })}</tbody></table></div>
        )}
        <div className="qa-history-footer"><span>{filtered.length} session{filtered.length === 1 ? '' : 's'} shown</span><span>Filter: {severity}</span></div>
      </Panel>
    </div>
  );
}
