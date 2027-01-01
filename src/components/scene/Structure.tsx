import { useMemo } from 'react';
import * as THREE from 'three';
import {
  LOAD_BEARING_PILLAR,
  OPENINGS,
  ROOMS,
  STRUCTURE,
  cmToM,
  type CheckSeverity,
  type RoomId,
  type WallMode,
} from '../../data/floorplan';
import { BoxCm } from './BoxCm';

interface StructureProps {
  wallMode: WallMode;
  activeRoom: RoomId;
  doorSwingSeverity: CheckSeverity;
  disableRoomClick?: boolean;
  onSelectRoom: (room: RoomId) => void;
}

function createWoodTexture(base = '#c8a982'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const rBase = parseInt(base.slice(1, 3), 16);
  const gBase = parseInt(base.slice(3, 5), 16);
  const bBase = parseInt(base.slice(5, 7), 16);

  const planks = 8;
  const plankH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = i % 3 === 0 ? -7 : i % 3 === 1 ? 5 : 0;
    ctx.fillStyle = `rgb(${rBase + shade}, ${gBase + shade}, ${bBase + shade})`;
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

    const jointX = ((i * 193) % 400) + 40;
    ctx.fillStyle = 'rgba(90, 68, 44, 0.25)';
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
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0.004, Math.sin(a) * r));
    }
    pts.push(new THREE.Vector3(0, 0.004, 0));
    pts.push(pts[0].clone());
    return pts;
  }, [radiusCm, startAngle, endAngle]);

  const lineObj = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(arcPoints);
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.62 });
    return new THREE.Line(g, m);
  }, [arcPoints, color]);

  return (
    <group position={[cmToM(hingeX), cmToM(2.2), cmToM(hingeZ)]}>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} />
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
  frameColor = '#e6e4df',
}: {
  x: number;
  z: number;
  width: number;
  sill: number;
  height: number;
  wallThickness: number;
  wallH: number;
  frameColor?: string;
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
      {/* Telaio */}
      <BoxCm x={x} y={effectiveBottom} z={z + wallThickness / 2 - 3} w={4} h={visibleHeight} d={6} color={frameColor} roughness={0.4} metalness={0.22} />
      <BoxCm x={x + width - 4} y={effectiveBottom} z={z + wallThickness / 2 - 3} w={4} h={visibleHeight} d={6} color={frameColor} roughness={0.4} metalness={0.22} />
      <BoxCm x={x} y={effectiveBottom} z={z + wallThickness / 2 - 3} w={width} h={4} d={6} color={frameColor} roughness={0.4} metalness={0.22} />
      {sill + height <= wallH && (
        <BoxCm x={x} y={sill + height - 4} z={z + wallThickness / 2 - 3} w={width} h={4} d={6} color={frameColor} roughness={0.4} metalness={0.22} />
      )}
      {/* Montante centrale */}
      <BoxCm x={x + width / 2 - 1.5} y={effectiveBottom} z={z + wallThickness / 2 - 2.5} w={3} h={visibleHeight} d={5} color={frameColor} roughness={0.4} metalness={0.22} />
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

export function Structure({
  wallMode,
  activeRoom,
  doorSwingSeverity,
  disableRoomClick = false,
  onSelectRoom,
}: StructureProps) {
  const woodFloorTex = useMemo(() => createWoodTexture('#cfa97f'), []);
  const kitchenWoodTex = useMemo(() => createWoodTexture('#d1b088'), []);
  const bathTex = useMemo(() => createTileTexture('#dce0de', '#c2c7c5', 4), []);
  const balconyTex = useMemo(() => createTileTexture('#c99478', '#9f6f58', 5), []);

  const wallH =
    wallMode === 'full'
      ? STRUCTURE.wallHeightCm
      : wallMode === 'cutaway'
        ? STRUCTURE.cutawayWallHeightCm
        : 6;

  const wallColor = '#efece5';
  const wallTopColor = '#56595e'; // sezione architettonica antracite come nel riferimento 3D
  const extT = STRUCTURE.wallExtCm;
  const intT = STRUCTURE.wallIntCm;

  const showOpenings = wallMode !== 'hidden';
  const showFullLintels = wallMode === 'full';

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

  return (
    <group>
      {/* Basamento strutturale continuo (sotto tutti i vani del rilievo CAD) */}
      <BoxCm x={-38} y={-STRUCTURE.slabThicknessCm} z={-8} w={63} h={STRUCTURE.slabThicknessCm} d={320} color="#cfc9be" receiveShadow />
      <BoxCm x={5} y={-STRUCTURE.slabThicknessCm} z={-20} w={275} h={STRUCTURE.slabThicknessCm} d={312} color="#cfc9be" receiveShadow />
      <BoxCm x={-20} y={-STRUCTURE.slabThicknessCm} z={292} w={300} h={STRUCTURE.slabThicknessCm} d={100} color="#cfc9be" receiveShadow />
      <BoxCm x={270} y={-STRUCTURE.slabThicknessCm} z={-20} w={250} h={STRUCTURE.slabThicknessCm} d={412} color="#cfc9be" receiveShadow />
      <BoxCm x={498} y={-STRUCTURE.slabThicknessCm} z={-143} w={336} h={STRUCTURE.slabThicknessCm} d={143} color="#cfc9be" receiveShadow />
      <BoxCm x={498} y={-STRUCTURE.slabThicknessCm} z={0} w={345} h={STRUCTURE.slabThicknessCm} d={392} color="#cfc9be" receiveShadow />

      {/* ================================================================= */}
      {/* BALCONE SUPERIORE (da rientranza Cucina fino al muro Nord Camera) */}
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
        <meshStandardMaterial map={balconyTex} color="#f8ede6" roughness={0.82} />
      </mesh>
      {/* Cordolo perimetrale balcone */}
      <BoxCm x={balcone.x} y={0} z={balcone.z} w={balcone.w} h={10} d={8} color="#c3bbb0" roughness={0.82} />
      <BoxCm x={balcone.x} y={0} z={balcone.z} w={8} h={10} d={balcone.d} color="#c3bbb0" roughness={0.82} />
      {/* Ringhiera in ferro/legno caldo come nel riferimento 3D */}
      <group>
        <BoxCm x={balcone.x + 2} y={99} z={balcone.z + 1} w={balcone.w - 4} h={5} d={6} color="#8a5e3c" roughness={0.45} metalness={0.18} />
        <BoxCm x={balcone.x + 2} y={12} z={balcone.z + 2} w={balcone.w - 4} h={3} d={4} color="#8a5e3c" roughness={0.45} />
        <BoxCm x={balcone.x + 1} y={99} z={balcone.z + 1} w={6} h={5} d={balcone.d - 1} color="#8a5e3c" roughness={0.45} metalness={0.18} />
        <BoxCm x={balcone.x + 2} y={12} z={balcone.z + 2} w={4} h={3} d={balcone.d - 2} color="#8a5e3c" roughness={0.45} />
        {Array.from({ length: 28 }).map((_, i) => (
          <BoxCm
            key={`rn-${i}`}
            x={balcone.x + 6 + i * 16.9}
            y={12}
            z={balcone.z + 3}
            w={2.2}
            h={87}
            d={2.2}
            color="#966a47"
            roughness={0.5}
          />
        ))}
        {Array.from({ length: 6 }).map((_, i) => (
          <BoxCm
            key={`rw-${i}`}
            x={balcone.x + 3}
            y={12}
            z={balcone.z + 10 + i * 14.5}
            w={2.2}
            h={87}
            d={2.2}
            color="#966a47"
            roughness={0.5}
          />
        ))}
      </group>

      {/* ================================================================= */}
      {/* PAVIMENTI DELLE STANZE (cliccabili in modalità orbita)            */}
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
            map={kitchenWoodTex}
            color={makeFloorHighlight('cucina', '#f7f1e7')}
            roughness={0.58}
          />
        </mesh>
      ))}
      <mesh position={[cmToM(275), cmToM(0.8), cmToM(322.5)]} receiveShadow>
        <boxGeometry args={[cmToM(10), cmToM(1.6), cmToM(81)]} />
        <meshStandardMaterial map={kitchenWoodTex} color="#efe7da" roughness={0.58} />
      </mesh>

      <mesh
        position={[cmToM(bagno.rect.x + bagno.rect.w / 2), cmToM(0.8), cmToM(bagno.rect.z + bagno.rect.d / 2)]}
        receiveShadow
        onClick={handleRoomClick('bagno')}
      >
        <boxGeometry args={[cmToM(bagno.rect.w), cmToM(1.6), cmToM(bagno.rect.d)]} />
        <meshStandardMaterial
          map={bathTex}
          color={makeFloorHighlight('bagno', '#f4f7f6')}
          roughness={0.48}
        />
      </mesh>

      <mesh
        position={[cmToM(disimpegno.rect.x + disimpegno.rect.w / 2), cmToM(0.8), cmToM(disimpegno.rect.z + disimpegno.rect.d / 2)]}
        receiveShadow
        onClick={handleRoomClick('disimpegno')}
      >
        <boxGeometry args={[cmToM(disimpegno.rect.w), cmToM(1.6), cmToM(disimpegno.rect.d)]} />
        <meshStandardMaterial
          map={woodFloorTex}
          color={makeFloorHighlight('disimpegno', '#f6efe4')}
          roughness={0.56}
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
            map={woodFloorTex}
            color={makeFloorHighlight('camera', '#f5ecdf')}
            roughness={0.54}
          />
        </mesh>
      ))}
      <mesh position={[cmToM(453), cmToM(0.8), cmToM(323)]} receiveShadow>
        <boxGeometry args={[cmToM(10), cmToM(1.6), cmToM(80)]} />
        <meshStandardMaterial map={woodFloorTex} color="#efe5d8" roughness={0.56} />
      </mesh>

      {/* ================================================================= */}
      {/* MURI PERIMETRALI (spessore 20 cm, geometria fedele a 107392_3.jpg) */}
      {/* ================================================================= */}

      {/* Parete NORD Cucina (40/75/130) + Bagno (46/75/47 con nicchia sottofinestra 7 cm) */}
      <BoxCm x={5} z={-extT} w={60} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={140} z={-extT} w={186} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      {/* Sotto-finestra Bagno con nicchia incasso termosifone (retro 13 cm, nicchia interna 7 cm) */}
      <BoxCm x={326} z={-extT} w={75} h={Math.min(OPENINGS.bagnoFinestra.sill, wallH)} d={13} color={wallColor} roughness={0.9} />
      {/* Spallette laterali interne nicchia Bagno */}
      <BoxCm x={326} z={-7} w={2} h={Math.min(98, wallH)} d={7} color={wallColor} roughness={0.9} />
      <BoxCm x={399} z={-7} w={2} h={Math.min(98, wallH)} d={7} color={wallColor} roughness={0.9} />
      {/* Davanzale interno Bagno */}
      {wallH >= 99 && (
        <BoxCm x={325} y={99} z={-7} w={77} h={3} d={9} color="#e0ddd5" roughness={0.5} />
      )}
      {/* Spalla Est finestra Bagno (47 cm) + setto fino alla nicchia PC */}
      <BoxCm x={401} z={-extT} w={117} h={wallH} d={extT} color={wallColor} roughness={0.9} />

      {/* Rientranza sinistra Cucina: 12 cm verticali NW + 43 cm orizzontali + ala Ovest + 18 cm SW + 80 cm tratto basso */}
      <BoxCm x={5} z={0} w={extT} h={wallH} d={12} color={wallColor} roughness={0.9} />
      <BoxCm x={-38} z={-8} w={63} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={-38} z={12} w={extT} h={wallH} d={300} color={wallColor} roughness={0.9} />
      <BoxCm x={-18} z={292} w={18} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={-extT} z={312} w={extT} h={wallH} d={80} color={wallColor} roughness={0.9} />

      {/* Proiezione NORD Camera (parete Nord 296 cm: 77/122/97, nicchia PC 156×60 cm, lato Est 123 / 9 cm) */}
      <BoxCm x={498} z={-143} w={extT} h={wallH} d={176} color={wallColor} roughness={0.9} />
      <BoxCm x={448} z={13} w={70} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={498} z={-143} w={97} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      {/* Sotto-finestra Camera con nicchia incasso parziale termosifone (retro 15 cm, nicchia interna 5 cm) */}
      <BoxCm x={595} z={-143} w={122} h={Math.min(OPENINGS.cameraFinestra.sill, wallH)} d={15} color={wallColor} roughness={0.9} />
      <BoxCm x={595} z={-128} w={3} h={Math.min(92, wallH)} d={5} color={wallColor} roughness={0.9} />
      <BoxCm x={714} z={-128} w={3} h={Math.min(92, wallH)} d={5} color={wallColor} roughness={0.9} />
      {wallH >= 92.5 && (
        <BoxCm x={593} y={92.5} z={-128} w={126} h={3} d={7.5} color="#e0ddd5" roughness={0.5} />
      )}
      <BoxCm x={717} z={-143} w={117} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={814} z={-123} w={extT} h={wallH} d={123} color={wallColor} roughness={0.9} />
      <BoxCm x={814} z={-20} w={29} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={823} z={0} w={extT} h={wallH} d={392} color={wallColor} roughness={0.9} />

      {/* Parete SUD continua (Cucina + Disimpegno con ingresso 80 cm + Camera) */}
      <BoxCm x={0} z={372} w={290} h={wallH} d={extT} color={wallColor} roughness={0.9} />
      <BoxCm x={370} z={372} w={473} h={wallH} d={extT} color={wallColor} roughness={0.9} />

      {/* Architravi superiori (solo modalità pareti intere) */}
      {showFullLintels && (
        <>
          <BoxCm x={65} y={OPENINGS.cucinaPortafinestra.height} z={-extT} w={75} h={wallH - OPENINGS.cucinaPortafinestra.height} d={extT} color={wallColor} roughness={0.9} />
          <BoxCm x={326} y={OPENINGS.bagnoFinestra.sill + OPENINGS.bagnoFinestra.height} z={-extT} w={75} h={wallH - (OPENINGS.bagnoFinestra.sill + OPENINGS.bagnoFinestra.height)} d={extT} color={wallColor} roughness={0.9} />
          <BoxCm x={595} y={OPENINGS.cameraFinestra.sill + OPENINGS.cameraFinestra.height} z={-143} w={122} h={wallH - (OPENINGS.cameraFinestra.sill + OPENINGS.cameraFinestra.height)} d={extT} color={wallColor} roughness={0.9} />
          <BoxCm x={290} y={OPENINGS.ingressoPorta.height} z={372} w={80} h={wallH - OPENINGS.ingressoPorta.height} d={extT} color={wallColor} roughness={0.9} />
        </>
      )}

      {/* Infissi finestre / portafinestra */}
      {showOpenings && (
        <>
          <WindowUnit x={65} z={-extT} width={75} sill={0} height={220} wallThickness={extT} wallH={wallH} frameColor="#dcd9d2" />
          <WindowUnit x={326} z={-extT} width={75} sill={102} height={128} wallThickness={extT} wallH={wallH} frameColor="#e6e4df" />
          <WindowUnit x={595} z={-143} width={122} sill={95} height={140} wallThickness={extT} wallH={wallH} frameColor="#e6e4df" />
        </>
      )}

      {/* Porta ingresso 80 cm (chiusa / filo interno come nel riferimento 3D) */}
      {showOpenings && (
        <group>
          <BoxCm x={290} y={2} z={374} w={80} h={Math.min(208, wallH - 2)} d={5} color="#9e7452" roughness={0.48} />
          <BoxCm x={356} y={96} z={370} w={8} h={2.5} d={4} color="#c2a36b" roughness={0.25} metalness={0.75} />
        </group>
      )}

      {/* ================================================================= */}
      {/* MURI INTERNI (spessore 10 cm)                                     */}
      {/* ================================================================= */}

      {/* Cucina / Bagno+Disimpegno (x = 270..280, passaggio aperto z = 282..363) */}
      <BoxCm x={270} z={0} w={intT} h={wallH} d={282} color={wallColor} roughness={0.88} />
      <BoxCm x={270} z={363} w={intT} h={wallH} d={9} color={wallColor} roughness={0.88} />
      {showFullLintels && (
        <BoxCm x={270} y={210} z={282} w={intT} h={wallH - 210} d={81} color={wallColor} roughness={0.88} />
      )}

      {/* Bagno / Disimpegno (z = 272..282, porta 70 cm a x = 290..360) */}
      <BoxCm x={280} z={272} w={10} h={wallH} d={intT} color={wallColor} roughness={0.88} />
      <BoxCm x={360} z={272} w={88} h={wallH} d={intT} color={wallColor} roughness={0.88} />
      {showFullLintels && (
        <BoxCm x={290} y={210} z={272} w={70} h={wallH - 210} d={intT} color={wallColor} roughness={0.88} />
      )}
      {/* Anta porta bagno semiaperta (apertura interna Nord, cerniera Ovest x=290) */}
      {showOpenings && (
        <group position={[cmToM(290), cmToM(2), cmToM(272)]} rotation={[0, 1.32, 0]}>
          <BoxCm x={0} y={0} z={-4} w={70} h={Math.min(206, wallH - 2)} d={4} color="#e7e3da" roughness={0.55} />
        </group>
      )}

      {/* Bagno+Disimpegno / Camera (x = 448..458, apertura/porta 80 cm a z = 283..363) */}
      <BoxCm x={448} z={0} w={intT} h={wallH} d={283} color={wallColor} roughness={0.88} />
      <BoxCm x={448} z={363} w={intT} h={wallH} d={9} color={wallColor} roughness={0.88} />
      {showFullLintels && (
        <BoxCm x={448} y={210} z={283} w={intT} h={wallH - 210} d={80} color={wallColor} roughness={0.88} />
      )}

      {/* ================================================================= */}
      {/* MURO PORTANTE 37 × 25 cm (attaccato al muro della porta Camera)  */}
      {/* + BLOCCO / RIENTRANZA SE 18 × 25 cm                               */}
      {/* ================================================================= */}
      <BoxCm
        x={LOAD_BEARING_PILLAR.x}
        y={0}
        z={LOAD_BEARING_PILLAR.z}
        w={LOAD_BEARING_PILLAR.w}
        h={wallMode === 'hidden' ? 12 : wallH}
        d={LOAD_BEARING_PILLAR.d}
        color="#8d8a82"
        roughness={0.86}
      />
      <BoxCm
        x={camera.sePillar.x}
        y={0}
        z={camera.sePillar.z}
        w={camera.sePillar.w}
        h={wallMode === 'hidden' ? 12 : wallH}
        d={camera.sePillar.d}
        color="#8d8a82"
        roughness={0.86}
      />

      {/* Copertura sezionata antracite (modalità Sezione come riferimento 3D) */}
      {wallMode === 'cutaway' && (
        <group>
          <BoxCm x={5} y={wallH} z={-extT} w={60} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={140} y={wallH} z={-extT} w={186} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={401} y={wallH} z={-extT} w={117} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={5} y={wallH} z={0} w={extT} h={1.8} d={12} color={wallTopColor} castShadow={false} />
          <BoxCm x={-38} y={wallH} z={-8} w={63} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={-38} y={wallH} z={12} w={extT} h={1.8} d={300} color={wallTopColor} castShadow={false} />
          <BoxCm x={-18} y={wallH} z={292} w={18} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={-extT} y={wallH} z={312} w={extT} h={1.8} d={80} color={wallTopColor} castShadow={false} />
          <BoxCm x={0} y={wallH} z={372} w={290} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={370} y={wallH} z={372} w={473} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={498} y={wallH} z={-143} w={extT} h={1.8} d={176} color={wallTopColor} castShadow={false} />
          <BoxCm x={448} y={wallH} z={13} w={70} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={498} y={wallH} z={-143} w={97} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={717} y={wallH} z={-143} w={117} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={814} y={wallH} z={-123} w={extT} h={1.8} d={123} color={wallTopColor} castShadow={false} />
          <BoxCm x={814} y={wallH} z={-20} w={29} h={1.8} d={extT} color={wallTopColor} castShadow={false} />
          <BoxCm x={823} y={wallH} z={0} w={extT} h={1.8} d={392} color={wallTopColor} castShadow={false} />
          <BoxCm x={270} y={wallH} z={0} w={intT} h={1.8} d={282} color={wallTopColor} castShadow={false} />
          <BoxCm x={280} y={wallH} z={272} w={10} h={1.8} d={intT} color={wallTopColor} castShadow={false} />
          <BoxCm x={360} y={wallH} z={272} w={88} h={1.8} d={intT} color={wallTopColor} castShadow={false} />
          <BoxCm x={448} y={wallH} z={0} w={intT} h={1.8} d={283} color={wallTopColor} castShadow={false} />
          <BoxCm x={LOAD_BEARING_PILLAR.x} y={wallH} z={LOAD_BEARING_PILLAR.z} w={LOAD_BEARING_PILLAR.w} h={1.8} d={LOAD_BEARING_PILLAR.d} color="#3d4045" castShadow={false} />
          <BoxCm x={camera.sePillar.x} y={wallH} z={camera.sePillar.z} w={camera.sePillar.w} h={1.8} d={camera.sePillar.d} color="#3d4045" castShadow={false} />
        </group>
      )}

      {/* Archi di apertura porte sul pavimento */}
      <DoorSwingArc hingeX={65} hingeZ={0} radiusCm={75} startAngle={0} endAngle={Math.PI / 2} color="#6e6a61" opacity={0.07} />
      <DoorSwingArc hingeX={290} hingeZ={272} radiusCm={70} startAngle={0} endAngle={-Math.PI / 2} color="#2c7596" opacity={0.08} />
      <DoorSwingArc hingeX={458} hingeZ={363} radiusCm={80} startAngle={-Math.PI / 2} endAngle={0} color={cameraDoorArcColor} opacity={doorSwingSeverity === 'ok' ? 0.08 : 0.14} />
      <DoorSwingArc hingeX={290} hingeZ={392} radiusCm={80} startAngle={0} endAngle={Math.PI / 2} color="#7c5c3e" opacity={0.06} />
    </group>
  );
}
