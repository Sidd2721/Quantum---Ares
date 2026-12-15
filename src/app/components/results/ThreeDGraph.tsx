import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { ArrowRight, Crosshair, Info, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useGraphContext } from '../../hooks/useGraphContext';
import { themeColor } from '../../../lib/theme-colors';
import { GraphControlRail } from './GraphControlRail';
import { GraphReadingGuide } from './GraphReadingGuide';

const GRAPH_BACKGROUND = '--qa-graph-background';
const GRAPH_MUTED = '--qa-graph-muted';
const GRAPH_PRIMARY = '--qa-graph-primary';
const GRAPH_ION = '--qa-graph-ion';
const GRAPH_SUCCESS = '--qa-graph-success';
const GRAPH_DANGER = '--qa-graph-danger';
const GRAPH_SECONDARY = '--qa-graph-secondary';
const GRAPH_WEB_EMISSIVE = '--qa-graph-web-emissive';
const GRAPH_APP_EMISSIVE = '--qa-graph-app-emissive';
const GRAPH_DB_EMISSIVE = '--qa-graph-db-emissive';
const GRAPH_RAISED = '--qa-graph-raised';

type GraphControlApi = {
  reset: () => void;
  zoom: (delta: number) => void;
  setLabelsVisible: (visible: boolean) => void;
};

function describeNodeRole(type?: string): { title: string; summary: string } {
  const normalized = (type || 'appserver').toLowerCase();
  if (normalized.includes('web')) {
    return {
      title: 'Web / Edge Server',
      summary: 'Handles incoming user or internet traffic at the perimeter.',
    };
  }
  if (normalized.includes('database') || normalized.includes('db')) {
    return {
      title: 'Database / Data Store',
      summary: 'Stores persistent application or customer records.',
    };
  }
  return {
    title: 'Application Server',
    summary: 'Runs core business logic and internal service integrations.',
  };
}

function makeTextSprite(text: string, color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 104;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 104);
  const label = text.length > 24 ? `${text.slice(0, 23)}…` : text;
  ctx.font = '600 22px "Instrument Sans", Arial, sans-serif';
  ctx.fillStyle = 'rgba(7, 19, 23, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(8, 10, 496, 84, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.fillText(label, 256, 52);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.25, 0.68, 1);
  return sprite;
}

function makeGlowSprite(hex: string, size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, hex);
  g.addColorStop(0.3, hex);
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  return s;
}

