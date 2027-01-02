import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeftRight,
  Bath,
  BedDouble,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Lock,
  Moon,
  MoreHorizontal,
  Redo2,
  RotateCcw,
  RotateCw,
  Shield,
  Sun,
  Umbrella,
  Undo2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  BEDROOM_LAYOUT_PRESETS,
  EDITABLE_FURNITURE_META,
  ZERO_TRANSFORM,
  getNearestObstacleMeasurement,
  isFurnitureLocked,
  type BathSinkMode,
  type BedroomLayoutPresetId,
  type BedroomLayoutSwitchId,
  type BedsideMode,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type FurnitureRoomId,
  type LightingMode,
} from '../../data/floorplan';

interface FurnitureEditPanelProps {
  selectedId: EditableFurnitureId;
  overrides: FurnitureOverrides;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  activeBedroomPreset: BedroomLayoutPresetId | null;
  bedroomLayoutSwitch: BedroomLayoutSwitchId;
  bathSinkMode: BathSinkMode;
  slotHasData: [boolean, boolean];
  constrainToWalls: boolean;
  awningOpen: boolean;
  lightingMode: LightingMode;
  bedsideMode: BedsideMode;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
  canUndo: boolean;
  canRedo: boolean;
  isEmbeddedInRail?: boolean;
  onSelectId: (id: EditableFurnitureId) => void;
  onToggleLock: (id: EditableFurnitureId) => void;
  onToggleConstrainToWalls: () => void;
  onToggleAwning: () => void;
  onToggleLighting: () => void;
  onToggleBedsideMode: () => void;
  onToggleBathSinkMode: () => void;
  onSwitchBedroomLayout: (target?: BedroomLayoutSwitchId) => void;
  onSaveSlot: (slotIndex: 1 | 2) => void;
  onLoadSlot: (slotIndex: 1 | 2) => boolean;
  onSliderStart: () => void;
  onSliderEnd: () => void;
  onSetOffset: (id: EditableFurnitureId, axis: 'x' | 'z', valueCm: number) => void;
  onNudge: (id: EditableFurnitureId, dxDelta: number, dzDelta: number) => void;
  onRotate: (id: EditableFurnitureId, degDelta: number) => void;
  onApplyBedroomPreset: (presetId: BedroomLayoutPresetId) => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetRoom: (roomId: FurnitureRoomId) => void;
  onResetLayout: () => void;
  onExportJson: () => Promise<void>;
  onImportJson: (rawText: string) => { ok: boolean; message: string };
  onClose: () => void;
}

