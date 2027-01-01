import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  BATHROOM_FURNITURE,
  cmToM,
  getBaseFurnitureRect,
  isFurnitureLocked,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
} from '../../data/floorplan';
import { BoxCm } from './BoxCm';
import { EditableFurnitureGroup } from './EditableFurnitureGroup';

interface BathroomFurnitureProps {
  editMode: boolean;
  selectedId: EditableFurnitureId | null;
  overrides: FurnitureOverrides;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
  onSelectItem: (id: EditableFurnitureId) => void;
  onDragStart: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
}

/**
 * Bagno 168 × 272 cm:
 * - Termosifone incassato nella nicchia da 9 cm (sporge solo 1.5 cm in stanza)
 * - Lavatrice in angolo Nord-Ovest ruotata di 90° (oblò Est +X) — modificabile
 * - Mobile lavabo sospeso — modificabile
 * - WC (z=22) e Bidet (z=78, respiro 36 cm dalla doccia 120×80) — modificabili
 * - Doccia rettangolare 120 × 80 cm — ora selezionabile/modificabile/bloccabile
 */
export function BathroomFurniture({
  editMode,
  selectedId,
  overrides,
  itemSeverities,
  onSelectItem,
  onDragStart,
  onDragMove,
  onDragEnd,
}: BathroomFurnitureProps) {
  const { radiator, washingMachine, sink, wc, bidet, shower } = BATHROOM_FURNITURE;

  const washerBase = getBaseFurnitureRect('washer', 275, 62);
  const sinkBase = getBaseFurnitureRect('sink', 275, 62);
  const wcBase = getBaseFurnitureRect('wc', 275, 62);
  const bidetBase = getBaseFurnitureRect('bidet', 275, 62);
  const showerBase = getBaseFurnitureRect('shower', 275, 62);

  const clearanceOutline = useMemo(() => {
    const x1 = cmToM(washingMachine.x + washingMachine.w);
    const x2 = cmToM(washingMachine.x + washingMachine.w + washingMachine.doorSwingClearanceCm);
    const z1 = cmToM(washingMachine.z);
    const z2 = cmToM(washingMachine.z + washingMachine.d);
    const y = cmToM(2.6);
    const pts = [
      new THREE.Vector3(x1, y, z1),
      new THREE.Vector3(x2, y, z1),
      new THREE.Vector3(x2, y, z2),
      new THREE.Vector3(x1, y, z2),
      new THREE.Vector3(x1, y, z1),
    ];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: itemSeverities.washer === 'collision' ? '#c0352b' : '#1d7a52',
      transparent: true,
      opacity: 0.78,
    });
    return new THREE.Line(geom, mat);
  }, [washingMachine, itemSeverities.washer]);

  useEffect(() => {
    return () => {
      clearanceOutline.geometry.dispose();
      (clearanceOutline.material as THREE.Material).dispose();
    };
  }, [clearanceOutline]);

  return (
    <group>
      {/* Termosifone INCASSATO nella nicchia sottofinestra da 9 cm (sporge solo 1.5 cm in stanza) */}
      <group>
        {Array.from({ length: 10 }).map((_, i) => (
          <BoxCm
            key={i}
            x={radiator.x + 2 + i * 5.9}
            y={radiator.bottomCm}
            z={radiator.z}
            w={3.2}
            h={radiator.h}
            d={radiator.d}
            color="#f5f5f3"
            roughness={0.32}
            metalness={0.22}
          />
        ))}
        <BoxCm x={radiator.x} y={radiator.bottomCm + 4} z={radiator.z + 2} w={radiator.w} h={4} d={6} color="#e5e5e2" roughness={0.35} />
        <BoxCm x={radiator.x} y={radiator.bottomCm + radiator.h - 8} z={radiator.z + 2} w={radiator.w} h={4} d={6} color="#e5e5e2" roughness={0.35} />
      </group>

      {/* LAVATRICE RUOTATA DI 90° (oblò Est +X) */}
      <EditableFurnitureGroup
        id="washer"
        baseRect={washerBase}
        heightCm={washingMachine.h}
        transform={overrides.washer}
        editMode={editMode}
        isSelected={selectedId === 'washer'}
        locked={isFurnitureLocked('washer', overrides)}
        severity={itemSeverities.washer}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm
          x={washingMachine.x}
          y={0}
          z={washingMachine.z}
          w={washingMachine.w}
          h={washingMachine.h}
          d={washingMachine.d}
          color="#f3f4f6"
          roughness={0.26}
          metalness={0.08}
        />
        <BoxCm x={washingMachine.x + washingMachine.w - 1} y={68} z={washingMachine.z + 3} w={2} h={13} d={washingMachine.d - 6} color="#e0e3e7" roughness={0.3} />
        <BoxCm x={washingMachine.x + washingMachine.w + 0.4} y={71} z={washingMachine.z + 6} w={1} h={7} d={14} color="#c9ced4" roughness={0.35} />
        <BoxCm x={washingMachine.x + washingMachine.w + 0.4} y={71} z={washingMachine.z + 38} w={1} h={6} d={15} color="#1f242c" roughness={0.2} />
        <mesh
          position={[cmToM(washingMachine.x + washingMachine.w + 1.2), cmToM(74), cmToM(washingMachine.z + 30)]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.028, 0.028, 0.02, 18]} />
          <meshStandardMaterial color="#8f96a0" roughness={0.3} metalness={0.65} />
        </mesh>

        {/* OBLÒ FRONTALE RIVOLTO A EST (+X) */}
        <group position={[cmToM(washingMachine.x + washingMachine.w + 0.8), cmToM(39), cmToM(washingMachine.z + 30)]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.175, 0.024, 14, 32]} />
            <meshStandardMaterial color="#2c3138" roughness={0.28} metalness={0.55} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 0.015, 28]} />
            <meshStandardMaterial color="#2a3d4c" roughness={0.1} metalness={0.7} opacity={0.84} transparent />
          </mesh>
        </group>

        {/* Area verifica apertura oblò (45 cm verso Est +X) */}
        <BoxCm
          x={washingMachine.x + washingMachine.w}
          y={1.8}
          z={washingMachine.z}
          w={washingMachine.doorSwingClearanceCm}
          h={0.5}
          d={washingMachine.d}
          color={itemSeverities.washer === 'collision' ? '#c0352b' : '#1d7a52'}
          opacity={0.14}
          transparent
          castShadow={false}
          receiveShadow={false}
        />
        <primitive object={clearanceOutline} />
      </EditableFurnitureGroup>

      {/* Mobile lavabo sospeso su parete Ovest */}
      <EditableFurnitureGroup
        id="sink"
        baseRect={sinkBase}
        heightCm={sink.h}
        transform={overrides.sink}
        editMode={editMode}
        isSelected={selectedId === 'sink'}
        locked={isFurnitureLocked('sink', overrides)}
        severity={itemSeverities.sink}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={sink.x} y={48} z={sink.z} w={sink.w} h={34} d={sink.d} color="#c5b49b" roughness={0.5} />
        <BoxCm x={sink.x} y={82} z={sink.z - 1} w={sink.w + 1} h={4} d={sink.d + 2} color="#f7f7f5" roughness={0.22} />
        <BoxCm x={sink.x + 8} y={85.2} z={sink.z + 10} w={27} h={1.2} d={44} color="#dce2e6" roughness={0.18} />
        <BoxCm x={sink.x + 3} y={86} z={sink.z + 30.5} w={4} h={13} d={3} color="#cfd4da" roughness={0.2} metalness={0.88} />
        <BoxCm x={sink.x + 4} y={97} z={sink.z + 30.5} w={12} h={2.5} d={3} color="#cfd4da" roughness={0.2} metalness={0.88} />
        <BoxCm x={sink.x - 1} y={108} z={sink.z + 4} w={2} h={74} d={sink.d - 8} color="#c3d4dc" roughness={0.08} metalness={0.88} />
      </EditableFurnitureGroup>

      {/* WC vicino finestra Nord (z = 22..60) */}
      <EditableFurnitureGroup
        id="wc"
        baseRect={wcBase}
        heightCm={wc.h}
        transform={overrides.wc}
        editMode={editMode}
        isSelected={selectedId === 'wc'}
        locked={isFurnitureLocked('wc', overrides)}
        severity={itemSeverities.wc}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={wc.x + wc.w - 1.5} y={102} z={wc.z + 10} w={1.5} h={14} d={18} color="#cfd4da" roughness={0.25} metalness={0.75} />
        <BoxCm x={wc.x + 6} y={4} z={wc.z + 2} w={wc.w - 6} h={36} d={wc.d - 4} color="#f5f6f7" roughness={0.2} />
        <BoxCm x={wc.x + 3} y={40} z={wc.z + 1} w={wc.w - 8} h={4} d={wc.d - 2} color="#ffffff" roughness={0.18} />
      </EditableFurnitureGroup>

      {/* Bidet vicino WC (36 cm liberi dalla doccia) */}
      <EditableFurnitureGroup
        id="bidet"
        baseRect={bidetBase}
        heightCm={bidet.h}
        transform={overrides.bidet}
        editMode={editMode}
        isSelected={selectedId === 'bidet'}
        locked={isFurnitureLocked('bidet', overrides)}
        severity={itemSeverities.bidet}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={bidet.x + 6} y={4} z={bidet.z + 2} w={bidet.w - 6} h={35} d={bidet.d - 4} color="#f5f6f7" roughness={0.2} />
        <BoxCm x={bidet.x + 12} y={38.5} z={bidet.z + 6} w={28} h={1.6} d={26} color="#e2e7ea" roughness={0.16} />
        <BoxCm x={bidet.x + 42} y={39} z={bidet.z + 17} w={8} h={8} d={4} color="#cfd4da" roughness={0.2} metalness={0.88} />
      </EditableFurnitureGroup>

      {/* Doccia rettangolare 120 × 80 cm — ora selezionabile e spostabile */}
      <EditableFurnitureGroup
        id="shower"
        baseRect={showerBase}
        heightCm={shower.glassHeightCm + shower.trayHeightCm}
        transform={overrides.shower}
        editMode={editMode}
        isSelected={selectedId === 'shower'}
        locked={isFurnitureLocked('shower', overrides)}
        severity={itemSeverities.shower}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={shower.x} y={1.5} z={shower.z} w={shower.w} h={shower.trayHeightCm} d={shower.d} color="#edf1f3" roughness={0.28} />
        <BoxCm x={shower.x + 12} y={shower.trayHeightCm + 1.4} z={shower.z + shower.d - 16} w={56} h={0.8} d={4} color="#7f878f" roughness={0.3} metalness={0.7} />
        <BoxCm x={shower.x} y={shower.trayHeightCm + 1.5} z={shower.z} w={shower.w} h={shower.glassHeightCm} d={2} color="#a8cfd9" opacity={0.28} transparent roughness={0.06} metalness={0.18} castShadow={false} />
        <BoxCm x={shower.x} y={shower.trayHeightCm + 1.5} z={shower.z} w={2} h={shower.glassHeightCm} d={shower.d} color="#a8cfd9" opacity={0.28} transparent roughness={0.06} metalness={0.18} castShadow={false} />
        <BoxCm x={shower.x - 0.5} y={shower.trayHeightCm + 1.5} z={shower.z - 0.5} w={3.5} h={shower.glassHeightCm} d={3.5} color="#2f343a" roughness={0.35} metalness={0.6} />
        <BoxCm x={shower.x} y={shower.trayHeightCm + shower.glassHeightCm - 1} z={shower.z - 0.5} w={shower.w} h={3} d={3} color="#2f343a" roughness={0.35} metalness={0.6} />
        <BoxCm x={shower.x - 0.5} y={shower.trayHeightCm + shower.glassHeightCm - 1} z={shower.z} w={3} h={3} d={shower.d} color="#2f343a" roughness={0.35} metalness={0.6} />
        <BoxCm x={shower.x + shower.w - 5.5} y={95} z={shower.z + 56} w={3.5} h={108} d={3.5} color="#cfd4da" roughness={0.22} metalness={0.85} />
        <BoxCm x={shower.x + shower.w - 30} y={200} z={shower.z + 56} w={26} h={3} d={3.5} color="#cfd4da" roughness={0.22} metalness={0.85} />
        <mesh position={[cmToM(shower.x + shower.w - 28), cmToM(198), cmToM(shower.z + 58)]}>
          <cylinderGeometry args={[0.11, 0.11, 0.015, 24]} />
          <meshStandardMaterial color="#cfd4da" roughness={0.2} metalness={0.88} />
        </mesh>
      </EditableFurnitureGroup>
    </group>
  );
}
