import { BANK_DEMO_GRAPH } from '../../data/bankDemoGraph';

const positions: Record<string, { x: number; y: number }> = {
  'fw-ext': { x: 78, y: 250 },
  'lb-web': { x: 210, y: 140 },
  'web-main': { x: 320, y: 250 },
  'app-core': { x: 426, y: 140 },
  'db-prod': { x: 536, y: 250 },
  'cache-redis': { x: 426, y: 390 },
};

const initials: Record<string, string> = { firewall: 'FW', webserver: 'WB', appserver: 'AP', database: 'DB' };

function labelLines(label: string) {
  const words = label.split(' ');
  const midpoint = Math.ceil(words.length / 2);
  return [words.slice(0, midpoint).join(' '), words.slice(midpoint).join(' ')];
}

export function DemoTopology() {
  const nodeById = new Map(BANK_DEMO_GRAPH.nodes.map((node) => [node.id, node]));
  return (
    <div className="qa-demo-topology" aria-label="Live bank demo topology preview">
      <div className="qa-demo-topology-header"><span className="qa-mono-label qa-mono-label-primary">BANK DEMO / LIVE FIXTURE</span><span className="qa-demo-topology-count">{BANK_DEMO_GRAPH.nodes.length} nodes · {BANK_DEMO_GRAPH.edges.length} links</span></div>
      <svg viewBox="0 0 620 500" role="img" aria-labelledby="demo-topology-title demo-topology-desc">
        <title id="demo-topology-title">Global Bank Infrastructure topology</title>
        <desc id="demo-topology-desc">Six nodes connect from an external firewall through the banking portal to a transaction database and session cache. One high-risk path is highlighted.</desc>
        <defs><pattern id="demo-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="var(--qa-line)" strokeWidth="1" /></pattern></defs>
        <rect width="620" height="500" fill="url(#demo-grid)" opacity=".72" />
        <g className="qa-demo-topology-links" aria-hidden="true">
          {BANK_DEMO_GRAPH.edges.map((edge) => {
            const from = positions[edge.source];
            const to = positions[edge.target];
            return <line key={`${edge.source}-${edge.target}`} className={edge.riskLevel === 'HIGH' ? 'is-attack' : ''} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
          })}
        </g>
        <g className="qa-demo-topology-nodes">
          {BANK_DEMO_GRAPH.nodes.map((node) => {
            const point = positions[node.id];
            const lines = labelLines(node.label);
            return <g className={`qa-demo-node qa-demo-node-${node.zone.toLowerCase()}`} key={node.id} transform={`translate(${point.x} ${point.y})`}>
              <circle className="qa-demo-node-halo" r="30" />
              <rect x="-56" y="-30" width="112" height="60" rx="12" />
              <circle className="qa-demo-node-icon" cx="-35" cy="0" r="15" />
              <text className="qa-demo-node-initials" x="-35" y="4" textAnchor="middle">{initials[node.type] || 'ND'}</text>
              <text className="qa-demo-node-label" x="-12" y="-5">{lines[0]}</text>
              <text className="qa-demo-node-label" x="-12" y="11">{lines[1]}</text>
              <text className="qa-demo-node-zone" x="-12" y="24">{node.zone} · {node.cvss ? `CVSS ${node.cvss}` : 'nominal'}</text>
            </g>;
          })}
        </g>
      </svg>
      <div className="qa-demo-topology-footer"><span><i className="qa-demo-legend-dot qa-demo-legend-normal" /> trusted link</span><span><i className="qa-demo-legend-dot qa-demo-legend-attack" /> high-risk path</span><span className="qa-mono">SOURCE // {BANK_DEMO_GRAPH.name}</span></div>
    </div>
  );
}
