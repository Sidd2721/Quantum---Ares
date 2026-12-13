import { useState } from 'react';
import { scanService } from '../../services/scan.service';
import { normalizeApiError } from '../../services/api';

export function ReportVerifyPage() {
  const [reportId, setReportId] = useState('');
  const [result, setResult] = useState<{ valid: boolean; message: string; sha256: string } | null>(null);
  const [error, setError] = useState('');
  const verify = async () => {
    setError(''); setResult(null);
    try { setResult(await scanService.publicVerifyReport(reportId.trim())); }
    catch (reason) { setError(normalizeApiError(reason).message); }
  };
  return <main className="qa-page qa-liquid-page" style={{ maxWidth: 840 }}>
    <p className="qa-page-kicker">Public evidence verification</p>
    <h1 className="qa-page-title">Verify a QUANTUM-ARES report</h1>
    <p className="qa-page-subtitle">Enter a shared report ID to check its hash and RSA signature. This page returns integrity metadata only; it does not expose infrastructure topology.</p>
    <section className="qa-panel" style={{ marginTop: 28, padding: 24 }}><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><input aria-label="Report ID" value={reportId} onChange={(event) => setReportId(event.target.value)} placeholder="Report ID" style={{ flex: 1, minWidth: 260, padding: 12 }} /><button className="qa-primary-action" type="button" onClick={() => void verify()} disabled={!reportId.trim()}>Verify report</button></div>
    {error && <p role="alert" style={{ color: 'var(--qa-danger)' }}>{error}</p>}
    {result && <section role="status" style={{ marginTop: 20, padding: 18, borderRadius: 10, background: result.valid ? 'color-mix(in srgb, var(--qa-success) 8%, transparent)' : 'color-mix(in srgb, var(--qa-danger) 8%, transparent)', color: result.valid ? 'var(--qa-success)' : 'var(--qa-danger)' }}><strong>{result.valid ? 'Valid signature and hash' : 'Verification failed'}</strong><p style={{ wordBreak: 'break-all', color: 'var(--c-text-sub)' }}>SHA-256: {result.sha256}</p><p>{result.message}</p></section>}
    </section></main>;
}
