import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BEDROOM_FURNITURE,
  OPENINGS,
  WARDROBE_DEFAULTS,
  cmToM,
  getBaseFurnitureRect,
  getTransformedItemRect,
  getWardrobeRect,
  isFurnitureLocked,
  type ApartmentAnalysis,
  type EditableFurnitureId,
  type FurnitureOverrides,
} from '../../data/floorplan';
import { createFabricBumpTexture } from '../../utils/pbrMaterials';
import { BoxCm } from './BoxCm';
import { EditableFurnitureGroup } from './EditableFurnitureGroup';

interface BedroomFurnitureProps {
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  analysis: ApartmentAnalysis;
  editMode: boolean;
  selectedId: EditableFurnitureId | null;
  overrides: FurnitureOverrides;
  onSelectItem: (id: EditableFurnitureId) => void;
  onDragStart: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
}

const MANGA_COLORS = [
  '#d96b52',
  '#f0ece4',
  '#355c85',
  '#deb155',
  '#417860',
  '#34373c',
  '#d5cec2',
  '#b44f4c',
  '#5d7e9e',
  '#c48a4f',
];

/**
 * Camera 312 × 372 cm (TV e comò ESCLUSI):
 * - Armadio 2 ante scorrevoli a specchio 245 cm (default) di lato al letto (testabile fino a 305 / 275 cm)
 * - Lettino/divano attaccato alla rientranza della parete scrivania PC (z=34..224)
 * - Specchio da parete a figura intera (48 × 178 cm) sul lato opposto del divano rispetto alla scrivania (selezionabile!)
 * - Scrivania PC (156 × 60 cm): 2 monitor 27" SOSPESI su braccio doppio articolato a morsetto (nessuna base sul piano)
 *   + canalina/tray portacavi e multipresa ordinati SOTTO il piano.
 */
