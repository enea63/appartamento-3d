import type { MutableRefObject } from 'react';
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
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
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
  isModified: boolean;
  canUndo: boolean;
  viewMode: ViewMode;
  walkPreset: WalkPresetId;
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
  onToggleEditMode: () => void;
  onSelectFurniture: (id: EditableFurnitureId) => void;
  onNudgeFurniture: (id: EditableFurnitureId, dxDelta: number, dzDelta: number) => void;
  onRotateFurniture: (id: EditableFurnitureId, degDelta: number) => void;
  onUndoLayout: () => void;
  onResetLayout: () => void;
  onExportJson: () => Promise<void>;
  onToggleWalkMode: () => void;
  onSelectWalkPreset: (id: WalkPresetId) => void;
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
  isModified,
  canUndo,
  viewMode,
  walkPreset,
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
  onToggleEditMode,
  onSelectFurniture,
  onNudgeFurniture,
  onRotateFurniture,
  onUndoLayout,
  onResetLayout,
  onExportJson,
  onToggleWalkMode,
  onSelectWalkPreset,
  onToggleWalkPassthrough,
}: HudOverlayProps) {
  const issueCount = analysis.collisionCount + analysis.warningCount;
  const worstBadgeSeverity: CheckSeverity =
    analysis.collisionCount > 0 ? 'collision' : analysis.warningCount > 0 ? 'warning' : 'ok';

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
              <span className="brand-note">Cucina lineare · Lavatrice 90° · Armadio {wardrobeWidthCm} cm</span>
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
            onClick={onToggleDrawer}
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

      {/* Drawer Verifica Misure & Tolleranze */}
      {drawerOpen && (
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
                  Controllo collisioni e muri finestra in tempo reale (cm)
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
                Tutte le quote sono centralizzate in <code>src/data/floorplan.ts</code>. Le
                modifiche mobili vengono salvate automaticamente in <code>localStorage</code>.
              </div>
            </div>
          </aside>
        </>
      )}

      {/* Pannello Modifica Mobili (solo in modalità modifica + orbita) */}
      {editMode && viewMode === 'orbit' && selectedFurnitureId && (
        <FurnitureEditPanel
          selectedId={selectedFurnitureId}
          overrides={overrides}
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          itemSeverities={analysis.itemSeverities}
          canUndo={canUndo}
          onSelectId={onSelectFurniture}
          onNudge={onNudgeFurniture}
          onRotate={onRotateFurniture}
          onResetWardrobe={onResetWardrobe}
          onTestWardrobe245={onTestWardrobe245}
          onUndo={onUndoLayout}
          onResetLayout={onResetLayout}
          onExportJson={onExportJson}
          onClose={onToggleEditMode}
        />
      )}

      {/* Controlli modalità "Cammina" oppure dock inferiore standard */}
      {viewMode === 'walk' ? (
        <WalkControlsOverlay
          activePreset={walkPreset}
          passthrough={walkPassthrough}
          walkInputRef={walkInputRef}
          onSelectPreset={onSelectWalkPreset}
          onTogglePassthrough={onToggleWalkPassthrough}
          onExitWalk={onToggleWalkMode}
        />
      ) : (
        <footer className="hud-bottom">
          <div className="hint-strip">
            {editMode
              ? 'Tocca o trascina un mobile per spostarlo · Usa il pannello per passi da 1/5 cm e rotazioni'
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
                  onClick={onToggleEditMode}
                  title="Seleziona e sposta i mobili"
                >
                  <Move size={15} />
                  <span>Modifica mobili</span>
                </button>

                <button
                  id="btn-toggle-walk"
                  type="button"
                  className="dock-btn"
                  onClick={onToggleWalkMode}
                  title="Entra in modalità camminata in prima persona"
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
