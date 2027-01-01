import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BEDROOM_FURNITURE,
  WARDROBE_DEFAULTS,
  cmToM,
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
 * Camera 312 × 372 cm (TV e comò ESCLUSI come da specifica):
 * - Armadio 2 ante scorrevoli con specchio (larghezza parametrica, default 275 cm)
 * - Nicchia PC 156 × 60 cm con doppio monitor 27" su braccio doppio e sedia
 * - Libreria ad angolo/L per manga (libera dal termosifone sotto la finestra)
 * - Letto matrimoniale con 2 mensoline sospese (niente comodini a terra)
 * - Lettino/divano piccolo compatto con verifica collisione/gioco armadio
 */
export function BedroomFurniture({
  wardrobeWidthCm,
  wardrobeDepthCm,
  analysis,
}: BedroomFurnitureProps) {
  const { radiator, pcNiche, mangaBookcase, bed, floatingShelves, daybed } = BEDROOM_FURNITURE;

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

  // Bordo wireframe sull'armadio quando in warning/collision
  const wardrobeEdges = useMemo(() => {
    const g = new THREE.BoxGeometry(
      cmToM(wardrobeDepthCm + 2),
      cmToM(WARDROBE_DEFAULTS.heightCm + 2),
      cmToM(wardrobeWidthCm + 2)
    );
    const e = new THREE.EdgesGeometry(g);
    g.dispose();
    return e;
  }, [wardrobeDepthCm, wardrobeWidthCm]);

  // Linea guida di misura sul pavimento tra armadio e lettino/divano
  const daybedGapLine = useMemo(() => {
    const startX = cmToM(WARDROBE_DEFAULTS.x + wardrobeDepthCm);
    const endX = cmToM(daybed.x);
    const z = cmToM(53);
    const y = cmToM(3.0);
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(startX, y, z),
      new THREE.Vector3(endX, y, z),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: alertColor,
      transparent: true,
      opacity: 0.9,
    });
    return new THREE.Line(geom, mat);
  }, [wardrobeDepthCm, daybed.x, alertColor]);

  // Linea guida di misura sul pavimento tra armadio e letto matrimoniale
  const bedGapLine = useMemo(() => {
    const startX = cmToM(WARDROBE_DEFAULTS.x + wardrobeDepthCm);
    const endX = cmToM(bed.x);
    const z = cmToM(180);
    const y = cmToM(3.0);
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(startX, y, z),
      new THREE.Vector3(endX, y, z),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: analysis.gaps.wardrobeToBedCm < 60 ? '#d98218' : '#1d7a52',
      transparent: true,
      opacity: 0.85,
    });
    return new THREE.Line(geom, mat);
  }, [wardrobeDepthCm, bed.x, analysis.gaps.wardrobeToBedCm]);

  const wardrobeX = WARDROBE_DEFAULTS.x;
  const wardrobeZ = WARDROBE_DEFAULTS.z;
  const wardrobeH = WARDROBE_DEFAULTS.heightCm;
  const doorLen = wardrobeWidthCm / 2 + 2;

  return (
    <group>
      {/* Termosifone sotto finestra 122 cm */}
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
      {/* ARMADIO 2 ANTE SCORREVOLI CON SPECCHIO (default 275 × 62 × 240)   */}
      {/* ================================================================= */}
      <group>
        {/* Struttura principale armadio */}
        <BoxCm
          x={wardrobeX}
          y={0}
          z={wardrobeZ}
          w={wardrobeDepthCm - 5}
          h={wardrobeH}
          d={wardrobeWidthCm}
          color="#ebe8e2"
          roughness={0.46}
        />
        {/* Binario inferiore e superiore alluminio */}
        <BoxCm x={wardrobeX + wardrobeDepthCm - 5} y={0} z={wardrobeZ} w={5} h={5} d={wardrobeWidthCm} color="#9fa5ae" roughness={0.3} metalness={0.7} />
        <BoxCm x={wardrobeX + wardrobeDepthCm - 5} y={wardrobeH - 5} z={wardrobeZ} w={5} h={5} d={wardrobeWidthCm} color="#9fa5ae" roughness={0.3} metalness={0.7} />

        {/* Anta scorrevole 1 (posteriore, con specchio a tutta altezza) */}
        <group>
          <BoxCm
            x={wardrobeX + wardrobeDepthCm - 4.8}
            y={5}
            z={wardrobeZ + 1}
            w={2}
            h={wardrobeH - 10}
            d={doorLen}
            color="#a3a8b0"
            roughness={0.32}
            metalness={0.65}
          />
          <BoxCm
            x={wardrobeX + wardrobeDepthCm - 2.7}
            y={8}
            z={wardrobeZ + 4}
            w={0.5}
            h={wardrobeH - 16}
            d={doorLen - 6}
            color="#c7d5de"
            roughness={0.07}
            metalness={0.9}
          />
        </group>

        {/* Anta scorrevole 2 (anteriore, sovrapposta con specchio a tutta altezza) */}
        <group>
          <BoxCm
            x={wardrobeX + wardrobeDepthCm - 2.5}
            y={5}
            z={wardrobeZ + wardrobeWidthCm - doorLen - 1}
            w={1.9}
            h={wardrobeH - 10}
            d={doorLen}
            color="#969ca5"
            roughness={0.32}
            metalness={0.65}
          />
          <BoxCm
            x={wardrobeX + wardrobeDepthCm - 0.6}
            y={8}
            z={wardrobeZ + wardrobeWidthCm - doorLen + 2}
            w={0.6}
            h={wardrobeH - 16}
            d={doorLen - 6}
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
                cmToM(wardrobeX + wardrobeDepthCm / 2),
                cmToM(wardrobeH / 2),
                cmToM(wardrobeZ + wardrobeWidthCm / 2),
              ]}
            >
              <lineBasicMaterial color={alertColor} transparent opacity={0.95} />
            </lineSegments>

            {/* Alone sul pavimento lungo le ante scorrevoli */}
            <mesh
              position={[
                cmToM(wardrobeX + wardrobeDepthCm + 11),
                cmToM(2.2),
                cmToM(wardrobeZ + wardrobeWidthCm / 2),
              ]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[cmToM(22), cmToM(wardrobeWidthCm + 4)]} />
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
        <primitive object={daybedGapLine} />
        <primitive object={bedGapLine} />
      </group>

      {/* ================================================================= */}
      {/* NICCHIA PC (156 × 60 cm) — doppio monitor 27" su braccio doppio   */}
      {/* ================================================================= */}
      <group>
        {/* Scrivania 156 × 60 cm */}
        <BoxCm x={pcNiche.x} y={pcNiche.deskHeightCm - 3.5} z={pcNiche.z} w={pcNiche.w} h={3.5} d={pcNiche.d} color="#9e7a52" roughness={0.46} />
        {/* Gambe scrivania */}
        <BoxCm x={pcNiche.x + 3} y={0} z={pcNiche.z + 4} w={4} h={pcNiche.deskHeightCm - 3.5} d={pcNiche.d - 8} color="#282b30" roughness={0.4} metalness={0.55} />
        <BoxCm x={pcNiche.x + pcNiche.w - 7} y={0} z={pcNiche.z + 4} w={4} h={pcNiche.deskHeightCm - 3.5} d={pcNiche.d - 8} color="#282b30" roughness={0.4} metalness={0.55} />

        {/* Case PC tower a destra */}
        <BoxCm x={pcNiche.x + pcNiche.w - 24} y={pcNiche.deskHeightCm} z={pcNiche.z + 10} w={21} h={42} d={42} color="#1e2126" roughness={0.32} metalness={0.45} />
        <BoxCm x={pcNiche.x + pcNiche.w - 24.6} y={pcNiche.deskHeightCm + 6} z={pcNiche.z + 14} w={1} h={30} d={34} color="#3a4c5e" roughness={0.12} opacity={0.6} transparent />

        {/* Tappetino + tastiera + mouse */}
        <BoxCm x={pcNiche.x + 34} y={pcNiche.deskHeightCm} z={pcNiche.z + 12} w={74} h={0.5} d={32} color="#2b2e33" roughness={0.85} castShadow={false} />
        <BoxCm x={pcNiche.x + 44} y={pcNiche.deskHeightCm + 0.5} z={pcNiche.z + 20} w={36} h={1.8} d={13} color="#1a1c20" roughness={0.45} />
        <BoxCm x={pcNiche.x + 89} y={pcNiche.deskHeightCm + 0.5} z={pcNiche.z + 22} w={6.5} h={2.5} d={11} color="#1a1c20" roughness={0.4} />

        {/* BRACCIO DOPPIO (clamp centrale su bordo Sud scrivania) */}
        <group>
          <BoxCm x={pcNiche.x + 61} y={pcNiche.deskHeightCm} z={pcNiche.z + pcNiche.d - 9} w={5} h={32} d={5} color="#24272c" roughness={0.3} metalness={0.7} />
          {/* Braccio sinistro */}
          <BoxCm x={pcNiche.x + 34} y={pcNiche.deskHeightCm + 26} z={pcNiche.z + pcNiche.d - 8} w={28} h={2.8} d={2.8} color="#2c3036" roughness={0.3} metalness={0.7} />
          {/* Braccio destro */}
          <BoxCm x={pcNiche.x + 65} y={pcNiche.deskHeightCm + 26} z={pcNiche.z + pcNiche.d - 8} w={28} h={2.8} d={2.8} color="#2c3036" roughness={0.3} metalness={0.7} />

          {/* Monitor 27" sinistro (leggermente angolato verso sedia) */}
          <group position={[cmToM(pcNiche.x + 33), cmToM(pcNiche.deskHeightCm + 30), cmToM(pcNiche.z + pcNiche.d - 16)]} rotation={[0, 0.16, 0]}>
            <mesh castShadow>
              <boxGeometry args={[cmToM(pcNiche.monitorWidthCm), cmToM(pcNiche.monitorHeightCm), cmToM(2.4)]} />
              <meshStandardMaterial color="#181a1f" roughness={0.35} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0, -cmToM(1.3)]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.5), cmToM(pcNiche.monitorHeightCm - 3)]} />
              <meshStandardMaterial color="#2a3f57" emissive="#1c3552" emissiveIntensity={0.45} roughness={0.18} />
            </mesh>
          </group>

          {/* Monitor 27" destro (leggermente angolato verso sedia) */}
          <group position={[cmToM(pcNiche.x + 94), cmToM(pcNiche.deskHeightCm + 30), cmToM(pcNiche.z + pcNiche.d - 16)]} rotation={[0, -0.16, 0]}>
            <mesh castShadow>
              <boxGeometry args={[cmToM(pcNiche.monitorWidthCm), cmToM(pcNiche.monitorHeightCm), cmToM(2.4)]} />
              <meshStandardMaterial color="#181a1f" roughness={0.35} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0, -cmToM(1.3)]}>
              <planeGeometry args={[cmToM(pcNiche.monitorWidthCm - 2.5), cmToM(pcNiche.monitorHeightCm - 3)]} />
              <meshStandardMaterial color="#2b424c" emissive="#1d3d4a" emissiveIntensity={0.42} roughness={0.18} />
            </mesh>
          </group>
        </group>

        {/* Sedia ergonomica da scrivania */}
        <group position={[cmToM(pcNiche.chairCenterCm[0]), 0, cmToM(pcNiche.chairCenterCm[2])]}>
          {/* Base a razze */}
          <mesh position={[0, cmToM(5), 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.04, 5]} />
            <meshStandardMaterial color="#22252a" roughness={0.4} metalness={0.5} />
          </mesh>
          {/* Pistone */}
          <mesh position={[0, cmToM(25), 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.035, 0.4, 14]} />
            <meshStandardMaterial color="#343840" roughness={0.3} metalness={0.75} />
          </mesh>
          {/* Seduta */}
          <BoxCm x={-23} y={45} z={-22} w={46} h={6} d={44} color="#34383f" roughness={0.78} />
          {/* Schienale rivolto a Nord (sedia guarda la scrivania a Sud) */}
          <BoxCm x={-22} y={50} z={-22} w={44} h={56} d={6} color="#2c3037" roughness={0.8} />
          {/* Braccioli */}
          <BoxCm x={-25} y={64} z={-14} w={4} h={3} d={24} color="#202227" roughness={0.5} />
          <BoxCm x={21} y={64} z={-14} w={4} h={3} d={24} color="#202227" roughness={0.5} />
        </group>
      </group>

      {/* ================================================================= */}
      {/* LIBRERIA AD ANGOLO / L PER MANGA (libera dal termosifone)         */}
      {/* ================================================================= */}
      <group>
        {/* Braccio Nord */}
        <BoxCm
          x={mangaBookcase.northArm.x}
          y={0}
          z={mangaBookcase.northArm.z}
          w={mangaBookcase.northArm.w}
          h={mangaBookcase.northArm.h}
          d={2}
          color="#a8845d"
        />
        <BoxCm x={mangaBookcase.northArm.x} y={0} z={0} w={2} h={mangaBookcase.northArm.h} d={mangaBookcase.northArm.d} color="#9e7a52" />
        {/* Braccio Est */}
        <BoxCm
          x={mangaBookcase.eastArm.x + mangaBookcase.eastArm.w - 2}
          y={0}
          z={mangaBookcase.eastArm.z}
          w={2}
          h={mangaBookcase.eastArm.h}
          d={mangaBookcase.eastArm.d}
          color="#a8845d"
        />
        <BoxCm
          x={mangaBookcase.eastArm.x}
          y={0}
          z={mangaBookcase.eastArm.z + mangaBookcase.eastArm.d - 2}
          w={mangaBookcase.eastArm.w}
          h={mangaBookcase.eastArm.h}
          d={2}
          color="#9e7a52"
        />

        {/* Ripiani + volumi manga colorati */}
        {[8, 42, 76, 110, 144, 178, 207].map((sy, shelfIdx) => (
          <group key={sy}>
            <BoxCm
              x={mangaBookcase.northArm.x}
              y={sy}
              z={mangaBookcase.northArm.z}
              w={mangaBookcase.northArm.w}
              h={2.6}
              d={mangaBookcase.northArm.d}
              color="#b59066"
            />
            <BoxCm
              x={mangaBookcase.eastArm.x}
              y={sy}
              z={mangaBookcase.eastArm.z}
              w={mangaBookcase.eastArm.w}
              h={2.6}
              d={mangaBookcase.eastArm.d}
              color="#b59066"
            />
            {/* Manga sul braccio Nord */}
            {shelfIdx < 6 &&
              Array.from({ length: 10 }).map((_, b) => (
                <BoxCm
                  key={b}
                  x={mangaBookcase.northArm.x + 5 + b * 6.2}
                  y={sy + 2.6}
                  z={4}
                  w={4.8}
                  h={18 + ((shelfIdx + b) % 3) * 2.5}
                  d={14}
                  color={MANGA_COLORS[(shelfIdx * 3 + b) % MANGA_COLORS.length]}
                  roughness={0.55}
                  castShadow={false}
                />
              ))}
            {/* Manga sul braccio Est */}
            {shelfIdx < 6 &&
              Array.from({ length: 4 }).map((_, b) => (
                <BoxCm
                  key={b}
                  x={mangaBookcase.eastArm.x + 4}
                  y={sy + 2.6}
                  z={mangaBookcase.eastArm.z + 3 + b * 6.5}
                  w={14}
                  h={18 + ((shelfIdx + b) % 2) * 3}
                  d={4.8}
                  color={MANGA_COLORS[(shelfIdx * 5 + b + 2) % MANGA_COLORS.length]}
                  roughness={0.55}
                  castShadow={false}
                />
              ))}
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* LETTO MATRIMONIALE + 2 MENSOLINE SOSPESE (niente comodini terra)  */}
      {/* ================================================================= */}
      <group>
        {/* Testiera imbottita su parete Est */}
        <BoxCm x={bed.x + bed.w - 10} y={0} z={bed.z} w={10} h={bed.headboardHeightCm} d={bed.d} color="#6b6e75" roughness={0.88} />
        {/* Giroletto */}
        <BoxCm x={bed.x} y={6} z={bed.z} w={bed.w - 8} h={bed.frameHeightCm - 6} d={bed.d} color="#8f7254" roughness={0.55} />
        {/* Materasso */}
        <BoxCm x={bed.x + 3} y={bed.frameHeightCm} z={bed.z + 3} w={bed.w - 14} h={bed.mattressHeightCm} d={bed.d - 6} color="#f5f3ee" roughness={0.85} />
        {/* Piumino / copriletto */}
        <BoxCm x={bed.x + 1} y={bed.frameHeightCm + 2} z={bed.z + 1} w={bed.w - 58} h={bed.mattressHeightCm + 1} d={bed.d - 2} color="#dce2e6" roughness={0.88} />
        {/* Piega plaid antracite ai piedi del letto */}
        <BoxCm x={bed.x + 1} y={bed.frameHeightCm + 2.5} z={bed.z + 1} w={42} h={bed.mattressHeightCm + 1.5} d={bed.d - 2} color="#4e5f70" roughness={0.9} />
        {/* 2 Cuscini */}
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 14} w={30} h={13} d={62} color="#ffffff" roughness={0.85} />
        <BoxCm x={bed.x + bed.w - 46} y={bed.frameHeightCm + bed.mattressHeightCm} z={bed.z + 90} w={30} h={13} d={62} color="#ffffff" roughness={0.85} />

        {/* 2 Mensoline sospese laterali (nessun comodino a terra!) */}
        {floatingShelves.map((sh, i) => (
          <group key={i}>
            <BoxCm x={sh.x} y={sh.y} z={sh.z} w={sh.w} h={sh.thicknessCm} d={sh.d} color="#a9855c" roughness={0.48} />
            {/* Piccola lampada / oggetto decorativo sulla mensola */}
            <mesh position={[cmToM(sh.x + 11), cmToM(sh.y + sh.thicknessCm + 6), cmToM(sh.z + 15)]}>
              <cylinderGeometry args={[0.045, 0.055, 0.12, 16]} />
              <meshStandardMaterial color="#f5e7cb" emissive="#f2ca80" emissiveIntensity={0.25} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* LETTINO / DIVANO PICCOLO COMPATTO                                 */}
      {/* ================================================================= */}
      <group>
        {/* Piedini in legno */}
        {[
          [daybed.x + 5, daybed.z + 5],
          [daybed.x + daybed.w - 9, daybed.z + 5],
          [daybed.x + 5, daybed.z + daybed.d - 9],
          [daybed.x + daybed.w - 9, daybed.z + daybed.d - 9],
        ].map(([lx, lz], i) => (
          <BoxCm key={i} x={lx} y={0} z={lz} w={4} h={12} d={4} color="#7d5c3b" roughness={0.55} />
        ))}
        {/* Seduta */}
        <BoxCm x={daybed.x} y={12} z={daybed.z} w={daybed.w} h={daybed.seatHeightCm - 12} d={daybed.d} color="#7a8b94" roughness={0.86} />
        {/* Schienale lato Nord */}
        <BoxCm x={daybed.x} y={12} z={daybed.z} w={daybed.w} h={daybed.backHeightCm - 12} d={12} color="#6b7b84" roughness={0.86} />
        {/* Braccioli bassi */}
        <BoxCm x={daybed.x} y={12} z={daybed.z} w={10} h={42} d={daybed.d} color="#6b7b84" roughness={0.86} />
        <BoxCm x={daybed.x + daybed.w - 10} y={12} z={daybed.z} w={10} h={42} d={daybed.d} color="#6b7b84" roughness={0.86} />
        {/* Cuscini decorativi */}
        <BoxCm x={daybed.x + 14} y={42} z={daybed.z + 13} w={26} h={20} d={12} color="#e8e2d7" roughness={0.88} />
        <BoxCm x={daybed.x + 65} y={42} z={daybed.z + 13} w={26} h={20} d={12} color="#d49e72" roughness={0.88} />
      </group>
    </group>
  );
}
