import type { OpinionResponseV1, PatchListV1, ScanDetailV1, ScanListResponseV1, ScanStatusV1 } from '../types/api.types';
import { api } from './api';

export interface QueueResponse { scan_id: string; status: 'pending' | 'running' | 'complete' | 'failed'; message: string; }

export const scanService = {
  list(page = 1, limit = 20, q?: string, signal?: AbortSignal) {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (q) query.set('q', q);
    return api.get<ScanListResponseV1>(`/scans?${query.toString()}`, signal);
  },
  queue(formData: FormData, signal?: AbortSignal) {
    return api.post<QueueResponse>('/validate', formData, signal);
  },
  queueDemo(name: string, signal?: AbortSignal) {
    const formData = new FormData();
    formData.append('demo', `${name.replace(/\.json$/i, '')}.json`);
    return this.queue(formData, signal);
  },
  status(id: string, signal?: AbortSignal) {
    return api.get<ScanStatusV1>(`/scans/${encodeURIComponent(id)}/status`, signal);
  },
  detail(id: string, signal?: AbortSignal) {
    return api.get<ScanDetailV1>(`/scans/${encodeURIComponent(id)}`, signal);
  },
  delete(id: string) {
    return api.delete(`/scans/${encodeURIComponent(id)}`);
  },
  patches(id: string, signal?: AbortSignal) {
    return api.get<PatchListV1>(`/scans/${encodeURIComponent(id)}/patches`, signal);
  },
  fixes(signal?: AbortSignal) {
    return api.get<PatchListV1>('/autofix', signal);
  },
  opinion(id: string, signal?: AbortSignal) {
    return api.get<OpinionResponseV1>(`/scans/${encodeURIComponent(id)}/opinion`, signal);
  },
  whatIf(sessionId: string, fixes: string[]) {
    return api.post<{ projected_scores: Record<string, number>; delta: Record<string, number> }>('/whatif', { session_id: sessionId, fixes });
  },
  autoFix(sessionId: string, fixes: string[]) {
    return api.post<{ updated_scores: Record<string, number>; delta: Record<string, number>; remaining_violations: number }>('/autofix', { session_id: sessionId, fix_ids: fixes });
  },
  reports(signal?: AbortSignal) {
    return api.get<{ reports: Array<{ id: string; session_id: string; name: string; created_at: string | null; sha256: string; anchor_status: string }>; total: number }>('/reports', signal);
  },
  createReport(sessionId: string) {
    return api.post<{ report_id: string; session_id: string; sha256: string }>('/reports', { session_id: sessionId });
  },
  downloadReport(reportId: string, signal?: AbortSignal) {
    return api.download(`/reports/${encodeURIComponent(reportId)}/download`, signal);
  },
  verifyReport(reportId: string) {
    return api.post<{ valid: boolean; message: string; sha256: string; anchor_status?: string }>('/reports/verify', { report_id: reportId });
  },
  publicVerifyReport(reportId: string) {
    return api.get<{ valid: boolean; report_id: string; message: string; sha256: string; anchor_status?: string }>(`/reports/public-verify/${encodeURIComponent(reportId)}`);
  },
  health(signal?: AbortSignal) {
    return api.get<{ status: string; db: string; fts: string; version?: string }>('/health', signal);
  },
};
