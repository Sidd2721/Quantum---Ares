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
  if (error) return <div role="alert" style={{ padding: 32 }}>This scan is unavailable. Check the link or return to your workspace. ({error})</div>;
  return <div style={{ padding: 32 }}><ValidationResults initialTab={ALLOWED_TABS.has(tab || '') ? tab : 'graph3d'} /></div>;
}
