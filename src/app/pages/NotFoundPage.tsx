import { Link } from 'react-router';

export function NotFoundPage() {
  return <main style={{ maxWidth: 720, margin: '0 auto', padding: '120px 24px', textAlign: 'center', fontFamily: "'DM Sans', sans-serif" }}><div style={{ color: 'var(--c-accent)', fontWeight: 800, fontSize: 48 }}>404</div><h1 style={{ color: 'var(--c-primary)', fontFamily: "'Syne', sans-serif" }}>That route is not in the graph.</h1><p style={{ color: 'var(--c-text-sub)' }}>The page may have moved, or the scan link may be incomplete.</p><Link to="/" style={{ color: 'var(--c-accent)', fontWeight: 700 }}>Return to QUANTUM-ARES</Link></main>;
}
