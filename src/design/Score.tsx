import { BandChip } from './Feedback';

export function Meter({ value, max = 100, tone = 'primary', label }: { value: number; max?: number; tone?: 'primary' | 'copper' | 'danger'; label?: string }) {
  const percentage = Math.max(0, Math.min(100, (value / max) * 100));
  return <div className="qa-meter-wrap">{label && <div className="qa-meter-label"><span>{label}</span><span className="qa-mono">{value}/{max}</span></div>}<div className="qa-meter" role="progressbar" aria-label={label ?? 'Progress'} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}><span className={`qa-meter-fill qa-meter-${tone}`} style={{ width: `${percentage}%` }} /></div></div>;
}

export function ScoreDial({ score, size = 180, label = 'Security Index' }: { score: number; size?: number; label?: string }) {
  const safeScore = Math.max(0, Math.min(100, score));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;
  return <div className="qa-score-dial" style={{ width: size, height: size }} aria-label={`${label} ${safeScore} out of 100`}><svg viewBox="0 0 120 120" aria-hidden="true"><circle className="qa-score-track" cx="60" cy="60" r={radius} /><circle className="qa-score-progress" cx="60" cy="60" r={radius} strokeDasharray={circumference} strokeDashoffset={offset} /></svg><div className="qa-score-dial-content"><span className="qa-mono-label qa-mono-label-primary">SI //</span><strong>{safeScore}</strong><span>{label}</span></div></div>;
}

export function ScoreSummary({ score }: { score: number }) {
  return <div className="qa-score-summary"><ScoreDial score={score} /><div><BandChip score={score} /><p>Composite assurance across zero trust, quantum, attack path, supply chain, and compliance evidence.</p></div></div>;
}
