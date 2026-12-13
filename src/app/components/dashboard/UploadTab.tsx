import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { UploadCloud, CheckCircle, Loader, Landmark, Hospital, Building2, Check } from 'lucide-react';
import { ValidationResults } from '../results/ValidationResults';
import { useGraphContext } from '../../hooks/useGraphContext';
import { useSessions } from '../../hooks/useSessions';
import { useScanPolling } from '../../hooks/useScanPolling';
import { normalizeApiError } from '../../../services/api';

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
  textMuted: 'var(--c-text-muted)',
};

const ENGINES = [
  { id: 'zero_trust', name: 'Zero-Trust Engine' },
  { id: 'quantum', name: 'Quantum Risk Engine' },
  { id: 'attack_path', name: 'Attack Path Engine' },
  { id: 'supply_chain', name: 'Supply Chain Engine' },
  { id: 'compliance', name: 'Compliance Engine' },
];

const DEMO_SCENARIOS = [
  { icon: Landmark, label: 'Load Bank Demo', name: 'bank.json' },
  { icon: Hospital, label: 'Load Hospital Demo', name: 'hospital.json' },
  { icon: Building2, label: 'Load Government Demo', name: 'government.json' },
];

type Stage = 'idle' | 'processing' | 'done';

export function UploadTab() {
  const [stage, setStage] = useState<Stage>('idle');
  const [sessionName, setSessionName] = useState('');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [demoStarted, setDemoStarted] = useState(false);
  const [searchParams] = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);

  const { loadSession } = useGraphContext();
  const { validateInfra } = useSessions();
  const { progress, engineStatuses, isComplete, status, timedOut, error: pollingError, stage: scanStage, stages: scanStages, elapsedMs } = useScanPolling(activeSessionId);

  const startValidation = async (name: string, file: File | null, demo: string | null) => {
    setUploadError(null);
    if (file) {
      const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      if (!['.json', '.yaml', '.yml', '.tf'].includes(extension)) {
        setUploadError('Upload a .json, .yaml, .yml, or .tf file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setUploadError('Uploaded file exceeds the 10 MB limit');
        return;
      }
    }
    setSessionName(name);
    setStage('processing');

    try {
      const formData = new FormData();
      if (file) formData.append('file', file);
      if (demo) formData.append('demo', demo);

      const sid = await validateInfra(formData);
      setActiveSessionId(sid);
    } catch (error) {
      setStage('idle');
      setUploadError(normalizeApiError(error).message);
    }
  };

  useEffect(() => {
    const demo = searchParams.get('demo');
    if (stage === 'idle' && !demoStarted && demo && ['bank', 'hospital', 'government'].includes(demo)) {
      setDemoStarted(true);
      void startValidation(`${demo[0].toUpperCase()}${demo.slice(1)} demo`, null, `${demo}.json`);
    }
  }, [demoStarted, searchParams, stage]);

  useEffect(() => {
    if (isComplete && activeSessionId) {
      void loadSession(activeSessionId).then(() => setStage('done')).catch((error) => setUploadError(normalizeApiError(error).message));
    }
  }, [isComplete, activeSessionId, loadSession]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) startValidation(file.name.replace(/\.(json|yaml|tf)$/, ''), file, null);
  };

  const elapsedLabel = `${(elapsedMs / 1000).toFixed(1)}s elapsed`;

  if (stage === 'done') {
    return (
      <div className="qa-page qa-liquid-page" style={{ fontFamily: "var(--qa-font-body)" }}>
        <button
          onClick={() => { setStage('idle'); setActiveSessionId(null); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'none', border: 'none', color: C.blue,
            cursor: 'pointer', fontSize: 14, fontWeight: 600,
            marginBottom: 24, fontFamily: "var(--qa-font-body)", padding: 0,
          }}
        >
          ← New Validation
        </button>
        <ValidationResults sessionName={sessionName} />
      </div>
    );
  }

  return (
    <div className="qa-page qa-liquid-page" style={{ fontFamily: "var(--qa-font-body)" }}>
      <style>{`
        .upload-zone {
          border: 2px dashed color-mix(in srgb, var(--qa-primary) 30%, transparent);
          border-radius: 16px;
          padding: 60px 40px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s;
          background: var(--c-gradient-surface);
        }
        .upload-zone:hover, .upload-zone.drag-over {
          border-color: ${C.blue};
          background: ${C.blueLight};
          box-shadow: 0 0 30px color-mix(in srgb, var(--qa-primary) 8%, transparent);
        }
        .qa-demo-btn {
          padding: 12px 20px;
          border-radius: 8px;
          border: 1.5px solid color-mix(in srgb, var(--qa-void) 15%, transparent);
          background: var(--c-bg-elevated);
          color: ${C.navy};
          font-size: 14px;
          font-family: var(--qa-font-body);
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 1px 4px color-mix(in srgb, var(--qa-void) 6%, transparent);
        }
        .qa-demo-btn:hover { border-color: ${C.blue}; background: ${C.blueLight}; }
        .qa-demo-btn:active { transform: scale(0.97); }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      {/* Drop Zone */}
      {uploadError && <div role="alert" style={{ maxWidth: 600, margin: '0 auto 20px', padding: '12px 16px', borderRadius: 8, color: 'var(--qa-danger)', background: 'color-mix(in srgb, var(--qa-danger) 6%, transparent)', border: '1px solid color-mix(in srgb, var(--qa-danger) 20%, transparent)' }}>{uploadError}</div>}
      <div
        className={`upload-zone${dragOver ? ' drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        style={{ maxWidth: 600, margin: '0 auto 40px' }}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".json,.yaml,.yml,.tf"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) startValidation(file.name.replace(/\.(json|yaml|yml|tf)$/, ''), file, null);
          }}
        />
        <div style={{ width: 64, height: 64, background: C.blueLight, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <UploadCloud size={32} color={C.blue} />
        </div>
        <div style={{ fontFamily: "var(--qa-font-display)", fontSize: 20, fontWeight: 700, color: C.navy, marginBottom: 8 }}>
          Drop your infrastructure file here
        </div>
        <div style={{ color: C.textSub, fontSize: 14, marginBottom: 8 }}>
          Supports JSON, YAML, Terraform (.tf)
        </div>
        <span style={{ color: C.blue, fontSize: 14, textDecoration: 'underline', cursor: 'pointer' }}>
          or click to browse
        </span>
      </div>

      {/* Demo scenarios */}
      {stage === 'idle' && (
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <div style={{ color: C.textSub, fontSize: 14, textAlign: 'center', marginBottom: 16 }}>
            Or try a demo scenario:
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            {DEMO_SCENARIOS.map((s) => (
              <button key={s.label} className="qa-demo-btn" onClick={() => startValidation(s.label.split('Load ')[1], null, s.name)}>
                <s.icon size={18} aria-hidden="true" />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Processing panel */}
      {stage === 'processing' && (
        <div className="qa-panel" style={{ maxWidth: 560, margin: '0 auto', background: C.card, padding: 32 }}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ color: C.textSub, fontSize: 12 }}>Session ID: <span style={{ color: C.blue }}>{activeSessionId || 'Connecting...'}</span></span>
              <span style={{ color: C.blue, fontSize: 13, fontWeight: 700 }}>{progress}%</span>
            </div>
            <div style={{ height: 6, background: 'color-mix(in srgb, var(--qa-primary) 12%, transparent)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                background: `linear-gradient(90deg, ${C.navy}, ${C.blue})`,
                borderRadius: 3, width: `${progress}%`, transition: 'width 0.4s ease',
              }} />
            </div>
          </div>

          <div aria-label="Scan stages" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8, marginBottom: 20 }}>
            {scanStages.map((item) => (
              <div key={item.name} style={{ border: `1px solid ${item.state === 'running' ? C.blue : C.border}`, borderRadius: 8, padding: '8px 10px', background: item.state === 'running' ? C.blueLight : C.card }}>
                <div style={{ fontSize: 11, color: C.textSub, textTransform: 'capitalize' }}>{item.name.replace('-', ' ')}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: item.state === 'failed' ? 'var(--qa-danger)' : item.state === 'complete' ? 'var(--qa-success)' : item.state === 'running' ? C.blue : C.textMuted }}>{item.state}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: C.textSub, fontSize: 12, marginBottom: 16 }}>
            <span>Current stage: <strong style={{ color: C.navy, textTransform: 'capitalize' }}>{scanStage.replace('-', ' ')}</strong></span>
            <span>{elapsedLabel}</span>
          </div>

          {(pollingError || timedOut || status === 'failed') && <div role="alert" style={{ marginBottom: 20, padding: '12px 14px', borderRadius: 8, color: 'var(--qa-danger)', background: 'color-mix(in srgb, var(--qa-danger) 6%, transparent)', border: '1px solid color-mix(in srgb, var(--qa-danger) 20%, transparent)' }}>{pollingError || 'The scan failed.'}</div>}

          {(pollingError || timedOut || status === 'failed') && <button type="button" onClick={() => { setStage('idle'); setActiveSessionId(null); }} style={{ marginBottom: 16, padding: '9px 14px', borderRadius: 8, border: `1px solid ${C.blue}`, background: C.card, color: C.blue, cursor: 'pointer' }}>Start a new scan</button>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ENGINES.map((eng) => {
              const status = engineStatuses[eng.id] || 'PENDING'; // PENDING, RUNNING, COMPLETE
              const done = status === 'COMPLETE';
              const running = status === 'RUNNING';
              return (
                <div key={eng.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {done ? <CheckCircle size={20} color="var(--qa-success)" /> :
                      running ? <Loader size={18} color={C.blue} style={{ animation: 'spin 1s linear infinite' }} /> :
                        <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid color-mix(in srgb, var(--qa-void) 20%, transparent)` }} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <span style={{ color: done ? C.navy : running ? C.textMuted : C.textSub, fontSize: 14, fontWeight: done ? 500 : 400 }}>
                      {eng.name}
                    </span>
                    {done && <span style={{ color: 'var(--qa-success)', fontSize: 12, marginLeft: 8 }}><Check size={13} aria-hidden="true" /> Analysis Complete</span>}
                    {running && <span style={{ color: C.blue, fontSize: 12, marginLeft: 8 }}>Analyzing...</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
