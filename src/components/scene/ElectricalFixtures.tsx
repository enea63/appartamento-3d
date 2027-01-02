import { STRUCTURE, type LightingMode, type WallMode } from '../../data/floorplan';
import { BoxCm } from './BoxCm';

interface ElectricalFixturesProps {
  wallMode: WallMode;
  lightingMode: LightingMode;
}

interface PlateSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  axis: 'x' | 'z'; // 'x' = appoggiata su parete Est/Ovest, 'z' = su parete Nord/Sud
  kind: '503' | '504';
  isSwitch?: boolean;
}

/**
 * Placche, prese e interruttori NERI stile BTicino (opachi/satinati, formato rettangolare pulito).
 * Posizionati realisticamente in tutte le stanze (lontani dagli schizzi doccia in bagno).
 * OBBLIGATORIO: NESSUN quadro elettrico presente in questa porzione di appartamento.
 */
const BTICINO_PLATES: PlateSpec[] = [
  // CAMERA: lati letto, zona scrivania PC (sotto/sopra piano) e ingresso camera
  { id: 'cam-bed-n', x: 821.6, y: 66, z: 54, axis: 'x', kind: '503', isSwitch: true },
  { id: 'cam-bed-s', x: 821.6, y: 66, z: 264, axis: 'x', kind: '503', isSwitch: true },
  { id: 'cam-pc-low-1', x: 518.7, y: 34, z: -72, axis: 'x', kind: '504' },
  { id: 'cam-pc-low-2', x: 518.7, y: 34, z: -48, axis: 'x', kind: '504' },
  { id: 'cam-pc-desk', x: 518.7, y: 86, z: -58, axis: 'x', kind: '503' },
  { id: 'cam-entry-sw', x: 500, y: 108, z: 370.8, axis: 'z', kind: '503', isSwitch: true },

  // CUCINA: sopra piano di lavoro lineare, frigo, tavolo, portafinestra e passaggio
  { id: 'cuc-work-1', x: 268.6, y: 108, z: 152, axis: 'x', kind: '504' },
  { id: 'cuc-work-2', x: 268.6, y: 108, z: 184, axis: 'x', kind: '504' },
  { id: 'cuc-fridge', x: -17.3, y: 32, z: 88, axis: 'x', kind: '503' },
  { id: 'cuc-table', x: -17.3, y: 32, z: 190, axis: 'x', kind: '503' },
  { id: 'cuc-pf-sw', x: 54, y: 108, z: 0.9, axis: 'z', kind: '503', isSwitch: true },
  { id: 'cuc-pass-sw', x: 268.6, y: 108, z: 268, axis: 'x', kind: '503', isSwitch: true },

  // BAGNO: lavabo (lontano da schizzi doccia) e presa dedicata lavatrice 90°
  { id: 'bag-sink', x: 281.0, y: 112, z: 76, axis: 'x', kind: '503' },
  { id: 'bag-washer', x: 281.0, y: 98, z: 38, axis: 'x', kind: '503' },

  // DISIMPEGNO: ingresso e accensione bagno
  { id: 'hall-entry-sw', x: 382, y: 108, z: 370.9, axis: 'z', kind: '503', isSwitch: true },
  { id: 'hall-bath-sw', x: 368, y: 108, z: 282.8, axis: 'z', kind: '503', isSwitch: true },
  { id: 'hall-low-out', x: 416, y: 30, z: 370.9, axis: 'z', kind: '503' },
];

export function ElectricalFixtures({ wallMode, lightingMode }: ElectricalFixturesProps) {
  if (wallMode === 'hidden') return null;

  const wallH = wallMode === 'full' ? STRUCTURE.wallHeightCm : STRUCTURE.cutawayWallHeightCm;
  const isEvening = lightingMode === 'evening';

  return (
    <group>
      {BTICINO_PLATES.filter((p) => p.y + 6 <= wallH).map((p) => {
        const len = p.kind === '504' ? 14.2 : 11.8;
        const h = 8.0;
        const t = 0.9;
        const w = p.axis === 'z' ? len : t;
        const d = p.axis === 'x' ? len : t;
        const innerW = p.axis === 'z' ? len - 2.6 : t + 0.25;
        const innerD = p.axis === 'x' ? len - 2.6 : t + 0.25;

        return (
          <group key={p.id}>
            {/* Placca rettangolare nera opaca/satinata stile BTicino Living Now */}
            <BoxCm
              x={p.x - w / 2}
              y={p.y - h / 2}
              z={p.z - d / 2}
              w={w}
              h={h}
              d={d}
              color="#15171b"
              roughness={0.38}
              metalness={0.28}
              castShadow={false}
            />
            {/* Frutto interno satinato antracite */}
            <BoxCm
              x={p.x - innerW / 2}
              y={p.y - 2.3}
              z={p.z - innerD / 2}
              w={innerW}
              h={4.6}
              d={innerD}
              color="#252930"
              roughness={0.34}
              metalness={0.2}
              castShadow={false}
            />
            {/* Led ambra micro-spia sugli interruttori in modalità Sera */}
            {p.isSwitch && isEvening && (
              <mesh position={[p.x * 0.01, (p.y + 1.0) * 0.01, p.z * 0.01]}>
                <sphereGeometry args={[0.0055, 8, 8]} />
                <meshBasicMaterial color="#ffb35c" />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
