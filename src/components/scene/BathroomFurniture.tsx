import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  BATHROOM_FURNITURE,
  cmToM,
  getBaseFurnitureRect,
  isFurnitureLocked,
  type BathSinkMode,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type LightingMode,
} from '../../data/floorplan';
import { createSoftGlowTexture } from '../../utils/pbrMaterials';
import { BoxCm } from './BoxCm';
import { EditableFurnitureGroup } from './EditableFurnitureGroup';

interface BathroomFurnitureProps {
  editMode: boolean;
  allowLongPress: boolean;
  bathSinkMode: BathSinkMode;
  lightingMode: LightingMode;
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
 * - Switch 1-tap Lavabo Standard <-> Mensola Castagno + Lavabo Appoggio + Mobiletto Slim (a sinistra/Sud)
 *   con riposizionamento automatico porta-asciugamani e specchio retroilluminato LED caldo 3000K
 * - WC (z=18) e Bidet (z=72) con 42 cm liberi verso l'ingresso walk-in
 * - Doccia WALK-IN 120 × 80 cm: SOLO vetro fisso lato lungo 120 cm (NO vetro 80 cm),
 *   colonna/soffione su parete Sud opposta e 2 ganci doppi accappatoio fuori ingresso.
 */
export function BathroomFurniture({
  editMode,
  allowLongPress,
  bathSinkMode,
  lightingMode,
  selectedId,
  overrides,
  itemSeverities,
  onSelectItem,
  onDragStart,
  onLongPressActivate,
  onDragMove,
  onDragEnd,
}: BathroomFurnitureProps) {
  const { radiator, washingMachine, sink, shelfSlimSink, wc, bidet, shower, accessories } =
    BATHROOM_FURNITURE;
  const isEvening = lightingMode === 'evening';

  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  const washerBase = getBaseFurnitureRect('washer', 245, 62, bathSinkMode);
  const sinkBase = getBaseFurnitureRect('sink', 245, 62, bathSinkMode);
  const wcBase = getBaseFurnitureRect('wc', 245, 62, bathSinkMode);
  const bidetBase = getBaseFurnitureRect('bidet', 245, 62, bathSinkMode);
  const showerBase = getBaseFurnitureRect('shower', 245, 62, bathSinkMode);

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

  const mirrorCenterZ = bathSinkMode === 'shelf-slim' ? shelfSlimSink.vessel.cz : sink.z + sink.d / 2;
  const mirrorW = bathSinkMode === 'shelf-slim' ? 62 : sink.d - 8;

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

      {/* Mobile lavabo su parete Ovest: Standard sospeso OPPURE Mensola castagno + Appoggio + Mobiletto Slim */}
      <EditableFurnitureGroup
        id="sink"
        baseRect={sinkBase}
        heightCm={bathSinkMode === 'shelf-slim' ? 105 : sink.h}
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
        {bathSinkMode === 'standard' ? (
          <>
            <BoxCm x={sink.x} y={48} z={sink.z} w={sink.w} h={34} d={sink.d} color="#b8a186" roughness={0.48} />
            <BoxCm x={sink.x} y={82} z={sink.z - 1} w={sink.w + 1} h={4} d={sink.d + 2} color="#f7f7f5" roughness={0.18} />
            <BoxCm x={sink.x + 8} y={85.2} z={sink.z + 10} w={27} h={1.2} d={44} color="#dce2e6" roughness={0.15} />
            <BoxCm x={sink.x + 3} y={86} z={sink.z + 30.5} w={3.5} h={14} d={2.8} color="#282b30" roughness={0.32} metalness={0.82} />
            <BoxCm x={sink.x + 4} y={98} z={sink.z + 30.5} w={13} h={2.2} d={2.8} color="#282b30" roughness={0.32} metalness={0.82} />
            {/* Porta-asciugamani parete Ovest accanto al lavabo (solidale al gruppo sink) */}
            <group>
              <BoxCm x={accessories.towelHolder.x + 0.8} y={accessories.towelHolder.y} z={accessories.towelHolder.z} w={6} h={2.2} d={2.2} color="#23262b" roughness={0.35} metalness={0.82} />
              <BoxCm x={accessories.towelHolder.x + 0.8} y={accessories.towelHolder.y} z={accessories.towelHolder.z + accessories.towelHolder.d} w={6} h={2.2} d={2.2} color="#23262b" roughness={0.35} metalness={0.82} />
              <BoxCm x={accessories.towelHolder.x + 5.8} y={accessories.towelHolder.y + 0.2} z={accessories.towelHolder.z} w={1.8} h={1.8} d={accessories.towelHolder.d + 2.2} color="#23262b" roughness={0.35} metalness={0.82} />
              <BoxCm x={accessories.towelHolder.x + 4.8} y={accessories.towelHolder.y - 28} z={accessories.towelHolder.z + 4} w={3.6} h={30} d={18} color="#ddd3c4" roughness={0.9} />
            </group>
          </>
        ) : (
          <>
            {/* Mensola/top principale in legno castagno caldo (prof. 46 cm, largh. 68 cm) */}
            <BoxCm
              x={shelfSlimSink.shelf.x}
              y={shelfSlimSink.shelf.y}
              z={shelfSlimSink.shelf.z}
              w={shelfSlimSink.shelf.w}
              h={shelfSlimSink.shelf.thicknessCm}
              d={shelfSlimSink.shelf.d}
              color="#7d4d2d"
              roughness={0.44}
            />
            {/* Ripiano inferiore coordinato leggero + staffe nero opaco */}
            <BoxCm
              x={shelfSlimSink.shelf.x}
              y={46}
              z={shelfSlimSink.shelf.z + 2}
              w={38}
              h={3}
              d={64}
              color="#7d4d2d"
              roughness={0.46}
            />
            {[shelfSlimSink.shelf.z + 8, shelfSlimSink.shelf.z + shelfSlimSink.shelf.d - 10].map((bz, idx) => (
              <BoxCm key={idx} x={shelfSlimSink.shelf.x} y={66} z={bz} w={34} h={11} d={2.2} color="#1b1e23" roughness={0.34} metalness={0.78} />
            ))}
            {/* Sifone cilindrico d'arredo nero opaco sotto la mensola */}
            <mesh position={[cmToM(shelfSlimSink.vessel.cx), cmToM(70), cmToM(shelfSlimSink.vessel.cz)]}>
              <cylinderGeometry args={[0.022, 0.022, 0.14, 16]} />
              <meshStandardMaterial color="#181a1f" roughness={0.28} metalness={0.85} />
            </mesh>
            <mesh position={[cmToM(shelfSlimSink.vessel.cx - 12), cmToM(64), cmToM(shelfSlimSink.vessel.cz)]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.018, 0.018, 0.24, 14]} />
              <meshStandardMaterial color="#181a1f" roughness={0.28} metalness={0.85} />
            </mesh>

            {/* Lavabo da APPOGGIO (bacinella ovale ceramica posata SOPRA la mensola y=83..97 cm) */}
            <group position={[cmToM(shelfSlimSink.vessel.cx), cmToM(shelfSlimSink.vessel.y), cmToM(shelfSlimSink.vessel.cz)]}>
              <mesh scale={[1, 1, shelfSlimSink.vessel.rz / shelfSlimSink.vessel.rx]} position={[0, cmToM(shelfSlimSink.vessel.h / 2), 0]} castShadow>
                <cylinderGeometry args={[cmToM(shelfSlimSink.vessel.rx), cmToM(shelfSlimSink.vessel.rx * 0.78), cmToM(shelfSlimSink.vessel.h), 32]} />
                <meshPhysicalMaterial color="#f8f8f6" roughness={0.14} clearcoat={0.85} clearcoatRoughness={0.08} />
              </mesh>
              {/* Cavità interna bacinella + piletta nero opaco */}
              <mesh scale={[1, 1, (shelfSlimSink.vessel.rz - 2.2) / (shelfSlimSink.vessel.rx - 2.2)]} position={[0, cmToM(shelfSlimSink.vessel.h - 0.1), 0]}>
                <cylinderGeometry args={[cmToM(shelfSlimSink.vessel.rx - 2.2), cmToM(shelfSlimSink.vessel.rx - 3.6), cmToM(1.4), 28]} />
                <meshStandardMaterial color="#e0e5e9" roughness={0.16} />
              </mesh>
              <mesh position={[0, cmToM(shelfSlimSink.vessel.h + 0.65), 0]}>
                <cylinderGeometry args={[0.025, 0.025, 0.008, 16]} />
                <meshStandardMaterial color="#191b20" roughness={0.28} metalness={0.86} />
              </mesh>
            </group>

            {/* Miscelatore alto a parete/piano nero opaco */}
            <BoxCm x={282.2} y={83} z={shelfSlimSink.vessel.cz - 1.4} w={3.6} h={22} d={2.8} color="#17191d" roughness={0.28} metalness={0.86} />
            <BoxCm x={284.5} y={103} z={shelfSlimSink.vessel.cz - 1.3} w={17} h={2.2} d={2.6} color="#17191d" roughness={0.28} metalness={0.86} />
            <BoxCm x={283.6} y={96} z={shelfSlimSink.vessel.cz + 1.5} w={2.5} h={6.5} d={1.6} color="#17191d" roughness={0.28} metalness={0.86} />

            {/* Mobiletto SLIM coordinato a SINISTRA guardando il lavabo (lato Sud +Z, prof. 27.1 cm vs mensola 46 cm -> 60 cm liberi da doccia!) */}
            <group>
              <BoxCm
                x={shelfSlimSink.slimCabinet.x}
                y={shelfSlimSink.slimCabinet.y}
                z={shelfSlimSink.slimCabinet.z}
                w={shelfSlimSink.slimCabinet.w}
                h={shelfSlimSink.slimCabinet.h - 3}
                d={shelfSlimSink.slimCabinet.d}
                color="#34373e"
                roughness={0.54}
              />
              {/* Top sottile coordinato castagno a filo y = 83 cm */}
              <BoxCm
                x={shelfSlimSink.slimCabinet.x}
                y={shelfSlimSink.slimCabinet.y + shelfSlimSink.slimCabinet.h - 3}
                z={shelfSlimSink.slimCabinet.z}
                w={shelfSlimSink.slimCabinet.w + 0.6}
                h={3}
                d={shelfSlimSink.slimCabinet.d}
                color="#7d4d2d"
                roughness={0.44}
              />
              {/* 2 frontali ante/cassetti con gole nero opaco */}
              <BoxCm x={shelfSlimSink.slimCabinet.x + shelfSlimSink.slimCabinet.w - 0.5} y={40} z={shelfSlimSink.slimCabinet.z + 2} w={1.2} h={18} d={shelfSlimSink.slimCabinet.d - 4} color="#3d414a" roughness={0.5} />
              <BoxCm x={shelfSlimSink.slimCabinet.x + shelfSlimSink.slimCabinet.w + 0.4} y={56.5} z={shelfSlimSink.slimCabinet.z + 12} w={1.2} h={1.5} d={18} color="#16181c" roughness={0.28} metalness={0.82} />
              <BoxCm x={shelfSlimSink.slimCabinet.x + shelfSlimSink.slimCabinet.w - 0.5} y={60} z={shelfSlimSink.slimCabinet.z + 2} w={1.2} h={18} d={shelfSlimSink.slimCabinet.d - 4} color="#3d414a" roughness={0.5} />
              <BoxCm x={shelfSlimSink.slimCabinet.x + shelfSlimSink.slimCabinet.w + 0.4} y={76.5} z={shelfSlimSink.slimCabinet.z + 12} w={1.2} h={1.5} d={18} color="#16181c" roughness={0.28} metalness={0.82} />
            </group>

            {/* PORTA-ASCIUGAMANI riposizionato automaticamente sul lato DESTRO (Nord) sotto il bordo della mensola */}
            <group>
              <BoxCm x={shelfSlimSink.rightTowelBar.x} y={shelfSlimSink.rightTowelBar.y} z={shelfSlimSink.rightTowelBar.z + 1.5} w={2} h={2} d={3.2} color="#17191d" roughness={0.3} metalness={0.84} />
              <BoxCm x={shelfSlimSink.rightTowelBar.x + shelfSlimSink.rightTowelBar.w - 2} y={shelfSlimSink.rightTowelBar.y} z={shelfSlimSink.rightTowelBar.z + 1.5} w={2} h={2} d={3.2} color="#17191d" roughness={0.3} metalness={0.84} />
              <BoxCm x={shelfSlimSink.rightTowelBar.x} y={shelfSlimSink.rightTowelBar.y} z={shelfSlimSink.rightTowelBar.z} w={shelfSlimSink.rightTowelBar.w} h={1.8} d={1.8} color="#17191d" roughness={0.3} metalness={0.84} />
              {/* Asciugamano viso/mani piegato sulla barra destra */}
              <BoxCm x={shelfSlimSink.rightTowelBar.x + 6} y={shelfSlimSink.rightTowelBar.y - 26} z={shelfSlimSink.rightTowelBar.z - 0.6} w={20} h={26} d={3} color="#ddd3c4" roughness={0.92} />
            </group>
          </>
        )}

