import { useEffect, useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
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
    try {
      const response = await scanService.reports();
      setReports(response.reports || []);
      setError('');
    } catch (loadError) {
      setError(normalizeApiError(loadError).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const download = async (report: Report) => {
    try {
      const blob = await scanService.downloadReport(report.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `quantum-ares-${report.id}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(normalizeApiError(downloadError).message);
    }
  };

  const verify = async (report: Report) => {
    try {
      const result = await scanService.verifyReport(report.id);
      setVerified(result.valid ? `${report.id}: signature and hash valid` : `${report.id}: verification failed`);
    } catch (verifyError) { setError(normalizeApiError(verifyError).message); }
  };

  return (
    <div style={{ padding: 32, fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ background: 'var(--c-bg-card)', border: '1px solid var(--c-border)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: 24, borderBottom: '1px solid var(--c-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <FileText size={20} color="var(--c-accent)" />
            <div><h1 style={{ margin: 0, fontSize: 18, color: 'var(--c-primary)' }}>Signed reports</h1><p style={{ margin: '4px 0 0', color: 'var(--c-text-sub)', fontSize: 13 }}>RSA-signed PDF evidence with hash verification.</p></div>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} style={{ padding: '8px 12px' }}>{loading ? <Loader2 size={14} /> : 'Refresh'}</button>
        </div>
        {error && <p role="alert" style={{ padding: 24, color: '#b91c1c' }}>{error}</p>}
        {verified && <p role="status" style={{ padding: '12px 24px', color: '#15803d' }}>{verified}</p>}
        {loading ? <p style={{ padding: 32 }}>Loading reports…</p> : reports.length === 0 ? <p style={{ padding: 32, color: 'var(--c-text-sub)' }}>No reports yet. Generate one from a completed scan.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={{ textAlign: 'left', padding: 16 }}>Name</th><th style={{ textAlign: 'left', padding: 16 }}>Created</th><th style={{ textAlign: 'left', padding: 16 }}>Anchor</th><th style={{ padding: 16 }}>Action</th></tr></thead>
            <tbody>{reports.map((report) => <tr key={report.id} style={{ borderTop: '1px solid var(--c-border)' }}>
              <td style={{ padding: 16 }}>{report.name}</td>
              <td style={{ padding: 16 }}>{report.created_at ? new Date(report.created_at).toLocaleString() : '—'}</td>
              <td style={{ padding: 16 }}>{report.anchor_status || 'not_anchored'}</td>
              <td style={{ padding: 16, textAlign: 'right', display: 'flex', gap: 8, justifyContent: 'end' }}><button type="button" onClick={() => void verify(report)}>Verify</button><button type="button" onClick={() => void download(report)}><Download size={14} /> Download PDF</button></td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}
