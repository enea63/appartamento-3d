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
  type BedsideMode,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type LightingMode,
  type WallMode,
} from '../../data/floorplan';
import {
  MANGA_SERIES_DEFS,
  createBoucleRugTextures,
  createFabricBumpTexture,
  createMangaSeriesBlockTexture,
  createSoftGlowTexture,
  disposeTexturePair,
  type MangaSeriesId,
  type TexturePair,
} from '../../utils/pbrMaterials';
import { BoxCm } from './BoxCm';
import { EditableFurnitureGroup } from './EditableFurnitureGroup';

interface BedroomFurnitureProps {
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  bedsideMode: BedsideMode;
  lightingMode: LightingMode;
  wallMode: WallMode;
  allowLongPress: boolean;
  analysis: ApartmentAnalysis;
  editMode: boolean;
  selectedId: EditableFurnitureId | null;
  overrides: FurnitureOverrides;
  onSelectItem: (id: EditableFurnitureId) => void;
  onDragStart: (id: EditableFurnitureId) => void;
  onLongPressActivate: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
}

const MANGA_SERIES_ORDER: MangaSeriesId[] = [
  'one-piece',
  'berserk',
  'naruto',
  'chainsaw-man',
  'jujutsu-kaisen',
  'black-clover',
  'dragon-ball',
  'attack-on-titan',
];

const NORTH_SHELF_SERIES: MangaSeriesId[] = [
  'one-piece',
  'dragon-ball',
  'naruto',
  'jujutsu-kaisen',
  'chainsaw-man',
  'black-clover',
];

const EAST_SHELF_PAIRS: Array<[MangaSeriesId, MangaSeriesId]> = [
  ['berserk', 'attack-on-titan'],
  ['one-piece', 'naruto'],
  ['chainsaw-man', 'jujutsu-kaisen'],
  ['dragon-ball', 'black-clover'],
  ['attack-on-titan', 'berserk'],
  ['jujutsu-kaisen', 'one-piece'],
];

/**
 * Camera 312 × 372 cm (TV e comò ESCLUSI):
 * - Supporta switch atomico 1-tap Layout A (Armadio Ovest) <-> Layout B (Armadio Sud)
 * - Tappeto moderno bouclé/lino greige-avorio caldo (#d8d0c4/#cfc6b8)
 * - Quadri minimali che seguono dinamicamente la parete libera sopra divano e letto
 * - Specchio figura intera sempre staccato dal muro, ZERO compenetrazioni in entrambi i layout
 * - Scrivania PC (156 × 60 cm): 2 monitor 27" SOSPESI + canalina portacavi
 * - Libreria manga ad L con coste reali di 8 serie riconoscibili
 * - Letto matrimoniale con striscia LED calda dietro testiera + toggle Mensole / Comodini bassi
 */
