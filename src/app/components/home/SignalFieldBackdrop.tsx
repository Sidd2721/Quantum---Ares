/**
 * A lightweight CSS signal field for the feature surface.
 * It borrows the visual language of proximity grids, luminous waves, and
 * orbital nodes without turning the marketing page into a canvas dependency.
 */
export function SignalFieldBackdrop() {
  return (
    <div className="qa-signal-field-backdrop" aria-hidden="true">
      <div className="qa-signal-field-grid" />
      <div className="qa-signal-field-haze is-primary" />
      <div className="qa-signal-field-haze is-ion" />
      <div className="qa-signal-field-wave is-wave-one" />
      <div className="qa-signal-field-wave is-wave-two" />
      <div className="qa-signal-field-core"><span /></div>
      <span className="qa-signal-field-node is-node-one">ZT / 20</span>
      <span className="qa-signal-field-node is-node-two">QVI / 05</span>
      <span className="qa-signal-field-node is-node-three">RSA / 01</span>
      <span className="qa-signal-field-scanline" />
    </div>
  );
}