export function FurnitureEditPanel({
  selectedId,
  overrides,
  wardrobeWidthCm,
  wardrobeDepthCm,
  activeBedroomPreset,
  bedroomLayoutSwitch,
  bathSinkMode,
  slotHasData,
  constrainToWalls,
  awningOpen,
  lightingMode,
  bedsideMode,
  itemSeverities,
  canUndo,
  canRedo,
  isEmbeddedInRail = false,
  onSelectId,
  onToggleLock,
  onToggleConstrainToWalls,
  onToggleAwning,
  onToggleLighting,
  onToggleBedsideMode,
  onToggleBathSinkMode,
  onSwitchBedroomLayout,
  onSaveSlot,
  onLoadSlot,
  onSliderStart,
  onSliderEnd,
  onSetOffset,
  onNudge,
  onRotate,
  onApplyBedroomPreset,
  onUndo,
  onRedo,
  onResetRoom,
  onResetLayout,
  onExportJson,
  onImportJson,
  onClose,
}: FurnitureEditPanelProps) {
  const [activeAxis, setActiveAxis] = useState<'x' | 'z'>('x');
  const [showMoreRow, setShowMoreRow] = useState(false);
  const [chipCollapsed, setChipCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!confirmResetAll) return;
    const t = window.setTimeout(() => setConfirmResetAll(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirmResetAll]);

  useEffect(() => {
    if (!statusMsg) return;
    const t = window.setTimeout(() => setStatusMsg(null), 2400);
    return () => window.clearTimeout(t);
  }, [statusMsg]);

  const meta = EDITABLE_FURNITURE_META.find((m) => m.id === selectedId) ?? EDITABLE_FURNITURE_META[0];
  const current = overrides[selectedId] ?? ZERO_TRANSFORM;
  const locked = isFurnitureLocked(selectedId, overrides);
  const sev = itemSeverities[selectedId];

  const nearest = useMemo(
    () =>
      getNearestObstacleMeasurement(
        selectedId,
        wardrobeWidthCm,
        wardrobeDepthCm,
        overrides,
        bedsideMode,
        bathSinkMode
      ),
    [selectedId, wardrobeWidthCm, wardrobeDepthCm, overrides, bedsideMode, bathSinkMode]
  );

  const nudgeAxis = (delta: number) => {
    if (activeAxis === 'x') onNudge(selectedId, delta, 0);
    else onNudge(selectedId, 0, delta);
  };

  const handleExport = async () => {
    await onExportJson();
    setCopied(true);
    setStatusMsg({ ok: true, text: 'JSON copiato' });
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportJson(text);
      setStatusMsg({ ok: res.ok, text: res.message });
      if (res.ok) setImportOpen(false);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = () => {
    if (!pasteText.trim()) return;
    const res = onImportJson(pasteText);
    setStatusMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setPasteText('');
      setImportOpen(false);
    }
  };

  const handleResetAllClick = () => {
    if (!confirmResetAll) {
      setConfirmResetAll(true);
      return;
    }
    setConfirmResetAll(false);
    onResetLayout();
    setStatusMsg({ ok: true, text: 'Reset completato' });
  };

  // =========================================================================
  // MODALITÀ MOBILE (Pixel 10 Pro XL 390–412 px): pill/barra compatta max ~110px
  // collassabile a singola chip da 40px, libera >= 75% del viewport
  // =========================================================================
  if (!isEmbeddedInRail) {
    if (chipCollapsed) {
      return (
        <div id="furniture-edit-panel" className="edit-chip-collapsed" role="region" aria-label="Modifica mobili">
          <button
            id="btn-collapse-edit-panel"
            type="button"
            className="edit-chip-expand"
            onClick={() => setChipCollapsed(false)}
            aria-expanded="false"
          >
            <span className={`edit-sev-dot ${locked ? 'locked' : sev}`} />
            <span className="edit-chip-name">{meta.label}</span>
            {nearest && (
              <span className={`edit-quota-chip ${nearest.overlap ? 'err' : nearest.gapCm < 15 ? 'warn' : 'ok'}`}>
                {nearest.gapCm} cm
              </span>
            )}
            <ChevronUp size={14} />
          </button>
          <button
            id="btn-close-edit-panel"
            type="button"
            className="edit-pill-icon"
            onClick={onClose}
            aria-label="Chiudi modifica"
          >
            <X size={14} />
          </button>
        </div>
      );
    }

    return (
      <aside id="furniture-edit-panel" className="edit-pill-bar" aria-label="Modifica mobili">
        {/* RIGA 1: selettore compatto, asse X/Z, -5/+5, Ruota 90°, Altro, Chip, Chiudi */}
        <div className="edit-pill-row1">
          <span className={`edit-sev-dot ${locked ? 'locked' : sev}`} aria-hidden="true" />
          <select
            id="select-editable-furniture"
            className="edit-pill-select"
            value={selectedId}
            onChange={(e) => onSelectId(e.target.value as EditableFurnitureId)}
            aria-label="Seleziona mobile"
          >
            {(['camera', 'bagno', 'cucina'] as FurnitureRoomId[]).map((roomKey) => (
              <optgroup key={roomKey} label={roomKey === 'camera' ? 'Camera' : roomKey === 'bagno' ? 'Bagno' : 'Cucina'}>
                {EDITABLE_FURNITURE_META.filter((m) => m.roomId === roomKey).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                    {isFurnitureLocked(item.id, overrides) ? ' 🔒' : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            id="btn-pill-axis"
            type="button"
            className="edit-pill-mini axis"
            onClick={() => setActiveAxis((a) => (a === 'x' ? 'z' : 'x'))}
            title="Cambia asse attivo X/Z"
          >
            {activeAxis.toUpperCase()}
          </button>

          <button id="btn-nudge-active-m5" type="button" className="edit-pill-mini" disabled={locked} onClick={() => nudgeAxis(-5)}>
            -5
          </button>
          <button id="btn-nudge-active-p5" type="button" className="edit-pill-mini" disabled={locked} onClick={() => nudgeAxis(5)}>
            +5
          </button>
          <button id="btn-rot-p90" type="button" className="edit-pill-mini" disabled={locked} onClick={() => onRotate(selectedId, 90)} title="Ruota 90°">
            90°
          </button>

          <button
            id="btn-pill-more"
            type="button"
            className={`edit-pill-icon ${showMoreRow ? 'is-on' : ''}`}
            onClick={() => setShowMoreRow((v) => !v)}
            aria-label="Altre opzioni"
            aria-expanded={showMoreRow}
          >
            <MoreHorizontal size={15} />
          </button>
          <button
            id="btn-collapse-edit-panel"
            type="button"
            className="edit-pill-icon"
            onClick={() => setChipCollapsed(true)}
            aria-label="Riduci a chip"
            aria-expanded="true"
          >
            <ChevronDown size={14} />
          </button>
          <button
            id="btn-close-edit-panel"
            type="button"
            className="edit-pill-icon"
            onClick={onClose}
            aria-label="Chiudi modifica"
          >
            <X size={14} />
          </button>
        </div>

        {/* RIGA 2 espandibile (scroll orizzontale, zero occupazione verticale) */}
        {showMoreRow && (
          <div className="edit-pill-row2">
            <button
              id="btn-toggle-lock-furniture"
              type="button"
              className={`edit-pill-tag ${locked ? 'is-active' : ''}`}
              onClick={() => onToggleLock(selectedId)}
              aria-pressed={locked}
            >
              {locked ? <Lock size={11} /> : <Unlock size={11} />}
              <span>Blocca</span>
            </button>

            <button
              id="btn-toggle-constrain-walls"
              type="button"
              className={`edit-pill-tag ${constrainToWalls ? 'is-active' : ''}`}
              onClick={onToggleConstrainToWalls}
              aria-pressed={constrainToWalls}
            >
              <Shield size={11} />
              <span>Vincola muri</span>
            </button>

            <button id="btn-nudge-active-m1" type="button" className="edit-pill-tag" disabled={locked} onClick={() => nudgeAxis(-1)}>
              {activeAxis.toUpperCase()}-1
            </button>
            <button id="btn-nudge-active-p1" type="button" className="edit-pill-tag" disabled={locked} onClick={() => nudgeAxis(1)}>
              {activeAxis.toUpperCase()}+1
            </button>
            <button id="btn-rot-m15" type="button" className="edit-pill-tag" disabled={locked} onClick={() => onRotate(selectedId, -15)}>
              -15°
            </button>
            <button id="btn-rot-p15" type="button" className="edit-pill-tag" disabled={locked} onClick={() => onRotate(selectedId, 15)}>
              +15°
            </button>

            <button id="btn-edit-undo" type="button" className="edit-pill-tag" disabled={!canUndo} onClick={onUndo}>
              <Undo2 size={11} />
              <span>Undo</span>
            </button>
            <button id="btn-edit-redo" type="button" className="edit-pill-tag" disabled={!canRedo} onClick={onRedo}>
              <Redo2 size={11} />
              <span>Redo</span>
            </button>

            {meta.roomId === 'camera' && (
              <>
                <button
                  id="btn-preset-armadio-245"
                  type="button"
                  className={`edit-pill-tag ${activeBedroomPreset === 'armadio-245' ? 'is-active' : ''}`}
                  onClick={() => onApplyBedroomPreset('armadio-245')}
                >
                  245 cm
                </button>
                <button
                  id="btn-preset-test-armadio-275"
                  type="button"
                  className={`edit-pill-tag ${activeBedroomPreset === 'test-armadio-275' ? 'is-active' : ''}`}
                  onClick={() => onApplyBedroomPreset('test-armadio-275')}
                >
                  275 cm
                </button>
              </>
            )}

            {meta.roomId === 'camera' && (
              <>
                <button
                  id="btn-pill-switch-bedroom"
                  type="button"
                  className={`edit-pill-tag ${bedroomLayoutSwitch === 'wardrobe-west' ? 'is-active' : ''}`}
                  onClick={() => onSwitchBedroomLayout()}
                >
                  <ArrowLeftRight size={11} />
                  <span>{bedroomLayoutSwitch === 'wardrobe-west' ? 'Armadio Ovest' : 'Armadio Sud'}</span>
                </button>
                <button
                  id="btn-toggle-bedside"
                  type="button"
                  className={`edit-pill-tag ${bedsideMode === 'nightstands' ? 'is-active' : ''}`}
                  onClick={onToggleBedsideMode}
                  aria-pressed={bedsideMode === 'nightstands'}
                >
                  <BedDouble size={11} />
                  <span>{bedsideMode === 'nightstands' ? 'Comodini' : 'Mensole'}</span>
                </button>
              </>
            )}

            {meta.roomId === 'bagno' && (
              <button
                id="btn-pill-toggle-bath-sink"
                type="button"
                className={`edit-pill-tag ${bathSinkMode === 'shelf-slim' ? 'is-active' : ''}`}
                onClick={onToggleBathSinkMode}
                aria-pressed={bathSinkMode === 'shelf-slim'}
              >
                <Bath size={11} />
                <span>{bathSinkMode === 'shelf-slim' ? 'Mensola + Slim' : 'Lavabo Std'}</span>
              </button>
            )}

            <button
              id="btn-save-slot-1"
              type="button"
              className="edit-pill-tag"
              onClick={() => {
                onSaveSlot(1);
                setStatusMsg({ ok: true, text: 'Salvato Slot 1' });
              }}
            >
              <Bookmark size={11} />
              <span>Salva S1</span>
            </button>
            <button
              id="btn-load-slot-1"
              type="button"
              className="edit-pill-tag"
              disabled={!slotHasData[0]}
              onClick={() => {
                if (onLoadSlot(1)) setStatusMsg({ ok: true, text: 'Caricato Slot 1' });
              }}
            >
              <span>S1</span>
            </button>
            <button
              id="btn-save-slot-2"
              type="button"
              className="edit-pill-tag"
              onClick={() => {
                onSaveSlot(2);
                setStatusMsg({ ok: true, text: 'Salvato Slot 2' });
              }}
            >
              <Bookmark size={11} />
              <span>Salva S2</span>
            </button>
            <button
              id="btn-load-slot-2"
              type="button"
              className="edit-pill-tag"
              disabled={!slotHasData[1]}
              onClick={() => {
                if (onLoadSlot(2)) setStatusMsg({ ok: true, text: 'Caricato Slot 2' });
              }}
            >
              <span>S2</span>
            </button>

            <button
              id="btn-pill-toggle-lighting"
              type="button"
              className={`edit-pill-tag ${lightingMode === 'evening' ? 'is-active' : ''}`}
              onClick={onToggleLighting}
              aria-pressed={lightingMode === 'evening'}
            >
              {lightingMode === 'evening' ? <Moon size={11} /> : <Sun size={11} />}
              <span>{lightingMode === 'evening' ? 'Notte' : 'Giorno'}</span>
            </button>

            <button
              id="btn-toggle-awning"
              type="button"
              className={`edit-pill-tag ${awningOpen ? 'is-active' : ''}`}
              onClick={onToggleAwning}
            >
              <Umbrella size={11} />
              <span>Tendone</span>
            </button>

            <button id="btn-edit-export" type="button" className="edit-pill-tag" onClick={handleExport}>
              {copied ? <Check size={11} /> : <Copy size={11} />}
              <span>JSON</span>
            </button>

            <button id="btn-edit-import" type="button" className="edit-pill-tag" onClick={() => setImportOpen((v) => !v)}>
              <Upload size={11} />
              <span>Importa</span>
            </button>

            <button id="btn-edit-reset-room" type="button" className="edit-pill-tag" onClick={() => onResetRoom(meta.roomId)}>
              <RotateCcw size={11} />
              <span>{meta.room}</span>
            </button>

            <button
              id="btn-edit-reset"
              type="button"
              className={`edit-pill-tag ${confirmResetAll ? 'is-danger' : ''}`}
              onClick={handleResetAllClick}
            >
              <span>{confirmResetAll ? 'Conferma?' : 'Reset'}</span>
            </button>
          </div>
        )}

        {importOpen && (
          <div className="edit-import-box compact">
            <input ref={fileInputRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleFileChange} />
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="edit-pill-tag" onClick={() => fileInputRef.current?.click()}>
                File .json
              </button>
              <input
                className="edit-import-inline"
                placeholder="Incolla JSON..."
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
              <button type="button" className="edit-pill-tag is-active" disabled={!pasteText.trim()} onClick={handlePasteImport}>
                OK
              </button>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className={`edit-status-toast ${statusMsg.ok ? 'ok' : 'err'}`}>{statusMsg.text}</div>
        )}
      </aside>
    );
  }

  // =========================================================================
  // MODALITÀ TABLET / DESKTOP (>= 1024px): embedded nel rail snello 312px
  // =========================================================================
  return (
    <aside id="furniture-edit-panel" className="edit-panel-embedded" aria-label="Modifica mobili">
      <div className="edit-panel-head">
        <div className="edit-panel-title-wrap">
          <span className={`edit-sev-dot ${locked ? 'locked' : sev}`} aria-hidden="true" />
          <select
            id="select-editable-furniture"
            className="edit-select"
            value={selectedId}
            onChange={(e) => onSelectId(e.target.value as EditableFurnitureId)}
            aria-label="Seleziona mobile da modificare"
          >
            {(['camera', 'bagno', 'cucina'] as FurnitureRoomId[]).map((roomKey) => (
              <optgroup
                key={roomKey}
                label={roomKey === 'camera' ? 'Camera' : roomKey === 'bagno' ? 'Bagno' : 'Cucina'}
              >
                {EDITABLE_FURNITURE_META.filter((m) => m.roomId === roomKey).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                    {isFurnitureLocked(item.id, overrides) ? ' 🔒' : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <button
          id="btn-toggle-lock-furniture"
          type="button"
          className={`edit-icon-btn ${locked ? 'is-locked' : ''}`}
          onClick={() => onToggleLock(selectedId)}
          title={locked ? 'Sblocca mobile' : 'Blocca mobile'}
          aria-pressed={locked}
        >
          {locked ? <Lock size={14} /> : <Unlock size={14} />}
        </button>
      </div>

      {/* Toggle Vincola ai muri (SPENTO di default = spostamento libero fuori casa!) + Tendone */}
      <div className="edit-toggles-row">
        <button
          id="btn-toggle-constrain-walls"
          type="button"
          className={`edit-mini-toggle ${constrainToWalls ? 'is-active' : ''}`}
          onClick={onToggleConstrainToWalls}
          aria-pressed={constrainToWalls}
        >
          <Shield size={12} />
          <span>{constrainToWalls ? 'Vincolato ai muri' : 'Spostamento libero'}</span>
        </button>
        <button
          id="btn-toggle-awning"
          type="button"
          className={`edit-mini-toggle ${awningOpen ? 'is-active' : ''}`}
          onClick={onToggleAwning}
          aria-pressed={awningOpen}
        >
          <Umbrella size={12} />
          <span>Tendone {awningOpen ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      <div
        id="edit-live-clearance"
        className={`edit-live-clearance ${
          locked ? 'is-locked' : nearest?.overlap ? 'err' : (nearest?.gapCm ?? 99) < 15 ? 'warn' : 'ok'
        }`}
      >
        {locked ? (
          <span>
            <Lock size={11} /> Bloccato · clicca il lucchetto
          </span>
        ) : nearest ? (
          <span>
            Quota live: <strong>{nearest.gapCm} cm</strong> da{' '}
            {nearest.targetLabel.replace(/\s*\([^)]*\)/g, '')}
          </span>
        ) : (
          <span>Spostamento libero attivo</span>
        )}
      </div>

      {meta.roomId === 'camera' && (
        <>
          <button
            id="btn-rail-switch-bedroom"
            type="button"
            className={`edit-mini-toggle full ${bedroomLayoutSwitch === 'wardrobe-west' ? 'is-active' : ''}`}
            onClick={() => onSwitchBedroomLayout()}
          >
            <ArrowLeftRight size={12} />
            <span>
              {bedroomLayoutSwitch === 'wardrobe-west'
                ? 'Layout A: Armadio Ovest'
                : 'Layout B: Armadio Sud'}
            </span>
          </button>
          <div className="edit-preset-grid">
            {BEDROOM_LAYOUT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                id={`btn-preset-${preset.id}`}
                type="button"
                className={`edit-preset-btn ${activeBedroomPreset === preset.id ? 'is-active' : ''}`}
                onClick={() => onApplyBedroomPreset(preset.id)}
                title={preset.description}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="edit-toggles-row">
            <button
              id="btn-toggle-bedside"
              type="button"
              className={`edit-mini-toggle ${bedsideMode === 'nightstands' ? 'is-active' : ''}`}
              onClick={onToggleBedsideMode}
              aria-pressed={bedsideMode === 'nightstands'}
            >
              <BedDouble size={12} />
              <span>{bedsideMode === 'nightstands' ? 'Comodini bassi' : 'Mensole sospese'}</span>
            </button>
            <button
              id="btn-rail-toggle-lighting"
              type="button"
              className={`edit-mini-toggle ${lightingMode === 'evening' ? 'is-active' : ''}`}
              onClick={onToggleLighting}
              aria-pressed={lightingMode === 'evening'}
            >
              {lightingMode === 'evening' ? <Moon size={12} /> : <Sun size={12} />}
              <span>{lightingMode === 'evening' ? 'Notte' : 'Giorno'}</span>
            </button>
          </div>
        </>
      )}

      {meta.roomId === 'bagno' && (
        <button
          id="btn-rail-toggle-bath-sink"
          type="button"
          className={`edit-mini-toggle full ${bathSinkMode === 'shelf-slim' ? 'is-active' : ''}`}
          onClick={onToggleBathSinkMode}
          aria-pressed={bathSinkMode === 'shelf-slim'}
        >
          <Bath size={12} />
          <span>
            {bathSinkMode === 'shelf-slim'
              ? 'Lavabo: Mensola + Mobile Slim'
              : 'Lavabo: Standard sospeso'}
          </span>
        </button>
      )}

      <div className="edit-slots-grid" aria-label="Slot rapidi salvataggio">
        <button
          id="btn-save-slot-1"
          type="button"
          className="edit-action-btn"
          onClick={() => {
            onSaveSlot(1);
            setStatusMsg({ ok: true, text: 'Salvato Slot 1' });
          }}
        >
          <Bookmark size={11} />
          <span>Salva 1</span>
        </button>
        <button
          id="btn-load-slot-1"
          type="button"
          className="edit-action-btn"
          disabled={!slotHasData[0]}
          onClick={() => {
            if (onLoadSlot(1)) setStatusMsg({ ok: true, text: 'Caricato Slot 1' });
          }}
        >
          <span>Slot 1</span>
        </button>
        <button
          id="btn-save-slot-2"
          type="button"
          className="edit-action-btn"
          onClick={() => {
            onSaveSlot(2);
            setStatusMsg({ ok: true, text: 'Salvato Slot 2' });
          }}
        >
          <Bookmark size={11} />
          <span>Salva 2</span>
        </button>
        <button
          id="btn-load-slot-2"
          type="button"
          className="edit-action-btn"
          disabled={!slotHasData[1]}
          onClick={() => {
            if (onLoadSlot(2)) setStatusMsg({ ok: true, text: 'Caricato Slot 2' });
          }}
        >
          <span>Slot 2</span>
        </button>
      </div>

      <div className="edit-telemetry">
        <span>
          ΔX <strong>{current.dxCm >= 0 ? `+${current.dxCm}` : current.dxCm}</strong>
        </span>
        <span>
          ΔZ <strong>{current.dzCm >= 0 ? `+${current.dzCm}` : current.dzCm}</strong>
        </span>
        <span>
          Rot <strong>{current.rotDeg}°</strong>
        </span>
      </div>

      {/* Spostamento X (ampio range ±850 cm per parcheggio esterno) */}
      <div className="edit-axis-block">
        <div className="edit-control-row">
          <span className="edit-axis-label">X</span>
          <input
            id="slider-offset-x"
            type="range"
            className="range-input edit-axis-slider"
            min={-600}
            max={600}
            step={1}
            disabled={locked}
            value={Math.max(-600, Math.min(600, current.dxCm))}
            onPointerDown={onSliderStart}
            onPointerUp={onSliderEnd}
            onPointerCancel={onSliderEnd}
            onChange={(e) => onSetOffset(selectedId, 'x', Number(e.target.value))}
          />
        </div>
        <div className="edit-btn-group">
          <button id="btn-nudge-x-m5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, -5, 0)}>-5</button>
          <button id="btn-nudge-x-m1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, -1, 0)}>-1</button>
          <button id="btn-nudge-x-p1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 1, 0)}>+1</button>
          <button id="btn-nudge-x-p5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 5, 0)}>+5</button>
        </div>
      </div>

      {/* Spostamento Z */}
      <div className="edit-axis-block">
        <div className="edit-control-row">
          <span className="edit-axis-label">Z</span>
          <input
            id="slider-offset-z"
            type="range"
            className="range-input edit-axis-slider"
            min={-600}
            max={600}
            step={1}
            disabled={locked}
            value={Math.max(-600, Math.min(600, current.dzCm))}
            onPointerDown={onSliderStart}
            onPointerUp={onSliderEnd}
            onPointerCancel={onSliderEnd}
            onChange={(e) => onSetOffset(selectedId, 'z', Number(e.target.value))}
          />
        </div>
        <div className="edit-btn-group">
          <button id="btn-nudge-z-m5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, -5)}>-5</button>
          <button id="btn-nudge-z-m1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, -1)}>-1</button>
          <button id="btn-nudge-z-p1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, 1)}>+1</button>
          <button id="btn-nudge-z-p5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, 5)}>+5</button>
        </div>
      </div>

      {/* Rotazione */}
      <div className="edit-control-row">
        <span className="edit-axis-label">
          <RotateCw size={12} />
        </span>
        <div className="edit-btn-group-6">
          <button id="btn-rot-m90" type="button" className="edit-step-btn compact" disabled={locked} onClick={() => onRotate(selectedId, -90)}>-90°</button>
          <button id="btn-rot-m15" type="button" className="edit-step-btn compact" disabled={locked} onClick={() => onRotate(selectedId, -15)}>-15°</button>
          <button id="btn-rot-m1" type="button" className="edit-step-btn compact" disabled={locked} onClick={() => onRotate(selectedId, -1)}>-1°</button>
          <button id="btn-rot-p1" type="button" className="edit-step-btn compact" disabled={locked} onClick={() => onRotate(selectedId, 1)}>+1°</button>
          <button id="btn-rot-p15" type="button" className="edit-step-btn compact" disabled={locked} onClick={() => onRotate(selectedId, 15)}>+15°</button>
          <button id="btn-rot-p90" type="button" className="edit-step-btn compact" disabled={locked} onClick={() => onRotate(selectedId, 90)}>+90°</button>
        </div>
      </div>

      <div className="edit-actions-row-4">
        <button id="btn-edit-undo" type="button" className="edit-action-btn" disabled={!canUndo} onClick={onUndo}>
          <Undo2 size={12} />
          <span>Undo</span>
        </button>
        <button id="btn-edit-redo" type="button" className="edit-action-btn" disabled={!canRedo} onClick={onRedo}>
          <Redo2 size={12} />
          <span>Redo</span>
        </button>
        <button id="btn-edit-reset-room" type="button" className="edit-action-btn" onClick={() => onResetRoom(meta.roomId)}>
          <RotateCcw size={11} />
          <span>{meta.room}</span>
        </button>
        <button id="btn-edit-reset" type="button" className={`edit-action-btn ${confirmResetAll ? 'danger' : ''}`} onClick={handleResetAllClick}>
          <span>{confirmResetAll ? 'Conferma?' : 'Reset'}</span>
        </button>
      </div>

      <div className="edit-actions-row-2">
        <button id="btn-edit-export" type="button" className="edit-action-btn primary" onClick={handleExport}>
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? 'Copiato!' : 'Esporta JSON'}</span>
        </button>
        <button id="btn-edit-import" type="button" className="edit-action-btn" onClick={() => setImportOpen((v) => !v)}>
          <Upload size={12} />
          <span>Importa JSON</span>
        </button>
      </div>

      {importOpen && (
        <div className="edit-import-box">
          <input ref={fileInputRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleFileChange} />
          <button type="button" className="edit-action-btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={12} />
            <span>Scegli file .json</span>
          </button>
          <textarea
            className="edit-import-textarea"
            rows={3}
            placeholder="Oppure incolla qui il JSON..."
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
          />
          <button type="button" className="edit-action-btn primary" disabled={!pasteText.trim()} onClick={handlePasteImport}>
            Applica JSON
          </button>
        </div>
      )}

      {statusMsg && (
        <div className={`edit-status-toast ${statusMsg.ok ? 'ok' : 'err'}`}>{statusMsg.text}</div>
      )}
    </aside>
  );
}
