import { useEffect, useMemo, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useGraphContext } from '../../hooks/useGraphContext';
import { themeColor, type ThemeColorToken } from '../../../lib/theme-colors';

type SelectedNode = { id: string; label: string; zone: string; cvss: number };

const LARGE_GRAPH_THRESHOLD = 1000;
const GRAPH_BATCH_SIZE = 250;
const ZONE_TOKENS: Record<string, ThemeColorToken> = {
  PUBLIC: '--qa-danger',
  DMZ: '--qa-secondary',
  PRIVATE: '--qa-primary',
};

function zoneColor(zone: string): string {
  return themeColor(ZONE_TOKENS[zone] ?? '--qa-muted');
}

function pickIcon(label: string): ThemeColorToken {
  const normalized = label.toLowerCase();
  if (normalized.includes('firewall') || normalized.includes('auth') || normalized.includes('identity')) return '--qa-danger';
  if (normalized.includes('database') || normalized.includes('db') || normalized.includes('api')) return '--qa-ion';
  if (normalized.includes('cache') || normalized.includes('queue')) return '--qa-warning';
  if (normalized.includes('router') || normalized.includes('web') || normalized.includes('app')) return '--qa-primary';
  return '--qa-secondary';
}

function nodeIcon(label: string): string {
  const accent = themeColor(pickIcon(label));
  const line = themeColor('--qa-line-strong');
  const text = themeColor('--qa-text');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="surface" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${accent}" stop-opacity=".95"/><stop offset="1" stop-color="${themeColor('--qa-raised')}"/></linearGradient></defs><path d="M20 5 34 12v16L20 35 6 28V12L20 5Z" fill="url(#surface)" stroke="${line}"/><path d="M20 5v15l14-8M20 20 6 12M20 20v15" fill="none" stroke="${line}" stroke-width="1"/><circle cx="20" cy="20" r="4" fill="${text}" opacity=".9"/><path d="M20 11v5M20 24v5M11 15l5 3M24 22l5 3" stroke="${text}" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function GraphView() {
  const cyRef = useRef<HTMLDivElement>(null);
  const cyInstanceRef = useRef<cytoscape.Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [attackOnly, setAttackOnly] = useState(false);
  const [visibleNodeCount, setVisibleNodeCount] = useState(0);
  const [isBatching, setIsBatching] = useState(false);
  const { nodes, edges, violationDetails } = useGraphContext();

  useEffect(() => {
    if (nodes.length <= LARGE_GRAPH_THRESHOLD) {
      setVisibleNodeCount(nodes.length);
      setIsBatching(false);
      return;
    }
    let count = 0;
    let frame = 0;
    let active = true;
    setVisibleNodeCount(0);
    setIsBatching(true);
    const appendBatch = () => {
      if (!active) return;
      count = Math.min(nodes.length, count + GRAPH_BATCH_SIZE);
      setVisibleNodeCount(count);
      if (count < nodes.length) frame = window.requestAnimationFrame(appendBatch);
      else setIsBatching(false);
    };
    frame = window.requestAnimationFrame(appendBatch);
    return () => { active = false; window.cancelAnimationFrame(frame); };
  }, [nodes.length]);

  const renderNodes = useMemo(() => nodes.slice(0, visibleNodeCount).filter((node) => zoneFilter === 'ALL' || String(node.zone || '').toUpperCase() === zoneFilter), [nodes, visibleNodeCount, zoneFilter]);
  const renderNodeIds = useMemo(() => new Set(renderNodes.map((node) => node.id)), [renderNodes]);
  const renderEdges = useMemo(() => edges.filter((edge) => renderNodeIds.has(edge.source) && renderNodeIds.has(edge.target) && (!attackOnly || edge.attackPath)), [edges, renderNodeIds, attackOnly]);
  const searchMatches = useMemo(() => renderNodes.filter((node) => `${node.id} ${node.label}`.toLowerCase().includes(searchQuery.trim().toLowerCase())), [renderNodes, searchQuery]);

  useEffect(() => {
    if (!cyRef.current) return;
    const elements = [
      ...renderNodes.map((node) => ({ data: { id: node.id, label: node.label, zone: node.zone, cvss: node.cvss, icon: nodeIcon(node.label) } })),
      ...renderEdges.map((edge, index) => ({ data: { id: `edge-${index}`, source: edge.source, target: edge.target, attackPath: edge.attackPath ? 'yes' : 'no' } })),
    ];
    const panel = themeColor('--qa-panel');
    const raised = themeColor('--qa-raised');
    const text = themeColor('--qa-text');
    const muted = themeColor('--qa-muted');
    const line = themeColor('--qa-line');
    const lineStrong = themeColor('--qa-line-strong');
    const danger = themeColor('--qa-danger');
    const primary = themeColor('--qa-primary');
    const cy = cytoscape({
      container: cyRef.current,
      elements,
      style: [
        { selector: 'node', style: { label: 'data(label)', color: text, 'font-size': '11px', 'font-family': 'Instrument Sans', 'text-valign': 'center', 'text-halign': 'center', 'text-margin-x': 18, shape: 'round-rectangle', width: 168, height: 56, 'border-width': 1.5, 'border-color': lineStrong, 'background-color': panel, 'background-image': 'data(icon)', 'background-height': '34px', 'background-width': '34px', 'background-position-x': '14px', 'background-position-y': '50%' } as cytoscape.Css.Node },
        { selector: 'node[zone = "PUBLIC"]', style: { 'background-color': `color-mix(in srgb, ${danger} 16%, ${panel})`, 'border-color': danger, color: text } as cytoscape.Css.Node },
        { selector: 'node[zone = "DMZ"]', style: { 'background-color': `color-mix(in srgb, ${themeColor('--qa-secondary')} 16%, ${panel})`, 'border-color': themeColor('--qa-secondary'), color: text } as cytoscape.Css.Node },
        { selector: 'node[zone = "PRIVATE"]', style: { 'background-color': `color-mix(in srgb, ${primary} 16%, ${panel})`, 'border-color': primary, color: text } as cytoscape.Css.Node },
        { selector: 'edge', style: { 'line-color': muted, width: 1.5, 'target-arrow-color': muted, 'target-arrow-shape': 'vee', 'arrow-scale': 1.2, 'curve-style': 'bezier', opacity: .8 } as cytoscape.Css.Edge },
        { selector: 'edge[attackPath = "yes"]', style: { 'line-color': danger, width: 3, 'target-arrow-color': danger, 'target-arrow-shape': 'vee', 'arrow-scale': 1.4, opacity: 1, 'line-style': 'dashed', 'line-dash-pattern': [6, 3] } as cytoscape.Css.Edge },
        { selector: ':selected', style: { 'border-color': primary, 'border-width': 3 } as cytoscape.Css.Node },
      ],
      layout: { name: 'breadthfirst', directed: true, spacingFactor: 1.6, padding: 40 },
      userZoomingEnabled: true,
      userPanningEnabled: true,
    });
    cyInstanceRef.current = cy;
    cy.on('tap', 'node', (event) => {
      const node = event.target;
      setSelectedNode({ id: node.id(), label: node.data('label'), zone: node.data('zone'), cvss: node.data('cvss') });
    });
    cy.on('tap', (event) => { if (event.target === cy) setSelectedNode(null); });
    const firstMatch = searchMatches[0];
    if (firstMatch) {
      const match = cy.getElementById(firstMatch.id);
      match.select();
      cy.center(match);
    }
    return () => { cyInstanceRef.current = null; cy.destroy(); };
  }, [renderNodes, renderEdges, searchMatches]);

  const nodeViolations = selectedNode ? violationDetails.filter((violation) => violation.node === selectedNode.id) : [];
  const attackCount = edges.filter((edge) => edge.attackPath).length;

  return (
    <div className="qa-graph-workspace">
      <div className="qa-graph-toolbar">
        <div className="qa-graph-search"><Search size={15} aria-hidden="true" /><label className="sr-only" htmlFor="graph-node-search">Find a node</label><input id="graph-node-search" aria-label="Search graph nodes" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search node name or ID" /></div>
        <span role="status" className="qa-graph-count">{searchQuery ? `${searchMatches.length} match${searchMatches.length === 1 ? '' : 'es'}` : `${renderNodes.length}/${nodes.length} nodes visible`}</span>
        <label className="qa-graph-filter"><SlidersHorizontal size={14} aria-hidden="true" /><span>Zone</span><select aria-label="Filter graph zone" value={zoneFilter} onChange={(event) => setZoneFilter(event.target.value)}><option value="ALL">All zones</option><option value="PUBLIC">Public</option><option value="DMZ">DMZ</option><option value="PRIVATE">Private</option></select></label>
        <label className="qa-graph-check"><input type="checkbox" checked={attackOnly} onChange={(event) => setAttackOnly(event.target.checked)} /> Attack paths only</label>
        <button className="qa-graph-fit" type="button" onClick={() => cyInstanceRef.current?.fit(undefined, 40)}>Fit graph</button>
        {isBatching && <span role="status" className="qa-graph-batching">Batching {renderNodes.length}/{nodes.length}</span>}
      </div>
      <div role="status" className="qa-graph-narrative"><span className="qa-graph-narrative-mark" aria-hidden="true" /> <span><strong>Attack narrative:</strong> {attackCount ? `${attackCount} path${attackCount === 1 ? '' : 's'} show how an exposed node can reach a sensitive target.` : 'No attack path was detected in this graph.'}</span></div>
      <div className="qa-graph-stage">
        <aside className="qa-graph-legend" aria-label="Graph legend">
          <span className="qa-mono-label qa-mono-label-muted">ZONES</span>
          {Object.keys(ZONE_TOKENS).map((zone) => <div className="qa-graph-legend-row" key={zone}><i style={{ background: zoneColor(zone) }} aria-hidden="true" /><span>{zone}</span></div>)}
          <span className="qa-mono-label qa-mono-label-muted">EDGES</span>
          <div className="qa-graph-legend-row"><i className="qa-graph-edge-sample" aria-hidden="true" /><span>Normal</span></div>
          <div className="qa-graph-legend-row"><i className="qa-graph-edge-sample qa-graph-edge-attack" aria-hidden="true" /><span>Attack path</span></div>
        </aside>
        <div data-testid="graph-canvas" ref={cyRef} className="qa-graph-canvas">{nodes.length === 0 && <div role="status" className="qa-graph-empty">No graph nodes were returned for this scan.</div>}</div>
        {selectedNode && <aside className="qa-graph-detail" aria-label="Selected node details">
          <div className="qa-graph-detail-header"><div><span className="qa-mono-label" style={{ color: zoneColor(selectedNode.zone) }}>{selectedNode.zone}</span><h3>{selectedNode.label}</h3></div><button type="button" aria-label="Close node details" onClick={() => setSelectedNode(null)}><X size={16} aria-hidden="true" /></button></div>
          <div className="qa-graph-detail-body"><span className="qa-mono-label">CVSS SCORE</span><strong className={selectedNode.cvss >= 7 ? 'qa-graph-score-danger' : selectedNode.cvss >= 4 ? 'qa-graph-score-warning' : 'qa-graph-score-pass'}>{selectedNode.cvss === 0 ? 'N/A' : selectedNode.cvss.toFixed(1)}</strong>
            {nodeViolations.length > 0 && <div className="qa-graph-violations"><span className="qa-mono-label">VIOLATIONS / REMEDIATION</span>{nodeViolations.map((violation, index) => <div className="qa-graph-violation" key={`${violation.id}-${index}`}><div><strong>{violation.severity}</strong><span>{violation.id}</span></div><p>{violation.mitreName !== '—' ? violation.mitreName : 'Security violation'}</p><small>{violation.remediation}</small></div>)}</div>}
          </div>
        </aside>}
      </div>
    </div>
  );
}