export function BedroomFurniture({
  wardrobeWidthCm,
  wardrobeDepthCm,
  bedsideMode,
  lightingMode,
  wallMode,
  allowLongPress,
  analysis,
  editMode,
  selectedId,
  overrides,
  onSelectItem,
  onDragStart,
  onLongPressActivate,
  onDragMove,
  onDragEnd,
}: BedroomFurnitureProps) {
  const {
    radiator,
    pcNiche,
    pcChair,
    mangaBookcase,
    bed,
    floatingShelves,
    nightstands,
    daybed,
    wallMirror,
  } = BEDROOM_FURNITURE;

  const isEvening = lightingMode === 'evening';

  const fabricBump = useMemo(() => createFabricBumpTexture(), []);
  const rugTex = useMemo(() => createBoucleRugTextures(), []);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  const mangaTextures = useMemo(() => {
    const record = {} as Record<MangaSeriesId, TexturePair>;
    for (const id of MANGA_SERIES_ORDER) {
      record[id] = createMangaSeriesBlockTexture(id, id === 'berserk' ? 6 : 8);
    }
    return record;
  }, []);

  useEffect(() => {
    return () => {
      fabricBump.dispose();
      disposeTexturePair(rugTex);
      glowTex.dispose();
      for (const id of MANGA_SERIES_ORDER) {
        disposeTexturePair(mangaTextures[id]);
      }
    };
  }, [fabricBump, rugTex, glowTex, mangaTextures]);

  const wardrobeBase = getWardrobeRect(wardrobeWidthCm, wardrobeDepthCm);
  const wardrobeLive = getTransformedItemRect('wardrobe', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const bedLive = getTransformedItemRect('bed', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const daybedLive = getTransformedItemRect('daybed', wardrobeWidthCm, wardrobeDepthCm, overrides);

  const pcBase = getBaseFurnitureRect('pcDesk', wardrobeWidthCm, wardrobeDepthCm);
  const pcChairBase = getBaseFurnitureRect('pcChair', wardrobeWidthCm, wardrobeDepthCm);
  const bookcaseBase = getBaseFurnitureRect('bookcase', wardrobeWidthCm, wardrobeDepthCm);
  const daybedBase = getBaseFurnitureRect('daybed', wardrobeWidthCm, wardrobeDepthCm);
  const wallMirrorBase = getBaseFurnitureRect('wallMirror', wardrobeWidthCm, wardrobeDepthCm);
  const bedBase = getBaseFurnitureRect('bed', wardrobeWidthCm, wardrobeDepthCm);

  const wardrobeH = WARDROBE_DEFAULTS.heightCm;
  const doorLen = wardrobeWidthCm / 2 + 2;
  const wardrobeIsOnSouthWall = Math.abs(overrides.wardrobe?.rotDeg ?? 0) < 30;
  const daybedIsOnSouthWall = Math.abs(overrides.daybed?.rotDeg ?? 0) >= 45 || !wardrobeIsOnSouthWall;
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
    const y = cmToM(3.0);
    const pts = wardrobeIsOnSouthWall
      ? [
          new THREE.Vector3(cmToM(Math.min(bedLive.x + bedLive.w / 2, wardrobeLive.x + wardrobeLive.w / 2)), y, cmToM(bedLive.z + bedLive.d)),
          new THREE.Vector3(cmToM(Math.min(bedLive.x + bedLive.w / 2, wardrobeLive.x + wardrobeLive.w / 2)), y, cmToM(wardrobeLive.z)),
        ]
      : [
          new THREE.Vector3(cmToM(wardrobeLive.x + wardrobeLive.w), y, cmToM(bedLive.z + bedLive.d / 2)),
          new THREE.Vector3(cmToM(bedLive.x), y, cmToM(bedLive.z + bedLive.d / 2)),
        ];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: analysis.gaps.wardrobeToBedCm < 60 ? '#d98218' : '#1d7a52',
      transparent: true,
      opacity: 0.85,
    });
    return new THREE.Line(geom, mat);
  }, [
    wardrobeIsOnSouthWall,
    bedLive.x,
    bedLive.w,
    bedLive.z,
    bedLive.d,
    wardrobeLive.x,
    wardrobeLive.w,
    wardrobeLive.z,
    analysis.gaps.wardrobeToBedCm,
  ]);

  const doorGapLine = useMemo(() => {
    const y = cmToM(3.2);
    const pts = wardrobeIsOnSouthWall
      ? [
          new THREE.Vector3(cmToM(458 + OPENINGS.cameraPorta.width), y, cmToM(338)),
          new THREE.Vector3(cmToM(wardrobeLive.x), y, cmToM(338)),
        ]
      : [
          new THREE.Vector3(cmToM(490), y, cmToM(wardrobeLive.z + wardrobeLive.d)),
          new THREE.Vector3(cmToM(490), y, cmToM(363 - OPENINGS.cameraPorta.width)),
        ];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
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
  }, [wardrobeIsOnSouthWall, wardrobeLive.x, wardrobeLive.z, wardrobeLive.d, analysis.gaps.wardrobeToDoorSwingCm]);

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

  // Posizione adattiva tappeto bouclé greige-avorio
  const rug = wardrobeIsOnSouthWall
    ? { x: 552, z: 56, w: 186, d: 210 }
    : { x: 532, z: 54, w: 192, d: 214 };

  return (
    <group>
      {/* Tappeto moderno bouclé/lino greige-avorio caldo (#d8d0c4 / #cfc6b8) a basso spessore */}
      <mesh
        position={[cmToM(rug.x + rug.w / 2), cmToM(1.88), cmToM(rug.z + rug.d / 2)]}
        receiveShadow
      >
        <boxGeometry args={[cmToM(rug.w), cmToM(0.55), cmToM(rug.d)]} />
        <meshStandardMaterial
          map={rugTex.map}
          bumpMap={rugTex.bumpMap}
          bumpScale={0.0045}
          color="#ffffff"
          roughness={0.92}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Pianta da interno vicino alla finestra Nord (tra finestra 122 cm e libreria manga) */}
      <group position={[cmToM(708), cmToM(1.6), cmToM(-109)]}>
        <mesh position={[0, cmToM(12), 0]} castShadow receiveShadow>
          <cylinderGeometry args={[cmToM(10), cmToM(8), cmToM(24), 16]} />
          <meshStandardMaterial color="#2a2d33" roughness={0.62} />
        </mesh>
        <mesh position={[0, cmToM(23.6), 0]}>
          <cylinderGeometry args={[cmToM(9), cmToM(9), cmToM(1), 14]} />
          <meshStandardMaterial color="#3c2f25" roughness={0.95} />
        </mesh>
        {[
          [0, 34, 0, 0.068, '#3f6a44'],
          [-5, 39, 4, 0.056, '#4d7c51'],
          [5, 42, -3, 0.058, '#355a39'],
          [2, 48, 3, 0.05, '#598a5b'],
        ].map(([fx, fy, fz, rad, col], i) => (
          <mesh key={i} position={[cmToM(fx as number), cmToM(fy as number), cmToM(fz as number)]} castShadow>
            <dodecahedronGeometry args={[rad as number, 0]} />
            <meshStandardMaterial color={col as string} roughness={0.78} />
          </mesh>
        ))}
      </group>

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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {/* Piano scrivania in rovere naturale libero da basi monitor */}
        <BoxCm x={pcNiche.x} y={pcNiche.deskHeightCm - 3.5} z={pcNiche.z} w={pcNiche.w} h={3.5} d={pcNiche.d} color="#9e7448" roughness={0.44} />
        {/* Gambe in acciaio nero opaco */}
        <BoxCm x={pcNiche.x + 4} y={0} z={pcNiche.z + 4} w={pcNiche.w - 8} h={pcNiche.deskHeightCm - 3.5} d={3.5} color="#1b1d21" roughness={0.36} metalness={0.72} />
        <BoxCm x={pcNiche.x + 4} y={0} z={pcNiche.z + pcNiche.d - 7.5} w={pcNiche.w - 8} h={pcNiche.deskHeightCm - 3.5} d={3.5} color="#1b1d21" roughness={0.36} metalness={0.72} />

        {/* Case PC lato Nord */}
        <BoxCm x={pcNiche.x + 10} y={pcNiche.deskHeightCm} z={pcNiche.z + 4} w={42} h={42} d={21} color="#16181c" roughness={0.28} metalness={0.62} />
        <BoxCm x={pcNiche.x + 14} y={pcNiche.deskHeightCm + 6} z={pcNiche.z + 24.5} w={34} h={30} d={0.8} color="#3a4c5e" roughness={0.1} opacity={0.6} transparent />

        {/* Desk mat + tastiera/mouse + barra luce calda su piano */}
        <BoxCm x={pcNiche.x + 22} y={pcNiche.deskHeightCm} z={pcNiche.z + 42} w={32} h={0.4} d={72} color="#1f2227" roughness={0.88} castShadow={false} />
        <BoxCm x={pcNiche.x + 31} y={pcNiche.deskHeightCm + 0.4} z={pcNiche.z + 52} w={13} h={1.8} d={36} color="#14161a" roughness={0.42} />
        <BoxCm x={pcNiche.x + 33} y={pcNiche.deskHeightCm + 0.4} z={pcNiche.z + 96} w={11} h={2.5} d={6.5} color="#14161a" roughness={0.38} />

        {/* BRACCIO DOPPIO ARTICOLATO A MORSETTO POSTERIORE (nero opaco, ZERO piedistalli sul piano) */}
        <group>
          <BoxCm x={pcNiche.x - 1} y={pcNiche.deskHeightCm - 8} z={pcNiche.z + 73} w={7} h={12} d={7} color="#15171b" roughness={0.3} metalness={0.8} />
          <mesh position={[cmToM(pcNiche.x + 2.5), cmToM(pcNiche.deskHeightCm + 21), cmToM(pcNiche.z + 76.5)]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, cmToM(42), 14]} />
            <meshStandardMaterial color="#181a1f" roughness={0.28} metalness={0.84} />
          </mesh>
          <BoxCm x={pcNiche.x + 2} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 46} w={2.5} h={2.5} d={31} color="#1f2227" roughness={0.3} metalness={0.8} />
          <BoxCm x={pcNiche.x + 4} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 44} w={10} h={2.5} d={2.5} color="#1f2227" roughness={0.3} metalness={0.8} />
          <BoxCm x={pcNiche.x + 2} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 76} w={2.5} h={2.5} d={31} color="#1f2227" roughness={0.3} metalness={0.8} />
          <BoxCm x={pcNiche.x + 4} y={pcNiche.deskHeightCm + 30} z={pcNiche.z + 106} w={10} h={2.5} d={2.5} color="#1f2227" roughness={0.3} metalness={0.8} />

          {/* Monitor 27" Sinistro SOSPESO */}
          <group position={[cmToM(pcNiche.x + 15.5), cmToM(pcNiche.deskHeightCm + 34), cmToM(pcNiche.z + 45)]} rotation={[0, -0.14, 0]}>
            <mesh castShadow>
              <boxGeometry args={[cmToM(2.2), cmToM(pcNiche.monitorHeightCm), cmToM(pcNiche.monitorWidthCm)]} />
              <meshStandardMaterial color="#131519" roughness={0.32} metalness={0.48} />
            </mesh>
            <mesh position={[cmToM(1.2), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.2), cmToM(pcNiche.monitorHeightCm - 2.6)]} />
              <meshStandardMaterial color="#2a3f57" emissive="#2c5785" emissiveIntensity={isEvening ? 1.1 : 0.5} roughness={0.14} />
            </mesh>
          </group>

          {/* Monitor 27" Destro SOSPESO */}
          <group position={[cmToM(pcNiche.x + 15.5), cmToM(pcNiche.deskHeightCm + 34), cmToM(pcNiche.z + 107)]} rotation={[0, 0.14, 0]}>
            <mesh castShadow>
              <boxGeometry args={[cmToM(2.2), cmToM(pcNiche.monitorHeightCm), cmToM(pcNiche.monitorWidthCm)]} />
              <meshStandardMaterial color="#131519" roughness={0.32} metalness={0.48} />
            </mesh>
            <mesh position={[cmToM(1.2), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.2), cmToM(pcNiche.monitorHeightCm - 2.6)]} />
              <meshStandardMaterial color="#29434d" emissive="#275c6e" emissiveIntensity={isEvening ? 1.0 : 0.45} roughness={0.14} />
            </mesh>
          </group>
        </group>

        {/* CANALINA / TRAY PORTACAVI + MULTIPRESA ORDINATI SOTTO IL PIANO */}
        <group>
          <BoxCm x={pcNiche.x + 10} y={pcNiche.deskHeightCm - 10} z={pcNiche.z + 42} w={2} h={7} d={2} color="#181a1f" roughness={0.4} metalness={0.7} />
          <BoxCm x={pcNiche.x + 10} y={pcNiche.deskHeightCm - 10} z={pcNiche.z + 114} w={2} h={7} d={2} color="#181a1f" roughness={0.4} metalness={0.7} />
          <BoxCm x={pcNiche.x + 5} y={pcNiche.deskHeightCm - 11.5} z={pcNiche.z + 36} w={13} h={1.8} d={86} color="#16181c" roughness={0.45} metalness={0.68} />
          <BoxCm x={pcNiche.x + 17} y={pcNiche.deskHeightCm - 11.5} z={pcNiche.z + 36} w={1.4} h={5.5} d={86} color="#1a1d22" roughness={0.45} metalness={0.68} />
          <BoxCm x={pcNiche.x + 7.5} y={pcNiche.deskHeightCm - 9.8} z={pcNiche.z + 52} w={7.5} h={4} d={46} color="#262930" roughness={0.4} />
          <BoxCm x={pcNiche.x + 9.5} y={pcNiche.deskHeightCm - 5.9} z={pcNiche.z + 55} w={3.5} h={0.9} d={3.5} color="#c2493d" roughness={0.3} />
          <BoxCm x={pcNiche.x + 6} y={pcNiche.deskHeightCm - 7.5} z={pcNiche.z + 20} w={2.2} h={2.2} d={34} color="#14161a" roughness={0.6} />
          <BoxCm x={pcNiche.x + 3} y={pcNiche.deskHeightCm - 66} z={pcNiche.z + 18} w={1.8} h={60} d={1.8} color="#14161a" roughness={0.6} />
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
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

      {/* LIBRERIA AD ANGOLO / L PER MANGA — 8 serie reali riconoscibili raggruppate */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={mangaBookcase.northArm.x} y={0} z={mangaBookcase.northArm.z} w={mangaBookcase.northArm.w} h={mangaBookcase.northArm.h} d={2} color="#6b4b32" />
        <BoxCm x={mangaBookcase.northArm.x} y={0} z={mangaBookcase.northArm.z} w={2} h={mangaBookcase.northArm.h} d={mangaBookcase.northArm.d} color="#5e412b" />
        <BoxCm x={mangaBookcase.eastArm.x + mangaBookcase.eastArm.w - 2} y={0} z={mangaBookcase.eastArm.z} w={2} h={mangaBookcase.eastArm.h} d={mangaBookcase.eastArm.d} color="#6b4b32" />
        <BoxCm x={mangaBookcase.eastArm.x} y={0} z={mangaBookcase.eastArm.z + mangaBookcase.eastArm.d - 2} w={mangaBookcase.eastArm.w} h={mangaBookcase.eastArm.h} d={2} color="#5e412b" />

        {[8, 42, 76, 110, 144, 178, 212].map((sy, shelfIdx) => {
          const nSeries = shelfIdx < 6 ? NORTH_SHELF_SERIES[shelfIdx % NORTH_SHELF_SERIES.length] : null;
          const ePair = shelfIdx < 6 ? EAST_SHELF_PAIRS[shelfIdx % EAST_SHELF_PAIRS.length] : null;
          return (
            <group key={sy}>
              <BoxCm x={mangaBookcase.northArm.x} y={sy} z={mangaBookcase.northArm.z} w={mangaBookcase.northArm.w} h={2.6} d={mangaBookcase.northArm.d} color="#78563a" />
              <BoxCm x={mangaBookcase.eastArm.x} y={sy} z={mangaBookcase.eastArm.z} w={mangaBookcase.eastArm.w} h={2.6} d={mangaBookcase.eastArm.d} color="#78563a" />

              {nSeries && (() => {
                const def = MANGA_SERIES_DEFS[nSeries];
                const tex = mangaTextures[nSeries];
                const blockW = 52;
                const blockH = def.heightCm;
                const blockD = 15;
                const bx = mangaBookcase.northArm.x + 4;
                const bz = mangaBookcase.northArm.z + 4;
                return (
                  <group>
                    <BoxCm x={bx} y={sy + 2.6} z={bz} w={blockW} h={blockH} d={blockD} color={def.spines[0]} roughness={0.62} castShadow={false} />
                    {/* Coste frontali rivolte a Sud (+Z) */}
                    <mesh position={[cmToM(bx + blockW / 2), cmToM(sy + 2.6 + blockH / 2), cmToM(bz + blockD + 0.12)]}>
                      <planeGeometry args={[cmToM(blockW), cmToM(blockH)]} />
                      <meshStandardMaterial map={tex.map} bumpMap={tex.bumpMap} bumpScale={0.005} roughness={0.56} />
                    </mesh>
                  </group>
                );
              })()}

              {ePair && ePair.map((seriesId, idx) => {
                const def = MANGA_SERIES_DEFS[seriesId];
                const tex = mangaTextures[seriesId];
                const blockD = 42;
                const blockH = def.heightCm;
                const blockW = 15;
                const bx = mangaBookcase.eastArm.x + 6;
                const bz = mangaBookcase.eastArm.z + 4 + idx * 44;
                return (
                  <group key={`${sy}-${seriesId}-${idx}`}>
                    <BoxCm x={bx} y={sy + 2.6} z={bz} w={blockW} h={blockH} d={blockD} color={def.spines[0]} roughness={0.62} castShadow={false} />
                    {/* Coste frontali rivolte a Ovest (-X) */}
                    <mesh
                      position={[cmToM(bx - 0.12), cmToM(sy + 2.6 + blockH / 2), cmToM(bz + blockD / 2)]}
                      rotation={[0, -Math.PI / 2, 0]}
                    >
                      <planeGeometry args={[cmToM(blockD), cmToM(blockH)]} />
                      <meshStandardMaterial map={tex.map} bumpMap={tex.bumpMap} bumpScale={0.005} roughness={0.56} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          );
        })}
      </EditableFurnitureGroup>

      {/* LETTINO / DIVANO COMPATTO ANTRACITE/NERO con cuscini e plaid a contrasto */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {[
          [daybed.x + 6, daybed.z + 6],
          [daybed.x + daybed.w - 10, daybed.z + 6],
          [daybed.x + 6, daybed.z + daybed.d - 10],
          [daybed.x + daybed.w - 10, daybed.z + daybed.d - 10],
        ].map(([lx, lz], i) => (
          <BoxCm key={i} x={lx} y={0} z={lz} w={4} h={10} d={4} color="#121417" roughness={0.35} metalness={0.68} />
        ))}
        {/* Seduta, schienale e braccioli grigio scuro / antracite profondo */}
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={daybed.w} h={daybed.seatHeightCm - 10} d={daybed.d} color="#22252b" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={16} h={daybed.backHeightCm - 10} d={daybed.d} color="#1a1c21" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={daybed.w} h={46} d={12} color="#1a1c21" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={daybed.x} y={10} z={daybed.z + daybed.d - 12} w={daybed.w} h={46} d={12} color="#1a1c21" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        {/* Cuscinoni schienale antracite */}
        <BoxCm x={daybed.x + 16} y={42} z={daybed.z + 18} w={15} h={24} d={66} color="#2c3037" roughness={0.94} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={daybed.x + 16} y={42} z={daybed.z + 106} w={15} h={24} d={66} color="#2c3037" roughness={0.94} bumpMap={fabricBump} bumpScale={0.003} />
        {/* Cuscini d'accento: senape, terracotta e blu petrolio */}
        <BoxCm x={daybed.x + 31} y={42} z={daybed.z + 20} w={11} h={21} d={26} color="#d69e3a" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0025} />
        <BoxCm x={daybed.x + 31} y={42} z={daybed.z + 82} w={11} h={19} d={26} color="#23596d" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0025} />
        <BoxCm x={daybed.x + 31} y={42} z={daybed.z + 142} w={11} h={21} d={26} color="#c45a3d" roughness={0.9} bumpMap={fabricBump} bumpScale={0.0025} />
        {/* Plaid terracotta ripiegato (offset anti z-fighting) */}
        <BoxCm x={daybed.x + 30} y={daybed.seatHeightCm + 0.3} z={daybed.z + 132} w={daybed.w - 29.4} h={1.8} d={34} color="#b85237" roughness={0.93} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={daybed.x + daybed.w - 0.2} y={24} z={daybed.z + 132} w={1.4} h={daybed.seatHeightCm - 21.9} d={34} color="#b85237" roughness={0.93} bumpMap={fabricBump} bumpScale={0.003} />
      </EditableFurnitureGroup>

      {/* SPECCHIO DA PARETE A FIGURA INTERA — pivot traslato dentro stanza così NON penetra il muro Ovest */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {/* pivot X = 458.5 + 12.3 = 470.8 cm; spessore 3.0 cm; tilt +3.5° => spigolo alto post. a 458.45 cm > 458.0 cm */}
        <group
          position={[cmToM(wallMirror.x + 12.3), cmToM(1.75), cmToM(wallMirror.z + wallMirror.d / 2)]}
          rotation={[0, 0, wallMirror.tiltRad]}
        >
          {/* Struttura cornice nero opaco */}
          <mesh position={[0, cmToM(wallMirror.h / 2), 0]} castShadow>
            <boxGeometry args={[cmToM(3.0), cmToM(wallMirror.h), cmToM(wallMirror.d)]} />
            <meshStandardMaterial color="#15171b" roughness={0.32} metalness={0.68} />
          </mesh>
          {/* Filetto interno rovere caldo */}
          <mesh position={[cmToM(0.95), cmToM(wallMirror.h / 2), 0]}>
            <boxGeometry args={[cmToM(1.2), cmToM(wallMirror.h - 4), cmToM(wallMirror.d - 4)]} />
            <meshStandardMaterial color="#9e7448" roughness={0.46} />
          </mesh>
          {/* Superficie specchio ad alta riflessione */}
          <mesh position={[cmToM(1.65), cmToM(wallMirror.h / 2), 0]}>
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
          {/* Piedini/paracolpi gommati posteriori */}
          {[-16, 16].map((bz, i) => (
            <mesh key={i} position={[cmToM(-1.6), cmToM(wallMirror.h - 14), cmToM(bz)]}>
              <boxGeometry args={[cmToM(0.8), cmToM(2.6), cmToM(2.6)]} />
              <meshStandardMaterial color="#2b2e34" roughness={0.85} />
            </mesh>
          ))}
        </group>
      </EditableFurnitureGroup>

      {/* LETTO MATRIMONIALE + LED CALDO DIETRO TESTIERA + TOGGLE MENSOLE / COMODINI */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {/* Testiera imbottita antracite + giroletto noce scuro */}
        <BoxCm x={bed.x + bed.w - 10} y={0} z={bed.z} w={10} h={bed.headboardHeightCm} d={bed.d} color="#2f333a" roughness={0.9} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={bed.x} y={6} z={bed.z} w={bed.w - 8} h={bed.frameHeightCm - 6} d={bed.d} color="#4a382b" roughness={0.52} />
        {/* Materasso + piumino avorio + plaid petrolio offset anti z-fighting */}
        <BoxCm x={bed.x + 3} y={bed.frameHeightCm} z={bed.z + 3} w={bed.w - 14} h={bed.mattressHeightCm} d={bed.d - 6} color="#f5f3ee" roughness={0.88} bumpMap={fabricBump} bumpScale={0.002} />
        <BoxCm x={bed.x + 1} y={bed.frameHeightCm + 2} z={bed.z + 1} w={bed.w - 58} h={bed.mattressHeightCm + 1} d={bed.d - 2} color="#e8e1d5" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={bed.x + 0.2} y={bed.frameHeightCm + 1.4} z={bed.z + 0.2} w={42.8} h={bed.mattressHeightCm + 2.8} d={bed.d - 0.4} color="#23596d" roughness={0.92} bumpMap={fabricBump} bumpScale={0.003} />
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 14} w={30} h={13} d={62} color="#f7f5f0" roughness={0.88} bumpMap={fabricBump} bumpScale={0.002} />
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 90} w={30} h={13} d={62} color="#f7f5f0" roughness={0.88} bumpMap={fabricBump} bumpScale={0.002} />

        {/* STRISCIA LED CALDA (3000K) DIETRO LA TESTIERA rivolta alla parete crema Est */}
        <group>
          <mesh position={[cmToM(bed.x + bed.w - 0.4), cmToM(bed.headboardHeightCm - 1.5), cmToM(bed.z + bed.d / 2)]}>
            <boxGeometry args={[cmToM(0.8), cmToM(1.4), cmToM(bed.d - 4)]} />
            <meshStandardMaterial
              color="#ffd699"
              emissive="#ff9933"
              emissiveIntensity={isEvening ? 3.2 : 1.0}
              roughness={0.3}
            />
          </mesh>
          {/* Glow morbido indiretto sulla parete crema dietro testiera */}
          <mesh
            position={[cmToM(bed.x + bed.w - 0.9), cmToM(bed.headboardHeightCm + 14), cmToM(bed.z + bed.d / 2)]}
            rotation={[0, -Math.PI / 2, 0]}
          >
            <planeGeometry args={[cmToM(bed.d + 36), cmToM(64)]} />
            <meshBasicMaterial
              map={glowTex}
              color="#ffae5a"
              transparent
              opacity={isEvening ? 0.62 : 0.16}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>

        {/* Toggle rapido: 2 Mensoline sospese vs 2 Comodini bassi legno scuro / nero */}
        {bedsideMode === 'shelves'
          ? floatingShelves.map((sh, i) => (
              <group key={i}>
                <BoxCm x={sh.x} y={sh.y} z={sh.z} w={sh.w} h={sh.thicknessCm} d={sh.d} color="#6b4b32" roughness={0.48} />
                <mesh position={[cmToM(sh.x + 14), cmToM(sh.y + sh.thicknessCm + 6), cmToM(sh.z + 17)]}>
                  <cylinderGeometry args={[0.045, 0.055, 0.12, 16]} />
                  <meshStandardMaterial
                    color="#f5e7cb"
                    emissive="#ffbe6b"
                    emissiveIntensity={isEvening ? 1.85 : 0.35}
                    roughness={0.38}
                  />
                </mesh>
              </group>
            ))
          : nightstands.map((ns, i) => (
              <group key={i}>
                {/* Corpo comodino basso in noce scuro / nero */}
                <BoxCm x={ns.x} y={4} z={ns.z} w={ns.w} h={ns.h - 4} d={ns.d} color="#2c241e" roughness={0.48} />
                {/* Piedini sottili nero opaco */}
                {[
                  [ns.x + 3, ns.z + 3],
                  [ns.x + ns.w - 6, ns.z + 3],
                  [ns.x + 3, ns.z + ns.d - 6],
                  [ns.x + ns.w - 6, ns.z + ns.d - 6],
                ].map(([lx, lz], k) => (
                  <BoxCm key={k} x={lx} y={0} z={lz} w={3} h={4} d={3} color="#14161a" roughness={0.35} metalness={0.68} />
                ))}
                {/* 2 frontali cassetti + maniglie nero opaco */}
                <BoxCm x={ns.x - 0.6} y={7} z={ns.z + 2} w={1.2} h={16} d={ns.d - 4} color="#3a2f26" roughness={0.46} />
                <BoxCm x={ns.x - 1.5} y={14} z={ns.z + 13} w={1.2} h={1.5} d={14} color="#15171b" roughness={0.3} metalness={0.78} />
                <BoxCm x={ns.x - 0.6} y={26} z={ns.z + 2} w={1.2} h={17} d={ns.d - 4} color="#3a2f26" roughness={0.46} />
                <BoxCm x={ns.x - 1.5} y={33} z={ns.z + 13} w={1.2} h={1.5} d={14} color="#15171b" roughness={0.3} metalness={0.78} />
                {/* Lampada da comodino calda */}
                <mesh position={[cmToM(ns.x + 21), cmToM(ns.h + 7), cmToM(ns.z + 20)]}>
                  <cylinderGeometry args={[0.055, 0.068, 0.14, 16]} />
                  <meshStandardMaterial
                    color="#f5e7cb"
                    emissive="#ffbe6b"
                    emissiveIntensity={isEvening ? 2.0 : 0.35}
                    roughness={0.38}
                  />
                </mesh>
              </group>
            ))}
      </EditableFurnitureGroup>

      {/* ARMADIO 2 ANTE SCORREVOLI A SPECCHIO con profili e binari nero opaco */}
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
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={wardrobeBase.x} y={0} z={wardrobeBase.z + 5} w={wardrobeBase.w} h={wardrobeH} d={wardrobeBase.d - 5} color="#ebe6dc" roughness={0.48} />
        <BoxCm x={wardrobeBase.x} y={0} z={wardrobeBase.z} w={wardrobeBase.w} h={5} d={5} color="#1b1e23" roughness={0.3} metalness={0.76} />
        <BoxCm x={wardrobeBase.x} y={wardrobeH - 5} z={wardrobeBase.z} w={wardrobeBase.w} h={5} d={5} color="#1b1e23" roughness={0.3} metalness={0.76} />

        {/* Anta posteriore a specchio PBR */}
        <group>
          <BoxCm x={wardrobeBase.x + wardrobeBase.w - doorLen - 1} y={5} z={wardrobeBase.z + 2.8} w={doorLen} h={wardrobeH - 10} d={2} color="#1d2026" roughness={0.3} metalness={0.72} />
          <mesh position={[cmToM(wardrobeBase.x + wardrobeBase.w - doorLen / 2 - 1), cmToM(wardrobeH / 2), cmToM(wardrobeBase.z + 2.3)]}>
            <boxGeometry args={[cmToM(doorLen - 6), cmToM(wardrobeH - 16), cmToM(0.6)]} />
            <meshPhysicalMaterial color="#d4e1e8" roughness={0.03} metalness={0.96} reflectivity={1} clearcoat={1} clearcoatRoughness={0.05} />
          </mesh>
        </group>

        {/* Anta anteriore a specchio PBR */}
        <group>
          <BoxCm x={wardrobeBase.x + 1} y={5} z={wardrobeBase.z + 0.6} w={doorLen} h={wardrobeH - 10} d={1.9} color="#1b1e23" roughness={0.3} metalness={0.72} />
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

      {/* Quadri minimali dinamici (seguono lo switch Camera Layout A <-> Layout B senza mai finire dietro armadio o dentro muri) */}
      {wallMode !== 'hidden' && (
        <group>
          {(() => {
            const artY = wallMode === 'full' ? 116 : 84;
            const artH = wallMode === 'full' ? 48 : 34;
            const artW = 38;
            if (daybedIsOnSouthWall) {
              // Parete Sud interna (z = 370.2), rivolti a Nord (-Z), ricentrati sopra daybedLive
              const xCenter = daybedLive.x + daybedLive.w / 2;
              const x1 = Math.max(544, Math.min(698, Math.round(xCenter - 48)));
              const x2 = x1 + 58;
              return [
                { x: x1, accent: '#c45a3d', shape: '#22252b' },
                { x: x2, accent: '#23596d', shape: '#d69e3a' },
              ].map((art, i) => (
                <group key={`south-art-${i}`}>
                  <BoxCm x={art.x} y={artY} z={370.0} w={artW} h={artH} d={1.8} color="#17191d" roughness={0.34} metalness={0.45} castShadow={false} />
                  <BoxCm x={art.x + 2.5} y={artY + 2.5} z={369.5} w={artW - 5} h={artH - 5} d={0.6} color="#f2ece0" roughness={0.92} castShadow={false} />
                  <BoxCm x={art.x + 7} y={artY + 7} z={369.2} w={artW * 0.42} h={artH - 16} d={0.4} color={art.accent} roughness={0.86} castShadow={false} />
                  <BoxCm x={art.x + 18} y={artY + 12} z={369.1} w={artW * 0.34} h={artH * 0.36} d={0.4} color={art.shape} roughness={0.84} castShadow={false} />
                </group>
              ));
            }
            // Parete Ovest interna (x = 458.4), rivolti a Est (+X), ricentrati sopra daybedLive
            const zCenter = daybedLive.z + daybedLive.d / 2;
            const z1 = Math.max(40, Math.min(196, Math.round(zCenter - 48)));
            const z2 = z1 + 58;
            return [
              { z: z1, accent: '#c45a3d', shape: '#22252b' },
              { z: z2, accent: '#23596d', shape: '#d69e3a' },
            ].map((art, i) => (
              <group key={`west-art-${i}`}>
                <BoxCm x={458.4} y={artY} z={art.z} w={1.8} h={artH} d={artW} color="#17191d" roughness={0.34} metalness={0.45} castShadow={false} />
                <BoxCm x={460.0} y={artY + 2.5} z={art.z + 2.5} w={0.6} h={artH - 5} d={artW - 5} color="#f2ece0" roughness={0.92} castShadow={false} />
                <BoxCm x={460.4} y={artY + 7} z={art.z + 7} w={0.4} h={artH - 16} d={artW * 0.42} color={art.accent} roughness={0.86} castShadow={false} />
                <BoxCm x={460.5} y={artY + 12} z={art.z + 18} w={0.4} h={artH * 0.36} d={artW * 0.34} color={art.shape} roughness={0.84} castShadow={false} />
              </group>
            ));
          })()}

          {/* Quadro orizzontale minimale sopra la testiera del letto (solo pareti intere / Walk) */}
          {wallMode === 'full' && (() => {
            const zBedArt = Math.max(42, Math.min(242, Math.round(bedLive.z + bedLive.d / 2 - 44)));
            return (
              <group>
                <BoxCm x={821.1} y={126} z={zBedArt} w={1.8} h={52} d={88} color="#17191d" roughness={0.34} metalness={0.45} castShadow={false} />
                <BoxCm x={820.6} y={129} z={zBedArt + 3} w={0.6} h={46} d={82} color="#efe8da" roughness={0.92} castShadow={false} />
                <BoxCm x={820.2} y={136} z={zBedArt + 13} w={0.4} h={30} d={32} color="#c45a3d" roughness={0.88} castShadow={false} />
                <BoxCm x={820.2} y={142} z={zBedArt + 48} w={0.4} h={20} d={26} color="#26292f" roughness={0.84} castShadow={false} />
              </group>
            );
          })()}
        </group>
      )}

      {/* Linee guida pavimento (sia Layout B Armadio Sud sia Layout A Armadio Ovest) */}
      {!wardrobeParked && (
        <>
          <primitive object={bedGapLine} />
          <primitive object={doorGapLine} />
        </>
      )}
    </group>
  );
}
