import { Eye, EyeOff, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

type GraphControlRailProps = {
  autoRotate: boolean;
  labelsVisible: boolean;
  onAutoRotateChange: (enabled: boolean) => void;
  onLabelsChange: (visible: boolean) => void;
  onReset: () => void;
  onZoom: (delta: number) => void;
};

export function GraphControlRail({ autoRotate, labelsVisible, onAutoRotateChange, onLabelsChange, onReset, onZoom }: GraphControlRailProps) {
  return (
    <div className="qa-three-d-graph-toolbar" aria-label="3D graph controls">
      <div className="qa-three-d-graph-toolbar-copy">
        <span className="qa-three-d-graph-toolbar-kicker">INTERACTIVE TOPOLOGY / 3D</span>
        <strong>Trace the signal surface</strong>
      </div>
      <div className="qa-three-d-graph-toolbar-actions">
        <button type="button" className="qa-three-d-graph-control" onClick={onReset} title="Reset graph view">
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset</span>
        </button>
        <button type="button" className="qa-three-d-graph-control qa-three-d-graph-icon-control" onClick={() => onZoom(-0.12)} aria-label="Zoom out" title="Zoom out">
          <ZoomOut size={15} aria-hidden="true" />
        </button>
        <button type="button" className="qa-three-d-graph-control qa-three-d-graph-icon-control" onClick={() => onZoom(0.12)} aria-label="Zoom in" title="Zoom in">
          <ZoomIn size={15} aria-hidden="true" />
        </button>
        <button type="button" className={`qa-three-d-graph-control${labelsVisible ? ' is-active' : ''}`} onClick={() => onLabelsChange(!labelsVisible)} aria-pressed={labelsVisible} title={labelsVisible ? 'Hide node labels' : 'Show node labels'}>
          {labelsVisible ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
          <span>Labels</span>
        </button>
        <button type="button" className={`qa-three-d-graph-control${autoRotate ? ' is-active' : ''}`} onClick={() => onAutoRotateChange(!autoRotate)} aria-pressed={autoRotate} title={autoRotate ? 'Pause automatic orbit' : 'Start automatic orbit'}>
          {autoRotate ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          <span>{autoRotate ? 'Orbiting' : 'Paused'}</span>
        </button>
      </div>
    </div>
  );
}
