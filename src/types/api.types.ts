export type ScanStatus = "pending" | "running" | "complete" | "failed";

export interface AuthResponseV1 {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  accessToken?: string;
  refreshToken?: string;
}

export interface HealthResponseV1 {
  status: string;
  db: string;
  fts: string;
  version?: string;
}

export interface ScanSummaryV1 {
  id: string;
  name: string;
  status: ScanStatus;
  security_index: number;
  created_at: string | null;
}

export interface ScanStageV1 { name: string; state: 'pending' | 'running' | 'complete' | 'failed'; }

export interface ScanStatusV1 {
  status: ScanStatus;
  progress: number;
  current_stage?: string | null;
  error?: { code: string; message: string } | null;
  stage?: string | null;
  stages?: ScanStageV1[];
  percent?: number;
}

export interface ScanDetailV1 {
  id: string;
  org_id: string;
  name: string;
  status: ScanStatus;
  graph_json: { nodes: unknown[]; edges: unknown[] };
  findings: Record<string, unknown>[];
  security_index: number;
  score_breakdown: Record<string, number>;
  risk_summary: Record<string, unknown>;
  ai_opinions: Record<string, unknown>;
  auto_fix_patches: Record<string, unknown>[];
  created_at: string | null;
  completed_at: string | null;
  error?: string | null;
  stage?: string | null;
  stages?: ScanStageV1[];
  percent?: number;
}

export interface ScanListResponseV1 {
  scans: ScanSummaryV1[];
  total: number;
  page: number;
  limit: number;
}

export interface PatchListV1 {
  patches: Record<string, unknown>[];
  total: number;
}

export interface OpinionResponseV1 {
  opinion: string;
  confidence: number;
  ciso_summary: string;
  tier?: number;
  sources?: string[];
}

export interface ApiErrorV1 {
  error: { code: string; message: string };
}
