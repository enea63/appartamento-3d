import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Lock,
  Redo2,
  RotateCcw,
  RotateCw,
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
  type BedroomLayoutPresetId,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type FurnitureRoomId,
} from '../../data/floorplan';

interface FurnitureEditPanelProps {
  selectedId: EditableFurnitureId;
  overrides: FurnitureOverrides;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  activeBedroomPreset: BedroomLayoutPresetId | null;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
  canUndo: boolean;
  canRedo: boolean;
  isEmbeddedInRail?: boolean;
  onSelectId: (id: EditableFurnitureId) => void;
  onToggleLock: (id: EditableFurnitureId) => void;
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
  itemSeverities,
  canUndo,
  canRedo,
  isEmbeddedInRail = false,
  onSelectId,
  onToggleLock,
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
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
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
    const t = window.setTimeout(() => setStatusMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [statusMsg]);

  const meta = EDITABLE_FURNITURE_META.find((m) => m.id === selectedId) ?? EDITABLE_FURNITURE_META[0];
  const current = overrides[selectedId] ?? ZERO_TRANSFORM;
  const locked = isFurnitureLocked(selectedId, overrides);
  const sev = itemSeverities[selectedId];

  const nearest = useMemo(
    () => getNearestObstacleMeasurement(selectedId, wardrobeWidthCm, wardrobeDepthCm, overrides),
    [selectedId, wardrobeWidthCm, wardrobeDepthCm, overrides]
  );

  const handleExport = async () => {
    await onExportJson();
    setCopied(true);
    setStatusMsg({ ok: true, text: 'JSON copiato e scaricato' });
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
    setStatusMsg({ ok: true, text: 'Layout ripristinato' });
  };

  const containerClass = isEmbeddedInRail
    ? 'edit-panel-embedded'
    : `edit-panel ${collapsed ? 'is-collapsed' : ''}`;

