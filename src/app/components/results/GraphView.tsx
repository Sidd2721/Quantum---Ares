import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  GitBranch,
  Info,
  Layers,
  Maximize2,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useGraphContext } from '../../hooks/useGraphContext';
import { themeColor, type ThemeColorToken } from '../../../lib/theme-colors';

type SelectedNode = { id: string; label: string; zone: string; cvss: number };
type SelectedEdge = { id: string; source: string; target: string; attackPath: boolean };
type LayoutMode = 'breadthfirst' | 'circle' | 'grid';

const LARGE_GRAPH_THRESHOLD = 1000;
const GRAPH_BATCH_SIZE = 250;

const ZONE_TOKENS: Record<string, ThemeColorToken> = {
  PUBLIC: '--qa-danger',
  DMZ: '--qa-secondary',
  PRIVATE: '--qa-primary',
};

const ZONE_DESCRIPTIONS: Record<string, { title: string; summary: string }> = {
  PUBLIC: {
    title: 'Public Zone',
    summary: 'Directly reachable from the internet. Compromising this asset can give attackers an entry point.',
  },
  DMZ: {
    title: 'DMZ (Perimeter)',
    summary: 'Buffer layer between public internet and internal systems. Controls and filters inbound traffic.',
  },
  PRIVATE: {
    title: 'Private Zone',
    summary: 'Internal network resource holding sensitive services or data. Should only be reached via trusted paths.',
  },
};

function zoneColor(zone: string): string {
  return themeColor(ZONE_TOKENS[String(zone || '').toUpperCase()] ?? '--qa-muted');
}

