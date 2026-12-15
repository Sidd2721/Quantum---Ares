import { AlertTriangle, Eye, EyeOff, Pause, Play, RotateCcw, Search, X, ZoomIn, ZoomOut } from 'lucide-react';

type GraphControlRailProps = {
  autoRotate: boolean;
  labelsVisible: boolean;
  riskOnly?: boolean;
  searchQuery?: string;
  onAutoRotateChange: (enabled: boolean) => void;
  onLabelsChange: (visible: boolean) => void;
  onRiskOnlyChange?: (enabled: boolean) => void;
  onSearchChange?: (query: string) => void;
  onReset: () => void;
  onZoom: (delta: number) => void;
};

export function GraphControlRail({
  autoRotate,
  labelsVisible,
  riskOnly = false,
  searchQuery = '',
  onAutoRotateChange,
  onLabelsChange,
  onRiskOnlyChange,
  onSearchChange,
  onReset,
  onZoom,
}: GraphControlRailProps) {
  return (
    <div className="qa-three-d-graph-toolbar" aria-label="3D graph controls">
      <div className="qa-three-d-graph-toolbar-copy">
        <span className="qa-three-d-graph-toolbar-kicker">INTERACTIVE TOPOLOGY / 3D</span>
        <strong>Trace the signal surface</strong>
      </div>
      <div className="qa-three-d-graph-toolbar-actions">
        {onSearchChange && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 32,
              padding: '0 10px',
              borderRadius: 8,
              border: '1px solid var(--qa-line-strong)',
              background: 'var(--qa-raised)',
            }}
          >
            <Search size={13} aria-hidden="true" style={{ color: 'var(--qa-muted)' }} />
            <input
              type="text"
              aria-label="Find node in 3D graph"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Find asset..."
              style={{
                width: 120,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'var(--qa-text)',
                fontSize: 12,
              }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear 3D search"
                onClick={() => onSearchChange('')}
                style={{ background: 'none', border: 'none', color: 'var(--qa-muted)', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
              >
                <X size={12} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        {onRiskOnlyChange && (
          <button
            type="button"
            className={`qa-three-d-graph-control${riskOnly ? ' is-active' : ''}`}
            onClick={() => onRiskOnlyChange(!riskOnly)}
            aria-pressed={riskOnly}
            title="Show only high-risk attack paths"
          >
            <AlertTriangle size={14} aria-hidden="true" />
            <span>Risk Paths</span>
          </button>
        )}
        <button type="button" className="qa-three-d-graph-control" onClick={onReset} title="Reset graph view">
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset</span>
        </button>
        <button
          type="button"
          className="qa-three-d-graph-control qa-three-d-graph-icon-control"
          onClick={() => onZoom(-0.14)}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="qa-three-d-graph-control qa-three-d-graph-icon-control"
          onClick={() => onZoom(0.14)}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`qa-three-d-graph-control${labelsVisible ? ' is-active' : ''}`}
          onClick={() => onLabelsChange(!labelsVisible)}
          aria-pressed={labelsVisible}
          title={labelsVisible ? 'Hide node labels' : 'Show node labels'}
        >
          {labelsVisible ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
          <span>Labels</span>
        </button>
        <button
          type="button"
          className={`qa-three-d-graph-control${autoRotate ? ' is-active' : ''}`}
          onClick={() => onAutoRotateChange(!autoRotate)}
          aria-pressed={autoRotate}
          title={autoRotate ? 'Pause automatic orbit' : 'Start automatic orbit'}
        >
          {autoRotate ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          <span>{autoRotate ? 'Orbiting' : 'Paused'}</span>
        </button>
      </div>
    </div>
  );
}
