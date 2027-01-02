import { useEffect, useRef, type MutableRefObject } from 'react';
import { Minimize2, Map as MapIcon } from 'lucide-react';
import {
  EDITABLE_FURNITURE_META,
  LOAD_BEARING_PILLAR,
  OPENINGS,
  ROOMS,
  WALL_COLLIDERS,
  getBathSinkCollisionRects,
  getBedsideNightstandRects,
  getTransformedItemRect,
  type BathSinkMode,
  type BedsideMode,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type MeasurePointCm,
  type ViewMode,
} from '../../data/floorplan';
import type { WalkPose } from '../scene/FirstPersonController';

interface MiniMap2DProps {
  expanded: boolean;
  isWideScreen: boolean;
  viewMode: ViewMode;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  bedsideMode: BedsideMode;
  bathSinkMode: BathSinkMode;
  overrides: FurnitureOverrides;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
  selectedFurnitureId: EditableFurnitureId | null;
  measurePoints: [MeasurePointCm | null, MeasurePointCm | null];
  walkPoseRef: MutableRefObject<WalkPose>;
  onToggleExpanded: () => void;
}

const ITEM_FILL: Record<string, string> = {
  wardrobe: '#d6e3ec',
  bed: '#4f5d6b',
  daybed: '#23272e',
  wallMirror: '#9cc4dc',
  pcDesk: '#a87d52',
  pcChair: '#3a3f47',
  bookcase: '#8f6239',
  washer: '#dfe3e8',
  wc: '#f1f3f5',
  bidet: '#f1f3f5',
  sink: '#b58458',
  shower: '#78b4c9',
  table: '#b38356',
  fridge: '#b9c0c8',
  linearKitchen: '#d9d3c9',
};

/**
 * Mini-mappa 2D live della pianta quotata (unità cm):
 * - Su tablet/desktop (>= 1024px): sempre visibile e richiudibile con 1 tap.
 * - Su smartphone (412px): collassata a badge in Orbit; in Walk sta in basso a destra
 *   lasciando completamente scoperto il joystick in basso a sinistra.
 * - Il cono visivo in Walk si aggiorna via requestAnimationFrame (0 re-render React).
 */
