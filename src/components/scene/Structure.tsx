import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  EXTERIOR_FEATURES,
  LOAD_BEARING_PILLAR,
  OPENINGS,
  ROOMS,
  STRUCTURE,
  WINDOW_WALLS,
  cmToM,
  type CheckSeverity,
  type RoomId,
  type WallMode,
} from '../../data/floorplan';
import {
  createAwningStripeTexture,
  createBathroomListelliTextures,
  createParquetTextures,
  createPlasterBumpTexture,
  createStoneTileTextures,
  disposeTexturePair,
  type TexturePair,
} from '../../utils/pbrMaterials';
import { BoxCm } from './BoxCm';

interface StructureProps {
  wallMode: WallMode;
  activeRoom: RoomId;
  doorSwingSeverity: CheckSeverity;
  awningOpen: boolean;
  disableRoomClick?: boolean;
  onSelectRoom: (room: RoomId) => void;
}

/** Disegna un arco porta sul pavimento senza z-fighting */
function DoorSwingArc({
  hingeX,
  hingeZ,
  radiusCm,
  startAngle,
  endAngle,
  color = '#6e6a61',
  opacity = 0.09,
}: {
  hingeX: number;
  hingeZ: number;
  radiusCm: number;
  startAngle: number;
  endAngle: number;
  color?: string;
  opacity?: number;
}) {
  const geometry = useMemo(() => {
    const r = cmToM(radiusCm);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / steps;
      shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const geom = new THREE.ShapeGeometry(shape);
    geom.rotateX(Math.PI / 2);
    return geom;
  }, [radiusCm, startAngle, endAngle]);

  const arcPoints = useMemo(() => {
    const r = cmToM(radiusCm);
    const pts: THREE.Vector3[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / steps;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.005, Math.sin(a) * r));
    }
    pts.push(new THREE.Vector3(0, 0.005, 0));
    pts.push(pts[0].clone());
    return pts;
  }, [radiusCm, startAngle, endAngle]);

  const lineObj = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(arcPoints);
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.65 });
    return new THREE.Line(g, m);
  }, [arcPoints, color]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => {
    return () => {
      lineObj.geometry.dispose();
      (lineObj.material as THREE.Material).dispose();
    };
  }, [lineObj]);

  return (
    <group position={[cmToM(hingeX), cmToM(2.0), cmToM(hingeZ)]}>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
      <primitive object={lineObj} />
    </group>
  );
}

/** Finestra o portafinestra a doppio battente con mazzette interne chiuse da 11 cm */
function WindowUnit({
  x,
  z,
  width,
  sill,
  height,
  wallThickness,
  revealDepth,
  wallH,
  frameColor = '#e6e4df',
}: {
  x: number;
  z: number;
  width: number;
  sill: number;
  height: number;
  wallThickness: number;
  revealDepth: number;
  wallH: number;
  frameColor?: string;
}) {
  const effectiveBottom = Math.min(sill, wallH);
  const visibleHeight = Math.max(0, Math.min(sill + height, wallH) - effectiveBottom);
  if (visibleHeight <= 2) return null;

  const frameDepth = STRUCTURE.windowFrameCm;
  const frameZ = z + wallThickness - revealDepth - frameDepth;
  const sashW = (width - 8) / 2;

  return (
    <group>
      {/* Davanzale o soglia */}
      {sill > 0 && sill <= wallH && (
        <BoxCm
          x={x - 2}
          y={sill - 3}
          z={z - 2}
          w={width + 4}
          h={3.5}
          d={wallThickness + 4}
          color="#dedbd3"
          roughness={0.46}
        />
      )}
      {sill === 0 && (
        <BoxCm
          x={x - 1}
          y={0.2}
          z={z}
          w={width + 2}
          h={1.8}
          d={wallThickness}
          color="#d5d0c5"
          roughness={0.55}
        />
      )}
      {/* Mazzette laterali chiuse (battuta esterna/interna) */}
      <BoxCm x={x} y={effectiveBottom} z={frameZ - 2} w={2.5} h={visibleHeight} d={revealDepth + 2} color="#dcd7cd" roughness={0.85} />
      <BoxCm x={x + width - 2.5} y={effectiveBottom} z={frameZ - 2} w={2.5} h={visibleHeight} d={revealDepth + 2} color="#dcd7cd" roughness={0.85} />
      {/* Telaio perimetrale fisso */}
      <BoxCm x={x} y={effectiveBottom} z={frameZ} w={4} h={visibleHeight} d={frameDepth} color={frameColor} roughness={0.32} metalness={0.32} />
      <BoxCm x={x + width - 4} y={effectiveBottom} z={frameZ} w={4} h={visibleHeight} d={frameDepth} color={frameColor} roughness={0.32} metalness={0.32} />
      <BoxCm x={x} y={effectiveBottom} z={frameZ} w={width} h={4} d={frameDepth} color={frameColor} roughness={0.32} metalness={0.32} />
      {sill + height <= wallH && (
        <BoxCm x={x} y={sill + height - 4} z={frameZ} w={width} h={4} d={frameDepth} color={frameColor} roughness={0.32} metalness={0.32} />
      )}
      {/* Montante centrale a doppio battente */}
      <BoxCm x={x + width / 2 - 2} y={effectiveBottom} z={frameZ + 0.5} w={4} h={visibleHeight} d={frameDepth - 1} color={frameColor} roughness={0.32} metalness={0.32} />
      {/* Profili interni ante */}
      <BoxCm x={x + 4} y={effectiveBottom + 4} z={frameZ + 2} w={sashW - 2} h={2.2} d={4} color="#f1efea" roughness={0.35} metalness={0.28} />
      <BoxCm x={x + width / 2 + 2} y={effectiveBottom + 4} z={frameZ + 2} w={sashW - 2} h={2.2} d={4} color="#f1efea" roughness={0.35} metalness={0.28} />
      {/* Vetri doppia camera con riflessi naturali */}
      <mesh position={[cmToM(x + 4 + (sashW - 2) / 2), cmToM(effectiveBottom + 4 + Math.max(1, visibleHeight - 8) / 2), cmToM(frameZ + frameDepth / 2)]}>
        <boxGeometry args={[cmToM(sashW - 2), cmToM(Math.max(1, visibleHeight - 8)), cmToM(1.6)]} />
        <meshPhysicalMaterial
          color="#a9cad8"
          roughness={0.05}
          metalness={0.12}
          reflectivity={0.9}
          transparent
          opacity={0.32}
        />
      </mesh>
      <mesh position={[cmToM(x + width / 2 + 2 + (sashW - 2) / 2), cmToM(effectiveBottom + 4 + Math.max(1, visibleHeight - 8) / 2), cmToM(frameZ + frameDepth / 2)]}>
        <boxGeometry args={[cmToM(sashW - 2), cmToM(Math.max(1, visibleHeight - 8)), cmToM(1.6)]} />
        <meshPhysicalMaterial
          color="#a9cad8"
          roughness={0.05}
          metalness={0.12}
          reflectivity={0.9}
          transparent
          opacity={0.32}
        />
      </mesh>
    </group>
  );
}

