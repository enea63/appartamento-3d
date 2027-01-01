import { useEffect, useMemo, useRef, type ReactNode } from 'react';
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
  isSelected: boolean;
  locked?: boolean;
  severity: CheckSeverity;
  onSelect: (id: EditableFurnitureId) => void;
  onDragStart: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
  children: ReactNode;
}

const DRAG_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/**
 * Wrapper interattivo per trascinamento orizzontale (piano y = 0, snap 1 cm),
 * rotazione intorno al centro del mobile e supporto blocco ("Blocca mobile") + stilo/touch.
 */
export function EditableFurnitureGroup({
  id,
  baseRect,
  heightCm,
  transform,
  editMode,
  isSelected,
  locked = false,
  severity,
  onSelect,
  onDragStart,
  onDragMove,
  onDragEnd,
  children,
}: EditableFurnitureGroupProps) {
  const { gl } = useThree();
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef<{ ox: number; oz: number }>({ ox: 0, oz: 0 });
  const intersectPoint = useRef(new THREE.Vector3());

  const dxCm = transform?.dxCm ?? 0;
  const dzCm = transform?.dzCm ?? 0;
  const rotDeg = transform?.rotDeg ?? 0;

  const cx0 = baseRect.x + baseRect.w / 2;
  const cz0 = baseRect.z + baseRect.d / 2;

  const outlineColor = locked
    ? '#64748b'
    : severity === 'collision'
      ? '#c0352b'
      : severity === 'warning'
        ? '#d98218'
        : isSelected
          ? '#1d5fa7'
          : '#53565f';

  const selectionEdges = useMemo(() => {
    const g = new THREE.BoxGeometry(
      cmToM(baseRect.w + 3),
      cmToM(heightCm + 3),
      cmToM(baseRect.d + 3)
    );
    const e = new THREE.EdgesGeometry(g);
    g.dispose();
    return e;
  }, [baseRect.w, baseRect.d, heightCm]);

  useEffect(() => {
    return () => {
      selectionEdges.dispose();
    };
  }, [selectionEdges]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode) return;
    e.stopPropagation();
    onSelect(id);

    // Se bloccato, consente comunque la selezione per aprirlo nel pannello e sbloccarlo
    if (locked) return;

    if (e.ray.intersectPlane(DRAG_PLANE, intersectPoint.current)) {
      draggingRef.current = true;
      dragOffsetRef.current = {
        ox: intersectPoint.current.x / 0.01 - dxCm,
        oz: intersectPoint.current.z / 0.01 - dzCm,
      };
      onDragStart(id);
      const targetEl = gl.domElement;
      if (targetEl && typeof targetEl.setPointerCapture === 'function') {
        try {
          targetEl.setPointerCapture(e.pointerId);
        } catch {
          // ignore if synthetic pointer
        }
      }
      document.body.style.cursor = 'grabbing';
    }
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!editMode || !draggingRef.current || locked) return;
    e.stopPropagation();
    if (e.ray.intersectPlane(DRAG_PLANE, intersectPoint.current)) {
      const nextDx = Math.round(intersectPoint.current.x / 0.01 - dragOffsetRef.current.ox);
      const nextDz = Math.round(intersectPoint.current.z / 0.01 - dragOffsetRef.current.oz);
      onDragMove(id, nextDx, nextDz);
    }
  };

  const finishDrag = (e?: ThreeEvent<PointerEvent>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    onDragEnd();
    if (e) {
      e.stopPropagation();
      const targetEl = gl.domElement;
      if (targetEl && typeof targetEl.releasePointerCapture === 'function') {
        try {
          targetEl.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    }
    document.body.style.cursor = '';
  };

  return (
    <group
      position={[cmToM(cx0 + dxCm), 0, cmToM(cz0 + dzCm)]}
      rotation={[0, THREE.MathUtils.degToRad(rotDeg), 0]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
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

      {editMode && isSelected && (
        <group>
          <lineSegments geometry={selectionEdges} position={[0, cmToM(heightCm / 2 + 1), 0]}>
            <lineBasicMaterial color={outlineColor} transparent opacity={locked ? 0.8 : 0.96} />
          </lineSegments>
          <mesh position={[0, cmToM(2.4), 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[cmToM(baseRect.w + 8), cmToM(baseRect.d + 8)]} />
            <meshBasicMaterial
              color={outlineColor}
              transparent
              opacity={locked ? 0.12 : 0.18}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
