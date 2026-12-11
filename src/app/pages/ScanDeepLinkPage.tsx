import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { ValidationResults } from '../components/results/ValidationResults';
import { useGraphContext } from '../hooks/useGraphContext';
import { normalizeApiError } from '../../services/api';

const ALLOWED_TABS = new Set(['graph3d', 'graph', 'score', 'violations', 'quantum', 'autofix', 'chat', 'compliance']);

export function ScanDeepLinkPage() {
  const { id, tab } = useParams();
  const { loadSession } = useGraphContext();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    setError(null);
    void loadSession(id).catch((reason) => setError(normalizeApiError(reason).message));
  }, [id, loadSession]);
  if (error) return <main className="qa-page qa-liquid-page"><section className="qa-panel" role="alert" style={{ padding: 24 }}><p className="qa-page-kicker">Scan link unavailable</p><h1 className="qa-page-title" style={{ fontSize: 28 }}>This scan is not in the graph.</h1><p className="qa-page-subtitle">Check the link or return to your workspace. {error}</p></section></main>;
  return <div className="qa-page qa-liquid-page"><ValidationResults initialTab={ALLOWED_TABS.has(tab || '') ? tab : 'graph3d'} /></div>;
}
