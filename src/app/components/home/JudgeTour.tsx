import { useEffect, useState } from 'react';

const STEPS = [
  ['Security Index', 'Start with the answer: the score and its band.'],
  ['Attack path', 'See how an exposed node can reach a sensitive target.'],
  ['Quantum risk', 'Review QVI and HNDL exposure in plain language.'],
  ['Compliance', 'Map findings to NIST, DPDP, and RBI controls.'],
  ['Auto-fix delta', 'Project a remediation without changing infrastructure.'],
  ['Signed report', 'Download evidence and verify its signature.'],
];

export function JudgeTour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => { if (!open) setStep(0); }, [open]);
  if (!open) return null;
  const finish = () => { localStorage.setItem('qa-tour-dismissed', 'true'); onClose(); };
  return <div role="dialog" aria-modal="true" aria-labelledby="tour-title" style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'color-mix(in srgb, var(--qa-void) 55%, transparent)', display: 'grid', placeItems: 'center', padding: 24 }}>
    <div style={{ width: 'min(520px, 100%)', background: 'var(--c-bg-card)', borderRadius: 16, padding: 28, border: '1px solid var(--c-border)', boxShadow: '0 20px 60px color-mix(in srgb, var(--qa-void) 25%, transparent)' }}>
      <div style={{ color: 'var(--c-accent)', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>JUDGE MODE · {step + 1}/{STEPS.length}</div>
      <h2 id="tour-title" style={{ color: 'var(--c-primary)', fontFamily: "var(--qa-font-display)" }}>{STEPS[step][0]}</h2>
      <p style={{ color: 'var(--c-text-sub)', lineHeight: 1.6 }}>{STEPS[step][1]}</p>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 24 }}>
        <button type="button" onClick={finish} style={{ border: 0, background: 'transparent', color: 'var(--c-text-sub)', padding: 10, cursor: 'pointer' }}>Skip tour</button>
        <button type="button" autoFocus onClick={() => step === STEPS.length - 1 ? finish() : setStep((current) => current + 1)} style={{ border: 0, borderRadius: 8, background: 'var(--c-primary)', color: 'var(--qa-text)', padding: '10px 18px', cursor: 'pointer' }}>{step === STEPS.length - 1 ? 'Finish' : 'Next'}</button>
      </div>
    </div>
  </div>;
}
