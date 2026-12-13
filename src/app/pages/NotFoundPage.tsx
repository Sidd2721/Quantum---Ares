import { Network } from 'lucide-react';
import { Link } from 'react-router';
import { MonoLabel, PageHeader, Surface } from '../../design';

export function NotFoundPage() {
  return <main className="qa-page qa-not-found-page"><Surface variant="raised" className="qa-not-found-card"><Network size={30} aria-hidden="true" /><MonoLabel tone="copper">404 / route unavailable</MonoLabel><PageHeader title="That route is not in the graph." description="The page may have moved, or the scan link may be incomplete." actions={<Link to="/" className="qa-design-button qa-design-button-primary">Return to QUANTUM·ARES</Link>} /></Surface></main>;
}
