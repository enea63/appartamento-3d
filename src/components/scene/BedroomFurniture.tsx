import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BEDROOM_FURNITURE,
  OPENINGS,
  WARDROBE_DEFAULTS,
  cmToM,
  getWardrobeRect,
  type ApartmentAnalysis,
} from '../../data/floorplan';
import { BoxCm } from './BoxCm';

interface BedroomFurnitureProps {
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  analysis: ApartmentAnalysis;
}

const MANGA_COLORS = [
  '#e06a52',
  '#f2efe9',
  '#2f5b8a',
  '#e6b44c',
  '#3f7a62',
  '#34363c',
  '#d8d2c7',
  '#b84c4c',
  '#5d7e9e',
  '#c88a4b',
];

/**
 * Camera 312 × 372 cm (fedele a 1798827397983.jpg e 107392_3.jpg — TV e comò ESCLUSI):
 * - Nicchia PC (156 × 60 cm) in angolo NW con doppio monitor 27" su braccio doppio e sedia
 * - Termosifone sotto finestra da 122 cm
 * - Libreria ad angolo/L per manga in angolo NE (staccata 18 cm dal termosifone)
 * - Letto matrimoniale con 2 mensoline sospese su parete Est (niente comodini a terra)
 * - Lettino / divano compatto (190 × 85 cm) su parete Ovest (250 cm)
 * - Armadio 2 ante scorrevoli a specchio su parete Sud (275 cm base + slider/test 245 cm)
 */
