import { Link } from 'react-router';

export function NotFoundPage() {
  return <main className="qa-page qa-liquid-page" style={{ maxWidth: 720, textAlign: 'center', paddingTop: 120 }}><div style={{ color: 'var(--c-accent)', fontWeight: 800, fontSize: 56, fontFamily: "'Space Grotesk', sans-serif" }}>404</div><h1 className="qa-page-title">That route is not in the graph.</h1><p className="qa-page-subtitle" style={{ marginInline: 'auto' }}>The page may have moved, or the scan link may be incomplete.</p><Link to="/" className="qa-primary-action" style={{ marginTop: 24, textDecoration: 'none' }}>Return to QUANTUM-ARES</Link></main>;
}