        {/* Specchio bagno RETROILLUMINATO LED caldo 3000K (attivo e valorizzato in modalità Notte!) */}
        <group>
          {/* Cornice LED posteriore emissiva */}
          <mesh position={[cmToM(281.4), cmToM(146), cmToM(mirrorCenterZ)]}>
            <boxGeometry args={[cmToM(0.9), cmToM(74), cmToM(mirrorW + 2)]} />
            <meshStandardMaterial
              color={isEvening ? '#ffd89e' : '#e4ddd2'}
              emissive="#ffaa4c"
              emissiveIntensity={isEvening ? 2.8 : 0.35}
              roughness={0.32}
            />
          </mesh>
          {/* Vetro specchio */}
          <mesh position={[cmToM(282.4), cmToM(146), cmToM(mirrorCenterZ)]}>
            <boxGeometry args={[cmToM(1.0), cmToM(71), cmToM(mirrorW - 1)]} />
            <meshPhysicalMaterial
              color="#dae6ee"
              roughness={0.04}
              metalness={0.94}
              reflectivity={0.95}
              clearcoat={1}
              clearcoatRoughness={0.05}
            />
          </mesh>
          {/* Wall-wash caldo sulla parete piastrellata dietro lo specchio */}
          <mesh
            position={[cmToM(281.15), cmToM(146), cmToM(mirrorCenterZ)]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <planeGeometry args={[cmToM(mirrorW + 42), cmToM(110)]} />
            <meshBasicMaterial
              map={glowTex}
              color="#ffba6b"
              transparent
              opacity={isEvening ? 0.58 : 0.08}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      </EditableFurnitureGroup>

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
