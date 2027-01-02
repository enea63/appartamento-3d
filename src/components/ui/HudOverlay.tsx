import { useEffect, useState, type MutableRefObject } from 'react';
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  ChevronLeft,
  Eye,
  EyeOff,
  Footprints,
  Layers,
  Moon,
  Move,
  RotateCcw,
  Ruler,
  Sun,
  Tag,
  Umbrella,
  X,
  XCircle,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  WARDROBE_DEFAULTS,
  type ApartmentAnalysis,
  type BedroomLayoutPresetId,
  type BedsideMode,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type FurnitureRoomId,
  type LightingMode,
  type RoomId,
  type ViewMode,
  type WalkPresetId,
  type WallMode,
} from '../../data/floorplan';
import type { WalkInput } from '../scene/FirstPersonController';
import { FurnitureEditPanel } from './FurnitureEditPanel';
import { WalkControlsOverlay } from './WalkControlsOverlay';

interface HudOverlayProps {
  activeRoom: RoomId;
  wallMode: WallMode;
  showLabels: boolean;
  awningOpen: boolean;
  lightingMode: LightingMode;
  bedsideMode: BedsideMode;
  constrainToWalls: boolean;
  drawerOpen: boolean;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  analysis: ApartmentAnalysis;
  editMode: boolean;
  selectedFurnitureId: EditableFurnitureId | null;
  overrides: FurnitureOverrides;
  activeBedroomPreset: BedroomLayoutPresetId | null;
  isModified: boolean;
  canUndo: boolean;
  canRedo: boolean;
  viewMode: ViewMode;
  walkPreset: WalkPresetId;
  walkFov: number;
  walkPassthrough: boolean;
  walkInputRef: MutableRefObject<WalkInput>;
  onSelectRoom: (room: RoomId) => void;
  onCycleWalls: () => void;
  onToggleLabels: () => void;
  onToggleAwning: () => void;
  onToggleLighting: () => void;
  onToggleBedsideMode: () => void;
  onToggleConstrainToWalls: () => void;
  onResetView: () => void;
  onToggleDrawer: () => void;
  onChangeWardrobeWidth: (cm: number) => void;
  onChangeWardrobeDepth: (cm: number) => void;
  onResetWardrobe: () => void;
  onTestWardrobe275: () => void;
  onApplyBedroomPreset: (presetId: BedroomLayoutPresetId) => void;
  onToggleEditMode: () => void;
  onSelectFurniture: (id: EditableFurnitureId) => void;
  onToggleLockFurniture: (id: EditableFurnitureId) => void;
  onSliderStart: () => void;
  onSliderEnd: () => void;
  onSetFurnitureOffset: (id: EditableFurnitureId, axis: 'x' | 'z', valueCm: number) => void;
  onNudgeFurniture: (id: EditableFurnitureId, dxDelta: number, dzDelta: number) => void;
  onRotateFurniture: (id: EditableFurnitureId, degDelta: number) => void;
  onUndoLayout: () => void;
  onRedoLayout: () => void;
  onResetRoom: (roomId: FurnitureRoomId) => void;
  onResetLayout: () => void;
  onExportJson: () => Promise<void>;
  onImportJson: (rawText: string) => { ok: boolean; message: string };
  onToggleWalkMode: () => void;
  onSelectWalkPreset: (id: WalkPresetId) => void;
  onChangeWalkFov: (fov: number) => void;
  onToggleWalkPassthrough: () => void;
}

const WALL_MODE_LABELS: Record<WallMode, string> = {
  full: 'Intere',
  cutaway: 'Sezione',
  hidden: 'Nascoste',
};

function SeverityIcon({ severity }: { severity: CheckSeverity }) {
  if (severity === 'collision') return <XCircle size={13} color="#ef6b63" />;
  if (severity === 'warning') return <AlertTriangle size={13} color="#f0a944" />;
  return <CheckCircle2 size={13} color="#45c48c" />;
}