export function ThreeDGraph() {
  const { nodes: rawNodes, edges: rawEdges, scores, violations } = useGraphContext();
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<GraphControlApi | null>(null);
  const autoRotateRef = useRef(true);
  const selectedRef = useRef<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const searchQueryRef = useRef('');

  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [labelsVisible, setLabelsVisible] = useState(true);
  const [riskOnly, setRiskOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);
  useEffect(() => {
    searchQueryRef.current = searchQuery.trim().toLowerCase();
  }, [searchQuery]);
  useEffect(() => {
    controlsRef.current?.setLabelsVisible(labelsVisible);
  }, [labelsVisible]);

  // Auto-select first matching node when searching in 3D
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const match = rawNodes.find((n) => `${n.label || ''} ${n.id}`.toLowerCase().includes(q));
    if (match) setSelected(match.id);
  }, [searchQuery, rawNodes]);

  const handleNodeClick = useCallback((id: string) => {
    setSelected((prev) => (prev === id ? null : id));
  }, []);

  const visibleEdges = useMemo(
    () => (riskOnly ? rawEdges.filter((e) => e.riskLevel === 'CRITICAL' || e.riskLevel === 'HIGH') : rawEdges),
    [rawEdges, riskOnly],
  );

  // Scene Construction
  useEffect(() => {
    if (!mountRef.current || rawNodes.length === 0) return;
    const nodeColors = {
      webserver: {
        main: themeColor(GRAPH_ION),
        glow: themeColor(GRAPH_ION),
        emissive: new THREE.Color(themeColor(GRAPH_WEB_EMISSIVE)),
      },
      appserver: {
        main: themeColor(GRAPH_PRIMARY),
        glow: themeColor(GRAPH_PRIMARY),
        emissive: new THREE.Color(themeColor(GRAPH_APP_EMISSIVE)),
      },
      database: {
        main: themeColor(GRAPH_SUCCESS),
        glow: themeColor(GRAPH_SUCCESS),
        emissive: new THREE.Color(themeColor(GRAPH_DB_EMISSIVE)),
      },
    };
    const getSize = () => ({
      width: mountRef.current?.clientWidth || 900,
      height: mountRef.current?.clientHeight || 560,
    });
    const initialSize = getSize();
    const W = initialSize.width;
    const H = initialSize.height;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(new THREE.Color(themeColor(GRAPH_BACKGROUND)), 1);
    renderer.domElement.style.cursor = 'grab';
    mountRef.current.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(themeColor(GRAPH_BACKGROUND), 0.04);
    const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 200);
    camera.position.set(0, 1.5, 14);

    scene.add(new THREE.AmbientLight(themeColor(GRAPH_RAISED), 1.8));
    const pL1 = new THREE.PointLight(themeColor(GRAPH_PRIMARY), 4.2, 24);
    pL1.position.set(0, 6, 5);
    scene.add(pL1);
    const pL2 = new THREE.PointLight(themeColor(GRAPH_ION), 2.4, 22);
    pL2.position.set(-6, -3, -5);
    scene.add(pL2);

    const gridMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30, 30, 30),
      new THREE.MeshBasicMaterial({ color: themeColor(GRAPH_PRIMARY), wireframe: true, transparent: true, opacity: 0.2 }),
    );
    gridMesh.rotation.x = -Math.PI / 2;
    gridMesh.position.y = -5.8;
    scene.add(gridMesh);

    const meshMap: Record<string, THREE.Mesh> = {};
    const glowMap: Record<string, THREE.Sprite> = {};
    const labelSprites: THREE.Sprite[] = [];

    rawNodes.forEach((n, i) => {
      const typeLower = (n.type || 'appserver').toLowerCase();
      const type = (
        typeLower.includes('web') ? 'webserver' : typeLower.includes('database') ? 'database' : 'appserver'
      ) as 'webserver' | 'database' | 'appserver';
      const col = nodeColors[type];
      const mat = new THREE.MeshPhongMaterial({
        color: new THREE.Color(col.main),
        emissive: col.emissive.clone(),
        emissiveIntensity: 0.85,
        shininess: 130,
        transparent: true,
        opacity: 0.94,
      });

      let geo: THREE.BufferGeometry;
      if (type === 'webserver') geo = new THREE.SphereGeometry(0.68, 32, 32);
      else if (type === 'appserver') geo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
      else geo = new THREE.CylinderGeometry(0.52, 0.52, 1.2, 32);

      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / rawNodes.length) * Math.PI * 2;
      const radius = 6;
      const x = n.position?.[0] ?? Math.cos(angle) * radius;
      const y = n.position?.[1] ?? (Math.random() - 0.5) * 4;
      const z = n.position?.[2] ?? Math.sin(angle) * radius;

      mesh.position.set(x, y, z);
      mesh.userData = { id: n.id, label: (n.label || n.id).toLowerCase(), type, baseY: y };
      scene.add(mesh);
      meshMap[n.id] = mesh;

      const glow = makeGlowSprite(col.glow, 3.2);
      glow.position.copy(mesh.position);
      scene.add(glow);
      glowMap[n.id] = glow;

      const label = makeTextSprite(n.label || n.id, col.glow);
      label.position.set(x, y + 1.35, z);
      label.visible = labelsVisible;
      scene.add(label);
      labelSprites.push(label);
    });

    type AttackMesh = THREE.Mesh & { userData: { mat: THREE.MeshBasicMaterial; phase: number } };
    const attackMeshes: AttackMesh[] = [];
    const flowParticles: Array<{ mesh: THREE.Mesh; curve: THREE.LineCurve3 | THREE.CatmullRomCurve3; phase: number }> = [];

    const addFlowParticle = (curve: THREE.LineCurve3 | THREE.CatmullRomCurve3, color: string, phase: number) => {
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const particle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), material);
      scene.add(particle);
      flowParticles.push({ mesh: particle, curve, phase });
    };

    visibleEdges.forEach((e, edgeIndex) => {
      const sn = meshMap[e.source];
      const tn = meshMap[e.target];
      if (!sn || !tn) return;

      const fp = sn.position.clone();
      const tp = tn.position.clone();
      const isAttack = e.riskLevel === 'CRITICAL' || e.riskLevel === 'HIGH';

      if (!isAttack) {
        const geo = new THREE.BufferGeometry().setFromPoints([fp, tp]);
        const line = new THREE.Line(
          geo,
          new THREE.LineBasicMaterial({
            color: themeColor(GRAPH_MUTED),
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending,
          }),
        );
        scene.add(line);
        const curve = new THREE.LineCurve3(fp, tp);
        addFlowParticle(curve, themeColor(GRAPH_PRIMARY), edgeIndex * 0.19);
        addFlowParticle(curve, themeColor(GRAPH_ION), edgeIndex * 0.19 + 0.48);
      } else {
        const mid = fp.clone().lerp(tp, 0.5).add(new THREE.Vector3(0.5, 0.2, 0.3));
        const curve = new THREE.CatmullRomCurve3([fp, mid, tp]);
        const tubMat = new THREE.MeshBasicMaterial({
          color: themeColor(GRAPH_DANGER),
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
        });
        const tub = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.04, 6, false), tubMat) as unknown as AttackMesh;
        tub.userData.mat = tubMat;
        tub.userData.phase = Math.random() * Math.PI * 2;
        scene.add(tub);
        attackMeshes.push(tub);
        addFlowParticle(curve, themeColor(GRAPH_DANGER), edgeIndex * 0.19);
      }
    });

    const raycaster = new THREE.Raycaster();
    const mouse2D = new THREE.Vector2();
    const allMeshes = Object.values(meshMap);

    let isDrag = false;
    let didDrag = false;
    let pMX = 0;
    let pMY = 0;
    let azimuth = 0;
    let elevation = 0.12;

    const onMouseDown = (e: MouseEvent) => {
      isDrag = true;
      didDrag = false;
      pMX = e.clientX;
      pMY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onMouseUp = () => {
      isDrag = false;
      renderer.domElement.style.cursor = hoveredRef.current ? 'pointer' : 'grab';
    };

    const onMouseLeave = () => {
      isDrag = false;
      setHovered(null);
      renderer.domElement.style.cursor = 'grab';
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (isDrag) {
        const dx = e.clientX - pMX;
        const dy = e.clientY - pMY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) didDrag = true;
        azimuth -= dx * 0.007;
        elevation -= dy * 0.003;
        elevation = Math.max(-0.45, Math.min(0.75, elevation));
        pMX = e.clientX;
        pMY = e.clientY;
        return;
      }
      mouse2D.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse2D.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      raycaster.setFromCamera(mouse2D, camera);
      const hit = raycaster.intersectObjects(allMeshes)[0];
      const newH = hit ? (hit.object.userData.id as string) : null;
      setHovered(newH);
      renderer.domElement.style.cursor = newH ? 'pointer' : 'grab';
    };

    const onClick = () => {
      if (didDrag) return;
      if (hoveredRef.current) {
        handleNodeClick(hoveredRef.current);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      camera.zoom = Math.max(0.65, Math.min(1.9, camera.zoom + delta));
      camera.updateProjectionMatrix();
    };

    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('mouseleave', onMouseLeave);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('click', onClick);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    let animId: number;
    let t = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const animate = () => {
      if (!reducedMotion) animId = requestAnimationFrame(animate);
      t += reducedMotion ? 0 : 0.016;
      if (!reducedMotion && !isDrag && autoRotateRef.current) azimuth += 0.0018;
      const dist = camera.position.length();
      camera.position.x = dist * Math.sin(azimuth) * Math.cos(elevation);
      camera.position.y = dist * Math.sin(elevation) + 1.5;
      camera.position.z = dist * Math.cos(azimuth) * Math.cos(elevation);
      camera.lookAt(0, 0, 0);

      const activeQuery = searchQueryRef.current;

      rawNodes.forEach((n, i) => {
        const mesh = meshMap[n.id];
        if (!mesh) return;
        const glow = glowMap[n.id];
        const mat = mesh.material as THREE.MeshPhongMaterial;
        const isSel = selectedRef.current === n.id;
        const isHov = hoveredRef.current === n.id;
        const matchesSearch = !activeQuery || `${n.label || ''} ${n.id}`.toLowerCase().includes(activeQuery);

        const floatY = (mesh.userData.baseY || 0) + (reducedMotion ? 0 : Math.sin(t * 0.75 + i * 1.3) * 0.12);
        mesh.position.y = floatY;
        glow.position.y = floatY;
        mat.opacity = matchesSearch ? 0.94 : 0.25;
        mat.emissiveIntensity = isSel ? 1.5 + Math.sin(t * 5) * 0.4 : isHov ? 1.3 : 0.7 + Math.sin(t * 1.4 + i) * 0.18;
        const gs = isSel ? 1.7 + Math.sin(t * 5) * 0.3 : isHov ? 1.45 : matchesSearch ? 1.05 + Math.sin(t * 1.2 + i) * 0.07 : 0.6;
        glow.scale.setScalar(3.2 * gs);
        const ts = isSel ? 1.22 : isHov ? 1.14 : 1.0;
        mesh.scale.lerp(new THREE.Vector3(ts, ts, ts), 0.12);
        if (!reducedMotion && mesh.userData.type === 'appserver') {
          mesh.rotation.y = t * 0.38;
          mesh.rotation.x = t * 0.18;
        }
      });

      attackMeshes.forEach((m) => {
        const isSel = !!selectedRef.current;
        const pulse = isSel ? 0.5 + Math.sin(t * 7 + m.userData.phase) * 0.45 : 0.4 + Math.sin(t * 3 + m.userData.phase) * 0.28;
        m.userData.mat.opacity = Math.max(0.12, Math.min(1, pulse));
      });

      flowParticles.forEach((particle) => {
        const progress = reducedMotion ? 0.5 : (t * 0.13 + particle.phase) % 1;
        particle.mesh.position.copy(particle.curve.getPointAt(progress));
        const pulse = reducedMotion ? 1 : 0.82 + Math.sin(t * 8 + particle.phase) * 0.18;
        particle.mesh.scale.setScalar(pulse);
      });

      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      const next = getSize();
      renderer.setSize(next.width, next.height, false);
      camera.aspect = next.width / next.height;
      camera.updateProjectionMatrix();
    });
    resizeObserver.observe(mountRef.current);

    controlsRef.current = {
      reset: () => {
        azimuth = 0;
        elevation = 0.12;
        camera.zoom = 1;
        camera.updateProjectionMatrix();
        setSelected(null);
        setSearchQuery('');
        setRiskOnly(false);
      },
      zoom: (delta: number) => {
        camera.zoom = Math.max(0.65, Math.min(1.9, camera.zoom + delta));
        camera.updateProjectionMatrix();
      },
      setLabelsVisible: (visible: boolean) => {
        labelSprites.forEach((sprite) => {
          sprite.visible = visible;
        });
      },
    };

    return () => {
      controlsRef.current = null;
      if (animId) cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('mouseleave', onMouseLeave);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
      if (mountRef.current?.contains(renderer.domElement)) mountRef.current.removeChild(renderer.domElement);
    };
  }, [rawNodes, visibleEdges, handleNodeClick]);

  const selNode = selected ? rawNodes.find((n) => n.id === selected) : null;
  const hovNode = hovered ? rawNodes.find((n) => n.id === hovered) : null;
  const hovViolationsCount = hovered ? violations.filter((v) => v.node_id === hovered).length : 0;
  const nodeViolations = violations.filter((v) => v.node_id === selected);
  const riskCount = rawEdges.filter((edge) => edge.riskLevel === 'CRITICAL' || edge.riskLevel === 'HIGH').length;

  const nodeLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    rawNodes.forEach((n) => map.set(n.id, n.label || n.id));
    return map;
  }, [rawNodes]);

  const selConnections = useMemo(() => {
    if (!selected) return { incoming: [] as Array<{ id: string; label: string; isRisk: boolean }>, outgoing: [] as Array<{ id: string; label: string; isRisk: boolean }> };
    const incoming: Array<{ id: string; label: string; isRisk: boolean }> = [];
    const outgoing: Array<{ id: string; label: string; isRisk: boolean }> = [];
    rawEdges.forEach((e) => {
      const isRisk = e.riskLevel === 'CRITICAL' || e.riskLevel === 'HIGH';
      if (e.target === selected) {
        incoming.push({ id: e.source, label: nodeLabelMap.get(e.source) || e.source, isRisk });
      }
      if (e.source === selected) {
        outgoing.push({ id: e.target, label: nodeLabelMap.get(e.target) || e.target, isRisk });
      }
    });
    return { incoming, outgoing };
  }, [selected, rawEdges, nodeLabelMap]);

  const selRole = selNode ? describeNodeRole(selNode.type) : null;

  return (
    <div className="qa-three-d-graph-shell">
      <GraphControlRail
        autoRotate={autoRotate}
        labelsVisible={labelsVisible}
        riskOnly={riskOnly}
        searchQuery={searchQuery}
        onAutoRotateChange={setAutoRotate}
        onLabelsChange={setLabelsVisible}
        onRiskOnlyChange={setRiskOnly}
        onSearchChange={setSearchQuery}
        onReset={() => controlsRef.current?.reset()}
        onZoom={(delta) => controlsRef.current?.zoom(delta)}
      />

      <div
        className="qa-three-d-graph"
        style={{
          display: 'block',
          fontFamily: 'var(--qa-font-body)',
          background: themeColor(GRAPH_BACKGROUND),
          borderRadius: 12,
          overflow: 'hidden',
          border: `1px solid color-mix(in srgb, ${themeColor(GRAPH_ION)} 24%, transparent)`,
        }}
      >
        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
          {rawNodes.length === 0 ? (
            <div
              role="status"
              style={{
                height: 560,
                display: 'grid',
                placeItems: 'center',
                color: themeColor(GRAPH_MUTED),
                fontSize: 13,
              }}
            >
              No 3D topology nodes were returned for this scan.
            </div>
          ) : (
            <div ref={mountRef} className="qa-three-d-graph-canvas" style={{ width: '100%', height: 560, display: 'block' }} />
          )}

          <div
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              background: `color-mix(in srgb, ${themeColor(GRAPH_BACKGROUND)} 88%, transparent)`,
              backdropFilter: 'blur(12px)',
              border: `1px solid color-mix(in srgb, ${themeColor(GRAPH_PRIMARY)} 38%, transparent)`,
              borderRadius: 10,
              padding: '12px 16px',
              minWidth: 196,
            }}
          >
            <div style={{ fontSize: 9, fontWeight: 700, color: themeColor(GRAPH_ION), letterSpacing: '0.14em', marginBottom: 8 }}>
              SECURITY OVERVIEW
            </div>
            <Stat label="Security Score" value={`${Math.round(scores.zeroTrust || 0)} / 100`} color={themeColor(GRAPH_SUCCESS)} />
            <Stat label="Risk Paths" value={`${riskCount} Detected`} color={themeColor(GRAPH_DANGER)} />
            <Stat label="Total Violations" value={violations.length.toString()} color={themeColor(GRAPH_SECONDARY)} />
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 8, paddingTop: 8, display: 'grid', gap: 4 }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: themeColor(GRAPH_MUTED), letterSpacing: '0.12em' }}>ASSET SHAPES</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: themeColor(GRAPH_MUTED) }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: themeColor(GRAPH_ION), display: 'inline-block' }} />
                <span>Sphere: Web / Edge</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: themeColor(GRAPH_MUTED) }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: themeColor(GRAPH_PRIMARY), display: 'inline-block' }} />
                <span>Cube: App Server</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: themeColor(GRAPH_MUTED) }}>
                <span style={{ width: 8, height: 8, borderRadius: '2px 2px 4px 4px', background: themeColor(GRAPH_SUCCESS), display: 'inline-block' }} />
                <span>Cylinder: Database</span>
              </div>
            </div>
          </div>

          <div className="qa-three-d-graph-flow-legend" aria-label="3D graph data flow legend">
            <span>
              <i className="is-data" /> DATA FLOW
            </span>
            <span>
              <i className="is-risk" /> RISK PATH
            </span>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 14,
              bottom: 14,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 999,
              background: `color-mix(in srgb, ${themeColor(GRAPH_BACKGROUND)} 85%, transparent)`,
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: themeColor(GRAPH_MUTED),
              fontSize: 11,
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          >
            <Info size={12} />
            <span>Drag to orbit · Scroll to zoom · Click a node to inspect</span>
          </div>

          {hovNode && !selected && (
            <div
              role="tooltip"
              style={{
                position: 'absolute',
                left: Math.min(mousePos.x + 14, 620),
                top: Math.max(mousePos.y - 12, 16),
                pointerEvents: 'none',
                zIndex: 5,
                padding: '8px 12px',
                borderRadius: 9,
                background: 'rgba(7, 19, 23, 0.94)',
                border: `1px solid color-mix(in srgb, ${themeColor(GRAPH_PRIMARY)} 45%, transparent)`,
                boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                minWidth: 170,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: themeColor('--qa-text') }}>{hovNode.label || hovNode.id}</div>
              <div style={{ fontSize: 10, color: themeColor(GRAPH_ION), marginTop: 2 }}>{describeNodeRole(hovNode.type).title}</div>
              <div style={{ fontSize: 10, color: hovViolationsCount > 0 ? themeColor(GRAPH_DANGER) : themeColor(GRAPH_SUCCESS), marginTop: 4 }}>
                {hovViolationsCount > 0 ? `${hovViolationsCount} active violation${hovViolationsCount === 1 ? '' : 's'} · Click to inspect` : 'Healthy · Click to inspect'}
              </div>
            </div>
          )}

          {selected && selNode && selRole && (
            <div
              className="qa-three-d-graph-detail"
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: 310,
                background: 'color-mix(in srgb, var(--qa-base) 95%, transparent)',
                borderLeft: '1px solid color-mix(in srgb, var(--qa-primary) 24%, transparent)',
                padding: 18,
                overflowY: 'auto',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: themeColor('--qa-ion'), letterSpacing: '0.1em' }}>
                    {selRole.title.toUpperCase()}
                  </div>
                  <div style={{ fontFamily: 'var(--qa-font-display)', fontSize: 16, fontWeight: 800, color: themeColor('--qa-text'), marginTop: 3 }}>
                    {selNode.label || selNode.id}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close node details"
                  onClick={() => setSelected(null)}
                  style={{ background: 'none', border: 'none', color: themeColor('--qa-muted'), cursor: 'pointer', padding: 4 }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'color-mix(in srgb, var(--qa-text) 4%, transparent)',
                  border: '1px solid var(--qa-line)',
                  marginBottom: 14,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: nodeViolations.length > 0 ? themeColor('--qa-danger') : themeColor('--qa-success'), marginBottom: 4 }}>
                  {nodeViolations.length > 0 ? <ShieldAlert size={13} aria-hidden="true" /> : <ShieldCheck size={13} aria-hidden="true" />}
                  <span>{nodeViolations.length > 0 ? `${nodeViolations.length} Active Finding${nodeViolations.length === 1 ? '' : 's'}` : 'No Active Violations'}</span>
                </div>
                <div style={{ fontSize: 11, color: themeColor('--qa-muted'), lineHeight: 1.4 }}>{selRole.summary}</div>
              </div>

              {(selConnections.incoming.length > 0 || selConnections.outgoing.length > 0) && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: themeColor('--qa-muted'), letterSpacing: '0.1em', marginBottom: 8 }}>
                    CONNECTED ASSETS ({selConnections.incoming.length + selConnections.outgoing.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selConnections.incoming.slice(0, 4).map((c) => (
                      <button
                        key={`in-${c.id}`}
                        type="button"
                        onClick={() => setSelected(c.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 8px',
                          borderRadius: 999,
                          border: `1px solid ${c.isRisk ? themeColor(GRAPH_DANGER) : 'var(--qa-line-strong)'}`,
                          background: 'var(--qa-raised)',
                          color: c.isRisk ? themeColor(GRAPH_DANGER) : themeColor('--qa-text'),
                          fontSize: 11,
                          cursor: 'pointer',
                        }}
                        title={`Inspect incoming asset ${c.label}`}
                      >
                        <Crosshair size={10} aria-hidden="true" />
                        <span>{c.label}</span>
                      </button>
                    ))}
                    {selConnections.outgoing.slice(0, 4).map((c) => (
                      <button
                        key={`out-${c.id}`}
                        type="button"
                        onClick={() => setSelected(c.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 8px',
                          borderRadius: 999,
                          border: `1px solid ${c.isRisk ? themeColor(GRAPH_DANGER) : 'var(--qa-line-strong)'}`,
                          background: 'var(--qa-raised)',
                          color: c.isRisk ? themeColor(GRAPH_DANGER) : themeColor('--qa-text'),
                          fontSize: 11,
                          cursor: 'pointer',
                        }}
                        title={`Inspect outgoing asset ${c.label}`}
                      >
                        <ArrowRight size={10} aria-hidden="true" />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ fontSize: 11, fontWeight: 700, color: themeColor('--qa-ion'), marginBottom: 10 }}>
                FINDINGS &amp; REMEDIATION ({nodeViolations.length})
              </div>
              {nodeViolations.map((v, i) => (
                <div
                  key={i}
                  style={{
                    marginBottom: 10,
                    padding: 10,
                    background: 'color-mix(in srgb, var(--qa-text) 3%, transparent)',
                    borderRadius: 8,
                    border: '1px solid color-mix(in srgb, var(--qa-danger) 24%, transparent)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: themeColor('--qa-danger') }}>{v.severity}</span>
                    <span style={{ fontSize: 9, color: themeColor('--qa-muted') }}>{v.rule_id}</span>
                  </div>
                  <div style={{ fontSize: 11, color: themeColor('--qa-text'), lineHeight: 1.45 }}>{v.remediation}</div>
                </div>
              ))}
              {nodeViolations.length === 0 && (
                <div style={{ fontSize: 11, color: themeColor('--qa-muted'), textAlign: 'center', padding: 16 }}>
                  No active violations found for this node.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <GraphReadingGuide nodeCount={rawNodes.length} edgeCount={rawEdges.length} riskCount={riskCount} />
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 5 }}>
      <span style={{ fontSize: 10, color: themeColor('--qa-muted') }}>{label}</span>
      <span style={{ fontSize: 10, fontWeight: 700, color }}>{value}</span>
    </div>
  );
}
