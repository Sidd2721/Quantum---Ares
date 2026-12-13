import { Activity, Check, CircleDashed, LockKeyhole, Network, Radar, ScanSearch } from 'lucide-react';

const SYNC_STEPS = [
  { label: 'Topology intake', detail: '6 nodes / 5 links', icon: Network, state: 'complete' },
  { label: 'Signal engines', detail: '5 validators primed', icon: Radar, state: 'complete' },
  { label: 'Evidence chain', detail: 'Hash-ready output', icon: LockKeyhole, state: 'ready' },
];

export function ProjectSyncPanel({ backendState, demoBusy }: { backendState: 'checking' | 'ready' | 'offline'; demoBusy: boolean }) {
  const syncLabel = demoBusy ? 'Demo handoff active' : backendState === 'ready' ? 'Backend connected' : backendState === 'offline' ? 'Local sample mode' : 'Checking local API';
  const evidenceState = backendState === 'offline' ? 'attention' : demoBusy ? 'ready' : 'complete';
  return (
    <aside className="qa-project-sync" aria-label="QUANTUM-ARES project synchronization status">
      <div className="qa-project-sync-header"><div><span className="qa-project-sync-eyebrow">PROJECT SYNC / LIVE</span><h2>One control surface for architecture assurance.</h2></div><span className={`qa-project-sync-pulse is-${backendState}`} aria-live="polite"><i /> {syncLabel}</span></div>
      <div className="qa-project-sync-body">
        <div className="qa-project-sync-steps">{SYNC_STEPS.map((step, index) => { const Icon = step.icon; const state = index === 2 ? evidenceState : step.state; return <div className="qa-project-sync-step" key={step.label}><span className={`qa-project-sync-icon is-${state}`}><Icon size={15} aria-hidden="true" /></span><span><strong>{step.label}</strong><small>{index === 1 && demoBusy ? 'Validation handoff running' : index === 2 && backendState === 'offline' ? 'Local evidence only' : step.detail}</small></span>{state === 'attention' ? <span className="qa-project-sync-attention">!</span> : <Check size={13} aria-hidden="true" />}</div>; })}</div>
        <div className="qa-project-sync-metrics"><div><span>CAPABILITIES</span><strong>06</strong><small>core signals</small></div><div><span>ENGINES</span><strong>05</strong><small>deterministic</small></div><div><span>OUTPUT</span><strong>RSA</strong><small>verifiable</small></div></div>
      </div>
      <div className="qa-project-sync-footer"><span><Activity size={13} aria-hidden="true" /> Coordinated evidence pipeline</span><span><ScanSearch size={13} aria-hidden="true" /> Read before you ship</span><CircleDashed size={14} aria-hidden="true" /></div>
    </aside>
  );
}