export function HudOverlay({
  activeRoom,
  wallMode,
  showLabels,
  awningOpen,
  lightingMode,
  bedsideMode,
  constrainToWalls,
  drawerOpen,
  wardrobeWidthCm,
  wardrobeDepthCm,
  analysis,
  editMode,
  selectedFurnitureId,
  overrides,
  activeBedroomPreset,
  isModified,
  canUndo,
  canRedo,
  viewMode,
  walkPreset,
  walkFov,
  walkPassthrough,
  walkInputRef,
  onSelectRoom,
  onCycleWalls,
  onToggleLabels,
  onToggleAwning,
  onToggleLighting,
  onToggleBedsideMode,
  onToggleConstrainToWalls,
  onResetView,
  onToggleDrawer,
  onChangeWardrobeWidth,
  onChangeWardrobeDepth,
  onResetWardrobe,
  onTestWardrobe275,
  onApplyBedroomPreset,
  onToggleEditMode,
  onSelectFurniture,
  onToggleLockFurniture,
  onSliderStart,
  onSliderEnd,
  onSetFurnitureOffset,
  onNudgeFurniture,
  onRotateFurniture,
  onUndoLayout,
  onRedoLayout,
  onResetRoom,
  onResetLayout,
  onExportJson,
  onImportJson,
  onToggleWalkMode,
  onSelectWalkPreset,
  onChangeWalkFov,
  onToggleWalkPassthrough,
}: HudOverlayProps) {
  const [railTab, setRailTab] = useState<'edit' | 'checks'>('edit');
  const [railHidden, setRailHidden] = useState(false);
  const [isWideScreen, setIsWideScreen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsWideScreen(e.matches);
    setIsWideScreen(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const issueCount = analysis.collisionCount + analysis.warningCount;
  const worstBadgeSeverity: CheckSeverity =
    analysis.collisionCount > 0 ? 'collision' : analysis.warningCount > 0 ? 'warning' : 'ok';

  const handleOpenChecks = () => {
    setRailTab('checks');
    setRailHidden(false);
    onToggleDrawer();
  };

  const handleOpenEdit = () => {
    setRailTab('edit');
    setRailHidden(false);
    onToggleEditMode();
  };

  const railActive = isWideScreen && viewMode === 'orbit' && (drawerOpen || editMode);

  const checksContent = (
    <div className="drawer-body">
      <section className="param-section">
        <div className="param-section-head">
          <span className="param-section-title">Armadio &amp; Balcone</span>
          <div style={{ display: 'flex', gap: 5 }}>
            <button id="btn-reset-wardrobe" type="button" className="reset-mini-btn" onClick={onResetWardrobe}>
              245 cm
            </button>
            <button id="btn-test-wardrobe-275" type="button" className="reset-mini-btn" onClick={onTestWardrobe275}>
              275 cm
            </button>
          </div>
        </div>

        <div className="slider-row">
          <div className="slider-label-row">
            <label htmlFor="slider-wardrobe-width">Larghezza armadio</label>
            <span className="slider-val">{wardrobeWidthCm} cm</span>
          </div>
          <input
            id="slider-wardrobe-width"
            className="range-input"
            type="range"
            min={WARDROBE_DEFAULTS.minWidthCm}
            max={WARDROBE_DEFAULTS.maxWidthCm}
            step={1}
            value={wardrobeWidthCm}
            onChange={(e) => onChangeWardrobeWidth(Number(e.target.value))}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label-row">
            <label htmlFor="slider-wardrobe-depth">Profondità</label>
            <span className="slider-val">{wardrobeDepthCm} cm</span>
          </div>
          <input
            id="slider-wardrobe-depth"
            className="range-input"
            type="range"
            min={WARDROBE_DEFAULTS.minDepthCm}
            max={WARDROBE_DEFAULTS.maxDepthCm}
            step={1}
            value={wardrobeDepthCm}
            onChange={(e) => onChangeWardrobeDepth(Number(e.target.value))}
          />
        </div>

        <button
          id="btn-drawer-toggle-awning"
          type="button"
          className={`edit-mini-toggle full ${awningOpen ? 'is-active' : ''}`}
          onClick={onToggleAwning}
          aria-pressed={awningOpen}
        >
          <Umbrella size={12} />
          <span>Tendone balcone: {awningOpen ? 'APERTO' : 'CHIUSO (default)'}</span>
        </button>

        <button
          id="btn-drawer-toggle-bedside"
          type="button"
          className={`edit-mini-toggle full ${bedsideMode === 'nightstands' ? 'is-active' : ''}`}
          onClick={onToggleBedsideMode}
          aria-pressed={bedsideMode === 'nightstands'}
        >
          <BedDouble size={12} />
          <span>Lati letto: {bedsideMode === 'nightstands' ? 'Comodini bassi' : 'Mensoline sospese'}</span>
        </button>
      </section>

      <div className="checks-list">
        {analysis.checks.map((check) => (
          <div key={check.id} className={`check-item ${check.severity}`}>
            <div className="check-item-top">
              <span className="check-item-title">
                <SeverityIcon severity={check.severity} />
                {check.title}
              </span>
              <span className={`check-item-gap ${check.severity}`}>
                {check.gapCm < 0 ? `-${Math.abs(check.gapCm)} cm` : `${check.gapCm} cm`}
              </span>
            </div>
            <p className="check-item-detail">{check.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="hud-root">
      {/* Header superiore minimale in vetro fumé */}
      <header className="hud-header">
        <div className="brand-card">
          <div className="brand-title-row">
            <h1 className="brand-title">Appartamento 3D</h1>
            <span className="scale-badge">1:50</span>
            {isModified && (
              <span id="badge-layout-modified" className="modified-badge">
                Modificato
              </span>
            )}
          </div>
        </div>

        <div className="header-actions">
          <button
            id="btn-toggle-lighting"
            type="button"
            className={`hud-pill-btn ${lightingMode === 'evening' ? 'is-active' : ''}`}
            onClick={onToggleLighting}
            title="Alterna illuminazione Giorno / Sera"
            aria-pressed={lightingMode === 'evening'}
          >
            {lightingMode === 'evening' ? <Moon size={14} /> : <Sun size={14} />}
            <span className="header-btn-label">{lightingMode === 'evening' ? 'Sera' : 'Giorno'}</span>
          </button>

          <button
            id="btn-header-awning"
            type="button"
            className={`hud-pill-btn ${awningOpen ? 'is-active' : ''}`}
            onClick={onToggleAwning}
            title="Apri/chiudi tendone da sole balcone"
            aria-pressed={awningOpen}
          >
            <Umbrella size={14} />
            <span className="header-btn-label">Tendone</span>
          </button>

          <button
            id="btn-verifica-misure"
            type="button"
            className={`alert-toggle-btn ${
              worstBadgeSeverity === 'collision'
                ? 'has-collision'
                : worstBadgeSeverity === 'warning'
                  ? 'has-warning'
                  : ''
            } ${drawerOpen ? 'is-open' : ''}`}
            onClick={handleOpenChecks}
            aria-expanded={drawerOpen}
            aria-controls="verifica-drawer"
          >
            <Ruler size={14} />
            <span className="header-btn-label">Misure</span>
            <span className={`alert-count-badge ${worstBadgeSeverity}`}>
              {issueCount > 0 ? issueCount : 'OK'}
            </span>
          </button>
        </div>
      </header>

      {/* Chip riapri pannello (quando rail nascosto su tablet landscape >= 1024px) */}
      {railActive && railHidden && (
        <button
          id="btn-show-rail"
          type="button"
          className="rail-restore-chip"
          onClick={() => setRailHidden(false)}
        >
          <ChevronLeft size={14} />
          <span>Pannello</span>
        </button>
      )}

      {/* Pannello laterale destro snello 312px (Galaxy Tab S11 Ultra & desktop >= 1024px) */}
      {railActive && !railHidden && (
        <aside id="inspector-rail" className="inspector-rail" aria-label="Pannello laterale">
          <div className="rail-tabs">
            <button
              id="rail-tab-edit"
              type="button"
              className={`rail-tab-btn ${railTab === 'edit' && editMode ? 'is-active' : ''}`}
              onClick={() => {
                setRailTab('edit');
                if (!editMode) onToggleEditMode();
              }}
            >
              <Move size={13} />
              <span>Mobili</span>
            </button>
            <button
              id="rail-tab-checks"
              type="button"
              className={`rail-tab-btn ${railTab === 'checks' && drawerOpen ? 'is-active' : ''}`}
              onClick={() => {
                setRailTab('checks');
                if (!drawerOpen) onToggleDrawer();
              }}
            >
              <Ruler size={13} />
              <span>Verifica</span>
              <span className={`alert-count-badge ${worstBadgeSeverity}`}>
                {issueCount > 0 ? issueCount : 'OK'}
              </span>
            </button>
            <button
              id="btn-hide-rail"
              type="button"
              className="icon-close-btn"
              onClick={() => setRailHidden(true)}
              title="Nascondi pannello"
              aria-label="Nascondi pannello laterale"
            >
              <X size={14} />
            </button>
          </div>

          <div className="rail-content">
            {((railTab === 'edit' && editMode) || (!drawerOpen && editMode)) && selectedFurnitureId ? (
              <FurnitureEditPanel
                selectedId={selectedFurnitureId}
                overrides={overrides}
                wardrobeWidthCm={wardrobeWidthCm}
                wardrobeDepthCm={wardrobeDepthCm}
                activeBedroomPreset={activeBedroomPreset}
                constrainToWalls={constrainToWalls}
                awningOpen={awningOpen}
                lightingMode={lightingMode}
                bedsideMode={bedsideMode}
                itemSeverities={analysis.itemSeverities}
                canUndo={canUndo}
                canRedo={canRedo}
                isEmbeddedInRail={true}
                onSelectId={onSelectFurniture}
                onToggleLock={onToggleLockFurniture}
                onToggleConstrainToWalls={onToggleConstrainToWalls}
                onToggleAwning={onToggleAwning}
                onToggleLighting={onToggleLighting}
                onToggleBedsideMode={onToggleBedsideMode}
                onSliderStart={onSliderStart}
                onSliderEnd={onSliderEnd}
                onSetOffset={onSetFurnitureOffset}
                onNudge={onNudgeFurniture}
                onRotate={onRotateFurniture}
                onApplyBedroomPreset={onApplyBedroomPreset}
                onUndo={onUndoLayout}
                onRedo={onRedoLayout}
                onResetRoom={onResetRoom}
                onResetLayout={onResetLayout}
                onExportJson={onExportJson}
                onImportJson={onImportJson}
                onClose={onToggleEditMode}
              />
            ) : (
              checksContent
            )}
          </div>
        </aside>
      )}

      {/* Mobile bottom sheet Verifica (< 1024px) */}
      {!isWideScreen && drawerOpen && viewMode === 'orbit' && (
        <>
          <div className="drawer-backdrop" onClick={onToggleDrawer} />
          <aside id="verifica-drawer" className="check-drawer" aria-label="Verifica misure">
            <div className="drawer-header">
              <div className="drawer-title">Verifica Misure &amp; Balcone</div>
              <button
                id="btn-close-drawer"
                type="button"
                className="icon-close-btn"
                onClick={onToggleDrawer}
                aria-label="Chiudi verifica"
              >
                <X size={15} />
              </button>
            </div>
            {checksContent}
          </aside>
        </>
      )}

      {/* Mobile pill compatta Modifica Mobili (< 1024px) */}
      {!isWideScreen && editMode && viewMode === 'orbit' && selectedFurnitureId && (
        <FurnitureEditPanel
          selectedId={selectedFurnitureId}
          overrides={overrides}
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          activeBedroomPreset={activeBedroomPreset}
          constrainToWalls={constrainToWalls}
          awningOpen={awningOpen}
          lightingMode={lightingMode}
          bedsideMode={bedsideMode}
          itemSeverities={analysis.itemSeverities}
          canUndo={canUndo}
          canRedo={canRedo}
          isEmbeddedInRail={false}
          onSelectId={onSelectFurniture}
          onToggleLock={onToggleLockFurniture}
          onToggleConstrainToWalls={onToggleConstrainToWalls}
          onToggleAwning={onToggleAwning}
          onToggleLighting={onToggleLighting}
          onToggleBedsideMode={onToggleBedsideMode}
          onSliderStart={onSliderStart}
          onSliderEnd={onSliderEnd}
          onSetOffset={onSetFurnitureOffset}
          onNudge={onNudgeFurniture}
          onRotate={onRotateFurniture}
          onApplyBedroomPreset={onApplyBedroomPreset}
          onUndo={onUndoLayout}
          onRedo={onRedoLayout}
          onResetRoom={onResetRoom}
          onResetLayout={onResetLayout}
          onExportJson={onExportJson}
          onImportJson={onImportJson}
          onClose={onToggleEditMode}
        />
      )}

      {/* Walk mode oppure dock inferiore minimale */}
      {viewMode === 'walk' ? (
        <WalkControlsOverlay
          activePreset={walkPreset}
          walkFov={walkFov}
          passthrough={walkPassthrough}
          walkInputRef={walkInputRef}
          onSelectPreset={onSelectWalkPreset}
          onChangeFov={onChangeWalkFov}
          onTogglePassthrough={onToggleWalkPassthrough}
          onExitWalk={onToggleWalkMode}
        />
      ) : (
        <footer className="hud-bottom">
          <nav className="dock-scroll" aria-label="Controlli vista 3D">
            <div className="dock-bar">
              <div className="dock-group">
                {CAMERA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    id={`btn-room-${preset.id}`}
                    type="button"
                    className={`dock-btn ${activeRoom === preset.id ? 'is-active' : ''}`}
                    onClick={() => onSelectRoom(preset.id)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="dock-divider" aria-hidden="true" />

              <div className="dock-group">
                <button
                  id="btn-toggle-edit"
                  type="button"
                  className={`dock-btn ${editMode ? 'is-active' : ''}`}
                  onClick={handleOpenEdit}
                >
                  <Move size={14} />
                  <span>Modifica</span>
                </button>

                <button
                  id="btn-toggle-walk"
                  type="button"
                  className="dock-btn"
                  onClick={onToggleWalkMode}
                >
                  <Footprints size={14} />
                  <span>Cammina</span>
                </button>

                <button id="btn-toggle-walls" type="button" className="dock-btn" onClick={onCycleWalls}>
                  {wallMode === 'hidden' ? <EyeOff size={14} /> : <Layers size={14} />}
                  <span className="dock-btn-meta">{WALL_MODE_LABELS[wallMode]}</span>
                </button>

                <button
                  id="btn-toggle-labels"
                  type="button"
                  className={`dock-btn ${showLabels ? 'is-toggled' : ''}`}
                  onClick={onToggleLabels}
                  title="Etichette"
                >
                  {showLabels ? <Tag size={14} /> : <Eye size={14} />}
                </button>

                <button id="btn-reset-view" type="button" className="dock-btn" onClick={onResetView} title="Reset vista">
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>
          </nav>
        </footer>
      )}
    </div>
  );
}
