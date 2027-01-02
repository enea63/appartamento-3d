import { useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  WALK_CONFIG,
  WALK_PRESETS,
  WALL_COLLIDERS,
  cmToM,
  getWalkFurnitureObstacles,
  type BathSinkMode,
  type BedsideMode,
  type FurnitureOverrides,
  type Rect2D,
  type WalkPresetId,
} from '../../data/floorplan';

export interface WalkInput {
  moveX: number; // -1 sinistra .. +1 destra
  moveY: number; // -1 indietro .. +1 avanti
}

export interface WalkPose {
  xCm: number;
  zCm: number;
  yawRad: number;
}

interface FirstPersonControllerProps {
  active: boolean;
  presetId: WalkPresetId;
  presetNonce: number;
  walkFov: number;
  passthrough: boolean;
  bedsideMode: BedsideMode;
  bathSinkMode: BathSinkMode;
  walkInputRef: MutableRefObject<WalkInput>;
  walkPoseRef: MutableRefObject<WalkPose>;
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
 * - Altezza occhi: 165 cm, FOV regolabile live 65°–95° (default 82°)
 * - Drag touch/stilo/mouse sul canvas per guardarsi intorno
 * - Joystick touch virtuale + WASD / Frecce
 * - Collisione cerchio-vs-AABB contro muri (inclusi muri finestra 30 cm e portante 37×25) e tutti i 15 arredi
 */
export function FirstPersonController({
  active,
  presetId,
  presetNonce,
  walkFov,
  passthrough,
  bedsideMode,
  bathSinkMode,
  walkInputRef,
  walkPoseRef,
  wardrobeWidthCm,
  wardrobeDepthCm,
  overrides,
}: FirstPersonControllerProps) {
  const { camera, gl } = useThree();
  const posCmRef = useRef<{ x: number; z: number }>({ x: 332, z: 352 });
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.04);
  const keysRef = useRef<Record<string, boolean>>({});
  const dragRef = useRef<{ active: boolean; id: number; lastX: number; lastY: number }>({
    active: false,
    id: -1,
    lastX: 0,
    lastY: 0,
  });

  // Posizionamento sui preset (separato dal FOV così lo slider FOV non teletrasporta l'utente)
  useEffect(() => {
    if (!active) return;
    const preset = WALK_PRESETS.find((p) => p.id === presetId) ?? WALK_PRESETS[0];
    let spawnX = preset.positionCm[0];
    let spawnZ = preset.positionCm[1];
    let spawnYaw = preset.yawRad;

    // Se l'armadio è ruotato sulla parete Ovest (Layout A), posiziona "Armadio" di fronte agli specchi
    if (presetId === 'davanti-armadio' && Math.abs(overrides.wardrobe?.rotDeg ?? 0) >= 45) {
      spawnX = 582;
      spawnZ = 160;
      spawnYaw = Math.PI / 2;
    }

    posCmRef.current = { x: spawnX, z: spawnZ };
    yawRef.current = spawnYaw;
    pitchRef.current = -0.04;
    walkPoseRef.current = { xCm: spawnX, zCm: spawnZ, yawRad: spawnYaw };

    camera.rotation.order = 'YXZ';
    camera.position.set(cmToM(spawnX), cmToM(WALK_CONFIG.eyeHeightCm), cmToM(spawnZ));
    camera.rotation.set(pitchRef.current, yawRef.current, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, presetId, presetNonce, camera]);

  // Aggiornamento live del FOV (65°–95°, default 82°) senza spostare la camera
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    if (active) {
      camera.fov = walkFov;
    } else {
      camera.fov = 38;
    }
    camera.updateProjectionMatrix();
  }, [active, walkFov, camera]);

  // Look-around tramite drag touch / stilo / mouse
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
          ...getWalkFurnitureObstacles(
            wardrobeWidthCm,
            wardrobeDepthCm,
            overrides,
            bedsideMode,
            bathSinkMode
          ),
        ];

        const collidesAt = (cx: number, cz: number) =>
          obstacles.some((o) => circleIntersectsRect(cx, cz, r, o));

        if (collidesAt(nextX, posCmRef.current.z)) {
          nextX = posCmRef.current.x;
        }
        if (collidesAt(nextX, nextZ)) {
          nextZ = posCmRef.current.z;
        }
      } else {
        nextX = Math.max(-120, Math.min(920, nextX));
        nextZ = Math.max(-240, Math.min(480, nextZ));
      }

      posCmRef.current.x = nextX;
      posCmRef.current.z = nextZ;
    }

    walkPoseRef.current = {
      xCm: posCmRef.current.x,
      zCm: posCmRef.current.z,
      yawRad: yawRef.current,
    };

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