export function BedroomFurniture({
  wardrobeWidthCm,
  wardrobeDepthCm,
  analysis,
  editMode,
  selectedId,
  overrides,
  onSelectItem,
  onDragStart,
  onDragMove,
  onDragEnd,
}: BedroomFurnitureProps) {
  const { radiator, pcNiche, pcChair, mangaBookcase, bed, floatingShelves, daybed, wallMirror } =
    BEDROOM_FURNITURE;

  const fabricBump = useMemo(() => createFabricBumpTexture(), []);
  useEffect(() => () => fabricBump.dispose(), [fabricBump]);

  const wardrobeBase = getWardrobeRect(wardrobeWidthCm, wardrobeDepthCm);
  const wardrobeLive = getTransformedItemRect('wardrobe', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const bedLive = getTransformedItemRect('bed', wardrobeWidthCm, wardrobeDepthCm, overrides);

  const pcBase = getBaseFurnitureRect('pcDesk', wardrobeWidthCm, wardrobeDepthCm);
  const pcChairBase = getBaseFurnitureRect('pcChair', wardrobeWidthCm, wardrobeDepthCm);
  const bookcaseBase = getBaseFurnitureRect('bookcase', wardrobeWidthCm, wardrobeDepthCm);
  const daybedBase = getBaseFurnitureRect('daybed', wardrobeWidthCm, wardrobeDepthCm);
  const wallMirrorBase = getBaseFurnitureRect('wallMirror', wardrobeWidthCm, wardrobeDepthCm);
  const bedBase = getBaseFurnitureRect('bed', wardrobeWidthCm, wardrobeDepthCm);

  const wardrobeH = WARDROBE_DEFAULTS.heightCm;
  const doorLen = wardrobeWidthCm / 2 + 2;
  const wardrobeIsOnSouthWall = Math.abs(overrides.wardrobe?.rotDeg ?? 0) < 30;
  const wardrobeParked = analysis.parkedOutsideIds.includes('wardrobe');

  const chairCx = pcChair.x + pcChair.w / 2;
  const chairCz = pcChair.z + pcChair.d / 2;

  const alertColor =
    analysis.wardrobeSeverity === 'collision'
      ? '#c0352b'
      : analysis.wardrobeSeverity === 'warning'
        ? '#d98218'
        : '#1d7a52';

  const showAlertHighlight = analysis.wardrobeSeverity !== 'ok' && !wardrobeParked;
  const haloMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (haloMatRef.current && showAlertHighlight) {
      haloMatRef.current.opacity = 0.2 + 0.14 * Math.sin(clock.getElapsedTime() * 3.2);
    }
  });

  const wardrobeEdges = useMemo(() => {
    const g = new THREE.BoxGeometry(cmToM(wardrobeBase.w + 2), cmToM(wardrobeH + 2), cmToM(wardrobeBase.d + 2));
    const e = new THREE.EdgesGeometry(g);
    g.dispose();
    return e;
  }, [wardrobeBase.w, wardrobeBase.d, wardrobeH]);

  useEffect(() => () => wardrobeEdges.dispose(), [wardrobeEdges]);

  const bedGapLine = useMemo(() => {
    const x = cmToM(Math.min(bedLive.x + bedLive.w / 2, wardrobeLive.x + wardrobeLive.w / 2));
    const z1 = cmToM(bedLive.z + bedLive.d);
    const z2 = cmToM(wardrobeLive.z);
    const y = cmToM(3.0);
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, y, z1),
      new THREE.Vector3(x, y, z2),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: analysis.gaps.wardrobeToBedCm < 60 ? '#d98218' : '#1d7a52',
      transparent: true,
      opacity: 0.85,
    });
    return new THREE.Line(geom, mat);
  }, [bedLive.x, bedLive.w, bedLive.z, bedLive.d, wardrobeLive.x, wardrobeLive.w, wardrobeLive.z, analysis.gaps.wardrobeToBedCm]);

  const doorGapLine = useMemo(() => {
    const doorSwingEndX = cmToM(458 + OPENINGS.cameraPorta.width);
    const wardrobeStartX = cmToM(wardrobeLive.x);
    const z = cmToM(338);
    const y = cmToM(3.2);
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(doorSwingEndX, y, z),
      new THREE.Vector3(wardrobeStartX, y, z),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color:
        analysis.gaps.wardrobeToDoorSwingCm < -10
          ? '#c0352b'
          : analysis.gaps.wardrobeToDoorSwingCm < 2
            ? '#d98218'
            : '#1d7a52',
      transparent: true,
      opacity: 0.9,
    });
    return new THREE.Line(geom, mat);
  }, [wardrobeLive.x, analysis.gaps.wardrobeToDoorSwingCm]);

  useEffect(() => {
    return () => {
      bedGapLine.geometry.dispose();
      (bedGapLine.material as THREE.Material).dispose();
    };
  }, [bedGapLine]);

  useEffect(() => {
    return () => {
      doorGapLine.geometry.dispose();
      (doorGapLine.material as THREE.Material).dispose();
    };
  }, [doorGapLine]);

  return (
    <group>
      {/* Termosifone incassato nella nicchia sottofinestra 122 cm */}
      <group>
        {Array.from({ length: 17 }).map((_, i) => (
          <BoxCm key={i} x={radiator.x + 2 + i * 6.1} y={radiator.bottomCm} z={radiator.z} w={3.2} h={radiator.h} d={radiator.d} color="#f5f5f3" roughness={0.32} metalness={0.22} />
        ))}
        <BoxCm x={radiator.x} y={radiator.bottomCm + 4} z={radiator.z + 2} w={radiator.w} h={4} d={6} color="#e5e5e2" />
        <BoxCm x={radiator.x} y={radiator.bottomCm + radiator.h - 8} z={radiator.z + 2} w={radiator.w} h={4} d={6} color="#e5e5e2" />
      </group>

      {/* NICCHIA PC (156 × 60 cm): 2 MONITOR 27" SOSPESI SU BRACCIO DOPPIO + CANALINA CAVI SOTTO PIANO */}
      <EditableFurnitureGroup
        id="pcDesk"
        baseRect={pcBase}
        heightCm={120}
        transform={overrides.pcDesk}
        editMode={editMode}
        isSelected={selectedId === 'pcDesk'}
        locked={isFurnitureLocked('pcDesk', overrides)}
        severity={analysis.itemSeverities.pcDesk}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {/* Piano scrivania in rovere naturale libero da basi monitor */}
        <BoxCm x={pcNiche.x} y={pcNiche.deskHeightCm - 3.5} z={pcNiche.z} w={pcNiche.w} h={3.5} d={pcNiche.d} color="#b2895b" roughness={0.44} />
        {/* Gambe in acciaio nero opaco */}
        <BoxCm x={pcNiche.x + 4} y={0} z={pcNiche.z + 4} w={pcNiche.w - 8} h={pcNiche.deskHeightCm - 3.5} d={3.5} color="#23262b" roughness={0.38} metalness={0.68} />
        <BoxCm x={pcNiche.x + 4} y={0} z={pcNiche.z + pcNiche.d - 7.5} w={pcNiche.w - 8} h={pcNiche.deskHeightCm - 3.5} d={3.5} color="#23262b" roughness={0.38} metalness={0.68} />

        {/* Case PC lato Nord */}
        <BoxCm x={pcNiche.x + 10} y={pcNiche.deskHeightCm} z={pcNiche.z + 4} w={42} h={42} d={21} color="#1e2126" roughness={0.3} metalness={0.55} />
        <BoxCm x={pcNiche.x + 14} y={pcNiche.deskHeightCm + 6} z={pcNiche.z + 24.5} w={34} h={30} d={0.8} color="#3a4c5e" roughness={0.1} opacity={0.6} transparent />

        {/* Desk mat + tastiera/mouse su piano completamente libero */}
        <BoxCm x={pcNiche.x + 22} y={pcNiche.deskHeightCm} z={pcNiche.z + 42} w={32} h={0.4} d={72} color="#282b30" roughness={0.88} castShadow={false} />
        <BoxCm x={pcNiche.x + 31} y={pcNiche.deskHeightCm + 0.4} z={pcNiche.z + 52} w={13} h={1.8} d={36} color="#191b1f" roughness={0.42} />
        <BoxCm x={pcNiche.x + 33} y={pcNiche.deskHeightCm + 0.4} z={pcNiche.z + 96} w={11} h={2.5} d={6.5} color="#191b1f" roughness={0.38} />

        {/* BRACCIO DOPPIO ARTICOLATO A MORSETTO POSTERIORE (ZERO PIEDISTALLI SUL PIANO) */}
        <group>
          {/* Morsetto C-clamp agganciato al bordo Ovest del piano */}
          <BoxCm x={pcNiche.x - 1} y={pcNiche.deskHeightCm - 8} z={pcNiche.z + 73} w={7} h={12} d={7} color="#202328" roughness={0.32} metalness={0.78} />
          {/* Palo verticale centrale */}
          <mesh position={[cmToM(pcNiche.x + 2.5), cmToM(pcNiche.deskHeightCm + 21), cmToM(pcNiche.z + 76.5)]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, cmToM(42), 14]} />
            <meshStandardMaterial color="#25282e" roughness={0.28} metalness={0.82} />
          </mesh>
          {/* Snodi e 2 bracci gas-spring articolati */}
          <BoxCm x={pcNiche.x + 2} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 46} w={2.5} h={2.5} d={31} color="#2c3037" roughness={0.3} metalness={0.78} />
          <BoxCm x={pcNiche.x + 4} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 44} w={10} h={2.5} d={2.5} color="#2c3037" roughness={0.3} metalness={0.78} />
          <BoxCm x={pcNiche.x + 2} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 76} w={2.5} h={2.5} d={31} color="#2c3037" roughness={0.3} metalness={0.78} />
          <BoxCm x={pcNiche.x + 4} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 106} w={10} h={2.5} d={2.5} color="#2c3037" roughness={0.3} metalness={0.78} />

          {/* Monitor 27" Sinistro SOSPESO (16 cm sopra il piano) */}
          <group position={[cmToM(pcNiche.x + 15.5), cmToM(pcNiche.deskHeightCm + 34), cmToM(pcNiche.z + 45)]} rotation={[0, -0.14, 0]}>
            <mesh castShadow>
              <boxGeometry args={[cmToM(2.2), cmToM(pcNiche.monitorHeightCm), cmToM(pcNiche.monitorWidthCm)]} />
              <meshStandardMaterial color="#181a1f" roughness={0.34} metalness={0.42} />
            </mesh>
            <mesh position={[cmToM(1.2), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.2), cmToM(pcNiche.monitorHeightCm - 2.6)]} />
              <meshStandardMaterial color="#2a3f57" emissive="#1e3857" emissiveIntensity={0.5} roughness={0.14} />
            </mesh>
          </group>

          {/* Monitor 27" Destro SOSPESO (16 cm sopra il piano) */}
          <group position={[cmToM(pcNiche.x + 15.5), cmToM(pcNiche.deskHeightCm + 34), cmToM(pcNiche.z + 107)]} rotation={[0, 0.14, 0]}>
            <mesh castShadow>
              <boxGeometry args={[cmToM(2.2), cmToM(pcNiche.monitorHeightCm), cmToM(pcNiche.monitorWidthCm)]} />
              <meshStandardMaterial color="#181a1f" roughness={0.34} metalness={0.42} />
            </mesh>
            <mesh position={[cmToM(1.2), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.2), cmToM(pcNiche.monitorHeightCm - 2.6)]} />
              <meshStandardMaterial color="#29434d" emissive="#1d3d4a" emissiveIntensity={0.45} roughness={0.14} />
            </mesh>
          </group>
        </group>

        {/* CANALINA / TRAY PORTACAVI + MULTIPRESA ORDINATI SOTTO IL PIANO */}
        <group>
          {/* Staffe aggancio sotto-piano */}
          <BoxCm x={pcNiche.x + 10} y={pcNiche.deskHeightCm - 10} z={pcNiche.z + 42} w={2} h={7} d={2} color="#23262b" roughness={0.4} metalness={0.7} />
          <BoxCm x={pcNiche.x + 10} y={pcNiche.deskHeightCm - 10} z={pcNiche.z + 114} w={2} h={7} d={2} color="#23262b" roughness={0.4} metalness={0.7} />
          {/* Canalina forata acciaio nero */}
          <BoxCm x={pcNiche.x + 5} y={pcNiche.deskHeightCm - 11.5} z={pcNiche.z + 36} w={13} h={1.8} d={86} color="#1f2226" roughness={0.45} metalness={0.68} />
          <BoxCm x={pcNiche.x + 17} y={pcNiche.deskHeightCm - 11.5} z={pcNiche.z + 36} w={1.4} h={5.5} d={86} color="#23262b" roughness={0.45} metalness={0.68} />
          {/* Multipresa ordinata dentro la canalina + interruttore */}
          <BoxCm x={pcNiche.x + 7.5} y={pcNiche.deskHeightCm - 9.8} z={pcNiche.z + 52} w={7.5} h={4} d={46} color="#2c3037" roughness={0.4} />
          <BoxCm x={pcNiche.x + 9.5} y={pcNiche.deskHeightCm - 5.9} z={pcNiche.z + 55} w={3.5} h={0.9} d={3.5} color="#c2493d" roughness={0.3} />
          {/* Cavi ordinati raccolti verso il case PC */}
          <BoxCm x={pcNiche.x + 6} y={pcNiche.deskHeightCm - 7.5} z={pcNiche.z + 20} w={2.2} h={2.2} d={34} color="#16181c" roughness={0.6} />
          <BoxCm x={pcNiche.x + 3} y={pcNiche.deskHeightCm - 66} z={pcNiche.z + 18} w={1.8} h={60} d={1.8} color="#16181c" roughness={0.6} />
        </group>
      </EditableFurnitureGroup>

      {/* SEDIA PC ERGONOMICA — indipendente */}
      <EditableFurnitureGroup
        id="pcChair"
        baseRect={pcChairBase}
        heightCm={pcChair.h}
        transform={overrides.pcChair}
        editMode={editMode}
        isSelected={selectedId === 'pcChair'}
        locked={isFurnitureLocked('pcChair', overrides)}
        severity={analysis.itemSeverities.pcChair}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <group position={[cmToM(chairCx), 0, cmToM(chairCz)]}>
          <mesh position={[0, cmToM(5), 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.26, 0.04, 5]} />
            <meshStandardMaterial color="#22252a" roughness={0.38} metalness={0.55} />
          </mesh>
          <mesh position={[0, cmToM(25), 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.035, 0.4, 14]} />
            <meshStandardMaterial color="#343840" roughness={0.28} metalness={0.8} />
          </mesh>
          <BoxCm x={-22} y={45} z={-23} w={44} h={6} d={46} color="#34383f" roughness={0.84} bumpMap={fabricBump} bumpScale={0.002} />
          <BoxCm x={16} y={50} z={-22} w={6} h={56} d={44} color="#2c3037" roughness={0.84} bumpMap={fabricBump} bumpScale={0.002} />
          <BoxCm x={-12} y={64} z={-25} w={24} h={3} d={4} color="#202227" roughness={0.48} />
          <BoxCm x={-12} y={64} z={21} w={24} h={3} d={4} color="#202227" roughness={0.48} />
        </group>
      </EditableFurnitureGroup>

      {/* LIBRERIA AD ANGOLO / L PER MANGA */}
      <EditableFurnitureGroup
        id="bookcase"
        baseRect={bookcaseBase}
        heightCm={mangaBookcase.northArm.h}
        transform={overrides.bookcase}
        editMode={editMode}
        isSelected={selectedId === 'bookcase'}
        locked={isFurnitureLocked('bookcase', overrides)}
        severity={analysis.itemSeverities.bookcase}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={mangaBookcase.northArm.x} y={0} z={mangaBookcase.northArm.z} w={mangaBookcase.northArm.w} h={mangaBookcase.northArm.h} d={2} color="#a8845d" />
        <BoxCm x={mangaBookcase.northArm.x} y={0} z={mangaBookcase.northArm.z} w={2} h={mangaBookcase.northArm.h} d={mangaBookcase.northArm.d} color="#9e7a52" />
        <BoxCm x={mangaBookcase.eastArm.x + mangaBookcase.eastArm.w - 2} y={0} z={mangaBookcase.eastArm.z} w={2} h={mangaBookcase.eastArm.h} d={mangaBookcase.eastArm.d} color="#a8845d" />
        <BoxCm x={mangaBookcase.eastArm.x} y={0} z={mangaBookcase.eastArm.z + mangaBookcase.eastArm.d - 2} w={mangaBookcase.eastArm.w} h={mangaBookcase.eastArm.h} d={2} color="#9e7a52" />

        {[8, 42, 76, 110, 144, 178, 212].map((sy, shelfIdx) => (
          <group key={sy}>
            <BoxCm x={mangaBookcase.northArm.x} y={sy} z={mangaBookcase.northArm.z} w={mangaBookcase.northArm.w} h={2.6} d={mangaBookcase.northArm.d} color="#b59066" />
            <BoxCm x={mangaBookcase.eastArm.x} y={sy} z={mangaBookcase.eastArm.z} w={mangaBookcase.eastArm.w} h={2.6} d={mangaBookcase.eastArm.d} color="#b59066" />
            {shelfIdx < 6 &&
              Array.from({ length: 10 }).map((_, b) => (
                <BoxCm
                  key={`mn-${b}`}
                  x={mangaBookcase.northArm.x + 5 + b * 6.0}
                  y={sy + 2.6}
                  z={mangaBookcase.northArm.z + 4}
                  w={4.6}
                  h={18 + ((shelfIdx + b) % 3) * 2.5}
                  d={14}
                  color={MANGA_COLORS[(shelfIdx * 3 + b) % MANGA_COLORS.length]}
                  roughness={0.58}
                  castShadow={false}
                />
              ))}
            {shelfIdx < 6 &&
              Array.from({ length: 12 }).map((_, b) => (
                <BoxCm
                  key={`me-${b}`}
                  x={mangaBookcase.eastArm.x + 5}
                  y={sy + 2.6}
                  z={mangaBookcase.eastArm.z + 4 + b * 7.1}
                  w={14}
                  h={18 + ((shelfIdx + b) % 2) * 3}
                  d={5.2}
                  color={MANGA_COLORS[(shelfIdx * 5 + b + 2) % MANGA_COLORS.length]}
                  roughness={0.58}
                  castShadow={false}
                />
              ))}
          </group>
        ))}
      </EditableFurnitureGroup>

      {/* LETTINO / DIVANO COMPATTO (attaccato alla rientranza della scrivania PC, z=34..224) */}
      <EditableFurnitureGroup
        id="daybed"
        baseRect={daybedBase}
        heightCm={daybed.backHeightCm}
        transform={overrides.daybed}
        editMode={editMode}
        isSelected={selectedId === 'daybed'}
        locked={isFurnitureLocked('daybed', overrides)}
        severity={analysis.itemSeverities.daybed}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {[
          [daybed.x + 6, daybed.z + 6],
          [daybed.x + daybed.w - 10, daybed.z + 6],
          [daybed.x + 6, daybed.z + daybed.d - 10],
          [daybed.x + daybed.w - 10, daybed.z + daybed.d - 10],
        ].map(([lx, lz], i) => (
          <BoxCm key={i} x={lx} y={0} z={lz} w={4} h={10} d={4} color="#7a5837" roughness={0.52} />
        ))}
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={daybed.w} h={daybed.seatHeightCm - 10} d={daybed.d} color="#d6cfc3" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0028} />
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={16} h={daybed.backHeightCm - 10} d={daybed.d} color="#c5bcb0" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0028} />
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={daybed.w} h={46} d={12} color="#c5bcb0" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0028} />
        <BoxCm x={daybed.x} y={10} z={daybed.z + daybed.d - 12} w={daybed.w} h={46} d={12} color="#c5bcb0" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0028} />
        <BoxCm x={daybed.x + 16} y={42} z={daybed.z + 18} w={15} h={24} d={66} color="#e0dad0" roughness={0.92} bumpMap={fabricBump} bumpScale={0.0028} />
        <BoxCm x={daybed.x + 16} y={42} z={daybed.z + 106} w={15} h={24} d={66} color="#e0dad0" roughness={0.92} bumpMap={fabricBump} bumpScale={0.0028} />
        <BoxCm x={daybed.x + 30} y={42} z={daybed.z + 22} w={11} h={20} d={26} color="#b59571" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0025} />
        <BoxCm x={daybed.x + 30} y={42} z={daybed.z + 142} w={11} h={20} d={26} color="#b59571" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0025} />
      </EditableFurnitureGroup>

      {/* SPECCHIO DA PARETE A FIGURA INTERA (lato opposto del divano rispetto alla scrivania PC) */}
      <EditableFurnitureGroup
        id="wallMirror"
        baseRect={wallMirrorBase}
        heightCm={wallMirror.h}
        transform={overrides.wallMirror}
        editMode={editMode}
        isSelected={selectedId === 'wallMirror'}
        locked={isFurnitureLocked('wallMirror', overrides)}
        severity={analysis.itemSeverities.wallMirror}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {/* Cornice sottile nero opaco / rovere leggermente inclinata (3.5°) verso Est */}
        <group
          position={[cmToM(wallMirror.x + 3.2), 0, cmToM(wallMirror.z + wallMirror.d / 2)]}
          rotation={[0, 0, 0.06]}
        >
          {/* Struttura cornice nera */}
          <mesh position={[0, cmToM(wallMirror.h / 2), 0]} castShadow>
            <boxGeometry args={[cmToM(2.6), cmToM(wallMirror.h), cmToM(wallMirror.d)]} />
            <meshStandardMaterial color="#23262b" roughness={0.34} metalness={0.62} />
          </mesh>
          {/* Filetto interno legno caldo */}
          <mesh position={[cmToM(0.8), cmToM(wallMirror.h / 2), 0]}>
            <boxGeometry args={[cmToM(1.2), cmToM(wallMirror.h - 4), cmToM(wallMirror.d - 4)]} />
            <meshStandardMaterial color="#b08b62" roughness={0.46} />
          </mesh>
          {/* Specchio riflettente a figura intera */}
          <mesh position={[cmToM(1.5), cmToM(wallMirror.h / 2), 0]}>
            <boxGeometry args={[cmToM(0.6), cmToM(wallMirror.h - 7), cmToM(wallMirror.d - 7)]} />
            <meshPhysicalMaterial
              color="#dce7ef"
              roughness={0.03}
              metalness={0.96}
              reflectivity={1}
              clearcoat={1}
              clearcoatRoughness={0.04}
            />
          </mesh>
        </group>
      </EditableFurnitureGroup>

      {/* LETTO MATRIMONIALE + 2 MENSOLINE SOSPESE */}
      <EditableFurnitureGroup
        id="bed"
        baseRect={bedBase}
        heightCm={bed.headboardHeightCm}
        transform={overrides.bed}
        editMode={editMode}
        isSelected={selectedId === 'bed'}
        locked={isFurnitureLocked('bed', overrides)}
        severity={analysis.itemSeverities.bed}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={bed.x + bed.w - 10} y={0} z={bed.z} w={10} h={bed.headboardHeightCm} d={bed.d} color="#c3bbb0" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0028} />
        <BoxCm x={bed.x} y={6} z={bed.z} w={bed.w - 8} h={bed.frameHeightCm - 6} d={bed.d} color="#b29f8a" roughness={0.58} />
        <BoxCm x={bed.x + 3} y={bed.frameHeightCm} z={bed.z + 3} w={bed.w - 14} h={bed.mattressHeightCm} d={bed.d - 6} color="#f5f3ee" roughness={0.88} bumpMap={fabricBump} bumpScale={0.002} />
        <BoxCm x={bed.x + 1} y={bed.frameHeightCm + 2} z={bed.z + 1} w={bed.w - 58} h={bed.mattressHeightCm + 1} d={bed.d - 2} color="#e5dfd5" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={bed.x + 0.2} y={bed.frameHeightCm + 1.4} z={bed.z + 0.2} w={42.8} h={bed.mattressHeightCm + 2.8} d={bed.d - 0.4} color="#9c9385" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 14} w={30} h={13} d={62} color="#ffffff" roughness={0.88} bumpMap={fabricBump} bumpScale={0.002} />
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 90} w={30} h={13} d={62} color="#ffffff" roughness={0.88} bumpMap={fabricBump} bumpScale={0.002} />

        {floatingShelves.map((sh, i) => (
          <group key={i}>
            <BoxCm x={sh.x} y={sh.y} z={sh.z} w={sh.w} h={sh.thicknessCm} d={sh.d} color="#b4916a" roughness={0.46} />
            <mesh position={[cmToM(sh.x + 14), cmToM(sh.y + sh.thicknessCm + 6), cmToM(sh.z + 17)]}>
              <cylinderGeometry args={[0.045, 0.055, 0.12, 16]} />
              <meshStandardMaterial color="#f5e7cb" emissive="#f2ca80" emissiveIntensity={0.32} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </EditableFurnitureGroup>

      {/* ARMADIO 2 ANTE SCORREVOLI A SPECCHIO (245 cm base di lato al letto) */}
      <EditableFurnitureGroup
        id="wardrobe"
        baseRect={wardrobeBase}
        heightCm={wardrobeH}
        transform={overrides.wardrobe}
        editMode={editMode}
        isSelected={selectedId === 'wardrobe'}
        locked={isFurnitureLocked('wardrobe', overrides)}
        severity={analysis.wardrobeSeverity}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={wardrobeBase.x} y={0} z={wardrobeBase.z + 5} w={wardrobeBase.w} h={wardrobeH} d={wardrobeBase.d - 5} color="#ebe6dc" roughness={0.48} />
        <BoxCm x={wardrobeBase.x} y={0} z={wardrobeBase.z} w={wardrobeBase.w} h={5} d={5} color="#8f959e" roughness={0.28} metalness={0.78} />
        <BoxCm x={wardrobeBase.x} y={wardrobeH - 5} z={wardrobeBase.z} w={wardrobeBase.w} h={5} d={5} color="#8f959e" roughness={0.28} metalness={0.78} />

        {/* Anta posteriore a specchio PBR */}
        <group>
          <BoxCm x={wardrobeBase.x + wardrobeBase.w - doorLen - 1} y={5} z={wardrobeBase.z + 2.8} w={doorLen} h={wardrobeH - 10} d={2} color="#9fa4ac" roughness={0.3} metalness={0.72} />
          <mesh position={[cmToM(wardrobeBase.x + wardrobeBase.w - doorLen / 2 - 1), cmToM(wardrobeH / 2), cmToM(wardrobeBase.z + 2.3)]}>
            <boxGeometry args={[cmToM(doorLen - 6), cmToM(wardrobeH - 16), cmToM(0.6)]} />
            <meshPhysicalMaterial color="#d4e1e8" roughness={0.03} metalness={0.96} reflectivity={1} clearcoat={1} clearcoatRoughness={0.05} />
          </mesh>
        </group>

        {/* Anta anteriore a specchio PBR */}
        <group>
          <BoxCm x={wardrobeBase.x + 1} y={5} z={wardrobeBase.z + 0.6} w={doorLen} h={wardrobeH - 10} d={1.9} color="#9399a2" roughness={0.3} metalness={0.72} />
          <mesh position={[cmToM(wardrobeBase.x + doorLen / 2 + 1), cmToM(wardrobeH / 2), cmToM(wardrobeBase.z + 0.2)]}>
            <boxGeometry args={[cmToM(doorLen - 6), cmToM(wardrobeH - 16), cmToM(0.6)]} />
            <meshPhysicalMaterial color="#dde8ef" roughness={0.03} metalness={0.97} reflectivity={1} clearcoat={1} clearcoatRoughness={0.04} />
          </mesh>
        </group>

        {showAlertHighlight && !(editMode && selectedId === 'wardrobe') && (
          <group>
            <lineSegments
              geometry={wardrobeEdges}
              position={[
                cmToM(wardrobeBase.x + wardrobeBase.w / 2),
                cmToM(wardrobeH / 2),
                cmToM(wardrobeBase.z + wardrobeBase.d / 2),
              ]}
            >
              <lineBasicMaterial color={alertColor} transparent opacity={0.95} />
            </lineSegments>
            <mesh
              position={[
                cmToM(wardrobeBase.x + wardrobeBase.w / 2),
                cmToM(2.2),
                cmToM(wardrobeBase.z - 12),
              ]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[cmToM(wardrobeBase.w + 4), cmToM(22)]} />
              <meshBasicMaterial
                ref={haloMatRef}
                color={alertColor}
                transparent
                opacity={0.24}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}
      </EditableFurnitureGroup>

      {/* Linee guida pavimento (solo quando armadio è in camera su parete Sud) */}
      {wardrobeIsOnSouthWall && !wardrobeParked && (
        <>
          <primitive object={bedGapLine} />
          <primitive object={doorGapLine} />
        </>
      )}
    </group>
  );
}
