import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  cmToM,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureTransform,
  type Rect2D,
} from '../../data/floorplan';

interface EditableFurnitureGroupProps {
  id: EditableFurnitureId;
  baseRect: Rect2D;
  heightCm: number;
  transform?: FurnitureTransform;
  editMode: boolean;
  allowLongPress?: boolean;
  isSelected: boolean;
  locked?: boolean;
  severity: CheckSeverity;
  onSelect: (id: EditableFurnitureId) => void;
  onDragStart: (id: EditableFurnitureId) => void;
  onLongPressActivate?: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
  children: ReactNode;
}

const DRAG_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const LONG_PRESS_ARM_MS = 110;
const LONG_PRESS_ACTIVATE_MS = 550; // ~0.55s (NON 3s!)
const LONG_PRESS_CANCEL_PX = 9;

/**
 * Wrapper interattivo per:
 * - Spostamento immediato in modalità Modifica
 * - Long-press 550 ms (0.55s) in orbita mobile/desktop: feedback discreto (bordo/ring)
 *   + vibrazione aptica `navigator.vibrate?.(25)` + attivazione trascinamento senza
 *   interferire con la rotazione rapida di OrbitControls.
 */
export function EditableFurnitureGroup({
  id,
  baseRect,
  heightCm,
  transform,
  editMode,
  allowLongPress = true,
  isSelected,
  locked = false,
  severity,
  onSelect,
  onDragStart,
  onLongPressActivate,
  onDragMove,
  onDragEnd,
  children,
}: EditableFurnitureGroupProps) {
  const { gl, camera } = useThree();
  const [holdPhase, setHoldPhase] = useState<'idle' | 'arming' | 'dragging'>('idle');
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef<{ ox: number; oz: number }>({ ox: 0, oz: 0 });
  const intersectPoint = useRef(new THREE.Vector3());
  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcRef = useRef(new THREE.Vector2());

  const armTimerRef = useRef<number | null>(null);
  const activateTimerRef = useRef<number | null>(null);
  const cleanupWinRef = useRef<(() => void) | null>(null);
  const dxRef = useRef(transform?.dxCm ?? 0);
  const dzRef = useRef(transform?.dzCm ?? 0);

  const dxCm = transform?.dxCm ?? 0;
  const dzCm = transform?.dzCm ?? 0;
  const rotDeg = transform?.rotDeg ?? 0;
  dxRef.current = dxCm;
  dzRef.current = dzCm;

  const cx0 = baseRect.x + baseRect.w / 2;
  const cz0 = baseRect.z + baseRect.d / 2;

  const outlineColor =
    holdPhase === 'arming'
      ? '#d8b588'
      : locked
        ? '#7b8794'
        : severity === 'collision'
          ? '#c0352b'
          : severity === 'warning'
            ? '#d98218'
            : isSelected || holdPhase === 'dragging'
              ? '#2e7dd1'
              : '#53565f';

  const selectionEdges = useMemo(() => {
    const g = new THREE.BoxGeometry(cmToM(baseRect.w + 3), cmToM(heightCm + 3), cmToM(baseRect.d + 3));
    const e = new THREE.EdgesGeometry(g);
    g.dispose();
    return e;
  }, [baseRect.w, baseRect.d, heightCm]);

  useEffect(() => () => selectionEdges.dispose(), [selectionEdges]);

  const clearTimers = () => {
    if (armTimerRef.current !== null) {
      window.clearTimeout(armTimerRef.current);
      armTimerRef.current = null;
    }
    if (activateTimerRef.current !== null) {
      window.clearTimeout(activateTimerRef.current);
      activateTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimers();
      cleanupWinRef.current?.();
    };
  }, []);

  const raycastClientToFloorCm = (clientX: number, clientY: number): { x: number; z: number } | null => {
    const rect = gl.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    ndcRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndcRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycasterRef.current.setFromCamera(ndcRef.current, camera);
    if (raycasterRef.current.ray.intersectPlane(DRAG_PLANE, intersectPoint.current)) {
      return { x: intersectPoint.current.x / 0.01, z: intersectPoint.current.z / 0.01 };
    }
    return null;
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode && !allowLongPress) return;

    // Se in modalità Modifica e mobile bloccato: seleziona soltanto per poterlo sbloccare
    if (editMode && locked) {
      e.stopPropagation();
      onSelect(id);
      return;
    }

    // Se in modalità Modifica: trascinamento diretto immediato
    if (editMode && !locked) {
      e.stopPropagation();
      onSelect(id);
      const hit = raycastClientToFloorCm(e.clientX, e.clientY);
      if (hit) {
        draggingRef.current = true;
        setHoldPhase('dragging');
        dragOffsetRef.current = { ox: hit.x - dxRef.current, oz: hit.z - dzRef.current };
        onDragStart(id);
        try {
          gl.domElement.setPointerCapture(e.pointerId);
        } catch {
          // synthetic pointer
        }
        document.body.style.cursor = 'grabbing';
      }
      return;
    }

    // Se fuori modalità Modifica: NON chiamare stopPropagation subito -> OrbitControls continua
    // a funzionare liberamente per drag rapidi / rotazione camera.
    if (!allowLongPress || locked) return;
    clearTimers();
    cleanupWinRef.current?.();

    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    let lastX = startX;
    let lastY = startY;

    const detach = () => {
      window.removeEventListener('pointermove', onWinMove, true);
      window.removeEventListener('pointerup', onWinEnd, true);
      window.removeEventListener('pointercancel', onWinEnd, true);
      cleanupWinRef.current = null;
    };

    const cancelPending = () => {
      clearTimers();
      setHoldPhase((p) => (p === 'arming' ? 'idle' : p));
    };

    const onWinMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      lastX = ev.clientX;
      lastY = ev.clientY;

      if (draggingRef.current) {
        ev.stopPropagation();
        const hit = raycastClientToFloorCm(ev.clientX, ev.clientY);
        if (hit) {
          onDragMove(
            id,
            Math.round(hit.x - dragOffsetRef.current.ox),
            Math.round(hit.z - dragOffsetRef.current.oz)
          );
        }
        return;
      }

      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > LONG_PRESS_CANCEL_PX) {
        cancelPending();
        detach();
      }
    };

    const onWinEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      clearTimers();
      if (draggingRef.current) {
        draggingRef.current = false;
        setHoldPhase('idle');
        document.body.style.cursor = '';
        onDragEnd();
      } else {
        setHoldPhase('idle');
      }
      detach();
    };

    window.addEventListener('pointermove', onWinMove, true);
    window.addEventListener('pointerup', onWinEnd, true);
    window.addEventListener('pointercancel', onWinEnd, true);
    cleanupWinRef.current = detach;

    armTimerRef.current = window.setTimeout(() => {
      setHoldPhase('arming');
    }, LONG_PRESS_ARM_MS);

    activateTimerRef.current = window.setTimeout(() => {
      activateTimerRef.current = null;
      const hit = raycastClientToFloorCm(lastX, lastY);
      if (!hit) {
        setHoldPhase('idle');
        detach();
        return;
      }
      try {
        navigator.vibrate?.(25);
      } catch {
        // vibrate unsupported
      }
      draggingRef.current = true;
      setHoldPhase('dragging');
      dragOffsetRef.current = { ox: hit.x - dxRef.current, oz: hit.z - dzRef.current };
      if (onLongPressActivate) {
        onLongPressActivate(id);
      } else {
        onSelect(id);
        onDragStart(id);
      }
      document.body.style.cursor = 'grabbing';
    }, LONG_PRESS_ACTIVATE_MS);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode || !draggingRef.current || locked) return;
    e.stopPropagation();
    const hit = raycastClientToFloorCm(e.clientX, e.clientY);
    if (hit) {
      onDragMove(
        id,
        Math.round(hit.x - dragOffsetRef.current.ox),
        Math.round(hit.z - dragOffsetRef.current.oz)
      );
    }
  };

  const finishDirectDrag = (e?: ThreeEvent<PointerEvent>) => {
    if (!editMode || !draggingRef.current) return;
    draggingRef.current = false;
    setHoldPhase('idle');
    onDragEnd();
    if (e) {
      e.stopPropagation();
      try {
        gl.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    document.body.style.cursor = '';
  };

  const showOutline = (editMode && isSelected) || holdPhase !== 'idle';

  return (
    <group
      position={[cmToM(cx0 + dxCm), 0, cmToM(cz0 + dzCm)]}
      rotation={[0, THREE.MathUtils.degToRad(rotDeg), 0]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDirectDrag}
      onPointerCancel={finishDirectDrag}
      onPointerOver={
        editMode
          ? (e) => {
              e.stopPropagation();
              if (!draggingRef.current) {
                document.body.style.cursor = locked ? 'not-allowed' : 'grab';
              }
            }
          : undefined
      }
      onPointerOut={
        editMode
          ? () => {
              if (!draggingRef.current) document.body.style.cursor = '';
            }
          : undefined
      }
    >
      <group position={[-cmToM(cx0), 0, -cmToM(cz0)]}>{children}</group>

      {showOutline && (
        <group>
          <lineSegments geometry={selectionEdges} position={[0, cmToM(heightCm / 2 + 1), 0]}>
            <lineBasicMaterial color={outlineColor} transparent opacity={holdPhase === 'arming' ? 0.78 : locked ? 0.75 : 0.96} />
          </lineSegments>
          <mesh position={[0, cmToM(2.4), 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[cmToM(baseRect.w + 8), cmToM(baseRect.d + 8)]} />
            <meshBasicMaterial
              color={outlineColor}
              transparent
              opacity={holdPhase === 'arming' ? 0.24 : locked ? 0.12 : 0.18}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