  return (
    <aside id="furniture-edit-panel" className={containerClass} aria-label="Modifica mobili">
      {/* Header sempre compatto con select, blocco e collapse (bottom sheet mobile) */}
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
                {EDITABLE_FURNITURE_META.filter((m) => m.roomId === roomKey).map((item) => {
                  const isItemLocked = isFurnitureLocked(item.id, overrides);
                  return (
                    <option key={item.id} value={item.id}>
                      {item.label}
                      {isItemLocked ? ' 🔒' : ''}
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="edit-head-actions">
          <button
            id="btn-toggle-lock-furniture"
            type="button"
            className={`edit-icon-btn ${locked ? 'is-locked' : ''}`}
            onClick={() => onToggleLock(selectedId)}
            title={locked ? 'Sblocca mobile' : 'Blocca mobile'}
            aria-label={locked ? 'Sblocca mobile' : 'Blocca mobile'}
            aria-pressed={locked}
          >
            {locked ? <Lock size={14} /> : <Unlock size={14} />}
          </button>

          {!isEmbeddedInRail && (
            <button
              id="btn-collapse-edit-panel"
              type="button"
              className="edit-icon-btn"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Espandi pannello modifica' : 'Riduci pannello modifica'}
              aria-expanded={!collapsed}
            >
              {collapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          )}

          {!isEmbeddedInRail && (
            <button
              id="btn-close-edit-panel"
              type="button"
              className="icon-close-btn"
              onClick={onClose}
              aria-label="Chiudi modifica mobili"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Telemetria compatta visibile anche quando ridotto */}
      {collapsed && !isEmbeddedInRail && nearest && (
        <div className="edit-collapsed-strip" onClick={() => setCollapsed(false)}>
          <span>
            ΔX {current.dxCm >= 0 ? `+${current.dxCm}` : current.dxCm} · ΔZ{' '}
            {current.dzCm >= 0 ? `+${current.dzCm}` : current.dzCm} · {current.rotDeg}°
          </span>
          <span className={`edit-quota-chip ${nearest.overlap ? 'err' : nearest.gapCm < 15 ? 'warn' : 'ok'}`}>
            ↔ {nearest.gapCm} cm
          </span>
        </div>
      )}

      {(!collapsed || isEmbeddedInRail) && (
        <div className="edit-panel-body">
          {/* Quota live verso il muro/ostacolo più vicino */}
          <div
            id="edit-live-clearance"
            className={`edit-live-clearance ${
              locked ? 'is-locked' : nearest?.overlap ? 'err' : (nearest?.gapCm ?? 99) < 15 ? 'warn' : 'ok'
            }`}
          >
            {locked ? (
              <span>
                <Lock size={11} /> Bloccato · tocca il lucchetto per spostare
              </span>
            ) : nearest ? (
              <span>
                Quota live: <strong>{nearest.gapCm} cm</strong> da{' '}
                {nearest.targetLabel.replace(/\s*\([^)]*\)/g, '')}
              </span>
            ) : (
              <span>Pronto allo spostamento</span>
            )}
            <span className="edit-room-chip">{meta.room}</span>
          </div>

          {/* Preset rapidi confronto Camera (1 tap) */}
          {meta.roomId === 'camera' && (
            <div className="edit-preset-block">
              <div className="edit-preset-label">Confronto rapido Camera</div>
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
            </div>
          )}

          {/* Telemetria X / Z / Rot */}
          <div className="edit-telemetry">
            <span>
              ΔX <strong>{current.dxCm >= 0 ? `+${current.dxCm}` : current.dxCm}</strong> cm
            </span>
            <span>
              ΔZ <strong>{current.dzCm >= 0 ? `+${current.dzCm}` : current.dzCm}</strong> cm
            </span>
            <span>
              Rot <strong>{current.rotDeg}°</strong>
            </span>
            {selectedId === 'wardrobe' && (
              <span className="edit-room-chip">
                {wardrobeWidthCm}×{wardrobeDepthCm}
              </span>
            )}
          </div>

          {/* Spostamento X: slider + pulsanti 5 cm / 1 cm */}
          <div className="edit-axis-block">
            <div className="edit-control-row">
              <span className="edit-axis-label">X</span>
              <input
                id="slider-offset-x"
                type="range"
                className="range-input edit-axis-slider"
                min={-300}
                max={300}
                step={1}
                disabled={locked}
                value={Math.max(-300, Math.min(300, current.dxCm))}
                onPointerDown={onSliderStart}
                onPointerUp={onSliderEnd}
                onPointerCancel={onSliderEnd}
                onChange={(e) => onSetOffset(selectedId, 'x', Number(e.target.value))}
                aria-label="Spostamento asse X in cm"
              />
            </div>
            <div className="edit-btn-group">
              <button id="btn-nudge-x-m5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, -5, 0)}>-5</button>
              <button id="btn-nudge-x-m1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, -1, 0)}>-1</button>
              <button id="btn-nudge-x-p1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 1, 0)}>+1</button>
              <button id="btn-nudge-x-p5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 5, 0)}>+5</button>
            </div>
          </div>

          {/* Spostamento Z: slider + pulsanti 5 cm / 1 cm */}
          <div className="edit-axis-block">
            <div className="edit-control-row">
              <span className="edit-axis-label">Z</span>
              <input
                id="slider-offset-z"
                type="range"
                className="range-input edit-axis-slider"
                min={-300}
                max={300}
                step={1}
                disabled={locked}
                value={Math.max(-300, Math.min(300, current.dzCm))}
                onPointerDown={onSliderStart}
                onPointerUp={onSliderEnd}
                onPointerCancel={onSliderEnd}
                onChange={(e) => onSetOffset(selectedId, 'z', Number(e.target.value))}
                aria-label="Spostamento asse Z in cm"
              />
            </div>
            <div className="edit-btn-group">
              <button id="btn-nudge-z-m5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, -5)}>-5</button>
              <button id="btn-nudge-z-m1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, -1)}>-1</button>
              <button id="btn-nudge-z-p1" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, 1)}>+1</button>
              <button id="btn-nudge-z-p5" type="button" className="edit-step-btn" disabled={locked} onClick={() => onNudge(selectedId, 0, 5)}>+5</button>
            </div>
          </div>

          {/* Rotazione 90° / 15° / 1° */}
          <div className="edit-control-row">
            <span className="edit-axis-label" title="Rotazione">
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

          {/* Azioni: Annulla / Ripeti / Ripristina stanza / Reset totale */}
          <div className="edit-actions-row-4">
            <button id="btn-edit-undo" type="button" className="edit-action-btn" disabled={!canUndo} onClick={onUndo} title="Annulla (Ctrl+Z)">
              <Undo2 size={13} />
              <span>Annulla</span>
            </button>
            <button id="btn-edit-redo" type="button" className="edit-action-btn" disabled={!canRedo} onClick={onRedo} title="Ripeti (Ctrl+Y)">
              <Redo2 size={13} />
              <span>Ripeti</span>
            </button>
            <button
              id="btn-edit-reset-room"
              type="button"
              className="edit-action-btn"
              onClick={() => {
                onResetRoom(meta.roomId);
                setStatusMsg({ ok: true, text: `${meta.room} ripristinata` });
              }}
              title={`Ripristina solo ${meta.room}`}
            >
              <RotateCcw size={12} />
              <span>{meta.room}</span>
            </button>
            <button
              id="btn-edit-reset"
              type="button"
              className={`edit-action-btn ${confirmResetAll ? 'danger' : ''}`}
              onClick={handleResetAllClick}
              title="Reset totale appartamento (doppio tap)"
            >
              <span>{confirmResetAll ? 'Conferma?' : 'Reset tot.'}</span>
            </button>
          </div>

          {/* Esporta / Importa JSON */}
          <div className="edit-actions-row-2">
            <button id="btn-edit-export" type="button" className="edit-action-btn primary" onClick={handleExport}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'Copiato!' : 'Esporta JSON'}</span>
            </button>
            <button
              id="btn-edit-import"
              type="button"
              className="edit-action-btn"
              onClick={() => setImportOpen((v) => !v)}
            >
              <Upload size={13} />
              <span>Importa JSON</span>
            </button>
          </div>

          {importOpen && (
            <div className="edit-import-box">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="edit-action-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={12} />
                <span>Scegli file .json</span>
              </button>
              <textarea
                className="edit-import-textarea"
                rows={3}
                placeholder="Oppure incolla qui il JSON salvato..."
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
              <button
                type="button"
                className="edit-action-btn primary"
                disabled={!pasteText.trim()}
                onClick={handlePasteImport}
              >
                Applica JSON
              </button>
            </div>
          )}

          {statusMsg && (
            <div className={`edit-status-toast ${statusMsg.ok ? 'ok' : 'err'}`}>
              {statusMsg.text}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
