import { useRef, useState, type MutableRefObject } from 'react';
import { Footprints, Ghost, X } from 'lucide-react';
import { WALK_PRESETS, type WalkPresetId } from '../../data/floorplan';
import type { WalkInput } from '../scene/FirstPersonController';

interface WalkControlsOverlayProps {
  activePreset: WalkPresetId;
  passthrough: boolean;
  walkInputRef: MutableRefObject<WalkInput>;
  onSelectPreset: (id: WalkPresetId) => void;
  onTogglePassthrough: () => void;
  onExitWalk: () => void;
}

const JOY_RADIUS = 38;

export function WalkControlsOverlay({
  activePreset,
  passthrough,
  walkInputRef,
  onSelectPreset,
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
      {/* Joystick virtuale touch in basso a sinistra */}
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

      {/* Barra rapida preset + Attraversa + Esci */}
      <div className="walk-bar-wrap">
        <div className="walk-hint">
          <Footprints size={12} /> Occhi 165 cm · FOV 70° · Trascina per guardarti intorno (o WASD)
        </div>
        <div className="dock-scroll">
          <div className="dock-bar">
            <div className="dock-group">
              {WALK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  id={`btn-walk-${preset.id}`}
                  type="button"
                  className={`dock-btn ${activePreset === preset.id ? 'is-active' : ''}`}
                  onClick={() => onSelectPreset(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="dock-divider" aria-hidden="true" />

            <div className="dock-group">
              <button
                id="btn-walk-passthrough"
                type="button"
                className={`dock-btn ${passthrough ? 'is-toggled' : ''}`}
                onClick={onTogglePassthrough}
                title="Attraversa muri e arredi"
              >
                <Ghost size={15} />
                <span>Attraversa</span>
              </button>

              <button
                id="btn-walk-exit"
                type="button"
                className="dock-btn"
                onClick={onExitWalk}
              >
                <X size={15} />
                <span>Esci</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
