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
  allowLongPress: boolean;
  selectedId: EditableFurnitureId | null;
  overrides: FurnitureOverrides;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
  onSelectItem: (id: EditableFurnitureId) => void;
  onDragStart: (id: EditableFurnitureId) => void;
  onLongPressActivate: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
}

/**
 * Bagno 168 × 272 cm:
 * - Termosifone incassato nella nicchia da 9 cm (sporge 1.5 cm)
 * - Lavatrice in angolo NW ruotata di 90° (oblò Est +X)
 * - Mobile lavabo sospeso + porta-asciugamani nero opaco accanto al lavabo
 * - WC (z=18) e Bidet (z=72) con 42 cm liberi verso l'ingresso walk-in
 * - Doccia WALK-IN 120 × 80 cm: SOLO vetro fisso lato lungo 120 cm (NO vetro 80 cm),
 *   colonna/soffione su parete Sud opposta, barra stabilizzatrice superiore e 2 ganci doppi accappatoio fuori ingresso.
 */
export function BathroomFurniture({
  editMode,
  allowLongPress,
  selectedId,
  overrides,
  itemSeverities,
  onSelectItem,
  onDragStart,
  onLongPressActivate,
  onDragMove,
  onDragEnd,
}: BathroomFurnitureProps) {
  const { radiator, washingMachine, sink, wc, bidet, shower, accessories } = BATHROOM_FURNITURE;

  const washerBase = getBaseFurnitureRect('washer', 245, 62);
  const sinkBase = getBaseFurnitureRect('sink', 245, 62);
  const wcBase = getBaseFurnitureRect('wc', 245, 62);
  const bidetBase = getBaseFurnitureRect('bidet', 245, 62);
  const showerBase = getBaseFurnitureRect('shower', 245, 62);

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
      {/* Termosifone INCASSATO nella nicchia da 9 cm */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={washingMachine.x} y={0} z={washingMachine.z} w={washingMachine.w} h={washingMachine.h} d={washingMachine.d} color="#f3f4f6" roughness={0.24} metalness={0.08} />
        <BoxCm x={washingMachine.x + washingMachine.w - 1} y={68} z={washingMachine.z + 3} w={2} h={13} d={washingMachine.d - 6} color="#e0e3e7" roughness={0.28} />
        <BoxCm x={washingMachine.x + washingMachine.w + 0.4} y={71} z={washingMachine.z + 6} w={1} h={7} d={14} color="#c9ced4" roughness={0.35} />
        <BoxCm x={washingMachine.x + washingMachine.w + 0.4} y={71} z={washingMachine.z + 38} w={1} h={6} d={15} color="#1f242c" roughness={0.2} />
        <mesh position={[cmToM(washingMachine.x + washingMachine.w + 1.2), cmToM(74), cmToM(washingMachine.z + 30)]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.02, 18]} />
          <meshStandardMaterial color="#8f96a0" roughness={0.28} metalness={0.75} />
        </mesh>

        {/* OBLÒ FRONTALE RIVOLTO A EST (+X) */}
        <group position={[cmToM(washingMachine.x + washingMachine.w + 0.8), cmToM(39), cmToM(washingMachine.z + 30)]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.175, 0.024, 14, 32]} />
            <meshStandardMaterial color="#2c3138" roughness={0.26} metalness={0.62} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 0.015, 28]} />
            <meshPhysicalMaterial color="#283b4a" roughness={0.08} metalness={0.25} reflectivity={0.9} transparent opacity={0.85} />
          </mesh>
        </group>

        {/* Area verifica apertura oblò (45 cm verso Est +X) */}
        <BoxCm
          x={washingMachine.x + washingMachine.w}
          y={1.9}
          z={washingMachine.z}
          w={washingMachine.doorSwingClearanceCm}
          h={0.4}
          d={washingMachine.d}
          color={itemSeverities.washer === 'collision' ? '#c0352b' : '#1d7a52'}
          opacity={0.14}
          transparent
          castShadow={false}
          receiveShadow={false}
          polygonOffset
          polygonOffsetFactor={-1}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={sink.x} y={48} z={sink.z} w={sink.w} h={34} d={sink.d} color="#b8a186" roughness={0.48} />
        <BoxCm x={sink.x} y={82} z={sink.z - 1} w={sink.w + 1} h={4} d={sink.d + 2} color="#f7f7f5" roughness={0.18} />
        <BoxCm x={sink.x + 8} y={85.2} z={sink.z + 10} w={27} h={1.2} d={44} color="#dce2e6" roughness={0.15} />
        <BoxCm x={sink.x + 3} y={86} z={sink.z + 30.5} w={3.5} h={14} d={2.8} color="#282b30" roughness={0.32} metalness={0.82} />
        <BoxCm x={sink.x + 4} y={98} z={sink.z + 30.5} w={13} h={2.2} d={2.8} color="#282b30" roughness={0.32} metalness={0.82} />
        {/* Specchio retroilluminato filo parete */}
        <mesh position={[cmToM(sink.x - 0.2), cmToM(145), cmToM(sink.z + sink.d / 2)]}>
          <boxGeometry args={[cmToM(1.8), cmToM(72), cmToM(sink.d - 8)]} />
          <meshPhysicalMaterial color="#dae6ee" roughness={0.04} metalness={0.94} reflectivity={0.95} />
        </mesh>
      </EditableFurnitureGroup>

      {/* PORTA-ASCIUGAMANI parete Ovest accanto al lavabo (libero rispetto a lavatrice e porta 70 cm) */}
      <group>
        <BoxCm x={accessories.towelHolder.x + 0.8} y={accessories.towelHolder.y} z={accessories.towelHolder.z} w={6} h={2.2} d={2.2} color="#23262b" roughness={0.35} metalness={0.82} />
        <BoxCm x={accessories.towelHolder.x + 0.8} y={accessories.towelHolder.y} z={accessories.towelHolder.z + accessories.towelHolder.d} w={6} h={2.2} d={2.2} color="#23262b" roughness={0.35} metalness={0.82} />
        <BoxCm x={accessories.towelHolder.x + 5.8} y={accessories.towelHolder.y + 0.2} z={accessories.towelHolder.z} w={1.8} h={1.8} d={accessories.towelHolder.d + 2.2} color="#23262b" roughness={0.35} metalness={0.82} />
        {/* Asciugamano viso/mani color sabbia */}
        <BoxCm x={accessories.towelHolder.x + 4.8} y={accessories.towelHolder.y - 28} z={accessories.towelHolder.z + 4} w={3.6} h={30} d={18} color="#ddd3c4" roughness={0.9} />
      </group>

      {/* WC vicino finestra Nord (z = 18..56) */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={wc.x + wc.w - 1.5} y={102} z={wc.z + 10} w={1.5} h={14} d={18} color="#cfd4da" roughness={0.25} metalness={0.8} />
        <BoxCm x={wc.x + 6} y={4} z={wc.z + 2} w={wc.w - 6} h={36} d={wc.d - 4} color="#f5f6f7" roughness={0.16} />
        <BoxCm x={wc.x + 3} y={40} z={wc.z + 1} w={wc.w - 8} h={4} d={wc.d - 2} color="#ffffff" roughness={0.15} />
      </EditableFurnitureGroup>

      {/* Bidet vicino WC (42 cm liberi verso ingresso walk-in) */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={bidet.x + 6} y={4} z={bidet.z + 2} w={bidet.w - 6} h={35} d={bidet.d - 4} color="#f5f6f7" roughness={0.16} />
        <BoxCm x={bidet.x + 12} y={38.5} z={bidet.z + 6} w={28} h={1.6} d={26} color="#e2e7ea" roughness={0.14} />
        <BoxCm x={bidet.x + 42} y={39} z={bidet.z + 17} w={8} h={8} d={3.5} color="#282b30" roughness={0.32} metalness={0.82} />
      </EditableFurnitureGroup>

      {/* 2 GANCI DOPPI ACCAPPATOIO sulla parete Est subito fuori dall'ingresso walk-in */}
      <group>
        {[accessories.robeHooks.z1, accessories.robeHooks.z2].map((hz, i) => (
          <group key={i}>
            <BoxCm x={accessories.robeHooks.x + 0.5} y={accessories.robeHooks.y} z={hz} w={1.4} h={9} d={3.2} color="#23262b" roughness={0.35} metalness={0.82} />
            <BoxCm x={accessories.robeHooks.x - 3.2} y={accessories.robeHooks.y + 1.5} z={hz + 0.6} w={4.2} h={1.8} d={2} color="#23262b" roughness={0.35} metalness={0.82} />
            <BoxCm x={accessories.robeHooks.x - 3.2} y={accessories.robeHooks.y + 6} z={hz + 0.6} w={4.2} h={1.8} d={2} color="#23262b" roughness={0.35} metalness={0.82} />
          </group>
        ))}
        {/* Accappatoio/telo bagno appeso al gancio Nord (non ostacola il passaggio) */}
        <BoxCm
          x={accessories.robeHooks.x - 4.2}
          y={accessories.robeHooks.y - 46}
          z={accessories.robeHooks.z1 - 2}
          w={4.5}
          h={48}
          d={10}
          color="#ece6db"
          roughness={0.92}
        />
      </group>

      {/* DOCCIA WALK-IN 120 × 80 cm (NO vetro 80 cm, SOLO pannello fisso 120 cm, soffione parete Sud opposta) */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {/* Piatto doccia effetto pietra sabbia/avorio filo pavimento */}
        <BoxCm x={shower.x} y={1.5} z={shower.z} w={shower.w} h={shower.trayHeightCm} d={shower.d} color="#e6dfd4" roughness={0.42} />
        {/* Canalina di scarico lineare verso la parete Sud (lato soffione) */}
        <BoxCm x={shower.x + 12} y={shower.trayHeightCm + 1.3} z={shower.z + shower.d - 16} w={56} h={0.6} d={3.8} color="#34383e" roughness={0.3} metalness={0.8} />

        {/* SOLO pannello fisso trasparente sul lato lungo Ovest da 120 cm (lato 80 cm aperto walk-in!) */}
        <mesh
          position={[
            cmToM(shower.x + 1.2),
            cmToM(shower.trayHeightCm + 1.5 + shower.glassHeightCm / 2),
            cmToM(shower.z + shower.d / 2),
          ]}
        >
          <boxGeometry args={[cmToM(1.4), cmToM(shower.glassHeightCm), cmToM(shower.d)]} />
          <meshPhysicalMaterial
            color="#b9d7e0"
            roughness={0.04}
            metalness={0.08}
            reflectivity={0.92}
            transparent
            opacity={0.26}
          />
        </mesh>

        {/* Profili minimali nero opaco solo su vetro 120 cm + pavimento + muro Sud */}
        <BoxCm x={shower.x} y={shower.trayHeightCm + 1.5} z={shower.z} w={2.8} h={shower.glassHeightCm} d={2.8} color="#23262b" roughness={0.36} metalness={0.78} />
        <BoxCm x={shower.x} y={shower.trayHeightCm + 1.5} z={shower.z + shower.d - 2.8} w={2.8} h={shower.glassHeightCm} d={2.8} color="#23262b" roughness={0.36} metalness={0.78} />
        <BoxCm x={shower.x} y={shower.trayHeightCm + 1.5} z={shower.z} w={2.8} h={2.2} d={shower.d} color="#23262b" roughness={0.36} metalness={0.78} />
        <BoxCm x={shower.x} y={shower.trayHeightCm + shower.glassHeightCm - 0.5} z={shower.z} w={2.8} h={2.2} d={shower.d} color="#23262b" roughness={0.36} metalness={0.78} />

        {/* Barra di rinforzo superiore trasversale walk-in (ancora il vetro 120 alla parete Est) */}
        <BoxCm
          x={shower.x + 1.5}
          y={shower.trayHeightCm + shower.glassHeightCm - 1.5}
          z={shower.z + 22}
          w={shower.w - 1.5}
          h={2.2}
          d={2.2}
          color="#23262b"
          roughness={0.34}
          metalness={0.82}
        />

        {/* COLONNA E SOFFIONE DOCCIA SPOSTATI SULLA PARETE SUD OPPOSTA (lontano dall'ingresso walk-in!) */}
        <group>
          {/* Miscelatore termostatico su parete Sud */}
          <BoxCm x={shower.x + shower.w / 2 - 11} y={102} z={shower.z + shower.d - 6} w={22} h={4} d={5} color="#23262b" roughness={0.3} metalness={0.84} />
          {/* Asta verticale colonna */}
          <BoxCm x={shower.x + shower.w / 2 - 1.3} y={102} z={shower.z + shower.d - 4.5} w={2.6} h={104} d={2.6} color="#23262b" roughness={0.3} metalness={0.84} />
          {/* Doccino manuale su supporto */}
          <BoxCm x={shower.x + shower.w / 2 + 5} y={128} z={shower.z + shower.d - 7} w={3.5} h={18} d={4.5} color="#2f343a" roughness={0.3} metalness={0.82} />
          {/* Braccio superiore sporgente verso Nord (-Z) */}
          <BoxCm x={shower.x + shower.w / 2 - 1.3} y={204} z={shower.z + shower.d - 32} w={2.6} h={2.6} d={30} color="#23262b" roughness={0.3} metalness={0.84} />
          {/* Soffione a pioggia ultrasottile */}
          <mesh position={[cmToM(shower.x + shower.w / 2), cmToM(202), cmToM(shower.z + shower.d - 30)]}>
            <cylinderGeometry args={[0.125, 0.125, 0.014, 28]} />
            <meshStandardMaterial color="#2a2d32" roughness={0.26} metalness={0.88} />
          </mesh>
        </group>
      </EditableFurnitureGroup>
    </group>
  );
}
