import { GLOSSARY } from '../data/glossary';

export function GlossaryPage() {
  return <main style={{ maxWidth: 960, margin: '0 auto', padding: '72px 24px', fontFamily: "'DM Sans', sans-serif" }}>
    <h1 style={{ color: 'var(--c-primary)', fontFamily: "'Syne', sans-serif" }}>QUANTUM-ARES glossary</h1>
    <p style={{ color: 'var(--c-text-sub)', maxWidth: 700 }}>Plain-language definitions for the security terms used in scan results.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
      {GLOSSARY.map(([term, definition]) => <article key={term} style={{ padding: 18, border: '1px solid var(--c-border)', borderRadius: 12, background: 'var(--c-bg-card)' }}><h2 style={{ fontSize: 16, margin: '0 0 8px', color: 'var(--c-primary)' }}>{term}</h2><p style={{ margin: 0, color: 'var(--c-text-sub)', lineHeight: 1.5 }}>{definition}</p></article>)}
    </div>
  </main>;
}
