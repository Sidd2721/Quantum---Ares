import { Activity, MousePointer2, Orbit, ShieldCheck } from 'lucide-react';

type GraphReadingGuideProps = {
  nodeCount: number;
  edgeCount: number;
  riskCount: number;
};

export function GraphReadingGuide({ nodeCount, edgeCount, riskCount }: GraphReadingGuideProps) {
  return (
    <section className="qa-three-d-graph-guide" aria-labelledby="three-d-graph-guide-title">
      <div className="qa-three-d-graph-guide-intro">
        <span className="qa-three-d-graph-guide-kicker">READ THE EVIDENCE / LIVE MODEL</span>
        <h3 id="three-d-graph-guide-title">Follow the flow. Find the break.</h3>
        <p>Every node is an infrastructure entity. Lines show reachability, moving particles show traffic direction, and red paths mark the route that needs attention first.</p>
        <div className="qa-three-d-graph-guide-stats" aria-label="Graph totals">
          <span><strong>{String(nodeCount).padStart(2, '0')}</strong> entities</span>
          <span><strong>{String(edgeCount).padStart(2, '0')}</strong> links</span>
          <span><strong>{String(riskCount).padStart(2, '0')}</strong> risk paths</span>
        </div>
      </div>
      <div className="qa-three-d-graph-guide-grid">
        <div className="qa-three-d-graph-guide-card"><span className="qa-three-d-graph-guide-icon"><MousePointer2 size={16} aria-hidden="true" /></span><div><strong>Drag to orbit</strong><span>Move around the topology to inspect depth and proximity.</span></div></div>
        <div className="qa-three-d-graph-guide-card"><span className="qa-three-d-graph-guide-icon is-ion"><Orbit size={16} aria-hidden="true" /></span><div><strong>Click a node</strong><span>Open its evidence drawer and review active violations.</span></div></div>
        <div className="qa-three-d-graph-guide-card"><span className="qa-three-d-graph-guide-icon is-success"><Activity size={16} aria-hidden="true" /></span><div><strong>Read the particles</strong><span>Cyan flow is connected; red flow is a high-risk route.</span></div></div>
        <div className="qa-three-d-graph-guide-card"><span className="qa-three-d-graph-guide-icon is-copper"><ShieldCheck size={16} aria-hidden="true" /></span><div><strong>Start with the red path</strong><span>Prioritize containment before the next release decision.</span></div></div>
      </div>
    </section>
  );
}
