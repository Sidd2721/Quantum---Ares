import { GLOSSARY } from '../data/glossary';

export function GlossaryPage() {
  return <main className="qa-page qa-liquid-page">
    <p className="qa-page-kicker">Knowledge base / signal glossary</p>
    <h1 className="qa-page-title">QUANTUM-ARES glossary</h1>
    <p className="qa-page-subtitle">Plain-language definitions for the security terms used in scan results.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
      {GLOSSARY.map(([term, definition]) => <article key={term} className="qa-kpi-card"><h2 style={{ fontSize: 16, margin: '0 0 8px', color: 'var(--c-primary)' }}>{term}</h2><p style={{ margin: 0, color: 'var(--c-text-sub)', lineHeight: 1.5 }}>{definition}</p></article>)}
    </div>
  </main>;
}
