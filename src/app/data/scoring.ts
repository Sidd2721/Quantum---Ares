export const SCORE_BANDS = [
  { name: 'Critical', min: 0, max: 39, color: 'var(--qa-danger)' },
  { name: 'Poor', min: 40, max: 59, color: 'var(--qa-danger)' },
  { name: 'Fair', min: 60, max: 69, color: 'var(--qa-warning)' },
  { name: 'Good', min: 70, max: 84, color: 'var(--qa-primary)' },
  { name: 'Excellent', min: 85, max: 100, color: 'var(--qa-success)' },
] as const;

export function scoreBand(score: number) {
  const bounded = Math.max(0, Math.min(100, Math.round(score)));
  return SCORE_BANDS.find((band) => bounded >= band.min && bounded <= band.max) || SCORE_BANDS[0];
}

export function securityIndex(scores: { zeroTrust: number; quantumVuln: number; attackPath: number; supplyChain: number; compliance: number }) {
  return Math.round((scores.zeroTrust * 0.35) + ((100 - scores.quantumVuln) * 0.2) + (scores.attackPath * 0.25) + (scores.supplyChain * 0.1) + (scores.compliance * 0.1));
}
