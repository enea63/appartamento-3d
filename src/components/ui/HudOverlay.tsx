import { useEffect, useState, type MutableRefObject } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Footprints,
  Layers,
  Move,
  RotateCcw,
  Ruler,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  WARDROBE_DEFAULTS,
  type ApartmentAnalysis,
  type BedroomLayoutPresetId,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type FurnitureRoomId,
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
  onResetView: () => void;
  onToggleDrawer: () => void;
  onChangeWardrobeWidth: (cm: number) => void;
  onChangeWardrobeDepth: (cm: number) => void;
  onResetWardrobe: () => void;
  onTestWardrobe245: () => void;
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
  if (severity === 'collision') return <XCircle size={14} color="var(--status-err)" />;
  if (severity === 'warning') return <AlertTriangle size={14} color="var(--status-warn)" />;
  return <CheckCircle2 size={14} color="var(--status-ok)" />;
}

export function HudOverlay({
  activeRoom,
  wallMode,
  showLabels,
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
  onResetView,
  onToggleDrawer,
  onChangeWardrobeWidth,
  onChangeWardrobeDepth,
  onResetWardrobe,
  onTestWardrobe245,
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
    onToggleDrawer();
  };

  const handleOpenEdit = () => {
    setRailTab('edit');
    onToggleEditMode();
  };

  const showUnifiedRail = isWideScreen && viewMode === 'orbit' && (drawerOpen || editMode);

  const checksContent = (
    <div className="drawer-body">
      <section className="param-section">
        <div className="param-section-head">
          <span className="param-section-title">Armadio ante scorrevoli</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              id="btn-test-wardrobe-245"
              type="button"
              className="reset-mini-btn"
              onClick={onTestWardrobe245}
            >
              Test 245 cm
            </button>
            <button
              id="btn-reset-wardrobe"
              type="button"
              className="reset-mini-btn"
              onClick={onResetWardrobe}
            >
              275×62 cm
            </button>
          </div>
        </div>

        <div className="slider-row">
          <div className="slider-label-row">
            <label htmlFor="slider-wardrobe-width">Larghezza</label>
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
          <div className="slider-scale-hints">
            <span>{WARDROBE_DEFAULTS.minWidthCm} cm</span>
            <span>rif. 275</span>
            <span>{WARDROBE_DEFAULTS.maxWidthCm} cm</span>
          </div>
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
          <div className="slider-scale-hints">
            <span>{WARDROBE_DEFAULTS.minDepthCm} cm</span>
            <span>rif. 60–65</span>
            <span>{WARDROBE_DEFAULTS.maxDepthCm} cm</span>
          </div>
        </div>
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

      <div className="drawer-footer-note">
        Tutte le quote da PDF geometra sono in <code>src/data/floorplan.ts</code>. Le modifiche
        ai 14 mobili vengono salvate automaticamente in <code>localStorage</code>.
      </div>
    </div>
  );

  return (
    <div className="hud-root">
      {/* Header superiore compatto */}
      <header className="hud-header">
        <div className="brand-card">
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">Rilievo Appartamento 3D</h1>
              {isModified && (
                <span id="badge-layout-modified" className="modified-badge">
                  Modificato
                </span>
              )}
            </div>
            <div className="brand-sub">
              <span className="scale-badge">1:50 · cm</span>
              <span className="brand-note">
                Muri finestra 30 cm · Lavatrice 90° · Armadio {wardrobeWidthCm} cm
              </span>
            </div>
          </div>
        </div>

        <div className="header-actions">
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
            <Ruler size={15} />
            <span className="alert-toggle-label">Verifica Misure</span>
            <span className={`alert-count-badge ${worstBadgeSeverity}`}>
              {issueCount > 0 ? issueCount : 'OK'}
            </span>
          </button>
        </div>
      </header>

      {/* Pannello destro unificato (Tablet/Desktop >= 1024px) */}
      {showUnifiedRail && (
        <aside
          id="inspector-rail"
          className="inspector-rail"
          aria-label="Pannello laterale modifica e verifica"
        >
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
              <Move size={14} />
              <span>Modifica mobili</span>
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
              <Ruler size={14} />
              <span>Verifica</span>
              <span className={`alert-count-badge ${worstBadgeSeverity}`}>
                {issueCount > 0 ? issueCount : 'OK'}
              </span>
            </button>
            <button
              type="button"
              className="icon-close-btn"
              onClick={() => {
                if (drawerOpen) onToggleDrawer();
                if (editMode) onToggleEditMode();
              }}
              aria-label="Chiudi pannello laterale"
            >
              <X size={16} />
            </button>
          </div>

          <div className="rail-content">
            {((railTab === 'edit' && editMode) || (!drawerOpen && editMode)) &&
            selectedFurnitureId ? (
              <FurnitureEditPanel
                selectedId={selectedFurnitureId}
                overrides={overrides}
                wardrobeWidthCm={wardrobeWidthCm}
                wardrobeDepthCm={wardrobeDepthCm}
                activeBedroomPreset={activeBedroomPreset}
                itemSeverities={analysis.itemSeverities}
                canUndo={canUndo}
                canRedo={canRedo}
                isEmbeddedInRail={true}
                onSelectId={onSelectFurniture}
                onToggleLock={onToggleLockFurniture}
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

      {/* Bottom sheet Mobile/Portrait (< 1024px) — Verifica Misure */}
      {!isWideScreen && drawerOpen && viewMode === 'orbit' && (
        <>
          <div className="drawer-backdrop" onClick={onToggleDrawer} />
          <aside
            id="verifica-drawer"
            className="check-drawer"
            aria-label="Verifica misure e tolleranze"
          >
            <div className="drawer-header">
              <div>
                <div className="drawer-title">Verifica Misure &amp; Tolleranze</div>
                <div className="drawer-subtitle">
                  Controllo collisioni e muri finestra 30 cm (cm)
                </div>
              </div>
              <button
                id="btn-close-drawer"
                type="button"
                className="icon-close-btn"
                onClick={onToggleDrawer}
                aria-label="Chiudi pannello verifica misure"
              >
                <X size={16} />
              </button>
            </div>
            {checksContent}
          </aside>
        </>
      )}

      {/* Bottom sheet Mobile/Portrait (< 1024px) — Modifica Mobili collassabile */}
      {!isWideScreen && editMode && viewMode === 'orbit' && selectedFurnitureId && (
        <FurnitureEditPanel
          selectedId={selectedFurnitureId}
          overrides={overrides}
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          activeBedroomPreset={activeBedroomPreset}
          itemSeverities={analysis.itemSeverities}
          canUndo={canUndo}
          canRedo={canRedo}
          isEmbeddedInRail={false}
          onSelectId={onSelectFurniture}
          onToggleLock={onToggleLockFurniture}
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

      {/* Controlli modalità "Cammina" oppure dock inferiore standard */}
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
          <div className="hint-strip">
            {editMode
              ? 'Tocca o trascina un mobile (anche con stilo) · Quota live al muro/ostacolo più vicino'
              : 'Trascina per ruotare 360° · Pizzica / scorri per zoom · Tocca una stanza per mettere a fuoco'}
          </div>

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
                  title="Seleziona e sposta i 14 mobili"
                >
                  <Move size={15} />
                  <span>Modifica mobili</span>
                </button>

                <button
                  id="btn-toggle-walk"
                  type="button"
                  className="dock-btn"
                  onClick={onToggleWalkMode}
                  title="Entra in modalità camminata in prima persona (FOV 82°)"
                >
                  <Footprints size={15} />
                  <span>Cammina</span>
                </button>

                <button
                  id="btn-toggle-walls"
                  type="button"
                  className="dock-btn"
                  onClick={onCycleWalls}
                  title="Cambia visibilità pareti"
                >
                  {wallMode === 'hidden' ? <EyeOff size={15} /> : <Layers size={15} />}
                  <span>Pareti</span>
                  <span className="dock-btn-meta">{WALL_MODE_LABELS[wallMode]}</span>
                </button>

                <button
                  id="btn-toggle-labels"
                  type="button"
                  className={`dock-btn ${showLabels ? 'is-toggled' : ''}`}
                  onClick={onToggleLabels}
                  title="Mostra/nascondi etichette"
                >
                  {showLabels ? <Tag size={15} /> : <Eye size={15} />}
                  <span>Etichette</span>
                </button>

                <button
                  id="btn-reset-view"
                  type="button"
                  className="dock-btn"
                  onClick={onResetView}
                  title="Reimposta vista completa"
                >
                  <RotateCcw size={15} />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </nav>
        </footer>
      )}
    </div>
  );
}