function getRiskMeta(cvss: number): { label: string; toneClass: string; summary: string } {
  if (cvss >= 9) {
    return {
      label: 'Critical Risk',
      toneClass: 'is-danger',
      summary: 'Immediate attention recommended — severe exposure or exploitability.',
    };
  }
  if (cvss >= 7) {
    return {
      label: 'High Risk',
      toneClass: 'is-danger',
      summary: 'High-impact weakness that attackers can leverage along a path.',
    };
  }
  if (cvss >= 4) {
    return {
      label: 'Moderate Risk',
      toneClass: 'is-warning',
      summary: 'Medium severity issue; review configuration and access controls.',
    };
  }
  if (cvss > 0) {
    return {
      label: 'Low Risk',
      toneClass: 'is-pass',
      summary: 'Minor exposure detected; low likelihood of standalone impact.',
    };
  }
  return {
    label: 'Healthy / Baseline',
    toneClass: 'is-pass',
    summary: 'No elevated CVSS score recorded on this asset.',
  };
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
  const [selectedEdge, setSelectedEdge] = useState<SelectedEdge | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchIndex, setMatchIndex] = useState(0);
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [attackOnly, setAttackOnly] = useState(false);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('breadthfirst');
  const [showLegend, setShowLegend] = useState(true);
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
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [nodes.length]);

  const renderNodes = useMemo(
    () =>
      nodes
        .slice(0, visibleNodeCount)
        .filter((node) => zoneFilter === 'ALL' || String(node.zone || '').toUpperCase() === zoneFilter),
    [nodes, visibleNodeCount, zoneFilter],
  );

  const renderNodeIds = useMemo(() => new Set(renderNodes.map((node) => node.id)), [renderNodes]);

  const renderEdges = useMemo(
    () =>
      edges.filter(
        (edge) => renderNodeIds.has(edge.source) && renderNodeIds.has(edge.target) && (!attackOnly || edge.attackPath),
      ),
    [edges, renderNodeIds, attackOnly],
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return renderNodes;
    return renderNodes.filter((node) => `${node.id} ${node.label} ${node.zone}`.toLowerCase().includes(q));
  }, [renderNodes, searchQuery]);

  const nodeLabelMap = useMemo(() => {
    const map = new Map<string, { label: string; zone: string; cvss: number }>();
    nodes.forEach((n) => map.set(n.id, { label: n.label || n.id, zone: String(n.zone || 'PRIVATE').toUpperCase(), cvss: n.cvss || 0 }));
    return map;
  }, [nodes]);

  // Build Cytoscape instance only when graph data or layout changes (not on search keystrokes)
  useEffect(() => {
    if (!cyRef.current) return;
    const elements = [
      ...renderNodes.map((node) => ({
        data: {
          id: node.id,
          label: node.label || node.id,
          zone: String(node.zone || 'PRIVATE').toUpperCase(),
          cvss: node.cvss || 0,
          icon: nodeIcon(node.label || node.id),
        },
      })),
      ...renderEdges.map((edge, index) => ({
        data: {
          id: `edge-${index}`,
          source: edge.source,
          target: edge.target,
          attackPath: edge.attackPath ? 'yes' : 'no',
        },
      })),
    ];

    const panel = themeColor('--qa-panel');
    const text = themeColor('--qa-text');
    const muted = themeColor('--qa-muted');
    const lineStrong = themeColor('--qa-line-strong');
    const danger = themeColor('--qa-danger');
    const primary = themeColor('--qa-primary');
    const secondary = themeColor('--qa-secondary');

    const cy = cytoscape({
      container: cyRef.current,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            label: 'data(label)',
            color: text,
            'font-size': '11px',
            'font-weight': 600,
            'font-family': 'Instrument Sans, sans-serif',
            'text-valign': 'center',
            'text-halign': 'center',
            'text-margin-x': 18,
            'text-wrap': 'ellipsis',
            'text-max-width': '110px',
            shape: 'round-rectangle',
            width: 176,
            height: 58,
            'border-width': 1.5,
            'border-color': lineStrong,
            'background-color': panel,
            'background-image': 'data(icon)',
            'background-height': '34px',
            'background-width': '34px',
            'background-position-x': '12px',
            'background-position-y': '50%',
            'transition-property': 'opacity, border-color, border-width',
            'transition-duration': 150,
          } as cytoscape.Css.Node,
        },
        {
          selector: 'node[zone = "PUBLIC"]',
          style: {
            'background-color': `color-mix(in srgb, ${danger} 14%, ${panel})`,
            'border-color': danger,
            color: text,
          } as cytoscape.Css.Node,
        },
        {
          selector: 'node[zone = "DMZ"]',
          style: {
            'background-color': `color-mix(in srgb, ${secondary} 14%, ${panel})`,
            'border-color': secondary,
            color: text,
          } as cytoscape.Css.Node,
        },
        {
          selector: 'node[zone = "PRIVATE"]',
          style: {
            'background-color': `color-mix(in srgb, ${primary} 14%, ${panel})`,
            'border-color': primary,
            color: text,
          } as cytoscape.Css.Node,
        },
        {
          selector: 'edge',
          style: {
            'line-color': muted,
            width: 1.6,
            'target-arrow-color': muted,
            'target-arrow-shape': 'vee',
            'arrow-scale': 1.2,
            'curve-style': 'bezier',
            opacity: 0.72,
            'transition-property': 'opacity, line-color, width',
            'transition-duration': 150,
          } as cytoscape.Css.Edge,
        },
        {
          selector: 'edge[attackPath = "yes"]',
          style: {
            'line-color': danger,
            width: 3,
            'target-arrow-color': danger,
            'target-arrow-shape': 'vee',
            'arrow-scale': 1.45,
            opacity: 1,
            'line-style': 'dashed',
            'line-dash-pattern': [6, 3],
          } as cytoscape.Css.Edge,
        },
        {
          selector: '.qa-dimmed',
          style: {
            opacity: 0.22,
          } as cytoscape.Css.Node,
        },
        {
          selector: '.qa-highlighted',
          style: {
            opacity: 1,
            'border-width': 2.5,
            'border-color': primary,
          } as cytoscape.Css.Node,
        },
        {
          selector: ':selected',
          style: {
            'border-color': primary,
            'border-width': 3,
            opacity: 1,
          } as cytoscape.Css.Node,
        },
      ],
      layout:
        layoutMode === 'breadthfirst'
          ? { name: 'breadthfirst', directed: true, spacingFactor: 1.55, padding: 42 }
          : layoutMode === 'circle'
            ? { name: 'circle', padding: 42, avoidOverlap: true }
            : { name: 'grid', padding: 42, avoidOverlap: true },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      minZoom: 0.2,
      maxZoom: 2.5,
    });

    cyInstanceRef.current = cy;

    cy.on('tap', 'node', (event) => {
      const node = event.target;
      setSelectedEdge(null);
      setSelectedNode({
        id: node.id(),
        label: node.data('label'),
        zone: node.data('zone'),
        cvss: node.data('cvss'),
      });
    });

    cy.on('tap', 'edge', (event) => {
      const edge = event.target;
      setSelectedNode(null);
      setSelectedEdge({
        id: edge.id(),
        source: edge.data('source'),
        target: edge.data('target'),
        attackPath: edge.data('attackPath') === 'yes',
      });
    });

    cy.on('tap', (event) => {
      if (event.target === cy) {
        setSelectedNode(null);
        setSelectedEdge(null);
      }
    });

    cy.on('mouseover', 'node', () => {
      if (cyRef.current) cyRef.current.style.cursor = 'pointer';
    });
    cy.on('mouseout', 'node', () => {
      if (cyRef.current) cyRef.current.style.cursor = 'grab';
    });
    cy.on('mouseover', 'edge', () => {
      if (cyRef.current) cyRef.current.style.cursor = 'pointer';
    });
    cy.on('mouseout', 'edge', () => {
      if (cyRef.current) cyRef.current.style.cursor = 'grab';
    });

    return () => {
      cyInstanceRef.current = null;
      cy.destroy();
    };
  }, [renderNodes, renderEdges, layoutMode]);

  // Smoothly highlight search matches or selected node neighborhood without rebuilding graph
  useEffect(() => {
    const cy = cyInstanceRef.current;
    if (!cy) return;

    cy.elements().removeClass('qa-dimmed qa-highlighted');

    const q = searchQuery.trim();
    if (q) {
      const matchIds = new Set(searchMatches.map((m) => m.id));
      cy.nodes().forEach((n) => {
        if (matchIds.has(n.id())) {
          n.addClass('qa-highlighted');
        } else {
          n.addClass('qa-dimmed');
        }
      });
      cy.edges().addClass('qa-dimmed');

      const safeIdx = Math.min(matchIndex, Math.max(0, searchMatches.length - 1));
      const target = searchMatches[safeIdx];
      if (target) {
        const el = cy.getElementById(target.id);
        if (el.length) {
          cy.nodes().unselect();
          el.select();
          cy.animate({ center: { eles: el } }, { duration: 240 });
        }
      }
      return;
    }

    if (selectedNode) {
      const el = cy.getElementById(selectedNode.id);
      if (el.length) {
        const neighborhood = el.closedNeighborhood();
        cy.elements().not(neighborhood).addClass('qa-dimmed');
        neighborhood.addClass('qa-highlighted');
        cy.nodes().unselect();
        el.select();
      }
    }
  }, [searchQuery, searchMatches, matchIndex, selectedNode]);

  const focusNodeById = useCallback(
    (nodeId: string) => {
      const info = nodeLabelMap.get(nodeId);
      if (!info) return;
      setSelectedEdge(null);
      setSelectedNode({ id: nodeId, label: info.label, zone: info.zone, cvss: info.cvss });
      const cy = cyInstanceRef.current;
      if (cy) {
        const el = cy.getElementById(nodeId);
        if (el.length) {
          cy.nodes().unselect();
          el.select();
          cy.animate({ center: { eles: el } }, { duration: 240 });
        }
      }
    },
    [nodeLabelMap],
  );

  const handleZoom = (factor: number) => {
    const cy = cyInstanceRef.current;
    if (!cy) return;
    const nextZoom = Math.max(0.2, Math.min(2.5, cy.zoom() * factor));
    cy.animate({ zoom: { level: nextZoom, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } } }, { duration: 160 });
  };

  const handleFit = () => {
    cyInstanceRef.current?.animate({ fit: { eles: cyInstanceRef.current.elements(), padding: 44 } }, { duration: 220 });
  };

  const handleResetView = () => {
    setSearchQuery('');
    setMatchIndex(0);
    setZoneFilter('ALL');
    setAttackOnly(false);
    setSelectedNode(null);
    setSelectedEdge(null);
    cyInstanceRef.current?.elements().removeClass('qa-dimmed qa-highlighted');
    cyInstanceRef.current?.nodes().unselect();
    cyInstanceRef.current?.fit(undefined, 44);
  };

  const nodeViolations = selectedNode ? violationDetails.filter((v) => v.node === selectedNode.id) : [];

  const nodeConnections = useMemo(() => {
    if (!selectedNode) return { incoming: [] as Array<{ id: string; label: string; attackPath: boolean }>, outgoing: [] as Array<{ id: string; label: string; attackPath: boolean }> };
    const incoming: Array<{ id: string; label: string; attackPath: boolean }> = [];
    const outgoing: Array<{ id: string; label: string; attackPath: boolean }> = [];
    edges.forEach((edge) => {
      if (edge.target === selectedNode.id) {
        incoming.push({
          id: edge.source,
          label: nodeLabelMap.get(edge.source)?.label || edge.source,
          attackPath: Boolean(edge.attackPath),
        });
      }
      if (edge.source === selectedNode.id) {
        outgoing.push({
          id: edge.target,
          label: nodeLabelMap.get(edge.target)?.label || edge.target,
          attackPath: Boolean(edge.attackPath),
        });
      }
    });
    return { incoming, outgoing };
  }, [selectedNode, edges, nodeLabelMap]);

  const attackCount = edges.filter((edge) => edge.attackPath).length;
  const highRiskNodes = nodes.filter((n) => (n.cvss || 0) >= 7).length;
  const hasActiveFilter = Boolean(searchQuery.trim()) || zoneFilter !== 'ALL' || attackOnly;

  const selectedRisk = selectedNode ? getRiskMeta(selectedNode.cvss) : null;
  const selectedZoneInfo = selectedNode ? ZONE_DESCRIPTIONS[selectedNode.zone] ?? { title: selectedNode.zone, summary: 'Network segment asset.' } : null;
  const isNodeOnAttackPath =
    nodeConnections.incoming.some((c) => c.attackPath) || nodeConnections.outgoing.some((c) => c.attackPath);

  return (
    <div className="qa-graph-workspace">
      <style>{`
        .qa-graph-workspace .qa-graph-toolbar {
          gap: 10px;
          padding: 12px 14px;
          border-radius: 12px;
          background: color-mix(in srgb, var(--qa-panel) 92%, transparent);
          border: 1px solid var(--qa-line);
        }
        .qa-graph-workspace .qa-graph-search {
          position: relative;
          min-width: 220px;
          flex: 1 1 240px;
        }
        .qa-graph-workspace .qa-graph-search-clear {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--qa-muted);
          cursor: pointer;
        }
        .qa-graph-workspace .qa-graph-search-clear:hover {
          color: var(--qa-text);
          background: color-mix(in srgb, var(--qa-text) 8%, transparent);
        }
        .qa-graph-workspace .qa-graph-match-nav {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          padding-right: 4px;
        }
        .qa-graph-workspace .qa-graph-match-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border: 1px solid var(--qa-line);
          border-radius: 6px;
          background: var(--qa-raised);
          color: var(--qa-text);
          cursor: pointer;
        }
        .qa-graph-workspace .qa-graph-match-btn:hover {
          border-color: var(--qa-primary);
        }
        .qa-graph-workspace .qa-graph-summary-strip {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 14px;
          border-radius: 10px;
          background: color-mix(in srgb, var(--qa-raised) 70%, transparent);
          border: 1px solid var(--qa-line);
        }
        .qa-graph-workspace .qa-graph-kpis {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 14px;
          font-size: 12px;
          color: var(--qa-muted);
        }
        .qa-graph-workspace .qa-graph-kpis strong {
          color: var(--qa-text);
          font-family: var(--qa-font-mono);
        }
        .qa-graph-workspace .qa-graph-kpis .is-danger {
          color: var(--qa-danger);
        }
        .qa-graph-workspace .qa-graph-stage {
          position: relative;
          border-radius: 12px;
          border: 1px solid var(--qa-line);
          background-color: var(--qa-base);
          background-image: radial-gradient(color-mix(in srgb, var(--qa-line-strong) 45%, transparent) 1px, transparent 1px);
          background-size: 20px 20px;
        }
        .qa-graph-workspace .qa-graph-canvas {
          cursor: grab;
        }
        .qa-graph-workspace .qa-graph-canvas:active {
          cursor: grabbing;
        }
        .qa-graph-workspace .qa-graph-floating-controls {
          position: absolute;
          right: 14px;
          bottom: 14px;
          z-index: 4;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px;
          border-radius: 10px;
          background: color-mix(in srgb, var(--qa-panel) 92%, transparent);
          backdrop-filter: blur(10px);
          border: 1px solid var(--qa-line-strong);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
        }
        .qa-graph-workspace .qa-graph-ctrl-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          min-width: 32px;
          height: 32px;
          padding: 0 8px;
          border: 1px solid transparent;
          border-radius: 7px;
          background: transparent;
          color: var(--qa-text);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .qa-graph-workspace .qa-graph-ctrl-btn:hover {
          background: color-mix(in srgb, var(--qa-primary) 14%, transparent);
          border-color: color-mix(in srgb, var(--qa-primary) 38%, transparent);
          color: var(--qa-primary);
        }
        .qa-graph-workspace .qa-graph-hint-pill {
          position: absolute;
          left: 14px;
          bottom: 14px;
          z-index: 4;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border-radius: 999px;
          background: color-mix(in srgb, var(--qa-panel) 88%, transparent);
          backdrop-filter: blur(8px);
          border: 1px solid var(--qa-line);
          color: var(--qa-muted);
          font-size: 11px;
          pointer-events: none;
        }
        .qa-graph-workspace .qa-graph-detail {
          width: 320px;
          flex: 0 0 320px;
          border-left: 1px solid var(--qa-line-strong);
          background: color-mix(in srgb, var(--qa-panel) 96%, transparent);
          backdrop-filter: blur(12px);
        }
        .qa-graph-workspace .qa-graph-detail-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
          padding: 14px 16px;
          border-bottom: 1px solid var(--qa-line);
        }
        .qa-graph-workspace .qa-graph-detail-header h3 {
          margin: 4px 0 0;
          font-size: 15px;
          font-weight: 700;
          color: var(--qa-text);
          word-break: break-word;
        }
        .qa-graph-workspace .qa-graph-detail-header button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border: 1px solid var(--qa-line);
          border-radius: 7px;
          background: var(--qa-raised);
          color: var(--qa-muted);
          cursor: pointer;
        }
        .qa-graph-workspace .qa-graph-detail-header button:hover {
          color: var(--qa-text);
          border-color: var(--qa-line-strong);
        }
        .qa-graph-workspace .qa-graph-risk-card {
          display: grid;
          gap: 4px;
          padding: 10px 12px;
          border-radius: 9px;
          background: var(--qa-raised);
          border: 1px solid var(--qa-line);
        }
        .qa-graph-workspace .qa-graph-risk-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .qa-graph-workspace .qa-graph-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 8px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
        }
        .qa-graph-workspace .qa-graph-badge.is-danger {
          background: color-mix(in srgb, var(--qa-danger) 16%, transparent);
          color: var(--qa-danger);
        }
        .qa-graph-workspace .qa-graph-badge.is-warning {
          background: color-mix(in srgb, var(--qa-warning) 16%, transparent);
          color: var(--qa-warning);
        }
        .qa-graph-workspace .qa-graph-badge.is-pass {
          background: color-mix(in srgb, var(--qa-success) 16%, transparent);
          color: var(--qa-success);
        }
        .qa-graph-workspace .qa-graph-alert-banner {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 9px 11px;
          border-radius: 8px;
          background: color-mix(in srgb, var(--qa-danger) 12%, transparent);
          border: 1px solid color-mix(in srgb, var(--qa-danger) 35%, transparent);
          color: var(--qa-text);
          font-size: 12px;
          line-height: 1.4;
        }
        .qa-graph-workspace .qa-graph-neighbors {
          display: grid;
          gap: 8px;
        }
        .qa-graph-workspace .qa-graph-neighbor-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .qa-graph-workspace .qa-graph-neighbor-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 9px;
          border-radius: 999px;
          border: 1px solid var(--qa-line-strong);
          background: var(--qa-raised);
          color: var(--qa-text);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .qa-graph-workspace .qa-graph-neighbor-chip:hover {
          border-color: var(--qa-primary);
          color: var(--qa-primary);
        }
        .qa-graph-workspace .qa-graph-neighbor-chip.is-attack {
          border-color: color-mix(in srgb, var(--qa-danger) 50%, transparent);
          color: var(--qa-danger);
        }
        .qa-graph-workspace .qa-graph-violation {
          display: grid;
          gap: 4px;
          padding: 10px;
          border-radius: 8px;
          background: var(--qa-raised);
          border: 1px solid color-mix(in srgb, var(--qa-danger) 24%, transparent);
        }
        .qa-graph-workspace .qa-graph-violation > div {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 11px;
        }
        .qa-graph-workspace .qa-graph-violation strong {
          color: var(--qa-danger);
        }
        .qa-graph-workspace .qa-graph-violation p {
          margin: 0;
          font-size: 12px;
          font-weight: 600;
          color: var(--qa-text);
        }
        .qa-graph-workspace .qa-graph-violation small {
          color: var(--qa-muted);
          font-size: 11px;
          line-height: 1.45;
        }
        @media (max-width: 780px) {
          .qa-graph-workspace .qa-graph-hint-pill { display: none; }
          .qa-graph-workspace .qa-graph-detail { width: 100%; flex: none; border-left: none; border-top: 1px solid var(--qa-line-strong); }
        }
      `}</style>

      <div className="qa-graph-toolbar">
        <div className="qa-graph-search">
          <Search size={15} aria-hidden="true" />
          <label className="sr-only" htmlFor="graph-node-search">
            Find a node
          </label>
          <input
            id="graph-node-search"
            aria-label="Search graph nodes"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setMatchIndex(0);
            }}
            placeholder="Search asset name, ID, or zone..."
          />
          {searchQuery && (
            <>
              {searchMatches.length > 1 && (
                <div className="qa-graph-match-nav">
                  <button
                    type="button"
                    className="qa-graph-match-btn"
                    aria-label="Previous matching node"
                    onClick={() => setMatchIndex((prev) => (prev - 1 + searchMatches.length) % searchMatches.length)}
                  >
                    <ChevronLeft size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="qa-graph-match-btn"
                    aria-label="Next matching node"
                    onClick={() => setMatchIndex((prev) => (prev + 1) % searchMatches.length)}
                  >
                    <ChevronRight size={13} aria-hidden="true" />
                  </button>
                </div>
              )}
              <button
                type="button"
                className="qa-graph-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  setMatchIndex(0);
                }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <span role="status" className="qa-graph-count">
          {searchQuery
            ? `${searchMatches.length} match${searchMatches.length === 1 ? '' : 'es'}`
            : `${renderNodes.length}/${nodes.length} nodes visible`}
        </span>

        <label className="qa-graph-filter">
          <SlidersHorizontal size={14} aria-hidden="true" />
          <span>Zone</span>
          <select aria-label="Filter graph zone" value={zoneFilter} onChange={(event) => setZoneFilter(event.target.value)}>
            <option value="ALL">All zones</option>
            <option value="PUBLIC">Public (Internet-facing)</option>
            <option value="DMZ">DMZ (Perimeter)</option>
            <option value="PRIVATE">Private (Internal)</option>
          </select>
        </label>

        <label className="qa-graph-filter">
          <Layers size={14} aria-hidden="true" />
          <span>Layout</span>
          <select aria-label="Graph layout" value={layoutMode} onChange={(event) => setLayoutMode(event.target.value as LayoutMode)}>
            <option value="breadthfirst">Flow (Hierarchy)</option>
            <option value="circle">Radial (Ring)</option>
            <option value="grid">Grid (Aligned)</option>
          </select>
        </label>

        <label className="qa-graph-check">
          <input type="checkbox" checked={attackOnly} onChange={(event) => setAttackOnly(event.target.checked)} />
          Attack paths only
        </label>

        <button className="qa-graph-fit" type="button" onClick={handleFit}>
          Fit graph
        </button>

        {hasActiveFilter && (
          <button className="qa-graph-fit" type="button" onClick={handleResetView}>
            Reset
          </button>
        )}

        {isBatching && (
          <span role="status" className="qa-graph-batching">
            Batching {renderNodes.length}/{nodes.length}
          </span>
        )}
      </div>

      <div role="status" className="qa-graph-summary-strip">
        <div className="qa-graph-narrative" aria-label="Attack narrative" style={{ padding: 0, border: 'none', background: 'transparent' }}>
          <span className="qa-graph-narrative-mark" aria-hidden="true" />
          <span>
            <strong>Topology insight:</strong>{' '}
            {attackCount
              ? `${attackCount} attack path${attackCount === 1 ? '' : 's'} show how an exposed asset can reach a sensitive target. Click any node or dashed red line to inspect.`
              : 'No direct attack path was detected. Click any node or connection line to inspect its configuration.'}
          </span>
        </div>
        <div className="qa-graph-kpis" aria-label="Topology summary counts">
          <span>
            <strong>{nodes.length}</strong> assets
          </span>
          <span>
            <strong>{edges.length}</strong> links
          </span>
          <span>
            <strong className={attackCount > 0 ? 'is-danger' : ''}>{attackCount}</strong> attack paths
          </span>
          <span>
            <strong className={highRiskNodes > 0 ? 'is-danger' : ''}>{highRiskNodes}</strong> high-risk
          </span>
        </div>
      </div>

      <div className="qa-graph-stage">
        {showLegend && (
          <aside className="qa-graph-legend" aria-label="Graph legend">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="qa-mono-label qa-mono-label-muted">ZONES</span>
              <button
                type="button"
                aria-label="Hide legend"
                onClick={() => setShowLegend(false)}
                style={{ background: 'none', border: 'none', color: 'var(--qa-muted)', cursor: 'pointer', padding: 2 }}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </div>
            {Object.keys(ZONE_TOKENS).map((zone) => (
              <div className="qa-graph-legend-row" key={zone} title={ZONE_DESCRIPTIONS[zone]?.summary}>
                <i style={{ background: zoneColor(zone) }} aria-hidden="true" />
                <span>{ZONE_DESCRIPTIONS[zone]?.title ?? zone}</span>
              </div>
            ))}
            <span className="qa-mono-label qa-mono-label-muted" style={{ marginTop: 4 }}>
              CONNECTIONS
            </span>
            <div className="qa-graph-legend-row">
              <i className="qa-graph-edge-sample" aria-hidden="true" />
              <span>Normal traffic</span>
            </div>
            <div className="qa-graph-legend-row">
              <i className="qa-graph-edge-sample qa-graph-edge-attack" aria-hidden="true" />
              <span>Attack path</span>
            </div>
          </aside>
        )}

        <div data-testid="graph-canvas" ref={cyRef} className="qa-graph-canvas">
          {nodes.length === 0 && (
            <div role="status" className="qa-graph-empty">
              No graph nodes were returned for this scan.
            </div>
          )}
        </div>

        <div className="qa-graph-hint-pill" aria-hidden="true">
          <Info size={12} />
          <span>Drag to pan · Scroll to zoom · Click node or line to inspect</span>
        </div>

        <div className="qa-graph-floating-controls" role="toolbar" aria-label="Canvas zoom and view controls">
          {!showLegend && (
            <button type="button" className="qa-graph-ctrl-btn" onClick={() => setShowLegend(true)} title="Show legend">
              <span>Legend</span>
            </button>
          )}
          <button type="button" className="qa-graph-ctrl-btn" onClick={() => handleZoom(1.22)} aria-label="Zoom in" title="Zoom in">
            <ZoomIn size={15} aria-hidden="true" />
          </button>
          <button type="button" className="qa-graph-ctrl-btn" onClick={() => handleZoom(0.82)} aria-label="Zoom out" title="Zoom out">
            <ZoomOut size={15} aria-hidden="true" />
          </button>
          <button type="button" className="qa-graph-ctrl-btn" onClick={handleFit} aria-label="Fit to screen" title="Fit graph to screen">
            <Maximize2 size={14} aria-hidden="true" />
          </button>
          <button type="button" className="qa-graph-ctrl-btn" onClick={handleResetView} aria-label="Reset view" title="Reset filters & view">
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        </div>

        {selectedNode && selectedRisk && selectedZoneInfo && (
          <aside className="qa-graph-detail" aria-label="Selected node details">
            <div className="qa-graph-detail-header">
              <div>
                <span className="qa-mono-label" style={{ color: zoneColor(selectedNode.zone) }}>
                  {selectedZoneInfo.title}
                </span>
                <h3>{selectedNode.label}</h3>
              </div>
              <button type="button" aria-label="Close node details" onClick={() => setSelectedNode(null)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="qa-graph-detail-body">
              <div className="qa-graph-risk-card">
                <div className="qa-graph-risk-row">
                  <span className={`qa-graph-badge ${selectedRisk.toneClass}`}>
                    {selectedNode.cvss >= 4 ? <ShieldAlert size={12} aria-hidden="true" /> : <ShieldCheck size={12} aria-hidden="true" />}
                    {selectedRisk.label}
                  </span>
                  <strong className={selectedNode.cvss >= 7 ? 'qa-graph-score-danger' : selectedNode.cvss >= 4 ? 'qa-graph-score-warning' : 'qa-graph-score-pass'}>
                    {selectedNode.cvss === 0 ? 'CVSS N/A' : `CVSS ${selectedNode.cvss.toFixed(1)}`}
                  </strong>
                </div>
                <small style={{ color: 'var(--qa-muted)', fontSize: 11, lineHeight: 1.4 }}>{selectedRisk.summary}</small>
              </div>

              {isNodeOnAttackPath && (
                <div className="qa-graph-alert-banner">
                  <AlertTriangle size={15} color={themeColor('--qa-danger')} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                  <span>This asset sits on an active attack path. Prioritize securing its incoming or outgoing links.</span>
                </div>
              )}

              <div style={{ fontSize: 11, color: 'var(--qa-muted)', lineHeight: 1.45 }}>
                <strong style={{ color: 'var(--qa-text)' }}>Zone role:</strong> {selectedZoneInfo.summary}
              </div>

              {(nodeConnections.incoming.length > 0 || nodeConnections.outgoing.length > 0) && (
                <div className="qa-graph-neighbors">
                  <span className="qa-mono-label">CONNECTIONS ({nodeConnections.incoming.length + nodeConnections.outgoing.length})</span>
                  {nodeConnections.incoming.length > 0 && (
                    <div>
                      <small style={{ color: 'var(--qa-muted)', fontSize: 11, display: 'block', marginBottom: 4 }}>
                        Incoming from ({nodeConnections.incoming.length})
                      </small>
                      <div className="qa-graph-neighbor-chips">
                        {nodeConnections.incoming.slice(0, 6).map((conn) => (
                          <button
                            key={`in-${conn.id}`}
                            type="button"
                            className={`qa-graph-neighbor-chip${conn.attackPath ? ' is-attack' : ''}`}
                            onClick={() => focusNodeById(conn.id)}
                            title={`Inspect ${conn.label}`}
                          >
                            <Crosshair size={11} aria-hidden="true" />
                            <span>{conn.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {nodeConnections.outgoing.length > 0 && (
                    <div>
                      <small style={{ color: 'var(--qa-muted)', fontSize: 11, display: 'block', marginBottom: 4 }}>
                        Outgoing to ({nodeConnections.outgoing.length})
                      </small>
                      <div className="qa-graph-neighbor-chips">
                        {nodeConnections.outgoing.slice(0, 6).map((conn) => (
                          <button
                            key={`out-${conn.id}`}
                            type="button"
                            className={`qa-graph-neighbor-chip${conn.attackPath ? ' is-attack' : ''}`}
                            onClick={() => focusNodeById(conn.id)}
                            title={`Inspect ${conn.label}`}
                          >
                            <ArrowRight size={11} aria-hidden="true" />
                            <span>{conn.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="qa-graph-violations">
                <span className="qa-mono-label">FINDINGS &amp; REMEDIATION ({nodeViolations.length})</span>
                {nodeViolations.length > 0 ? (
                  nodeViolations.map((violation, index) => (
                    <div className="qa-graph-violation" key={`${violation.id}-${index}`}>
                      <div>
                        <strong>{violation.severity}</strong>
                        <span style={{ color: 'var(--qa-muted)' }}>{violation.id}</span>
                      </div>
                      <p>{violation.mitreName !== '—' ? violation.mitreName : violation.title || 'Security violation'}</p>
                      <small>{violation.remediation}</small>
                    </div>
                  ))
                ) : (
                  <small style={{ color: 'var(--qa-muted)', fontSize: 11 }}>
                    No direct policy violations attached to this asset.
                  </small>
                )}
              </div>
            </div>
          </aside>
        )}

        {selectedEdge && !selectedNode && (
          <aside className="qa-graph-detail" aria-label="Selected connection details">
            <div className="qa-graph-detail-header">
              <div>
                <span className="qa-mono-label" style={{ color: selectedEdge.attackPath ? themeColor('--qa-danger') : themeColor('--qa-primary') }}>
                  {selectedEdge.attackPath ? 'ATTACK PATH LINK' : 'NETWORK CONNECTION'}
                </span>
                <h3>Connection Details</h3>
              </div>
              <button type="button" aria-label="Close connection details" onClick={() => setSelectedEdge(null)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="qa-graph-detail-body">
              <div className="qa-graph-risk-card">
                <div className="qa-graph-risk-row">
                  <span className={`qa-graph-badge ${selectedEdge.attackPath ? 'is-danger' : 'is-pass'}`}>
                    <GitBranch size={12} aria-hidden="true" />
                    {selectedEdge.attackPath ? 'High-Risk Attack Path' : 'Standard Traffic Flow'}
                  </span>
                </div>
                <small style={{ color: 'var(--qa-muted)', fontSize: 11, lineHeight: 1.45 }}>
                  {selectedEdge.attackPath
                    ? 'An attacker compromising the source asset could pivot along this connection to reach the target.'
                    : 'Normal reachability link between infrastructure components.'}
                </small>
              </div>

              <div className="qa-graph-neighbors">
                <span className="qa-mono-label">ROUTE</span>
                <div className="qa-graph-neighbor-chips">
                  <button type="button" className="qa-graph-neighbor-chip" onClick={() => focusNodeById(selectedEdge.source)}>
                    <span>From: {nodeLabelMap.get(selectedEdge.source)?.label || selectedEdge.source}</span>
                  </button>
                  <button type="button" className="qa-graph-neighbor-chip" onClick={() => focusNodeById(selectedEdge.target)}>
                    <ArrowRight size={11} aria-hidden="true" />
                    <span>To: {nodeLabelMap.get(selectedEdge.target)?.label || selectedEdge.target}</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