export function MiniMap2D({
  expanded,
  isWideScreen,
  viewMode,
  wardrobeWidthCm,
  wardrobeDepthCm,
  bedsideMode,
  bathSinkMode,
  overrides,
  itemSeverities,
  selectedFurnitureId,
  measurePoints,
  walkPoseRef,
  onToggleExpanded,
}: MiniMap2DProps) {
  const coneGroupRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (viewMode !== 'walk' || !expanded) return;
    let rafId = 0;
    const tick = () => {
      const g = coneGroupRef.current;
      if (g) {
        const { xCm, zCm, yawRad } = walkPoseRef.current;
        // yaw = 0 => guarda verso Nord (-Z); in SVG rotazione oraria positiva: -yawRad in gradi
        const deg = (-yawRad * 180) / Math.PI;
        g.setAttribute('transform', `translate(${xCm.toFixed(1)}, ${zCm.toFixed(1)}) rotate(${deg.toFixed(1)})`);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewMode, expanded, walkPoseRef]);

  const placementClass =
    viewMode === 'walk'
      ? 'is-walk-pos'
      : isWideScreen
        ? 'is-orbit-wide'
        : 'is-orbit-mobile';

  if (!expanded) {
    // Su mobile in Orbit il toggle è già nella barra rapida (#btn-toggle-minimap),
    // mentre su wide o in Walk mostriamo un badge compatto nell'angolo per riaprirla.
    if (!isWideScreen && viewMode === 'orbit') return null;
    return (
      <button
        id="minimap-restore-btn"
        type="button"
        className={`minimap-chip ${placementClass}`}
        onClick={onToggleExpanded}
        aria-label="Apri mini-mappa 2D"
      >
        <MapIcon size={13} />
        <span>Pianta</span>
      </button>
    );
  }

  const sinkRects = getBathSinkCollisionRects(bathSinkMode, overrides.sink);
  const nightstandRects = bedsideMode === 'nightstands' ? getBedsideNightstandRects(overrides.bed) : [];
  const [mA, mB] = measurePoints;

  return (
    <aside
      id="minimap-card"
      className={`minimap-card ${placementClass}`}
      aria-label="Mini-mappa 2D appartamento"
    >
      <div className="minimap-head">
        <span className="minimap-title">Pianta 2D · 1:50</span>
        <button
          id="btn-close-minimap"
          type="button"
          className="minimap-close"
          onClick={onToggleExpanded}
          title="Riduci mini-mappa"
          aria-label="Riduci mini-mappa"
        >
          <Minimize2 size={11} />
        </button>
      </div>

      <svg
        className="minimap-svg"
        viewBox="-62 -172 930 590"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Planimetria 2D aggiornata in tempo reale"
      >
        {/* Balcone */}
        <rect
          x={ROOMS.balcone.x}
          y={ROOMS.balcone.z}
          width={ROOMS.balcone.w}
          height={ROOMS.balcone.d}
          fill="#6e6053"
          opacity={0.45}
        />

        {/* Pavimenti stanze */}
        {[ROOMS.cucina.northWing, ROOMS.cucina.main, ROOMS.cucina.lowerStretch].map((r, i) => (
          <rect key={`kc-${i}`} x={r.x} y={r.z} width={r.w} height={r.d} fill="#8c6444" opacity={0.78} />
        ))}
        <rect
          x={ROOMS.bagno.rect.x}
          y={ROOMS.bagno.rect.z}
          width={ROOMS.bagno.rect.w}
          height={ROOMS.bagno.rect.d}
          fill="#a89d8d"
          opacity={0.8}
        />
        <rect
          x={ROOMS.disimpegno.rect.x}
          y={ROOMS.disimpegno.rect.z}
          width={ROOMS.disimpegno.rect.w}
          height={ROOMS.disimpegno.rect.d}
          fill="#7a563b"
          opacity={0.78}
        />
        {[ROOMS.camera.northAlcove, ROOMS.camera.midBand, ROOMS.camera.mainRect].map((r, i) => (
          <rect key={`cm-${i}`} x={r.x} y={r.z} width={r.w} height={r.d} fill="#7d5336" opacity={0.82} />
        ))}

        {/* Arredi live */}
        {EDITABLE_FURNITURE_META.map((meta) => {
          const sev = itemSeverities[meta.id];
          const isSel = selectedFurnitureId === meta.id;
          const stroke =
            sev === 'collision'
              ? '#ef6b63'
              : sev === 'warning'
                ? '#f0ab46'
                : isSel
                  ? '#68b5ff'
                  : 'rgba(18,20,25,0.72)';
          const strokeW = sev !== 'ok' || isSel ? 6 : 2.5;
          const fill = ITEM_FILL[meta.id] ?? '#cccccc';

          if (meta.id === 'sink') {
            return sinkRects.map((sr, i) => (
              <rect
                key={`sink-${i}`}
                x={sr.x}
                y={sr.z}
                width={sr.w}
                height={sr.d}
                fill={i === 1 ? '#3d4149' : fill}
                stroke={stroke}
                strokeWidth={strokeW}
                rx={2}
              />
            ));
          }

          const r = getTransformedItemRect(meta.id, wardrobeWidthCm, wardrobeDepthCm, overrides, bathSinkMode);
          return (
            <rect
              key={meta.id}
              x={r.x}
              y={r.z}
              width={r.w}
              height={r.d}
              fill={fill}
              fillOpacity={meta.id === 'shower' ? 0.52 : 0.92}
              stroke={stroke}
              strokeWidth={strokeW}
              rx={2}
            />
          );
        })}

        {/* Comodini bassi se attivi */}
        {nightstandRects.map((nr, i) => (
          <rect
            key={`ns-${i}`}
            x={nr.x}
            y={nr.z}
            width={nr.w}
            height={nr.d}
            fill="#322820"
            stroke="#16181c"
            strokeWidth={2}
            rx={2}
          />
        ))}

        {/* Muri, spalle finestra e pilastri */}
        {WALL_COLLIDERS.map((w) => {
          if (w.id === 'balc-rail-north') {
            return (
              <line
                key={w.id}
                x1={w.x}
                y1={w.z + 3}
                x2={w.x + w.w}
                y2={w.z + 3}
                stroke="#cbd5e1"
                strokeWidth={5}
                strokeDasharray="16 8"
              />
            );
          }
          if (w.id === 'cuc-n-opening' || w.id === 'south-door-ingresso') {
            return (
              <rect
                key={w.id}
                x={w.x}
                y={w.z}
                width={w.w}
                height={w.d}
                fill="#7ab4d6"
                fillOpacity={0.55}
              />
            );
          }
          return (
            <rect
              key={w.id}
              x={w.x}
              y={w.z}
              width={w.w}
              height={w.d}
              fill={w.isWindowWall ? '#e8dfd1' : '#d5cfc4'}
              stroke="#1b1e23"
              strokeWidth={1.6}
            />
          );
        })}

        {/* Evidenziazione pilastro portante 37×25 */}
        <rect
          x={LOAD_BEARING_PILLAR.x}
          y={LOAD_BEARING_PILLAR.z}
          width={LOAD_BEARING_PILLAR.w}
          height={LOAD_BEARING_PILLAR.d}
          fill="#262930"
        />

        {/* Aperture finestre azzurre */}
        <rect x={OPENINGS.bagnoFinestra.x} y={-24} width={OPENINGS.bagnoFinestra.width} height={14} fill="#89c4e1" />
        <rect x={OPENINGS.cameraFinestra.x} y={-147} width={OPENINGS.cameraFinestra.width} height={14} fill="#89c4e1" />

        {/* Quote essenziali stanze */}
        <g fill="#f7f4ee" fontSize="26" fontWeight="700" textAnchor="middle" style={{ paintOrder: 'stroke', stroke: 'rgba(15,17,22,0.75)', strokeWidth: 5 }}>
          <text x={115} y={195}>270×292</text>
          <text x={364} y={136} fontSize="22">168×272</text>
          <text x={364} y={336} fontSize="20">168×90</text>
          <text x={642} y={165}>312×372</text>
        </g>

        {/* Segmento Metro A ↔ B */}
        {mA && <circle cx={mA.x} cy={mA.z} r={11} fill="#e07a3d" stroke="#fff" strokeWidth={3} />}
        {mB && <circle cx={mB.x} cy={mB.z} r={11} fill="#3c9ae0" stroke="#fff" strokeWidth={3} />}
        {mA && mB && (
          <line x1={mA.x} y1={mA.z} x2={mB.x} y2={mB.z} stroke="#f5b962" strokeWidth={6} strokeDasharray="12 7" />
        )}

        {/* Puntino posizione + cono visivo orientato in modalità Cammina */}
        {viewMode === 'walk' && (
          <g ref={coneGroupRef} transform="translate(332, 352)">
            <path d="M 0 0 L -56 -112 A 125 125 0 0 1 56 -112 Z" fill="rgba(245, 185, 98, 0.36)" stroke="rgba(245, 185, 98, 0.85)" strokeWidth={2.5} />
            <circle cx={0} cy={0} r={14} fill="#f5b962" stroke="#181a20" strokeWidth={4} />
          </g>
        )}
      </svg>
    </aside>
  );
}
