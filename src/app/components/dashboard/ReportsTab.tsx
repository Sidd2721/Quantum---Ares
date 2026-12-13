import { useEffect, useState } from 'react';
import { Download, FileCheck2, FileText, RefreshCw } from 'lucide-react';
import { Button, EmptyState, ErrorState, MonoLabel, PageHeader, Panel, SignedSeal, Skeleton } from '../../../design';
import { normalizeApiError } from '../../../services/api';
import { scanService } from '../../../services/scan.service';

type Report = { id: string; session_id: string; name: string; created_at: string | null; sha256?: string; anchor_status?: string };

export function ReportsTab() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try { const response = await scanService.reports(); setReports(response.reports || []); setError(''); } catch (loadError) { setError(normalizeApiError(loadError).message); } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const download = async (report: Report) => {
    try { const blob = await scanService.downloadReport(report.id); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `quantum-ares-${report.id}.pdf`; anchor.click(); URL.revokeObjectURL(url); } catch (downloadError) { setError(normalizeApiError(downloadError).message); }
  };

  const verify = async (report: Report) => {
    try { const result = await scanService.verifyReport(report.id); setVerified(result.valid ? `${report.id}: signature and hash valid` : `${report.id}: verification failed`); } catch (verifyError) { setError(normalizeApiError(verifyError).message); }
  };

  return (
    <div className="qa-page qa-reports-page">
      <PageHeader eyebrow="Workspace / evidence" title="Signed reports" description="Download RSA-signed PDF evidence, inspect its hash, and verify the report before sharing it with auditors or regulators." actions={<Button type="button" variant="secondary" loading={loading} onClick={() => void load()}><RefreshCw size={15} aria-hidden="true" />Refresh archive</Button>} />
      {error && <ErrorState description={error} />}
      {verified && <div className="qa-report-verification" role="status"><FileCheck2 size={17} aria-hidden="true" /><span>{verified}</span></div>}
      <Panel title="Evidence archive" eyebrow={`${reports.length} reports`} description="Reports are generated from completed validation sessions and retain their verification metadata." className="qa-reports-panel">
        {loading ? <div className="qa-report-loading" role="status"><Skeleton height={20} /><Skeleton height={20} /><Skeleton height={20} /></div> : reports.length === 0 ? <EmptyState title="No reports yet" description="Generate a report from a completed scan to create a signed evidence artifact." icon={<FileText size={26} aria-hidden="true" />} /> : <div className="qa-data-table-scroll"><table className="qa-data-table qa-reports-table"><thead><tr><th scope="col">Name</th><th scope="col">Created</th><th scope="col">Anchor</th><th scope="col">Verification</th><th scope="col">Action</th></tr></thead><tbody>{reports.map((report) => <tr key={report.id}><td><strong className="qa-data-primary">{report.name}</strong><span className="qa-data-secondary">{report.id}</span></td><td>{report.created_at ? new Date(report.created_at).toLocaleString() : '—'}</td><td><MonoLabel tone={report.anchor_status === 'anchored' ? 'primary' : 'muted'}>{report.anchor_status || 'not_anchored'}</MonoLabel></td><td><SignedSeal label="Hash on record" /></td><td><div className="qa-data-actions"><Button type="button" variant="secondary" onClick={() => void verify(report)}><FileCheck2 size={14} aria-hidden="true" />Verify</Button><Button type="button" onClick={() => void download(report)}><Download size={14} aria-hidden="true" />Download PDF</Button></div></td></tr>)}</tbody></table></div>}
      </Panel>
    </div>
  );
}
