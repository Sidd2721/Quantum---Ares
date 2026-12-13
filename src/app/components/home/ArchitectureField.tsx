const FIELD_NODES = [
  { label: 'EDGE', className: 'is-edge' },
  { label: 'APP', className: 'is-app' },
  { label: 'DATA', className: 'is-data' },
  { label: 'SIGN', className: 'is-sign' },
];

/** Decorative CSS 3D field that turns the product's topology into a visual system signal. */
export function ArchitectureField() {
  return (
    <div className="qa-architecture-field" aria-hidden="true">
      <div className="qa-architecture-field-grid" />
      <div className="qa-architecture-field-horizon" />
      <div className="qa-architecture-field-orbit is-orbit-one" />
      <div className="qa-architecture-field-orbit is-orbit-two" />
      <div className="qa-architecture-field-core"><span /></div>
      <div className="qa-architecture-field-links">
        <i className="is-link-one" />
        <i className="is-link-two" />
        <i className="is-link-three" />
      </div>
      {FIELD_NODES.map((node) => <span key={node.label} className={`qa-architecture-field-node ${node.className}`}><b>{node.label}</b></span>)}
      <span className="qa-architecture-field-caption">ARCHITECTURE SIGNAL / LIVE MAP</span>
    </div>
  );
}
