import { Brackets, Search } from 'lucide-react';
import { GLOSSARY } from '../data/glossary';
import { MonoLabel, PageHeader, Surface } from '../../design';

export function GlossaryPage() {
  return <main className="qa-page qa-glossary-page"><PageHeader eyebrow="Knowledge base / signal glossary" title="QUANTUM-ARES glossary" description="Plain-language definitions for the security terms used in scan results." actions={<MonoLabel tone="ion">{GLOSSARY.length} terms indexed</MonoLabel>} /><div className="qa-glossary-toolbar"><Search size={16} aria-hidden="true" /><span>Reference the vocabulary behind every score, finding, and report.</span></div><div className="qa-glossary-grid">{GLOSSARY.map(([term, definition]) => <Surface as="article" variant="raised" key={term} className="qa-glossary-card"><div className="qa-glossary-card-top"><span className="qa-glossary-mark"><Brackets size={16} aria-hidden="true" /></span><MonoLabel tone="primary">Term / {term.slice(0, 2).toUpperCase()}</MonoLabel></div><h2>{term}</h2><p>{definition}</p></Surface>)}</div></main>;
}
