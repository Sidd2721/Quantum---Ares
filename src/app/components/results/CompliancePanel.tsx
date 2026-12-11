import { useGraphContext } from '../../hooks/useGraphContext';

const FRAMEWORKS = ['NIST 800-207', 'DPDP Act', 'RBI cyber controls', 'ISO 27001'];

export function CompliancePanel() {
  const { scores, violationDetails } = useGraphContext();
  const findings = violationDetails as Array<{ id?: string; severity?: string; complianceClauses?: string[]; title?: string; description?: string }>;
  const covered = new Set(findings.flatMap((finding) => finding.complianceClauses || []).map(String));
  const rows = FRAMEWORKS.map((framework) => {
    const matched = findings.filter((finding) => (finding.complianceClauses || []).some((clause) => String(clause).toLowerCase().includes(framework.split(' ')[0].toLowerCase())));
    return { framework, matched, state: matched.length ? 'Attention' : 'No mapped finding' };
  });
  return <section aria-label="Compliance matrix" style={{ padding: 24, background: 'var(--c-bg-card)', border: '1px solid var(--c-border)', borderRadius: 12, fontFamily: "'DM Sans', sans-serif" }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'start' }}>
      <div><h2 style={{ margin: 0, color: 'var(--c-primary)' }}>Compliance matrix</h2><p style={{ color: 'var(--c-text-sub)', lineHeight: 1.5 }}>Mappings are evidence links from the deterministic findings, not a certification.</p></div>
      <div style={{ color: 'var(--c-accent)', fontWeight: 800 }}>Compliance score {Math.round(scores.compliance)}/100</div>
    </div>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead><tr>{['Framework', 'Mapped findings', 'Status', 'Evidence IDs'].map((heading) => <th key={heading} style={{ textAlign: 'left', padding: '10px 12px', borderBottom: '1px solid var(--c-border)', color: 'var(--c-text-sub)', fontSize: 12 }}>{heading}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.framework}><td style={{ padding: '12px', borderBottom: '1px solid var(--c-border)', fontWeight: 700, color: 'var(--c-primary)' }}>{row.framework}</td><td style={{ padding: '12px', borderBottom: '1px solid var(--c-border)' }}>{row.matched.length}</td><td style={{ padding: '12px', borderBottom: '1px solid var(--c-border)', color: row.matched.length ? '#b45309' : '#15803d', fontWeight: 700 }}>{row.state}</td><td style={{ padding: '12px', borderBottom: '1px solid var(--c-border)', color: 'var(--c-text-sub)', fontSize: 12 }}>{row.matched.map((finding) => finding.id).join(', ') || '—'}</td></tr>)}</tbody>
    </table>
    <p style={{ color: 'var(--c-text-sub)', fontSize: 12, marginBottom: 0 }}>Mapped clause vocabulary observed: {covered.size ? Array.from(covered).join(', ') : 'none returned by this scan'}.</p>
  </section>;
}