export function BedroomFurniture({
  wardrobeWidthCm,
  wardrobeDepthCm,
  analysis,
}: BedroomFurnitureProps) {
  const { radiator, pcNiche, mangaBookcase, bed, floatingShelves, daybed } = BEDROOM_FURNITURE;
  const wardrobe = getWardrobeRect(wardrobeWidthCm, wardrobeDepthCm);
  const wardrobeH = WARDROBE_DEFAULTS.heightCm;
  const doorLen = wardrobeWidthCm / 2 + 2;

  const alertColor =
    analysis.wardrobeSeverity === 'collision'
      ? '#c0352b'
      : analysis.wardrobeSeverity === 'warning'
        ? '#d98218'
        : '#1d7a52';

  const showAlertHighlight = analysis.wardrobeSeverity !== 'ok';
  const haloMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (haloMatRef.current && showAlertHighlight) {
      const pulse = 0.22 + 0.14 * Math.sin(clock.getElapsedTime() * 3.4);
      haloMatRef.current.opacity = pulse;
    }
  });

  // Wireframe evidenziazione sull'armadio quando in warning / collision
  const wardrobeEdges = useMemo(() => {
    const g = new THREE.BoxGeometry(
      cmToM(wardrobe.w + 2),
      cmToM(wardrobeH + 2),
      cmToM(wardrobe.d + 2)
    );
    const e = new THREE.EdgesGeometry(g);
    g.dispose();
    return e;
  }, [wardrobe.w, wardrobe.d, wardrobeH]);

  // Linea guida di misura sul pavimento tra ante armadio e lato Sud del letto matrimoniale
  const bedGapLine = useMemo(() => {
    const x = cmToM(720);
    const z1 = cmToM(bed.z + bed.d);
    const z2 = cmToM(wardrobe.z);
    const y = cmToM(3.0);
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, y, z1),
      new THREE.Vector3(x, y, z2),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: analysis.gaps.wardrobeToBedCm < 60 ? '#d98218' : '#1d7a52',
      transparent: true,
      opacity: 0.9,
    });
    return new THREE.Line(geom, mat);
  }, [bed.z, bed.d, wardrobe.z, analysis.gaps.wardrobeToBedCm]);

  // Linea guida di misura tra fianco Ovest armadio e arco porta camera (80 cm)
  const doorGapLine = useMemo(() => {
    const doorSwingEndX = cmToM(458 + OPENINGS.cameraPorta.width);
    const wardrobeStartX = cmToM(wardrobe.x);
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
          : analysis.gaps.wardrobeToDoorSwingCm < 5
            ? '#d98218'
            : '#1d7a52',
      transparent: true,
      opacity: 0.95,
    });
    return new THREE.Line(geom, mat);
  }, [wardrobe.x, analysis.gaps.wardrobeToDoorSwingCm]);

  return (
    <group>
      {/* Termosifone sotto finestra 122 cm (parete Nord Camera) */}
      <group>
        {Array.from({ length: 18 }).map((_, i) => (
          <BoxCm
            key={i}
            x={radiator.x + 2 + i * 6.0}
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
        <BoxCm x={radiator.x} y={radiator.bottomCm + 4} z={radiator.z + 2} w={radiator.w} h={4} d={6} color="#e5e5e2" />
        <BoxCm x={radiator.x} y={radiator.bottomCm + radiator.h - 8} z={radiator.z + 2} w={radiator.w} h={4} d={6} color="#e5e5e2" />
      </group>

      {/* ================================================================= */}
      {/* NICCHIA PC (156 × 60 cm) — doppio monitor 27" su braccio doppio   */}
      {/* ================================================================= */}
      <group>
        {/* Piano scrivania lungo la parete Ovest della nicchia */}
        <BoxCm
          x={pcNiche.x}
          y={pcNiche.deskHeightCm - 3.5}
          z={pcNiche.z}
          w={pcNiche.w}
          h={3.5}
          d={pcNiche.d}
          color="#b2895b"
          roughness={0.46}
        />
        {/* Gambe scrivania */}
        <BoxCm x={pcNiche.x + 4} y={0} z={pcNiche.z + 4} w={pcNiche.w - 8} h={pcNiche.deskHeightCm - 3.5} d={4} color="#282b30" roughness={0.4} metalness={0.55} />
        <BoxCm x={pcNiche.x + 4} y={0} z={pcNiche.z + pcNiche.d - 8} w={pcNiche.w - 8} h={pcNiche.deskHeightCm - 3.5} d={4} color="#282b30" roughness={0.4} metalness={0.55} />

        {/* Case PC tower sul lato Nord */}
        <BoxCm x={pcNiche.x + 10} y={pcNiche.deskHeightCm} z={pcNiche.z + 4} w={42} h={42} d={21} color="#1e2126" roughness={0.32} metalness={0.45} />
        <BoxCm x={pcNiche.x + 14} y={pcNiche.deskHeightCm + 6} z={pcNiche.z + 24.5} w={34} h={30} d={1} color="#3a4c5e" roughness={0.12} opacity={0.6} transparent />

        {/* Tappetino + tastiera + mouse */}
        <BoxCm x={pcNiche.x + 22} y={pcNiche.deskHeightCm} z={pcNiche.z + 40} w={30} h={0.5} d={72} color="#2b2e33" roughness={0.85} castShadow={false} />
        <BoxCm x={pcNiche.x + 31} y={pcNiche.deskHeightCm + 0.5} z={pcNiche.z + 52} w={13} h={1.8} d={36} color="#1a1c20" roughness={0.45} />
        <BoxCm x={pcNiche.x + 33} y={pcNiche.deskHeightCm + 0.5} z={pcNiche.z + 96} w={11} h={2.5} d={6.5} color="#1a1c20" roughness={0.4} />

        {/* BRACCIO DOPPIO (clamp centrale su bordo Ovest scrivania) */}
        <group>
          <BoxCm x={pcNiche.x + 4} y={pcNiche.deskHeightCm} z={pcNiche.z + 73} w={5} h={32} d={5} color="#24272c" roughness={0.3} metalness={0.7} />
          <BoxCm x={pcNiche.x + 6} y={pcNiche.deskHeightCm + 26} z={pcNiche.z + 48} w={2.8} h={2.8} d={28} color="#2c3036" roughness={0.3} metalness={0.7} />
          <BoxCm x={pcNiche.x + 6} y={pcNiche.deskHeightCm + 26} z={pcNiche.z + 76} w={2.8} h={2.8} d={28} color="#2c3036" roughness={0.3} metalness={0.7} />

          {/* Monitor 27" Nord (rivolto a Est +X) */}
          <group
            position={[cmToM(pcNiche.x + 15), cmToM(pcNiche.deskHeightCm + 30), cmToM(pcNiche.z + 46)]}
            rotation={[0, -0.15, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[cmToM(2.4), cmToM(pcNiche.monitorHeightCm), cmToM(pcNiche.monitorWidthCm)]} />
              <meshStandardMaterial color="#181a1f" roughness={0.35} metalness={0.4} />
            </mesh>
            <mesh position={[cmToM(1.3), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.5), cmToM(pcNiche.monitorHeightCm - 3)]} />
              <meshStandardMaterial color="#2a3f57" emissive="#1c3552" emissiveIntensity={0.48} roughness={0.18} />
            </mesh>
          </group>

          {/* Monitor 27" Sud (rivolto a Est +X) */}
          <group
            position={[cmToM(pcNiche.x + 15), cmToM(pcNiche.deskHeightCm + 30), cmToM(pcNiche.z + 107)]}
            rotation={[0, 0.15, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[cmToM(2.4), cmToM(pcNiche.monitorHeightCm), cmToM(pcNiche.monitorWidthCm)]} />
              <meshStandardMaterial color="#181a1f" roughness={0.35} metalness={0.4} />
            </mesh>
            <mesh position={[cmToM(1.3), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.5), cmToM(pcNiche.monitorHeightCm - 3)]} />
              <meshStandardMaterial color="#2b424c" emissive="#1d3d4a" emissiveIntensity={0.44} roughness={0.18} />
            </mesh>
          </group>
        </group>

        {/* Sedia ergonomica rivolta a Ovest verso la scrivania */}
        <group position={[cmToM(pcNiche.chairCenterCm[0]), 0, cmToM(pcNiche.chairCenterCm[2])]}>
          <mesh position={[0, cmToM(5), 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.04, 5]} />
            <meshStandardMaterial color="#22252a" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, cmToM(25), 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.035, 0.4, 14]} />
            <meshStandardMaterial color="#343840" roughness={0.3} metalness={0.75} />
          </mesh>
          <BoxCm x={-22} y={45} z={-23} w={44} h={6} d={46} color="#34383f" roughness={0.78} />
          {/* Schienale sul lato Est */}
          <BoxCm x={16} y={50} z={-22} w={6} h={56} d={44} color="#2c3037" roughness={0.8} />
          {/* Braccioli */}
          <BoxCm x={-12} y={64} z={-25} w={24} h={3} d={4} color="#202227" roughness={0.5} />
          <BoxCm x={-12} y={64} z={21} w={24} h={3} d={4} color="#202227" roughness={0.5} />
        </group>
      </group>

      {/* ================================================================= */}
      {/* LIBRERIA AD ANGOLO / L PER MANGA (staccata 18 cm dal termosifone) */}
      {/* ================================================================= */}
      <group>
        {/* Schienale braccio Nord */}
        <BoxCm x={mangaBookcase.northArm.x} y={0} z={mangaBookcase.northArm.z} w={mangaBookcase.northArm.w} h={mangaBookcase.northArm.h} d={2} color="#a8845d" />
        {/* Fianco Ovest braccio Nord */}
        <BoxCm x={mangaBookcase.northArm.x} y={0} z={mangaBookcase.northArm.z} w={2} h={mangaBookcase.northArm.h} d={mangaBookcase.northArm.d} color="#9e7a52" />
        {/* Schienale braccio Est */}
        <BoxCm x={mangaBookcase.eastArm.x + mangaBookcase.eastArm.w - 2} y={0} z={mangaBookcase.eastArm.z} w={2} h={mangaBookcase.eastArm.h} d={mangaBookcase.eastArm.d} color="#a8845d" />
        {/* Fianco Sud braccio Est */}
        <BoxCm x={mangaBookcase.eastArm.x} y={0} z={mangaBookcase.eastArm.z + mangaBookcase.eastArm.d - 2} w={mangaBookcase.eastArm.w} h={mangaBookcase.eastArm.h} d={2} color="#9e7a52" />

        {[8, 42, 76, 110, 144, 178, 212].map((sy, shelfIdx) => (
          <group key={sy}>
            <BoxCm x={mangaBookcase.northArm.x} y={sy} z={mangaBookcase.northArm.z} w={mangaBookcase.northArm.w} h={2.6} d={mangaBookcase.northArm.d} color="#b59066" />
            <BoxCm x={mangaBookcase.eastArm.x} y={sy} z={mangaBookcase.eastArm.z} w={mangaBookcase.eastArm.w} h={2.6} d={mangaBookcase.eastArm.d} color="#b59066" />
            {/* Volumi manga braccio Nord */}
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
                  roughness={0.55}
                  castShadow={false}
                />
              ))}
            {/* Volumi manga braccio Est */}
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
                  roughness={0.55}
                  castShadow={false}
                />
              ))}
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* LETTINO / DIVANO COMPATTO (190 × 85 cm) su parete Ovest (250 cm)  */}
      {/* ================================================================= */}
      <group>
        {/* Piedini in legno */}
        {[
          [daybed.x + 6, daybed.z + 6],
          [daybed.x + daybed.w - 10, daybed.z + 6],
          [daybed.x + 6, daybed.z + daybed.d - 10],
          [daybed.x + daybed.w - 10, daybed.z + daybed.d - 10],
        ].map(([lx, lz], i) => (
          <BoxCm key={i} x={lx} y={0} z={lz} w={4} h={10} d={4} color="#7d5c3b" roughness={0.55} />
        ))}
        {/* Base e seduta */}
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={daybed.w} h={daybed.seatHeightCm - 10} d={daybed.d} color="#d6cfc4" roughness={0.86} />
        {/* Schienale lungo parete Ovest */}
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={16} h={daybed.backHeightCm - 10} d={daybed.d} color="#c5bdb1" roughness={0.86} />
        {/* Braccioli Nord e Sud */}
        <BoxCm x={daybed.x} y={10} z={daybed.z} w={daybed.w} h={46} d={12} color="#c5bdb1" roughness={0.86} />
        <BoxCm x={daybed.x} y={10} z={daybed.z + daybed.d - 12} w={daybed.w} h={46} d={12} color="#c5bdb1" roughness={0.86} />
        {/* 2 cuscini schienale e 2 cuscini decorativi */}
        <BoxCm x={daybed.x + 16} y={42} z={daybed.z + 18} w={15} h={24} d={66} color="#dfd9cf" roughness={0.88} />
        <BoxCm x={daybed.x + 16} y={42} z={daybed.z + 106} w={15} h={24} d={66} color="#dfd9cf" roughness={0.88} />
        <BoxCm x={daybed.x + 30} y={42} z={daybed.z + 22} w={11} h={20} d={26} color="#b89a78" roughness={0.88} />
        <BoxCm x={daybed.x + 30} y={42} z={daybed.z + 142} w={11} h={20} d={26} color="#b89a78" roughness={0.88} />
      </group>

      {/* ================================================================= */}
      {/* LETTO MATRIMONIALE + 2 MENSOLINE SOSPESE (niente comodini terra)  */}
      {/* ================================================================= */}
      <group>
        {/* Testiera imbottita su parete Est */}
        <BoxCm x={bed.x + bed.w - 10} y={0} z={bed.z} w={10} h={bed.headboardHeightCm} d={bed.d} color="#c4bcb0" roughness={0.88} />
        {/* Giroletto */}
        <BoxCm x={bed.x} y={6} z={bed.z} w={bed.w - 8} h={bed.frameHeightCm - 6} d={bed.d} color="#b29f8a" roughness={0.58} />
        {/* Materasso */}
        <BoxCm x={bed.x + 3} y={bed.frameHeightCm} z={bed.z + 3} w={bed.w - 14} h={bed.mattressHeightCm} d={bed.d - 6} color="#f5f3ee" roughness={0.85} />
        {/* Copriletto */}
        <BoxCm x={bed.x + 1} y={bed.frameHeightCm + 2} z={bed.z + 1} w={bed.w - 58} h={bed.mattressHeightCm + 1} d={bed.d - 2} color="#e5dfd5" roughness={0.88} />
        {/* Plaid antracite/tortora ai piedi del letto */}
        <BoxCm x={bed.x + 1} y={bed.frameHeightCm + 2.5} z={bed.z + 1} w={42} h={bed.mattressHeightCm + 1.5} d={bed.d - 2} color="#9e9588" roughness={0.9} />
        {/* 2 Cuscini */}
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 14} w={30} h={13} d={62} color="#ffffff" roughness={0.85} />
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 90} w={30} h={13} d={62} color="#ffffff" roughness={0.85} />

        {/* 2 Mensoline sospese laterali (nessun comodino a terra!) */}
        {floatingShelves.map((sh, i) => (
          <group key={i}>
            <BoxCm x={sh.x} y={sh.y} z={sh.z} w={sh.w} h={sh.thicknessCm} d={sh.d} color="#b4916a" roughness={0.48} />
            <mesh position={[cmToM(sh.x + 14), cmToM(sh.y + sh.thicknessCm + 6), cmToM(sh.z + 17)]}>
              <cylinderGeometry args={[0.045, 0.055, 0.12, 16]} />
              <meshStandardMaterial color="#f5e7cb" emissive="#f2ca80" emissiveIntensity={0.25} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* ARMADIO 2 ANTE SCORREVOLI A SPECCHIO (parete Sud, 275 cm base)    */}
      {/* Ante scorrevoli sul lato Nord (z = wardrobe.z)                    */}
      {/* ================================================================= */}
      <group>
        {/* Struttura principale armadio */}
        <BoxCm
          x={wardrobe.x}
          y={0}
          z={wardrobe.z + 5}
          w={wardrobe.w}
          h={wardrobeH}
          d={wardrobe.d - 5}
          color="#ebe8e2"
          roughness={0.46}
        />
        {/* Binario inferiore e superiore alluminio lato Nord */}
        <BoxCm x={wardrobe.x} y={0} z={wardrobe.z} w={wardrobe.w} h={5} d={5} color="#9fa5ae" roughness={0.3} metalness={0.7} />
        <BoxCm x={wardrobe.x} y={wardrobeH - 5} z={wardrobe.z} w={wardrobe.w} h={5} d={5} color="#9fa5ae" roughness={0.3} metalness={0.7} />

        {/* Anta scorrevole 1 (posteriore, lato Est, con specchio a tutta altezza) */}
        <group>
          <BoxCm
            x={wardrobe.x + wardrobe.w - doorLen - 1}
            y={5}
            z={wardrobe.z + 2.8}
            w={doorLen}
            h={wardrobeH - 10}
            d={2}
            color="#a3a8b0"
            roughness={0.32}
            metalness={0.65}
          />
          <BoxCm
            x={wardrobe.x + wardrobe.w - doorLen + 2}
            y={8}
            z={wardrobe.z + 2.2}
            w={doorLen - 6}
            h={wardrobeH - 16}
            d={0.5}
            color="#c7d5de"
            roughness={0.07}
            metalness={0.9}
          />
        </group>

        {/* Anta scorrevole 2 (anteriore, lato Ovest, sovrapposta con specchio a tutta altezza) */}
        <group>
          <BoxCm
            x={wardrobe.x + 1}
            y={5}
            z={wardrobe.z + 0.6}
            w={doorLen}
            h={wardrobeH - 10}
            d={1.9}
            color="#969ca5"
            roughness={0.32}
            metalness={0.65}
          />
          <BoxCm
            x={wardrobe.x + 4}
            y={8}
            z={wardrobe.z}
            w={doorLen - 6}
            h={wardrobeH - 16}
            d={0.6}
            color="#cedae2"
            roughness={0.06}
            metalness={0.92}
          />
        </group>

        {/* Highlight collisione / tolleranza ridotta */}
        {showAlertHighlight && (
          <group>
            <lineSegments
              geometry={wardrobeEdges}
              position={[
                cmToM(wardrobe.x + wardrobe.w / 2),
                cmToM(wardrobeH / 2),
                cmToM(wardrobe.z + wardrobe.d / 2),
              ]}
            >
              <lineBasicMaterial color={alertColor} transparent opacity={0.95} />
            </lineSegments>

            {/* Alone pulsante davanti alle ante scorrevoli a specchio */}
            <mesh
              position={[
                cmToM(wardrobe.x + wardrobe.w / 2),
                cmToM(2.2),
                cmToM(wardrobe.z - 12),
              ]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[cmToM(wardrobe.w + 4), cmToM(22)]} />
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

        {/* Linee di verifica ingombro sul pavimento */}
        <primitive object={bedGapLine} />
        <primitive object={doorGapLine} />
      </group>
    </group>
  );
}
