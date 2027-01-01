import { useMemo } from 'react';
import * as THREE from 'three';
import {
  LOAD_BEARING_PILLAR,
  OPENINGS,
  ROOMS,
  STRUCTURE,
  cmToM,
  type RoomId,
  type WallMode,
} from '../../data/floorplan';
import { BoxCm } from './BoxCm';

interface StructureProps {
  wallMode: WallMode;
  activeRoom: RoomId;
  onSelectRoom: (room: RoomId) => void;
}

function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8a982';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const plankH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (i % 3 === 0 ? -7 : i % 3 === 1 ? 4 : 0);
    ctx.fillStyle = `rgb(${200 + shade}, ${169 + shade}, ${130 + shade})`;
    ctx.fillRect(0, i * plankH, 512, plankH - 1.5);

    ctx.strokeStyle = 'rgba(110, 82, 52, 0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = i * plankH + 5 + (g * plankH) / 6;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((i + g) % 2 === 0 ? 3 : -3), 340, gy, 512, gy);
      ctx.stroke();
    }

    // Joint line
    const jointX = ((i * 193) % 400) + 40;
    ctx.fillStyle = 'rgba(90, 68, 44, 0.28)';
    ctx.fillRect(jointX, i * plankH, 1.5, plankH);
    ctx.fillRect(0, (i + 1) * plankH - 1.5, 512, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTileTexture(baseHex: string, groutHex: string, grid = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, 256, 256);
  const step = 256 / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      ctx.fillStyle = baseHex;
      ctx.fillRect(c * step + 1.5, r * step + 1.5, step - 3, step - 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Disegna un arco porta sul pavimento per visualizzare l'ingombro di apertura */
function DoorSwingArc({
  hingeX,
  hingeZ,
  radiusCm,
  startAngle,
  endAngle,
  color = '#6e6a61',
}: {
  hingeX: number;
  hingeZ: number;
  radiusCm: number;
  startAngle: number;
  endAngle: number;
  color?: string;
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
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.004, Math.sin(a) * r));
    }
    pts.push(new THREE.Vector3(0, 0.004, 0));
    pts.push(pts[0].clone());
    return pts;
  }, [radiusCm, startAngle, endAngle]);

  const lineObj = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(arcPoints);
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.45 });
    return new THREE.Line(g, m);
  }, [arcPoints, color]);

  return (
    <group position={[cmToM(hingeX), cmToM(2.1), cmToM(hingeZ)]}>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={color} transparent opacity={0.08} side={THREE.DoubleSide} />
      </mesh>
      <primitive object={lineObj} />
    </group>
  );
}

/** Finestra o portafinestra con telaio in alluminio e vetro traslucido */
function WindowUnit({
  x,
  z,
  width,
  sill,
  height,
  wallThickness,
  wallH,
}: {
  x: number;
  z: number;
  width: number;
  sill: number;
  height: number;
  wallThickness: number;
  wallH: number;
}) {
  const effectiveBottom = Math.min(sill, wallH);
  const visibleHeight = Math.max(0, Math.min(sill + height, wallH) - effectiveBottom);

  if (visibleHeight <= 2) return null;

  return (
    <group>
      {/* Davanzale */}
      {sill > 0 && sill <= wallH && (
        <BoxCm
          x={x - 2}
          y={sill - 3}
          z={z - 2}
          w={width + 4}
          h={3.5}
          d={wallThickness + 4}
          color="#dedbd3"
          roughness={0.55}
        />
      )}
      {/* Telaio esterno */}
      <BoxCm x={x} y={effectiveBottom} z={z + wallThickness / 2 - 3} w={4} h={visibleHeight} d={6} color="#4d525a" roughness={0.4} metalness={0.35} />
      <BoxCm x={x + width - 4} y={effectiveBottom} z={z + wallThickness / 2 - 3} w={4} h={visibleHeight} d={6} color="#4d525a" roughness={0.4} metalness={0.35} />
      <BoxCm x={x} y={effectiveBottom} z={z + wallThickness / 2 - 3} w={width} h={4} d={6} color="#4d525a" roughness={0.4} metalness={0.35} />
      {sill + height <= wallH && (
        <BoxCm x={x} y={sill + height - 4} z={z + wallThickness / 2 - 3} w={width} h={4} d={6} color="#4d525a" roughness={0.4} metalness={0.35} />
      )}
      {/* Montante centrale */}
      <BoxCm x={x + width / 2 - 1.5} y={effectiveBottom} z={z + wallThickness / 2 - 2.5} w={3} h={visibleHeight} d={5} color="#4d525a" roughness={0.4} metalness={0.35} />
      {/* Vetro */}
      <BoxCm
        x={x + 3}
        y={effectiveBottom + 3}
        z={z + wallThickness / 2 - 1}
        w={width - 6}
        h={Math.max(1, visibleHeight - 6)}
        d={2}
        color="#a9cad8"
        roughness={0.08}
        metalness={0.18}
        opacity={0.34}
        transparent
        castShadow={false}
      />
    </group>
  );
}

