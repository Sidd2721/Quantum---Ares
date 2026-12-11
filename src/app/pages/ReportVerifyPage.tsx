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
  return <main style={{ maxWidth: 720, margin: '0 auto', padding: '96px 24px', fontFamily: "'DM Sans', sans-serif" }}>
    <h1 style={{ color: 'var(--c-primary)', fontFamily: "'Syne', sans-serif" }}>Verify a QUANTUM-ARES report</h1>
    <p style={{ color: 'var(--c-text-sub)', lineHeight: 1.6 }}>Enter a shared report ID to check its hash and RSA signature. This page returns integrity metadata only; it does not expose infrastructure topology.</p>
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><input aria-label="Report ID" value={reportId} onChange={(event) => setReportId(event.target.value)} placeholder="Report ID" style={{ flex: 1, minWidth: 260, padding: 12 }} /><button type="button" onClick={() => void verify()} disabled={!reportId.trim()} style={{ padding: '12px 18px', background: 'var(--c-primary)', color: '#fff', border: 0, borderRadius: 8 }}>Verify report</button></div>
    {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
    {result && <section role="status" style={{ marginTop: 20, padding: 18, borderRadius: 10, background: result.valid ? 'rgba(22,163,74,0.08)' : 'rgba(185,28,28,0.08)', color: result.valid ? '#15803d' : '#b91c1c' }}><strong>{result.valid ? 'Valid signature and hash' : 'Verification failed'}</strong><p style={{ wordBreak: 'break-all', color: 'var(--c-text-sub)' }}>SHA-256: {result.sha256}</p><p>{result.message}</p></section>}
  </main>;
}
