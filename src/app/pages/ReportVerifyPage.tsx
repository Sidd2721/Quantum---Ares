import { useState } from 'react';
import { Fingerprint, ShieldCheck } from 'lucide-react';
import { Button, ErrorState, Input, PageHeader, Panel, SignedSeal } from '../../design';
import { scanService } from '../../services/scan.service';
import { normalizeApiError } from '../../services/api';

export function ReportVerifyPage() {
  const [reportId, setReportId] = useState('');
  const [result, setResult] = useState<{ valid: boolean; message: string; sha256: string } | null>(null);
  const [error, setError] = useState('');
  const verify = async () => { setError(''); setResult(null); try { setResult(await scanService.publicVerifyReport(reportId.trim())); } catch (reason) { setError(normalizeApiError(reason).message); } };
  return <main className="qa-page qa-verify-page"><PageHeader eyebrow="Public evidence verification" title="Verify a QUANTUM-ARES report" description="Enter a shared report ID to check its hash and RSA signature. Integrity metadata is returned without exposing infrastructure topology." /><Panel eyebrow="Integrity check" title="Report signature" description="Verification is read-only and can be performed by anyone with the report identifier." className="qa-verify-panel"><div className="qa-verify-form"><Input label="Report ID" value={reportId} onChange={(event) => setReportId(event.target.value)} placeholder="e.g. report_01H…" autoComplete="off" /><Button type="button" disabled={!reportId.trim()} onClick={() => void verify()}><Fingerprint size={15} aria-hidden="true" />Verify report</Button></div>{error && <ErrorState description={error} />}{result && <section role="status" className={`qa-verify-result${result.valid ? ' is-valid' : ' is-invalid'}`}><SignedSeal valid={result.valid} label={result.valid ? 'Valid signature and hash' : 'Verification failed'} /><p><strong>SHA-256</strong><span>{result.sha256}</span></p><p>{result.message}</p>{result.valid && <ShieldCheck size={18} aria-label="Report integrity verified" />}</section>}</Panel></main>;
}