export function Structure({ wallMode, activeRoom, onSelectRoom }: StructureProps) {
  const woodTex = useMemo(() => createWoodTexture(), []);
  const kitchenTex = useMemo(() => createTileTexture('#dfd8cc', '#c7bfb1', 4), []);
  const bathTex = useMemo(() => createTileTexture('#dde4e5', '#bec7c9', 4), []);
  const hallTex = useMemo(() => createTileTexture('#dcd3c5', '#c3b8a8', 3), []);
  const balconyTex = useMemo(() => createTileTexture('#cecbc4', '#b0ada6', 5), []);

  const wallH =
    wallMode === 'full'
      ? STRUCTURE.wallHeightCm
      : wallMode === 'cutaway'
        ? STRUCTURE.cutawayWallHeightCm
        : 6;

  const wallColor = '#efece5';
  const wallTopColor = '#d4d0c7';
  const extT = STRUCTURE.wallExtCm;
  const intT = STRUCTURE.wallIntCm;

  const showOpenings = wallMode !== 'hidden';
  const showFullLintels = wallMode === 'full';

  const makeFloorHighlight = (id: RoomId, base: string) =>
    activeRoom === id ? '#ffffff' : base;

  return (
    <group>
      {/* Basamento strutturale continuo (ombra pulita sul piano studio) */}
      <BoxCm x={-20} y={-STRUCTURE.slabThicknessCm} z={-20} w={290} h={STRUCTURE.slabThicknessCm} d={312} color="#d6d1c6" receiveShadow />
      <BoxCm x={23} y={-STRUCTURE.slabThicknessCm} z={292} w={247} h={STRUCTURE.slabThicknessCm} d={100} color="#d6d1c6" receiveShadow />
      <BoxCm x={270} y={-STRUCTURE.slabThicknessCm} z={-20} w={520} h={STRUCTURE.slabThicknessCm} d={412} color="#d6d1c6" receiveShadow />

      {/* ================================================================= */}
      {/* PAVIMENTI DELLE STANZE (cliccabili per mettere a fuoco la stanza)  */}
      {/* ================================================================= */}

      {/* Balcone superiore (lungo e stretto lungo Cucina e Bagno) */}
      <mesh
        position={[
          cmToM(ROOMS.balcone.x + ROOMS.balcone.w / 2),
          cmToM(-2),
          cmToM(ROOMS.balcone.z + ROOMS.balcone.d / 2),
        ]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[cmToM(ROOMS.balcone.w + 20), cmToM(16), cmToM(ROOMS.balcone.d)]} />
        <meshStandardMaterial map={balconyTex} color="#ffffff" roughness={0.86} />
      </mesh>
      {/* Cordolo balcone */}
      <BoxCm x={-20} y={0} z={-115} w={468} h={10} d={10} color="#bdb9b1" roughness={0.8} />
      <BoxCm x={-20} y={0} z={-115} w={10} h={10} d={95} color="#bdb9b1" roughness={0.8} />
      <BoxCm x={438} y={0} z={-115} w={10} h={10} d={95} color="#bdb9b1" roughness={0.8} />
      {/* Ringhiera / parapetto vetro balcone */}
      <group>
        {/* Parapetto Nord */}
        <BoxCm x={-18} y={10} z={-113} w={464} h={90} d={2} color="#9ab8c4" opacity={0.28} transparent roughness={0.08} metalness={0.2} castShadow={false} />
        <BoxCm x={-18} y={100} z={-114} w={464} h={4} d={6} color="#454a52" roughness={0.4} metalness={0.5} />
        {[0, 90, 180, 270, 360, 444].map((px) => (
          <BoxCm key={px} x={px - 16} y={10} z={-113} w={4} d={4} h={90} color="#454a52" roughness={0.45} metalness={0.45} />
        ))}
        {/* Parapetto Ovest e Est balcone */}
        <BoxCm x={-18} y={10} z={-113} w={2} h={90} d={93} color="#9ab8c4" opacity={0.28} transparent roughness={0.08} metalness={0.2} castShadow={false} />
        <BoxCm x={-19} y={100} z={-114} w={6} h={4} d={94} color="#454a52" roughness={0.4} metalness={0.5} />
        <BoxCm x={442} y={10} z={-113} w={2} h={90} d={93} color="#9ab8c4" opacity={0.28} transparent roughness={0.08} metalness={0.2} castShadow={false} />
        <BoxCm x={441} y={100} z={-114} w={6} h={4} d={94} color="#454a52" roughness={0.4} metalness={0.5} />
      </group>

      {/* Cucina: corpo principale 270 × 292 + tratto basso 80 cm (rientranza sinistra 43 cm) */}
      <mesh
        position={[cmToM(135), cmToM(0.8), cmToM(146)]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('cucina');
        }}
      >
        <boxGeometry args={[cmToM(270), cmToM(1.6), cmToM(292)]} />
        <meshStandardMaterial
          map={kitchenTex}
          color={makeFloorHighlight('cucina', '#f7f4ee')}
          roughness={0.62}
        />
      </mesh>
      <mesh
        position={[cmToM(43 + 227 / 2), cmToM(0.8), cmToM(292 + 40)]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('cucina');
        }}
      >
        <boxGeometry args={[cmToM(227), cmToM(1.6), cmToM(80)]} />
        <meshStandardMaterial
          map={kitchenTex}
          color={makeFloorHighlight('cucina', '#f7f4ee')}
          roughness={0.62}
        />
      </mesh>

      {/* Bagno: 168 × 272 cm */}
      <mesh
        position={[cmToM(280 + 84), cmToM(0.8), cmToM(136)]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('bagno');
        }}
      >
        <boxGeometry args={[cmToM(168), cmToM(1.6), cmToM(272)]} />
        <meshStandardMaterial
          map={bathTex}
          color={makeFloorHighlight('bagno', '#f3f7f8')}
          roughness={0.48}
        />
      </mesh>

      {/* Disimpegno: 168 × 90 cm (COMPLETAMENTE LIBERO) */}
      <mesh
        position={[cmToM(280 + 84), cmToM(0.8), cmToM(282 + 45)]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('disimpegno');
        }}
      >
        <boxGeometry args={[cmToM(168), cmToM(1.6), cmToM(90)]} />
        <meshStandardMaterial
          map={hallTex}
          color={makeFloorHighlight('disimpegno', '#f6f1e8')}
          roughness={0.58}
        />
      </mesh>

      {/* Camera: 312 × 372 cm */}
      <mesh
        position={[cmToM(458 + 156), cmToM(0.8), cmToM(186)]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('camera');
        }}
      >
        <boxGeometry args={[cmToM(312), cmToM(1.6), cmToM(372)]} />
        <meshStandardMaterial
          map={woodTex}
          color={makeFloorHighlight('camera', '#f5ece0')}
          roughness={0.56}
        />
      </mesh>

      {/* ================================================================= */}
      {/* MURI PERIMETRALI (spessore 20 cm)                                 */}
      {/* ================================================================= */}

      {/* Parete NORD (z = -20..0) con portafinestra 75, finestra bagno 75, finestra camera 122 */}
      {/* Segmento 1: Cucina Ovest -> Portafinestra */}
      <BoxCm x={-20} z={-extT} w={115} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      {/* Segmento 2: Portafinestra -> Finestra Bagno */}
      <BoxCm x={170} z={-extT} w={195} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      {/* Sotto-finestra Bagno (sill 105) */}
      <BoxCm x={365} z={-extT} w={75} h={Math.min(OPENINGS.bagnoFinestra.sill, wallH)} d={extT} color={wallColor} roughness={0.9} />
      {/* Segmento 3: Finestra Bagno -> Finestra Camera */}
      <BoxCm x={440} z={-extT} w={105} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      {/* Sotto-finestra Camera (sill 95) */}
      <BoxCm x={545} z={-extT} w={122} h={Math.min(OPENINGS.cameraFinestra.sill, wallH)} d={extT} color={wallColor} roughness={0.9} />
      {/* Segmento 4: Finestra Camera -> Est */}
      <BoxCm x={667} z={-extT} w={123} h={wallH} d={extT} color={wallColor} roughness={0.9} />

      {/* Architravi superiori pareti Nord (solo modalità pareti intere) */}
      {showFullLintels && (
        <>
          <BoxCm x={95} y={OPENINGS.cucinaPortafinestra.height} z={-extT} w={75} h={wallH - OPENINGS.cucinaPortafinestra.height} d={extT} color={wallColor} roughness={0.9} />
          <BoxCm x={365} y={OPENINGS.bagnoFinestra.sill + OPENINGS.bagnoFinestra.height} z={-extT} w={75} h={wallH - (OPENINGS.bagnoFinestra.sill + OPENINGS.bagnoFinestra.height)} d={extT} color={wallColor} roughness={0.9} />
          <BoxCm x={545} y={OPENINGS.cameraFinestra.sill + OPENINGS.cameraFinestra.height} z={-extT} w={122} h={wallH - (OPENINGS.cameraFinestra.sill + OPENINGS.cameraFinestra.height)} d={extT} color={wallColor} roughness={0.9} />
        </>
      )}

      {/* Infissi finestre / portafinestra */}
      {showOpenings && (
        <>
          <WindowUnit x={95} z={-extT} width={75} sill={0} height={220} wallThickness={extT} wallH={wallH} />
          <WindowUnit x={365} z={-extT} width={75} sill={105} height={125} wallThickness={extT} wallH={wallH} />
          <WindowUnit x={545} z={-extT} width={122} sill={95} height={140} wallThickness={extT} wallH={wallH} />
        </>
      )}

      {/* Parete OVEST Cucina (con rientranza sinistra di 43 cm in basso) */}
      <BoxCm x={-extT} z={0} w={extT} h={wallH} d={292} color={wallColor} roughness={0.9} />
      <BoxCm x={-extT} z={292} w={43 + extT} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={23} z={292} w={extT} h={wallH} d={100} color={wallColor} roughness={0.9} />

      {/* Parete EST Camera */}
      <BoxCm x={770} z={0} w={extT} h={wallH} d={372} color={wallColor} roughness={0.9} />

      {/* Parete SUD (con porta d'ingresso 80 cm in Disimpegno) */}
      <BoxCm x={43} z={372} w={281} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={404} z={372} w={386} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      {showFullLintels && (
        <BoxCm x={324} y={OPENINGS.ingressoPorta.height} z={372} w={80} h={wallH - OPENINGS.ingressoPorta.height} d={extT} color={wallColor} roughness={0.9} />
      )}
      {/* Porta ingresso socchiusa */}
      {showOpenings && (
        <group position={[cmToM(324), cmToM(2), cmToM(372)]} rotation={[0, 0.32, 0]}>
          <BoxCm x={0} y={0} z={-4} w={80} h={Math.min(208, wallH - 2)} d={4.5} color="#7c5c3e" roughness={0.5} />
          <BoxCm x={68} y={96} z={-7} w={3} h={3} d={4} color="#c2a36b" roughness={0.25} metalness={0.75} />
        </group>
      )}

      {/* ================================================================= */}
      {/* MURI INTERNI (spessore 10 cm)                                     */}
      {/* ================================================================= */}

      {/* Cucina / Bagno+Disimpegno (x = 270..280, passaggio 80 cm a z = 287..367) */}
      <BoxCm x={270} z={0} w={intT} h={wallH} d={287} color={wallColor} roughness={0.88} />
      <BoxCm x={270} z={367} w={intT} h={wallH} d={5} color={wallColor} roughness={0.88} />
      {showFullLintels && (
        <BoxCm x={270} y={210} z={287} w={intT} h={wallH - 210} d={80} color={wallColor} roughness={0.88} />
      )}

      {/* Bagno / Disimpegno (z = 272..282, porta 70 cm a x = 352..422) */}
      <BoxCm x={280} z={272} w={72} h={wallH} d={intT} color={wallColor} roughness={0.88} />
      <BoxCm x={422} z={272} w={26} h={wallH} d={intT} color={wallColor} roughness={0.88} />
      {showFullLintels && (
        <BoxCm x={352} y={210} z={272} w={70} h={wallH - 210} d={intT} color={wallColor} roughness={0.88} />
      )}
      {/* Anta porta bagno semiaperta (verso interno bagno) */}
      {showOpenings && (
        <group position={[cmToM(352), cmToM(2), cmToM(272)]} rotation={[0, 1.15, 0]}>
          <BoxCm x={0} y={0} z={-4} w={70} h={Math.min(206, wallH - 2)} d={4} color="#e7e3da" roughness={0.55} />
        </group>
      )}

      {/* Bagno+Disimpegno / Camera (x = 448..458, apertura/porta 80 cm a z = 287..367) */}
      <BoxCm x={448} z={0} w={intT} h={wallH} d={287} color={wallColor} roughness={0.88} />
      <BoxCm x={448} z={367} w={intT} h={wallH} d={5} color={wallColor} roughness={0.88} />
      {showFullLintels && (
        <BoxCm x={448} y={210} z={287} w={intT} h={wallH - 210} d={80} color={wallColor} roughness={0.88} />
      )}
      {/* Anta porta camera semiaperta verso il basso/est */}
      {showOpenings && (
        <group position={[cmToM(458), cmToM(2), cmToM(367)]} rotation={[0, -0.42, 0]}>
          <BoxCm x={0} y={0} z={-80} w={4} h={Math.min(206, wallH - 2)} d={80} color="#e7e3da" roughness={0.55} />
        </group>
      )}

      {/* Copertura superiore sezionata scura per lettura architettonica nitida */}
      {wallMode === 'cutaway' && (
        <group>
          <BoxCm x={-20} y={wallH} z={-extT} w={115} h={1.5} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={170} y={wallH} z={-extT} w={195} h={1.5} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={440} y={wallH} z={-extT} w={105} h={1.5} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={667} y={wallH} z={-extT} w={123} h={1.5} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={270} y={wallH} z={0} w={intT} h={1.5} d={287} color={wallTopColor} castShadow={false} />
          <BoxCm x={448} y={wallH} z={0} w={intT} h={1.5} d={287} color={wallTopColor} castShadow={false} />
          <BoxCm x={280} y={wallH} z={272} w={72} h={1.5} d={intT} color={wallTopColor} castShadow={false} />
          <BoxCm x={422} y={wallH} z={272} w={26} h={1.5} d={intT} color={wallTopColor} castShadow={false} />
        </group>
      )}

      {/* ================================================================= */}
      {/* MURO PORTANTE 37 × 25 cm in Camera (parete Sud)                   */}
      {/* ================================================================= */}
      <BoxCm
        x={LOAD_BEARING_PILLAR.x}
        y={0}
        z={LOAD_BEARING_PILLAR.z}
        w={LOAD_BEARING_PILLAR.w}
        h={wallMode === 'hidden' ? 12 : wallH}
        d={LOAD_BEARING_PILLAR.d}
        color="#9c9990"
        roughness={0.85}
      />

      {/* Archi di apertura porte sul pavimento */}
      <DoorSwingArc hingeX={352} hingeZ={272} radiusCm={70} startAngle={0} endAngle={-Math.PI / 2} color="#2c7596" />
      <DoorSwingArc hingeX={458} hingeZ={367} radiusCm={80} startAngle={-Math.PI / 2} endAngle={0} color="#8c6b48" />
      <DoorSwingArc hingeX={324} hingeZ={372} radiusCm={80} startAngle={0} endAngle={-Math.PI / 2} color="#5e4b3c" />
    </group>
  );
}
