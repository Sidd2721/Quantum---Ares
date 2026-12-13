import { AlertCircle, Check, CircleAlert, Info, ShieldCheck, X } from 'lucide-react';
import type { ReactNode } from 'react';

const severity = {
  critical: { label: 'Critical', icon: CircleAlert, className: 'critical' },
  high: { label: 'High', icon: CircleAlert, className: 'high' },
  medium: { label: 'Medium', icon: AlertCircle, className: 'medium' },
  low: { label: 'Low', icon: Info, className: 'low' },
  pass: { label: 'Pass', icon: Check, className: 'pass' },
  info: { label: 'Info', icon: Info, className: 'info' },
} as const;

export function SeverityPill({ level, label }: { level: keyof typeof severity; label?: string }) {
  const item = severity[level];
  const Icon = item.icon;
  return <span className={`qa-severity-pill qa-severity-${item.className}`}><Icon size={14} aria-hidden="true" /><span>{label ?? item.label}</span></span>;
}

export function BandChip({ score }: { score: number }) {
  const label = score >= 80 ? 'Resilient' : score >= 60 ? 'Guarded' : score >= 40 ? 'Exposed' : 'Critical';
  const tone = score >= 80 ? 'pass' : score >= 60 ? 'medium' : score >= 40 ? 'high' : 'critical';
  return <SeverityPill level={tone} label={`Band · ${label}`} />;
}

export function EmptyState({ title, description, action, icon }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return <div className="qa-empty-state"><div className="qa-blueprint-mark" aria-hidden="true">{icon ?? <ShieldCheck size={28} />}</div><h2>{title}</h2><p>{description}</p>{action}</div>;
}

export function ErrorState({ title = 'Something interrupted this view', description, action }: { title?: string; description: string; action?: ReactNode }) {
  return <div className="qa-error-state" role="alert"><CircleAlert size={20} aria-hidden="true" /><div><h2>{title}</h2><p>{description}</p>{action}</div></div>;
}

export function Skeleton({ width = '100%', height = 16, className = '' }: { width?: number | string; height?: number | string; className?: string }) {
  return <span className={`qa-design-skeleton ${className}`.trim()} aria-hidden="true" style={{ width, height }} />;
}

export function SignedSeal({ valid = true, label }: { valid?: boolean; label?: string }) {
  return <div className={`qa-signed-seal ${valid ? 'qa-signed-seal-valid' : 'qa-signed-seal-invalid'}`} aria-label={label ?? (valid ? 'Signature verified' : 'Signature invalid')}><ShieldCheck size={18} aria-hidden="true" /><span>{label ?? (valid ? 'Signed · Verified' : 'Signature invalid')}</span></div>;
}

export function KeyHint({ children }: { children: ReactNode }) {
  return <kbd className="qa-key-hint">{children}</kbd>;
}

export function Toast({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) {
  return <div className="qa-design-toast" role="status" aria-live="polite"><Info size={16} aria-hidden="true" /><span>{children}</span>{onDismiss && <button type="button" aria-label="Dismiss notification" onClick={onDismiss}><X size={16} aria-hidden="true" /></button>}</div>;
}