/**
 * Rivestimento bagno a 3 fasce orizzontali fedeli alla foto 106629.jpg (zero UV stretch):
 * - Bassa (1.6 .. 98 cm): grandi lastre effetto pietra beige/tortora satinato
 * - Centrale (98 .. 140 cm): fascia a listelli/muretto sfalsati (sabbia, grigio-beige, tortora, avorio) + profili metallo spazzolato
 * - Alta (140 .. 270 cm): grandi lastre effetto pietra beige/tortora satinato
 */
function BathWallCladding({
  x,
  z,
  w,
  d,
  wallH,
  slabTex,
  listelliTex,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  wallH: number;
  slabTex: TexturePair;
  listelliTex: TexturePair;
}) {
  const yStart = 1.6;
  const lowTop = Math.min(wallH, 98);
  const bandBot = 98;
  const bandTop = Math.min(wallH, 140);
  const highBot = 140;
  const highTop = wallH;

  return (
    <group>
      {lowTop > yStart && (
        <BoxCm
          x={x}
          y={yStart}
          z={z}
          w={w}
          h={lowTop - yStart}
          d={d}
          color="#efe7dc"
          roughness={0.44}
          metalness={0.04}
          map={slabTex.map}
          bumpMap={slabTex.bumpMap}
          bumpScale={0.004}
          castShadow={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      )}
      {wallH > bandBot && (
        <>
          <BoxCm
            x={x}
            y={bandBot}
            z={z}
            w={w}
            h={1.2}
            d={d}
            color="#a9a296"
            roughness={0.28}
            metalness={0.78}
            castShadow={false}
          />
          {bandTop > bandBot + 1.2 && (
            <BoxCm
              x={x}
              y={bandBot + 1.2}
              z={z}
              w={w}
              h={Math.max(0.5, bandTop - bandBot - (wallH >= 140 ? 2.4 : 1.2))}
              d={d}
              color="#f3ece2"
              roughness={0.62}
              metalness={0.03}
              map={listelliTex.map}
              bumpMap={listelliTex.bumpMap}
              bumpScale={0.011}
              castShadow={false}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          )}
          {wallH >= 140 && (
            <BoxCm
              x={x}
              y={138.8}
              z={z}
              w={w}
              h={1.2}
              d={d}
              color="#a9a296"
              roughness={0.28}
              metalness={0.78}
              castShadow={false}
            />
          )}
        </>
      )}
      {highTop > highBot && (
        <BoxCm
          x={x}
          y={highBot}
          z={z}
          w={w}
          h={highTop - highBot}
          d={d}
          color="#efe7dc"
          roughness={0.44}
          metalness={0.04}
          map={slabTex.map}
          bumpMap={slabTex.bumpMap}
          bumpScale={0.004}
          castShadow={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      )}
    </group>
  );
}

export function Structure({
  wallMode,
  activeRoom,
  doorSwingSeverity,
  awningOpen,
  disableRoomClick = false,
  onSelectRoom,
}: StructureProps) {
  const oakTex = useMemo(() => createParquetTextures('#7d4d2d'), []);
  const kitchenOakTex = useMemo(() => createParquetTextures('#825130'), []);
  const bathFloorTex = useMemo(
    () => createStoneTileTextures(['#c7bbaa', '#bfb2a0', '#cfc4b4'], '#9d9283', 3, 3, 2, 2.8, 33),
    []
  );
  const balconyFloorTex = useMemo(
    () => createStoneTileTextures(['#c79579', '#bc896d', '#ce9c80'], '#8f654e', 4, 4, 3.2, 1.4, 55),
    []
  );
  const bathWallSlabTex = useMemo(
    () => createStoneTileTextures(['#cfc1ad', '#c5b7a2', '#d7cab7'], '#a99d8e', 3, 2, 1.2, 1, 106),
    []
  );
  const bathListelliTex = useMemo(() => createBathroomListelliTextures(), []);
  const plasterBump = useMemo(() => createPlasterBumpTexture(), []);
  const awningTex = useMemo(() => createAwningStripeTexture(), []);

  useEffect(() => {
    return () => {
      disposeTexturePair(oakTex);
      disposeTexturePair(kitchenOakTex);
      disposeTexturePair(bathFloorTex);
      disposeTexturePair(balconyFloorTex);
      disposeTexturePair(bathWallSlabTex);
      disposeTexturePair(bathListelliTex);
      plasterBump.dispose();
      awningTex.dispose();
    };
  }, [
    oakTex,
    kitchenOakTex,
    bathFloorTex,
    balconyFloorTex,
    bathWallSlabTex,
    bathListelliTex,
    plasterBump,
    awningTex,
  ]);

  const wallH =
    wallMode === 'full'
      ? STRUCTURE.wallHeightCm
      : wallMode === 'cutaway'
        ? STRUCTURE.cutawayWallHeightCm
        : 6;

  // Colori finiture pareti:
  const coreWallColor = '#ede3d2';      // Crema/beige caldo opaco (Camera, Disimpegno, struttura)
  const kitchenWallColor = '#f8f8f6';   // Bianco pulito opaco (Cucina)
  const exteriorWallColor = '#e6dfd3';  // Intonaco esterno sobrio
  const wallTopColor = '#42454b';       // Sezione architettonica antracite scura
  const baseboardColor = '#d8cdbc';     // Battiscopa coordinato legno/crema

  const extT = STRUCTURE.wallExtCm;
  const winT = STRUCTURE.windowWallCm;
  const revealD = STRUCTURE.windowRevealCm;
  const intT = STRUCTURE.wallIntCm;

  const showOpenings = wallMode !== 'hidden';
  const showFullLintels = wallMode === 'full';
  const showWallCladding = wallMode !== 'hidden';

  const makeFloorHighlight = (id: RoomId, base: string) =>
    activeRoom === id && !disableRoomClick ? '#ffffff' : base;

  const handleRoomClick = (room: RoomId) => (e: { stopPropagation: () => void }) => {
    if (disableRoomClick) return;
    e.stopPropagation();
    onSelectRoom(room);
  };

  const cameraDoorArcColor =
    doorSwingSeverity === 'collision'
      ? '#c0352b'
      : doorSwingSeverity === 'warning'
        ? '#d98218'
        : '#1d7a52';

  const { cucina, bagno, disimpegno, camera, balcone } = ROOMS;
  const { boiler, awning } = EXTERIOR_FEATURES;

  // Calcolo pannelli inclinati del tendone da sole
  const awningDropCm = 36;
  const awningSpanLen = Math.hypot(awning.extendedDepthCm, awningDropCm);
  const awningAngle = Math.atan2(awningDropCm, awning.extendedDepthCm);

  return (
    <group>
      {/* Basamento strutturale continuo */}
      <BoxCm x={-48} y={-STRUCTURE.slabThicknessCm} z={-153} w={566} h={STRUCTURE.slabThicknessCm} d={165} color="#c7c1b5" receiveShadow />
      <BoxCm x={-48} y={-STRUCTURE.slabThicknessCm} z={-winT} w={328} h={STRUCTURE.slabThicknessCm} d={322} color="#c7c1b5" receiveShadow />
      <BoxCm x={-20} y={-STRUCTURE.slabThicknessCm} z={292} w={300} h={STRUCTURE.slabThicknessCm} d={100} color="#c7c1b5" receiveShadow />
      <BoxCm x={270} y={-STRUCTURE.slabThicknessCm} z={-winT} w={250} h={STRUCTURE.slabThicknessCm} d={422} color="#c7c1b5" receiveShadow />
      <BoxCm x={488} y={-STRUCTURE.slabThicknessCm} z={-123 - winT} w={346} h={STRUCTURE.slabThicknessCm} d={153} color="#c7c1b5" receiveShadow />
      <BoxCm x={498} y={-STRUCTURE.slabThicknessCm} z={0} w={345} h={STRUCTURE.slabThicknessCm} d={392} color="#c7c1b5" receiveShadow />

      {/* ================================================================= */}
      {/* BALCONE SUPERIORE: chiuso ai lati da muri reali,                  */}
      {/* ringhiera DRITTA/LINEARE solo sul lato frontale Nord (NO L!)      */}
      {/* ================================================================= */}
      <mesh
        position={[
          cmToM(balcone.x + balcone.w / 2),
          cmToM(-2),
          cmToM(balcone.z + balcone.d / 2),
        ]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[cmToM(balcone.w), cmToM(16), cmToM(balcone.d)]} />
        <meshStandardMaterial
          map={balconyFloorTex.map}
          bumpMap={balconyFloorTex.bumpMap}
          bumpScale={0.004}
          color="#f7ece4"
          roughness={0.78}
        />
      </mesh>
      {/* Cordolo frontale solo Nord */}
      <BoxCm x={balcone.x} y={0} z={balcone.z} w={balcone.w} h={10} d={8} color="#bcb4a8" roughness={0.82} />
      {/* Ringhiera DRITTA / LINEARE sul solo lato frontale Nord (metallo antracite opaco) */}
      <group>
        <BoxCm x={balcone.x} y={99} z={balcone.z + 1} w={balcone.w} h={5} d={5} color="#3b3e42" roughness={0.34} metalness={0.72} />
        <BoxCm x={balcone.x} y={13} z={balcone.z + 2} w={balcone.w} h={3} d={4} color="#3b3e42" roughness={0.36} metalness={0.72} />
        {Array.from({ length: 34 }).map((_, i) => (
          <BoxCm
            key={`rn-${i}`}
            x={balcone.x + 6 + i * 14.95}
            y={13}
            z={balcone.z + 2.8}
            w={2}
            h={86}
            d={2}
            color="#464a50"
            roughness={0.35}
            metalness={0.72}
          />
        ))}
      </group>

      {/* Muro di chiusura laterale Ovest balcone (sp. 30 cm, elimina la ringhiera a L) */}
      <BoxCm
        x={-48}
        z={-153}
        w={30}
        h={wallMode === 'hidden' ? 12 : Math.max(wallH, 130)}
        d={165}
        color={exteriorWallColor}
        roughness={0.91}
        bumpMap={plasterBump}
        bumpScale={0.002}
      />

      {/* CALDAIA MURALE BIANCA sul balcone subito a SINISTRA della portafinestra Cucina */}
      {showOpenings && (
        <group>
          {/* Corpo principale caldaia bianca satinata */}
          <BoxCm
            x={boiler.x}
            y={boiler.bottomCm}
            z={boiler.z}
            w={boiler.w}
            h={boiler.h}
            d={boiler.d}
            color="#f7f7f5"
            roughness={0.28}
            metalness={0.1}
          />
          {/* Pannello frontale comandi + piccolo display LCD */}
          <BoxCm
            x={boiler.x + 3}
            y={boiler.bottomCm + 4}
            z={boiler.z - 0.6}
            w={boiler.w - 6}
            h={14}
            d={1.2}
            color="#e7e9ec"
            roughness={0.3}
          />
          <BoxCm
            x={boiler.x + 14}
            y={boiler.bottomCm + 8}
            z={boiler.z - 1.1}
            w={14}
            h={6}
            d={0.8}
            color="#202832"
            roughness={0.2}
          />
          {/* Tubo fumi coassiale superiore verso muro */}
          <mesh
            position={[cmToM(boiler.x + boiler.w / 2), cmToM(boiler.bottomCm + boiler.h + 8), cmToM(boiler.z + boiler.d / 2)]}
            castShadow
          >
            <cylinderGeometry args={[0.052, 0.052, 0.16, 18]} />
            <meshStandardMaterial color="#eceee9" roughness={0.32} metalness={0.22} />
          </mesh>
          <mesh
            position={[cmToM(boiler.x + boiler.w / 2), cmToM(boiler.bottomCm + boiler.h + 15), cmToM(boiler.z + boiler.d - 2)]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.052, 0.052, 0.24, 18]} />
            <meshStandardMaterial color="#eceee9" roughness={0.32} metalness={0.22} />
          </mesh>
          {/* Copritubi idraulici inferiori ordinati */}
          {[8, 15, 22, 29, 34].map((ox, i) => (
            <mesh
              key={i}
              position={[cmToM(boiler.x + ox), cmToM(boiler.bottomCm - 12), cmToM(boiler.z + boiler.d - 6)]}
            >
              <cylinderGeometry args={[0.012, 0.012, 0.24, 10]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#a87d4e' : '#b8bec5'} roughness={0.3} metalness={0.78} />
            </mesh>
          ))}
        </group>
      )}

      {/* TENDONE DA SOLE ESTERNO (CHIUSO/ARROTOLATO di default, apribile da toggle) */}
      {showOpenings && (
        <group>
          {/* Cassonetto/rullo superiore fisso ancorato ai muri laterali balcone */}
          <BoxCm
            x={awning.x}
            y={awning.y}
            z={awning.z}
            w={awning.w}
            h={awning.cassetteH}
            d={awning.cassetteD}
            color="#d8d3c9"
            roughness={0.4}
            metalness={0.45}
          />
          {/* Telo arrotolato visibile dentro il cassonetto */}
          <mesh
            position={[cmToM(awning.x + awning.w / 2), cmToM(awning.y + awning.cassetteH / 2 - 1), cmToM(awning.z + 2)]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.058, 0.058, cmToM(awning.w - 6), 16]} />
            <meshStandardMaterial map={awningTex} color="#f5efe4" roughness={0.85} />
          </mesh>

          {/* Barra frontale chiusa (quando arrotolato) */}
          {!awningOpen && (
            <BoxCm
              x={awning.x}
              y={awning.y - 4}
              z={awning.z - 2}
              w={awning.w}
              h={5}
              d={5}
              color="#c8c2b7"
              roughness={0.4}
              metalness={0.5}
            />
          )}

          {/* Tendone APERTO (solo se toggle attivo) */}
          {awningOpen && (
            <group>
              <mesh
                position={[
                  cmToM(awning.x + awning.w / 2),
                  cmToM(awning.y + 4 - awningDropCm / 2),
                  cmToM(awning.z - awning.extendedDepthCm / 2),
                ]}
                rotation={[-awningAngle, 0, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[cmToM(awning.w - 4), cmToM(1.4), cmToM(awningSpanLen)]} />
                <meshStandardMaterial map={awningTex} color="#f7f0e4" roughness={0.88} />
              </mesh>
              {/* Barra terminale frontale + mantovana */}
              <BoxCm
                x={awning.x}
                y={awning.y + 2 - awningDropCm}
                z={awning.z - awning.extendedDepthCm - 2}
                w={awning.w}
                h={5}
                d={5}
                color="#c8c2b7"
                roughness={0.38}
                metalness={0.5}
              />
              <BoxCm
                x={awning.x + 2}
                y={awning.y - 16 - awningDropCm}
                z={awning.z - awning.extendedDepthCm - 1}
                w={awning.w - 4}
                h={18}
                d={1}
                color="#e5dac8"
                map={awningTex}
                roughness={0.9}
              />
              {/* 2 bracci estensibili laterali in alluminio */}
              {[awning.x + 36, awning.x + awning.w - 36].map((ax, i) => (
                <mesh
                  key={i}
                  position={[
                    cmToM(ax),
                    cmToM(awning.y + 1 - awningDropCm / 2),
                    cmToM(awning.z - awning.extendedDepthCm / 2),
                  ]}
                  rotation={[-awningAngle, 0, 0]}
                >
                  <boxGeometry args={[cmToM(4), cmToM(4.5), cmToM(awningSpanLen - 6)]} />
                  <meshStandardMaterial color="#8c8a84" roughness={0.35} metalness={0.7} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {/* ================================================================= */}
      {/* PAVIMENTI PBR DELLE STANZE (cliccabili in modalità orbita)        */}
      {/* ================================================================= */}

      {[cucina.northWing, cucina.main, cucina.lowerStretch].map((r, i) => (
        <mesh
          key={`cucina-f-${i}`}
          position={[cmToM(r.x + r.w / 2), cmToM(0.8), cmToM(r.z + r.d / 2)]}
          receiveShadow
          onClick={handleRoomClick('cucina')}
        >
          <boxGeometry args={[cmToM(r.w), cmToM(1.6), cmToM(r.d)]} />
          <meshStandardMaterial
            map={kitchenOakTex.map}
            bumpMap={kitchenOakTex.bumpMap}
            bumpScale={0.0032}
            color={makeFloorHighlight('cucina', '#ffffff')}
            roughness={0.44}
          />
        </mesh>
      ))}
      <mesh position={[cmToM(275), cmToM(0.8), cmToM(322.5)]} receiveShadow>
        <boxGeometry args={[cmToM(10), cmToM(1.6), cmToM(81)]} />
        <meshStandardMaterial map={kitchenOakTex.map} color="#f5f0ea" roughness={0.46} />
      </mesh>

      <mesh
        position={[cmToM(bagno.rect.x + bagno.rect.w / 2), cmToM(0.8), cmToM(bagno.rect.z + bagno.rect.d / 2)]}
        receiveShadow
        onClick={handleRoomClick('bagno')}
      >
        <boxGeometry args={[cmToM(bagno.rect.w), cmToM(1.6), cmToM(bagno.rect.d)]} />
        <meshStandardMaterial
          map={bathFloorTex.map}
          bumpMap={bathFloorTex.bumpMap}
          bumpScale={0.0035}
          color={makeFloorHighlight('bagno', '#f4ede4')}
          roughness={0.56}
        />
      </mesh>

      <mesh
        position={[cmToM(disimpegno.rect.x + disimpegno.rect.w / 2), cmToM(0.8), cmToM(disimpegno.rect.z + disimpegno.rect.d / 2)]}
        receiveShadow
        onClick={handleRoomClick('disimpegno')}
      >
        <boxGeometry args={[cmToM(disimpegno.rect.w), cmToM(1.6), cmToM(disimpegno.rect.d)]} />
        <meshStandardMaterial
          map={oakTex.map}
          bumpMap={oakTex.bumpMap}
          bumpScale={0.0032}
          color={makeFloorHighlight('disimpegno', '#ffffff')}
          roughness={0.44}
        />
      </mesh>

      {[camera.northAlcove, camera.midBand, camera.mainRect].map((r, i) => (
        <mesh
          key={`cam-f-${i}`}
          position={[cmToM(r.x + r.w / 2), cmToM(0.8), cmToM(r.z + r.d / 2)]}
          receiveShadow
          onClick={handleRoomClick('camera')}
        >
          <boxGeometry args={[cmToM(r.w), cmToM(1.6), cmToM(r.d)]} />
          <meshStandardMaterial
            map={oakTex.map}
            bumpMap={oakTex.bumpMap}
            bumpScale={0.0032}
            color={makeFloorHighlight('camera', '#ffffff')}
            roughness={0.42}
          />
        </mesh>
      ))}
      <mesh position={[cmToM(453), cmToM(0.8), cmToM(323)]} receiveShadow>
        <boxGeometry args={[cmToM(10), cmToM(1.6), cmToM(80)]} />
        <meshStandardMaterial map={oakTex.map} color="#f5f0ea" roughness={0.44} />
      </mesh>

      {/* ================================================================= */}
      {/* MURI FINESTRA NORD (sp. 30 cm, spalla sinistra CHIUSA e completa) */}
      {/* ================================================================= */}

      {/* Cucina: spalla sinistra chiusa (-48..72) | portafinestra 75 (72..147) | spalla Est 123 (147..270) */}
      <BoxCm x={-48} z={-winT} w={120} h={wallH} d={winT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={147} z={-winT} w={123} h={wallH} d={winT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={270} z={-winT} w={10} h={wallH} d={winT} color={coreWallColor} roughness={0.92} />

      {/* Bagno: spalla Ovest 50 (280..330) | finestra 75 (330..405) | spalla Est 43 (405..448) */}
      <BoxCm x={280} z={-winT} w={50} h={wallH} d={winT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={330} z={-winT} w={75} h={Math.min(OPENINGS.bagnoFinestra.sill, wallH)} d={21} color={coreWallColor} roughness={0.92} />
      <BoxCm x={330} z={-9} w={3} h={Math.min(98, wallH)} d={9} color={coreWallColor} roughness={0.92} />
      <BoxCm x={402} z={-9} w={3} h={Math.min(98, wallH)} d={9} color={coreWallColor} roughness={0.92} />
      {wallH >= 99 && (
        <BoxCm
          x={WINDOW_WALLS.bagno.innerSill.x}
          y={WINDOW_WALLS.bagno.innerSill.y}
          z={WINDOW_WALLS.bagno.innerSill.z}
          w={WINDOW_WALLS.bagno.innerSill.w}
          h={WINDOW_WALLS.bagno.innerSill.h}
          d={WINDOW_WALLS.bagno.innerSill.d}
          color="#dfd8cd"
          roughness={0.44}
        />
      )}
      <BoxCm x={405} z={-winT} w={43} h={wallH} d={winT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      {/* Setto murario pieno tra Bagno e nicchia PC Camera (chiude lato Est balcone) */}
      <BoxCm x={448} z={-winT} w={70} h={wallH} d={63} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />

      {/* Rientranza sinistra Cucina (43 / 12 / 18 / 80 cm) */}
      <BoxCm x={5} z={0} w={extT} h={wallH} d={12} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={-38} z={-8} w={63} h={wallH} d={extT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={-38} z={12} w={extT} h={wallH} d={300} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={-18} z={292} w={18} h={wallH} d={extT} color={coreWallColor} roughness={0.92} />
      <BoxCm x={-extT} z={312} w={extT} h={wallH} d={80} color={coreWallColor} roughness={0.92} />

      {/* Proiezione NORD Camera (parete Ovest nicchia PC sp. 30 cm + Nord 296 cm: 55 / 122 / 119 cm) */}
      <BoxCm x={488} z={-123 - winT} w={30} h={wallH} d={186} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={488} z={-123 - winT} w={85} h={wallH} d={winT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={573} z={-123 - winT} w={122} h={Math.min(OPENINGS.cameraFinestra.sill, wallH)} d={22} color={coreWallColor} roughness={0.92} />
      <BoxCm x={573} z={-131} w={4} h={Math.min(92, wallH)} d={8} color={coreWallColor} roughness={0.92} />
      <BoxCm x={691} z={-131} w={4} h={Math.min(92, wallH)} d={8} color={coreWallColor} roughness={0.92} />
      {wallH >= 92.5 && (
        <BoxCm
          x={WINDOW_WALLS.camera.innerSill.x}
          y={WINDOW_WALLS.camera.innerSill.y}
          z={WINDOW_WALLS.camera.innerSill.z}
          w={WINDOW_WALLS.camera.innerSill.w}
          h={WINDOW_WALLS.camera.innerSill.h}
          d={WINDOW_WALLS.camera.innerSill.d}
          color="#dfd8cd"
          roughness={0.44}
        />
      )}
      <BoxCm x={695} z={-123 - winT} w={139} h={wallH} d={winT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={814} z={-123} w={extT} h={wallH} d={123} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={814} z={-20} w={29} h={wallH} d={extT} color={coreWallColor} roughness={0.92} />
      <BoxCm x={823} z={0} w={extT} h={wallH} d={392} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />

      {/* Parete Sud continua */}
      <BoxCm x={0} z={372} w={290} h={wallH} d={extT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={370} z={372} w={473} h={wallH} d={extT} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />

      {/* Muri interni strutturali */}
      <BoxCm x={270} z={0} w={intT} h={wallH} d={282} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={270} z={363} w={intT} h={wallH} d={9} color={coreWallColor} roughness={0.92} />
      <BoxCm x={280} z={272} w={10} h={wallH} d={intT} color={coreWallColor} roughness={0.92} />
      <BoxCm x={360} z={272} w={88} h={wallH} d={intT} color={coreWallColor} roughness={0.92} />
      <BoxCm x={448} z={0} w={intT} h={wallH} d={283} color={coreWallColor} roughness={0.92} bumpMap={plasterBump} bumpScale={0.002} />
      <BoxCm x={448} z={363} w={intT} h={wallH} d={9} color={coreWallColor} roughness={0.92} />

      {/* Muro portante 37 × 25 cm + blocco SE 18 × 25 cm */}
      <BoxCm
        x={LOAD_BEARING_PILLAR.x}
        y={0}
        z={LOAD_BEARING_PILLAR.z}
        w={LOAD_BEARING_PILLAR.w}
        h={wallMode === 'hidden' ? 12 : wallH}
        d={LOAD_BEARING_PILLAR.d}
        color="#c8bfb0"
        roughness={0.88}
        bumpMap={plasterBump}
        bumpScale={0.002}
      />
      <BoxCm
        x={camera.sePillar.x}
        y={0}
        z={camera.sePillar.z}
        w={camera.sePillar.w}
        h={wallMode === 'hidden' ? 12 : wallH}
        d={camera.sePillar.d}
        color="#c8bfb0"
        roughness={0.88}
        bumpMap={plasterBump}
        bumpScale={0.002}
      />

      {/* ================================================================= */}
      {/* FINITURE INTERNE: CUCINA BIANCA + BAGNO 106629.jpg + BATTISCOPA   */}
      {/* ================================================================= */}
      {showWallCladding && (
        <group>
          {/* CUCINA: pareti interne BIANCHE pulite (offset 0.6 cm anti z-fighting) */}
          <BoxCm x={25} y={1.6} z={0} w={47} h={wallH - 1.6} d={0.6} color={kitchenWallColor} roughness={0.89} castShadow={false} polygonOffset polygonOffsetFactor={-1} />
          <BoxCm x={147} y={1.6} z={0} w={123} h={wallH - 1.6} d={0.6} color={kitchenWallColor} roughness={0.89} castShadow={false} polygonOffset polygonOffsetFactor={-1} />
          <BoxCm x={-18} y={1.6} z={12} w={43} h={wallH - 1.6} d={0.6} color={kitchenWallColor} roughness={0.89} castShadow={false} polygonOffset polygonOffsetFactor={-1} />
          <BoxCm x={-18} y={1.6} z={12} w={0.6} h={wallH - 1.6} d={280} color={kitchenWallColor} roughness={0.89} castShadow={false} polygonOffset polygonOffsetFactor={-1} />
          <BoxCm x={-0.6} y={1.6} z={292} w={0.6} h={wallH - 1.6} d={80} color={kitchenWallColor} roughness={0.89} castShadow={false} polygonOffset polygonOffsetFactor={-1} />
          <BoxCm x={0} y={1.6} z={371.4} w={270} h={wallH - 1.6} d={0.6} color={kitchenWallColor} roughness={0.89} castShadow={false} polygonOffset polygonOffsetFactor={-1} />
          <BoxCm x={269.4} y={1.6} z={0} w={0.6} h={wallH - 1.6} d={282} color={kitchenWallColor} roughness={0.89} castShadow={false} polygonOffset polygonOffsetFactor={-1} />

          {/* BAGNO: rivestimento procedurale 3 fasce fedele a 106629.jpg */}
          {/* Parete Ovest Bagno */}
          <BathWallCladding x={280} z={0} w={0.8} d={272} wallH={wallH} slabTex={bathWallSlabTex} listelliTex={bathListelliTex} />
          {/* Parete Est Bagno */}
          <BathWallCladding x={447.2} z={0} w={0.8} d={272} wallH={wallH} slabTex={bathWallSlabTex} listelliTex={bathListelliTex} />
          {/* Parete Nord Bagno (spalla Ovest 50 + sottofinestra + spalla Est 43) */}
          <BathWallCladding x={280} z={0} w={50} d={0.8} wallH={wallH} slabTex={bathWallSlabTex} listelliTex={bathListelliTex} />
          <BathWallCladding x={330} z={-9} w={75} d={0.8} wallH={Math.min(wallH, 98)} slabTex={bathWallSlabTex} listelliTex={bathListelliTex} />
          <BathWallCladding x={405} z={0} w={43} d={0.8} wallH={wallH} slabTex={bathWallSlabTex} listelliTex={bathListelliTex} />
          {/* Parete Sud Bagno (lati porta 70 cm) */}
          <BathWallCladding x={280} z={271.2} w={10} d={0.8} wallH={wallH} slabTex={bathWallSlabTex} listelliTex={bathListelliTex} />
          <BathWallCladding x={360} z={271.2} w={88} d={0.8} wallH={wallH} slabTex={bathWallSlabTex} listelliTex={bathListelliTex} />

          {/* Battiscopa sobrio Camera e Disimpegno */}
          <BoxCm x={458} y={1.6} z={33} w={1.2} h={7} d={250} color={baseboardColor} roughness={0.62} castShadow={false} />
          <BoxCm x={495} y={1.6} z={370.8} w={310} h={7} d={1.2} color={baseboardColor} roughness={0.62} castShadow={false} />
          <BoxCm x={821.8} y={1.6} z={0} w={1.2} h={7} d={363} color={baseboardColor} roughness={0.62} castShadow={false} />
        </group>
      )}

      {/* Architravi superiori (solo modalità pareti intere) */}
      {showFullLintels && (
        <>
          <BoxCm x={OPENINGS.cucinaPortafinestra.x} y={OPENINGS.cucinaPortafinestra.height} z={-winT} w={OPENINGS.cucinaPortafinestra.width} h={wallH - OPENINGS.cucinaPortafinestra.height} d={winT} color={coreWallColor} roughness={0.92} />
          <BoxCm x={OPENINGS.bagnoFinestra.x} y={OPENINGS.bagnoFinestra.sill + OPENINGS.bagnoFinestra.height} z={-winT} w={OPENINGS.bagnoFinestra.width} h={wallH - (OPENINGS.bagnoFinestra.sill + OPENINGS.bagnoFinestra.height)} d={winT} color={coreWallColor} roughness={0.92} />
          <BoxCm x={OPENINGS.cameraFinestra.x} y={OPENINGS.cameraFinestra.sill + OPENINGS.cameraFinestra.height} z={-123 - winT} w={OPENINGS.cameraFinestra.width} h={wallH - (OPENINGS.cameraFinestra.sill + OPENINGS.cameraFinestra.height)} d={winT} color={coreWallColor} roughness={0.92} />
          <BoxCm x={290} y={OPENINGS.ingressoPorta.height} z={372} w={80} h={wallH - OPENINGS.ingressoPorta.height} d={extT} color={coreWallColor} roughness={0.92} />
          <BoxCm x={270} y={210} z={282} w={intT} h={wallH - 210} d={81} color={coreWallColor} roughness={0.92} />
          <BoxCm x={290} y={210} z={272} w={70} h={wallH - 210} d={intT} color={coreWallColor} roughness={0.92} />
          <BoxCm x={448} y={210} z={283} w={intT} h={wallH - 210} d={80} color={coreWallColor} roughness={0.92} />
        </>
      )}

      {/* Infissi finestre / portafinestra */}
      {showOpenings && (
        <>
          <WindowUnit
            x={OPENINGS.cucinaPortafinestra.x}
            z={-winT}
            width={OPENINGS.cucinaPortafinestra.width}
            sill={0}
            height={220}
            wallThickness={winT}
            revealDepth={revealD}
            wallH={wallH}
            frameColor="#e8e5de"
          />
          <WindowUnit
            x={OPENINGS.bagnoFinestra.x}
            z={-winT}
            width={OPENINGS.bagnoFinestra.width}
            sill={102}
            height={128}
            wallThickness={winT}
            revealDepth={revealD}
            wallH={wallH}
            frameColor="#e8e5de"
          />
          <WindowUnit
            x={OPENINGS.cameraFinestra.x}
            z={-123 - winT}
            width={OPENINGS.cameraFinestra.width}
            sill={95}
            height={140}
            wallThickness={winT}
            revealDepth={revealD}
            wallH={wallH}
            frameColor="#e8e5de"
          />
        </>
      )}

      {/* Porta ingresso 80 cm */}
      {showOpenings && (
        <group>
          <BoxCm x={290} y={2} z={374} w={80} h={Math.min(208, wallH - 2)} d={5} color="#8f6746" roughness={0.48} />
          <BoxCm x={356} y={96} z={370} w={8} h={2.5} d={4} color="#c2a36b" roughness={0.22} metalness={0.85} />
        </group>
      )}

      {/* Anta porta bagno semiaperta */}
      {showOpenings && (
        <group position={[cmToM(290), cmToM(2), cmToM(272)]} rotation={[0, 1.32, 0]}>
          <BoxCm x={0} y={0} z={-4} w={70} h={Math.min(206, wallH - 2)} d={4} color="#e7e0d4" roughness={0.52} />
        </group>
      )}

      {/* Copertura sezionata antracite (modalità Sezione 130 cm) */}
      {wallMode === 'cutaway' && (
        <group>
          <BoxCm x={-48} y={wallH} z={-153} w={30} h={1.8} d={165} color={wallTopColor} castShadow={false} />
          <BoxCm x={-48} y={wallH} z={-winT} w={120} h={1.8} d={winT} color={wallTopColor} castShadow={false} />
          <BoxCm x={147} y={wallH} z={-winT} w={183} h={1.8} d={winT} color={wallTopColor} castShadow={false} />
          <BoxCm x={405} y={wallH} z={-winT} w={43} h={1.8} d={winT} color={wallTopColor} castShadow={false} />
          <BoxCm x={448} y={wallH} z={-winT} w={70} h={1.8} d={63} color={wallTopColor} castShadow={false} />
          <BoxCm x={5} y={wallH} z={0} w={extT} h={1.8} d={12} color={wallTopColor} castShadow={false} />
          <BoxCm x={-38} y={wallH} z={-8} w={63} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={-38} y={wallH} z={12} w={extT} h={1.8} d={300} color={wallTopColor} castShadow={false} />
          <BoxCm x={-18} y={wallH} z={292} w={18} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={-extT} y={wallH} z={312} w={extT} h={1.8} d={80} color={wallTopColor} castShadow={false} />
          <BoxCm x={0} y={wallH} z={372} w={290} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={370} y={wallH} z={372} w={473} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={488} y={wallH} z={-123 - winT} w={30} h={1.8} d={186} color={wallTopColor} castShadow={false} />
          <BoxCm x={488} y={wallH} z={-123 - winT} w={85} h={1.8} d={winT} color={wallTopColor} castShadow={false} />
          <BoxCm x={695} y={wallH} z={-123 - winT} w={139} h={1.8} d={winT} color={wallTopColor} castShadow={false} />
          <BoxCm x={814} y={wallH} z={-123} w={extT} h={1.8} d={123} color={wallTopColor} castShadow={false} />
          <BoxCm x={814} y={wallH} z={-20} w={29} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={823} y={wallH} z={0} w={extT} h={1.8} d={392} color={wallTopColor} castShadow={false} />
          <BoxCm x={270} y={wallH} z={0} w={intT} h={1.8} d={282} color={wallTopColor} castShadow={false} />
          <BoxCm x={280} y={wallH} z={272} w={10} h={1.8} d={intT} color={wallTopColor} castShadow={false} />
          <BoxCm x={360} y={wallH} z={272} w={88} h={1.8} d={intT} color={wallTopColor} castShadow={false} />
          <BoxCm x={448} y={wallH} z={0} w={intT} h={1.8} d={283} color={wallTopColor} castShadow={false} />
          <BoxCm x={LOAD_BEARING_PILLAR.x} y={wallH} z={LOAD_BEARING_PILLAR.z} w={LOAD_BEARING_PILLAR.w} h={1.8} d={LOAD_BEARING_PILLAR.d} color="#34373c" castShadow={false} />
          <BoxCm x={camera.sePillar.x} y={wallH} z={camera.sePillar.z} w={camera.sePillar.w} h={1.8} d={camera.sePillar.d} color="#34373c" castShadow={false} />
        </group>
      )}

      {/* Pianta in vaso sul balcone (angolo NW, libera da caldaia e portafinestra) */}
      {showOpenings && (
        <group position={[cmToM(-2), cmToM(1.6), cmToM(-128)]}>
          {/* Vaso in terracotta scura / antracite */}
          <mesh position={[0, cmToM(14), 0]} castShadow receiveShadow>
            <cylinderGeometry args={[cmToM(13), cmToM(10), cmToM(28), 16]} />
            <meshStandardMaterial color="#8c5a44" roughness={0.82} />
          </mesh>
          <mesh position={[0, cmToM(27.5), 0]}>
            <cylinderGeometry args={[cmToM(11.8), cmToM(11.8), cmToM(1.5), 14]} />
            <meshStandardMaterial color="#3a2d24" roughness={0.95} />
          </mesh>
          {/* Fusto e chioma fogliame essenziale */}
          {[
            [0, 39, 0, 0.085, '#3d6342'],
            [-6, 44, 5, 0.068, '#4c754d'],
            [7, 46, -4, 0.072, '#355739'],
            [3, 52, 6, 0.062, '#588255'],
          ].map(([fx, fy, fz, rad, col], i) => (
            <mesh
              key={i}
              position={[cmToM(fx as number), cmToM(fy as number), cmToM(fz as number)]}
              castShadow
            >
              <dodecahedronGeometry args={[rad as number, 0]} />
              <meshStandardMaterial color={col as string} roughness={0.78} />
            </mesh>
          ))}
        </group>
      )}

      {/* Tende leggere semi-trasparenti bianco caldo/lino (finestra Camera e portafinestra Cucina) */}
      {showOpenings && wallH > 25 && (
        <group>
          {/* Portafinestra Cucina (x = 72..147, z = 2.6): 2 teli leggeri raccolti ai lati, luce 75 cm libera */}
          {[61, 142].map((cx, idx) => {
            const topY = Math.min(wallH - 2, 232);
            const curH = Math.max(10, topY - 2.5);
            return (
              <group key={`k-curt-${idx}`}>
                {[0, 5.2, 10.4].map((ox, p) => (
                  <mesh
                    key={p}
                    position={[cmToM(cx + ox + 2.5), cmToM(2.5 + curH / 2), cmToM(2.9 + (p % 2 === 0 ? 0.6 : -0.3))]}
                  >
                    <cylinderGeometry args={[cmToM(2.9), cmToM(3.1), cmToM(curH), 10]} />
                    <meshPhysicalMaterial
                      color="#f6f0e6"
                      roughness={0.88}
                      transparent
                      opacity={0.46}
                    />
                  </mesh>
                ))}
              </group>
            );
          })}
          {showFullLintels && (
            <BoxCm x={58} y={232.5} z={1.5} w={104} h={1.8} d={1.8} color="#1b1e23" roughness={0.34} metalness={0.78} castShadow={false} />
          )}

          {/* Finestra Camera Nord (x = 573..695, z = -120.5): 2 teli raccolti ai lati sopra scrivania e termosifone */}
          {wallH > 96 && [574.5, 672].map((cx, idx) => {
            const botY = 84;
            const topY = Math.min(wallH - 2, 244);
            const curH = Math.max(8, topY - botY);
            return (
              <group key={`c-curt-${idx}`}>
                {[0, 5.8, 11.6, 17.4].map((ox, p) => (
                  <mesh
                    key={p}
                    position={[cmToM(cx + ox + 2.5), cmToM(botY + curH / 2), cmToM(-119.5 + (p % 2 === 0 ? 0.7 : -0.3))]}
                  >
                    <cylinderGeometry args={[cmToM(3.1), cmToM(3.4), cmToM(curH), 10]} />
                    <meshPhysicalMaterial
                      color="#f6f0e6"
                      roughness={0.88}
                      transparent
                      opacity={0.46}
                    />
                  </mesh>
                ))}
              </group>
            );
          })}
          {showFullLintels && (
            <BoxCm x={568} y={244.5} z={-120.8} w={132} h={1.8} d={1.8} color="#1b1e23" roughness={0.34} metalness={0.78} castShadow={false} />
          )}
        </group>
      )}

      {/* Archi di apertura porte sul pavimento */}
      <DoorSwingArc hingeX={OPENINGS.cucinaPortafinestra.x} hingeZ={0} radiusCm={75} startAngle={0} endAngle={Math.PI / 2} color="#6e6a61" opacity={0.07} />
      <DoorSwingArc hingeX={290} hingeZ={272} radiusCm={70} startAngle={0} endAngle={-Math.PI / 2} color="#2c7596" opacity={0.08} />
      <DoorSwingArc hingeX={458} hingeZ={363} radiusCm={80} startAngle={-Math.PI / 2} endAngle={0} color={cameraDoorArcColor} opacity={doorSwingSeverity === 'ok' ? 0.08 : 0.14} />
      <DoorSwingArc hingeX={290} hingeZ={392} radiusCm={80} startAngle={0} endAngle={Math.PI / 2} color="#7c5c3e" opacity={0.06} />
    </group>
  );
}
