import { useEffect, useState, type CSSProperties } from 'react';
import { Activity, AlertOctagon, AlertTriangle, ArrowUpRight, Clock3, Eye, FileText, Upload } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, EmptyState, ErrorState, MonoLabel, PageHeader, Panel, SeverityPill, Skeleton, Surface } from '../../../design';
import { useSessions } from '../../hooks/useSessions';
import { useGraphContext } from '../../hooks/useGraphContext';

function scoreTone(score: number) {
  if (score >= 80) return 'primary';
  if (score >= 60) return 'copper';
  return 'danger';
}

function statusLevel(status: string) {
  return status === 'COMPLETE' ? 'pass' : status === 'FAILED' ? 'critical' : 'medium';
}

export function OverviewTab() {
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();
  const { sessions, isLoading, error } = useSessions();
  const { loadSession } = useGraphContext();

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const recentSessions = sessions.slice(0, 3);
  const latest: any = sessions[0] || { score: 0, violations_count: 0, status: 'N/A', date: 'N/A' };
  const latestScore = Math.round(latest.score || 0);
  const statCards = [
    { label: 'Security index', value: latestScore, detail: 'Current posture', icon: Activity, tone: scoreTone(latestScore) },
    { label: 'Active findings', value: latest.violations_count || 0, detail: 'Needs attention', icon: AlertTriangle, tone: 'copper' },
    { label: 'Critical exposure', value: 0, detail: 'Immediate action', icon: AlertOctagon, tone: 'danger' },
    { label: 'Last validation', value: latest.date !== 'N/A' ? 'Now' : '—', detail: latest.date !== 'N/A' ? 'Evidence is current' : 'No scan yet', icon: Clock3, tone: 'ion' },
  ] as const;

  const handleViewSession = async (id: string) => {
    await loadSession(id);
    navigate('/dashboard/upload');
  };

  return (
    <div className={`qa-page qa-dashboard-overview${visible ? ' is-visible' : ''}`}>
      <PageHeader
        eyebrow="Workspace / posture"
        title="Security command center"
        description="Read the current posture, trace recent validation evidence, and move directly into the next remediation decision."
        actions={<Button type="button" onClick={() => navigate('/dashboard/upload')}><Upload size={16} aria-hidden="true" />Run validation</Button>}
      />

      <section className="qa-dashboard-stat-grid" aria-label="Workspace posture summary">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <Surface key={card.label} as="article" variant="raised" className={`qa-dashboard-stat-card qa-dashboard-stat-${card.tone}`} style={{ '--qa-card-delay': `${index * 60}ms` } as CSSProperties}>
              <div className="qa-dashboard-stat-top"><MonoLabel>{card.label}</MonoLabel><span className="qa-dashboard-stat-icon"><Icon size={17} aria-hidden="true" /></span></div>
              <strong>{card.value}</strong>
              <span>{card.detail}</span>
            </Surface>
          );
        })}
      </section>

      <Panel
        title="Recent sessions"
        eyebrow="Evidence stream"
        description="The latest validation runs available to this workspace."
        className="qa-dashboard-session-panel"
        actions={<Button type="button" variant="ghost" onClick={() => navigate('/dashboard/history')}>Open history <ArrowUpRight size={15} aria-hidden="true" /></Button>}
      >
        {error ? <ErrorState description={error} action={<Button type="button" variant="secondary" onClick={() => window.location.reload()}>Retry workspace</Button>} /> : isLoading ? (
          <div className="qa-dashboard-loading" role="status" aria-label="Loading recent sessions"><Skeleton height={16} /><Skeleton height={16} /><Skeleton height={16} /></div>
        ) : recentSessions.length === 0 ? (
          <EmptyState title="No validation evidence yet" description="Run the bank demo or upload an infrastructure file to establish your first security baseline." action={<Button type="button" onClick={() => navigate('/dashboard/upload')}>Start first validation</Button>} icon={<Activity size={26} aria-hidden="true" />} />
        ) : (
          <div className="qa-dashboard-table-scroll">
            <table className="qa-dashboard-table">
              <thead><tr>{['Name', 'Date', 'Score', 'Status', 'Actions'].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
              <tbody>
                {recentSessions.map((session: any) => {
                  const score = Math.round(session.score || 0);
                  return <tr key={session.id}>
                    <td><strong className="qa-dashboard-session-name">{session.name}</strong><span className="qa-dashboard-session-id">{session.id}</span></td>
                    <td>{new Date(session.date).toLocaleDateString()}</td>
                    <td><span className={`qa-dashboard-score qa-dashboard-score-${scoreTone(score)}`}>{score}<small>/100</small></span></td>
                    <td><SeverityPill level={statusLevel(session.status)} label={session.status} /></td>
                    <td><div className="qa-dashboard-row-actions"><Button type="button" variant="ghost" onClick={() => void handleViewSession(session.id)}><Eye size={14} aria-hidden="true" />View</Button><Button type="button" variant="ghost" onClick={() => navigate('/dashboard/reports')}><FileText size={14} aria-hidden="true" />Reports</Button></div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="qa-dashboard-command-strip">
        <div><MonoLabel tone="primary">Next move</MonoLabel><strong>Turn evidence into an action plan.</strong><span>Compare runs, inspect the graph, or simulate a fix.</span></div>
        <div className="qa-dashboard-command-actions"><Button type="button" onClick={() => navigate('/dashboard/upload')}><Upload size={15} aria-hidden="true" />New validation</Button><Button type="button" variant="secondary" onClick={() => navigate('/dashboard/history')}>View history <ArrowUpRight size={15} aria-hidden="true" /></Button></div>
      </div>
    </div>
  );
}
