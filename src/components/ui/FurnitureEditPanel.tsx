import { useState } from 'react';
import { Check, Copy, RotateCcw, RotateCw, Undo2, X } from 'lucide-react';
import {
  EDITABLE_FURNITURE_META,
  ZERO_TRANSFORM,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
} from '../../data/floorplan';

interface FurnitureEditPanelProps {
  selectedId: EditableFurnitureId;
  overrides: FurnitureOverrides;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
  canUndo: boolean;
  onSelectId: (id: EditableFurnitureId) => void;
  onNudge: (id: EditableFurnitureId, dxDelta: number, dzDelta: number) => void;
  onRotate: (id: EditableFurnitureId, degDelta: number) => void;
  onResetWardrobe: () => void;
  onTestWardrobe245: () => void;
  onUndo: () => void;
  onResetLayout: () => void;
  onExportJson: () => Promise<void>;
  onClose: () => void;
}

export function FurnitureEditPanel({
  selectedId,
  overrides,
  wardrobeWidthCm,
  wardrobeDepthCm,
  itemSeverities,
  canUndo,
  onSelectId,
  onNudge,
  onRotate,
  onResetWardrobe,
  onTestWardrobe245,
  onUndo,
  onResetLayout,
  onExportJson,
  onClose,
}: FurnitureEditPanelProps) {
  const [copied, setCopied] = useState(false);

  const meta = EDITABLE_FURNITURE_META.find((m) => m.id === selectedId) ?? EDITABLE_FURNITURE_META[0];
  const current = overrides[selectedId] ?? ZERO_TRANSFORM;
  const sev = itemSeverities[selectedId];

  const handleExport = async () => {
    await onExportJson();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside id="furniture-edit-panel" className="edit-panel" aria-label="Modifica mobili">
      <div className="edit-panel-head">
        <div className="edit-panel-title-wrap">
          <span className={`edit-sev-dot ${sev}`} aria-hidden="true" />
          <select
            id="select-editable-furniture"
            className="edit-select"
            value={selectedId}
            onChange={(e) => onSelectId(e.target.value as EditableFurnitureId)}
            aria-label="Seleziona mobile da modificare"
          >
            {EDITABLE_FURNITURE_META.map((item) => (
              <option key={item.id} value={item.id}>
                {item.room} · {item.label}
              </option>
            ))}
          </select>
        </div>
        <button
          id="btn-close-edit-panel"
          type="button"
          className="icon-close-btn"
          onClick={onClose}
          aria-label="Chiudi modifica mobili"
        >
          <X size={15} />
        </button>
      </div>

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
        <span className="edit-room-chip">{meta.room}</span>
      </div>

      {selectedId === 'wardrobe' && (
        <div className="edit-quick-wardrobe">
          <span>Larghezza {wardrobeWidthCm} × {wardrobeDepthCm} cm</span>
          <div className="edit-quick-btns">
            <button type="button" className="edit-mini-btn" onClick={onTestWardrobe245}>
              Test 245
            </button>
            <button type="button" className="edit-mini-btn" onClick={onResetWardrobe}>
              275 cm
            </button>
          </div>
        </div>
      )}

      {/* Spostamento X */}
      <div className="edit-control-row">
        <span className="edit-axis-label">X</span>
        <div className="edit-btn-group">
          <button id="btn-nudge-x-m5" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, -5, 0)}>-5</button>
          <button id="btn-nudge-x-m1" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, -1, 0)}>-1</button>
          <button id="btn-nudge-x-p1" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, 1, 0)}>+1</button>
          <button id="btn-nudge-x-p5" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, 5, 0)}>+5</button>
        </div>
      </div>

      {/* Spostamento Z */}
      <div className="edit-control-row">
        <span className="edit-axis-label">Z</span>
        <div className="edit-btn-group">
          <button id="btn-nudge-z-m5" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, 0, -5)}>-5</button>
          <button id="btn-nudge-z-m1" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, 0, -1)}>-1</button>
          <button id="btn-nudge-z-p1" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, 0, 1)}>+1</button>
          <button id="btn-nudge-z-p5" type="button" className="edit-step-btn" onClick={() => onNudge(selectedId, 0, 5)}>+5</button>
        </div>
      </div>

      {/* Rotazione */}
      <div className="edit-control-row">
        <span className="edit-axis-label">
          <RotateCw size={12} />
        </span>
        <div className="edit-btn-group">
          <button id="btn-rot-m90" type="button" className="edit-step-btn" onClick={() => onRotate(selectedId, -90)}>-90°</button>
          <button id="btn-rot-m15" type="button" className="edit-step-btn" onClick={() => onRotate(selectedId, -15)}>-15°</button>
          <button id="btn-rot-p15" type="button" className="edit-step-btn" onClick={() => onRotate(selectedId, 15)}>+15°</button>
          <button id="btn-rot-p90" type="button" className="edit-step-btn" onClick={() => onRotate(selectedId, 90)}>+90°</button>
        </div>
      </div>

      {/* Azioni: Annulla, Reset layout, Copia/Esporta JSON */}
      <div className="edit-actions-row">
        <button
          id="btn-edit-undo"
          type="button"
          className="edit-action-btn"
          disabled={!canUndo}
          onClick={onUndo}
        >
          <Undo2 size={13} />
          <span>Annulla</span>
        </button>

        <button
          id="btn-edit-reset"
          type="button"
          className="edit-action-btn"
          onClick={onResetLayout}
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>

        <button
          id="btn-edit-export"
          type="button"
          className="edit-action-btn primary"
          onClick={handleExport}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copiato!' : 'JSON'}</span>
        </button>
      </div>
    </aside>
  );
}
