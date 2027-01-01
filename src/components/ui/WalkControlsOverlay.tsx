import { useRef, useState, type MutableRefObject } from 'react';
import { Footprints, Ghost, X } from 'lucide-react';
import { WALK_CONFIG, WALK_PRESETS, type WalkPresetId } from '../../data/floorplan';
import type { WalkInput } from '../scene/FirstPersonController';

interface WalkControlsOverlayProps {
  activePreset: WalkPresetId;
  walkFov: number;
  passthrough: boolean;
  walkInputRef: MutableRefObject<WalkInput>;
  onSelectPreset: (id: WalkPresetId) => void;
  onChangeFov: (fov: number) => void;
  onTogglePassthrough: () => void;
  onExitWalk: () => void;
}

const JOY_RADIUS = 38;

/**
 * Overlay modalità "Cammina":
 * - Barra preset + slider FOV (65°–95°, default 82°) ancorata in ALTO sotto l'header
 *   così su Pixel 10 Pro XL non si sovrappone MAI al joystick virtuale in basso a sinistra.
 */
export function WalkControlsOverlay({
  activePreset,
  walkFov,
  passthrough,
  walkInputRef,
  onSelectPreset,
  onChangeFov,
  onTogglePassthrough,
  onExitWalk,
}: WalkControlsOverlayProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_RADIUS) {
      dx = (dx / dist) * JOY_RADIUS;
      dy = (dy / dist) * JOY_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    walkInputRef.current.moveX = dx / JOY_RADIUS;
    walkInputRef.current.moveY = -dy / JOY_RADIUS;
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    walkInputRef.current.moveX = 0;
    walkInputRef.current.moveY = 0;
  };

  return (
    <div className="walk-overlay" aria-label="Controlli modalità cammina">
      {/* Pannello rapido Walk in alto: preset + FOV live + Attraversa + Esci */}
      <div className="walk-top-panel">
        <div className="walk-presets-scroll">
          <div className="walk-presets-row">
            {WALK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                id={`btn-walk-${preset.id}`}
                type="button"
                className={`walk-chip-btn ${activePreset === preset.id ? 'is-active' : ''}`}
                onClick={() => onSelectPreset(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="walk-tools-row">
          <div className="walk-fov-control">
            <Footprints size={12} />
            <label htmlFor="slider-walk-fov" className="walk-fov-label">
              FOV
            </label>
            <input
              id="slider-walk-fov"
              type="range"
              className="range-input walk-fov-slider"
              min={WALK_CONFIG.minFov}
              max={WALK_CONFIG.maxFov}
              step={1}
              value={walkFov}
              onChange={(e) => onChangeFov(Number(e.target.value))}
            />
            <button
              id="btn-walk-fov-reset"
              type="button"
              className="walk-fov-val"
              onClick={() => onChangeFov(WALK_CONFIG.defaultFov)}
              title="Reimposta FOV 82°"
            >
              {walkFov}°
            </button>
          </div>

          <div className="walk-action-btns">
            <button
              id="btn-walk-passthrough"
              type="button"
              className={`walk-chip-btn ${passthrough ? 'is-toggled' : ''}`}
              onClick={onTogglePassthrough}
              title="Attraversa muri e arredi"
            >
              <Ghost size={14} />
              <span>Attraversa</span>
            </button>

            <button
              id="btn-walk-exit"
              type="button"
              className="walk-chip-btn walk-exit-btn"
              onClick={onExitWalk}
            >
              <X size={14} />
              <span>Esci</span>
            </button>
          </div>
        </div>
      </div>

      {/* Joystick virtuale touch in basso a sinistra — completamente libero da sovrapposizioni */}
      <div
        id="walk-joystick"
        ref={baseRef}
        className="walk-joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          pointerIdRef.current = e.pointerId;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
      >
        <div
          className="walk-joystick-knob"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
        <span className="walk-joystick-hint">Muovi</span>
      </div>
    </div>
  );
}
