import { useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  WALK_CONFIG,
  WALK_PRESETS,
  WALL_COLLIDERS,
  cmToM,
  getWalkFurnitureObstacles,
  type FurnitureOverrides,
  type Rect2D,
  type WalkPresetId,
} from '../../data/floorplan';

export interface WalkInput {
  moveX: number; // -1 sinistra .. +1 destra
  moveY: number; // -1 indietro .. +1 avanti
}

interface FirstPersonControllerProps {
  active: boolean;
  presetId: WalkPresetId;
  presetNonce: number;
  passthrough: boolean;
  walkInputRef: MutableRefObject<WalkInput>;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  overrides: FurnitureOverrides;
}

function circleIntersectsRect(cx: number, cz: number, r: number, rect: Rect2D): boolean {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestZ = Math.max(rect.z, Math.min(cz, rect.z + rect.d));
  const dx = cx - nearestX;
  const dz = cz - nearestZ;
  return dx * dx + dz * dz < r * r;
}

/**
 * Controller in prima persona ("Cammina"):
 * - Altezza occhi: 165 cm, FOV: 70°
 * - Drag touch/mouse sul canvas per guardarsi intorno (yaw/pitch smorzati)
 * - Joystick touch virtuale + WASD / Frecce per muoversi
 * - Collisione cerchio-vs-AABB contro tutti i muri (inclusi muri finestra e muro portante) e arredi
 */
export function FirstPersonController({
  active,
  presetId,
  presetNonce,
  passthrough,
  walkInputRef,
  wardrobeWidthCm,
  wardrobeDepthCm,
  overrides,
}: FirstPersonControllerProps) {
  const { camera, gl } = useThree();
  const posCmRef = useRef<{ x: number; z: number }>({ x: 335, z: 340 });
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.04);
  const keysRef = useRef<Record<string, boolean>>({});
  const dragRef = useRef<{ active: boolean; id: number; lastX: number; lastY: number }>({
    active: false,
    id: -1,
    lastX: 0,
    lastY: 0,
  });

  // Posizionamento preset & FOV 70°
  useEffect(() => {
    if (!active) return;
    const preset = WALK_PRESETS.find((p) => p.id === presetId) ?? WALK_PRESETS[0];
    posCmRef.current = { x: preset.positionCm[0], z: preset.positionCm[1] };
    yawRef.current = preset.yawRad;
    pitchRef.current = -0.05;

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = WALK_CONFIG.fov;
      camera.updateProjectionMatrix();
    }
    camera.rotation.order = 'YXZ';
    camera.position.set(
      cmToM(posCmRef.current.x),
      cmToM(WALK_CONFIG.eyeHeightCm),
      cmToM(posCmRef.current.z)
    );
    camera.rotation.set(pitchRef.current, yawRef.current, 0);
  }, [active, presetId, presetNonce, camera]);

  // Ripristina FOV standard all'uscita
  useEffect(() => {
    if (!active && camera instanceof THREE.PerspectiveCamera) {
      camera.fov = 38;
      camera.updateProjectionMatrix();
    }
  }, [active, camera]);

  // Look-around tramite drag touch/mouse
  useEffect(() => {
    if (!active) return;
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (dragRef.current.active) return;
      dragRef.current = { active: true, id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active || dragRef.current.id !== e.pointerId) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;

      yawRef.current -= dx * 0.0052;
      pitchRef.current = Math.max(-0.95, Math.min(0.85, pitchRef.current - dy * 0.0045));
    };
    const onPointerEnd = (e: PointerEvent) => {
      if (dragRef.current.id === e.pointerId) {
        dragRef.current.active = false;
        dragRef.current.id = -1;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      keysRef.current = {};
    };
  }, [active, gl]);

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.05);

    const k = keysRef.current;
    const keyX = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
    const keyY = (k['w'] || k['arrowup'] ? 1 : 0) - (k['s'] || k['arrowdown'] ? 1 : 0);

    const inputX = Math.max(-1, Math.min(1, walkInputRef.current.moveX + keyX));
    const inputY = Math.max(-1, Math.min(1, walkInputRef.current.moveY + keyY));

    if (Math.abs(inputX) > 0.01 || Math.abs(inputY) > 0.01) {
      // Direzioni orizzontali rispetto a yaw (0 = guarda -Z)
      const fwdX = -Math.sin(yawRef.current);
      const fwdZ = -Math.cos(yawRef.current);
      const rightX = Math.cos(yawRef.current);
      const rightZ = -Math.sin(yawRef.current);

      const moveDist = WALK_CONFIG.speedCmPerSec * dt;
      const stepX = (fwdX * inputY + rightX * inputX) * moveDist;
      const stepZ = (fwdZ * inputY + rightZ * inputX) * moveDist;

      let nextX = posCmRef.current.x + stepX;
      let nextZ = posCmRef.current.z + stepZ;

      if (!passthrough) {
        const r = WALK_CONFIG.radiusCm;
        const obstacles: Rect2D[] = [
          ...WALL_COLLIDERS,
          ...getWalkFurnitureObstacles(wardrobeWidthCm, wardrobeDepthCm, overrides),
        ];

        const collidesAt = (cx: number, cz: number) =>
          obstacles.some((o) => circleIntersectsRect(cx, cz, r, o));

        // Scivolamento separato su X e Z
        if (collidesAt(nextX, posCmRef.current.z)) {
          nextX = posCmRef.current.x;
        }
        if (collidesAt(nextX, nextZ)) {
          nextZ = posCmRef.current.z;
        }
      } else {
        // Mantiene entro i limiti ampi dell'appartamento anche in modalità Attraversa
        nextX = Math.max(-120, Math.min(920, nextX));
        nextZ = Math.max(-240, Math.min(480, nextZ));
      }

      posCmRef.current.x = nextX;
      posCmRef.current.z = nextZ;
    }

    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitchRef.current, yawRef.current, 0);
    camera.position.set(
      cmToM(posCmRef.current.x),
      cmToM(WALK_CONFIG.eyeHeightCm),
      cmToM(posCmRef.current.z)
    );
  });

  return null;
}
