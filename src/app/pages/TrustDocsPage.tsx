import { BookOpenCheck } from 'lucide-react';
import { useLocation } from 'react-router';
import { MonoLabel, PageHeader, Panel } from '../../design';

const CONTENT: Record<string, { title: string; intro: string; sections: Array<[string, string]> }> = {
  methodology: { title: 'Methodology', intro: 'How QUANTUM-ARES turns infrastructure evidence into a reproducible Security Index.', sections: [['Deterministic engines', 'Five engines inspect zero-trust boundaries, quantum exposure, attack paths, supply chain, and compliance mappings. The same fixture produces the same result.'], ['Scoring', 'The Security Index is a weighted 0–100 score. QVI is inverted because higher quantum vulnerability means more risk. Bands are guidance, not a certification.'], ['Evidence', 'Each finding carries evidence, affected nodes, mappings, a recommended fix, and a confidence value. Signed reports include a hash and RSA signature.']] },
  security: { title: 'Security', intro: 'The product is designed for architecture review without pretending to be a perimeter control.', sections: [['Tenant isolation', 'Authenticated scans and reports are scoped by organization. Cross-tenant reads return not found.'], ['Uploads', 'Uploads are bounded, parsed through the canonical graph model, and processed through a temporary file. Do not upload credentials or production secrets.'], ['Reports', 'Reports are signed and independently verifiable. Blockchain anchoring is not implemented in this release and is shown as not anchored.']] },
  limitations: { title: 'Limitations', intro: 'Use these constraints when interpreting a result or planning a deployment.', sections: [['No certification', 'A score or mapping is not a regulatory certification, penetration test, or guarantee that an implementation is safe.'], ['Provider gate', 'Render, Neon, and Vercel deployments require environment-specific verification; local green tests do not prove production health.'], ['Roadmap', 'Blockchain anchoring, Neo4j scale-out, SLSA provenance, and optional ML retrieval remain roadmap items.']] },
};

export function TrustDocsPage() {
  const key = useLocation().pathname.split('/')[1] || 'methodology';
  const content = CONTENT[key] || CONTENT.methodology;
  return <main className="qa-page qa-trust-page"><PageHeader eyebrow="Trust center / evidence notes" title={content.title} description={content.intro} /><div className="qa-trust-grid">{content.sections.map(([heading, body]) => <Panel key={heading} title={heading} className="qa-trust-card"><div className="qa-trust-card-mark"><BookOpenCheck size={18} aria-hidden="true" /><MonoLabel tone="primary">Evidence note</MonoLabel></div><p>{body}</p></Panel>)}</div></main>;
}
