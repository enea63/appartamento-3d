import { useMemo } from 'react';
import * as THREE from 'three';
import { BATHROOM_FURNITURE, cmToM } from '../../data/floorplan';
import { BoxCm } from './BoxCm';

/**
 * Bagno 168 × 272 cm:
 * - Termosifone sotto la finestra (75 cm)
 * - Doccia rettangolare 120 × 80 cm (NW)
 * - Lavabo compatto, WC e bidet (parete Est)
 * - Lavatrice RUOTATA DI 90°: schienale su parete Sud, oblò rivolto a Nord (-Z)
 *   con area di verifica apertura oblò (45 cm) evidenziata sul pavimento.
 */
export function BathroomFurniture() {
  const { radiator, shower, sink, wc, bidet, washingMachine } = BATHROOM_FURNITURE;

  // Linea tratteggiata sul pavimento per l'area di apertura oblò lavatrice (45 cm verso Nord)
  const clearanceOutline = useMemo(() => {
    const x1 = cmToM(washingMachine.x);
    const x2 = cmToM(washingMachine.x + washingMachine.w);
    const z1 = cmToM(washingMachine.z - washingMachine.doorSwingClearanceCm);
    const z2 = cmToM(washingMachine.z);
    const y = cmToM(2.6);
    const pts = [
      new THREE.Vector3(x1, y, z2),
      new THREE.Vector3(x1, y, z1),
      new THREE.Vector3(x2, y, z1),
      new THREE.Vector3(x2, y, z2),
      new THREE.Vector3(x1, y, z2),
    ];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: '#1d7a52',
      transparent: true,
      opacity: 0.72,
    });
    return new THREE.Line(geom, mat);
  }, [washingMachine]);

  return (
    <group>
      {/* Termosifone sotto finestra 75 cm */}
      <group>
        {Array.from({ length: 12 }).map((_, i) => (
          <BoxCm
            key={i}
            x={radiator.x + 2 + i * 5.6}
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

      {/* Doccia rettangolare 120 × 80 cm (quote esatte) */}
      <group>
        {/* Piatto doccia */}
        <BoxCm
          x={shower.x}
          y={1.5}
          z={shower.z}
          w={shower.w}
          h={shower.trayHeightCm}
          d={shower.d}
          color="#f4f6f7"
          roughness={0.28}
        />
        {/* Scarico lineare */}
        <BoxCm
          x={shower.x + 12}
          y={shower.trayHeightCm + 1.4}
          z={shower.z + 10}
          w={56}
          h={0.8}
          d={4}
          color="#7f878f"
          roughness={0.3}
          metalness={0.7}
        />
        {/* Vetro box doccia lato Sud (80 cm) */}
        <BoxCm
          x={shower.x}
          y={shower.trayHeightCm + 1.5}
          z={shower.z + shower.d - 2}
          w={shower.w}
          h={shower.glassHeightCm}
          d={2}
          color="#a8cfd9"
          opacity={0.28}
          transparent
          roughness={0.06}
          metalness={0.18}
          castShadow={false}
        />
        {/* Vetro box doccia lato Est (120 cm) */}
        <BoxCm
          x={shower.x + shower.w - 2}
          y={shower.trayHeightCm + 1.5}
          z={shower.z}
          w={2}
          h={shower.glassHeightCm}
          d={shower.d}
          color="#a8cfd9"
          opacity={0.28}
          transparent
          roughness={0.06}
          metalness={0.18}
          castShadow={false}
        />
        {/* Profili antracite box doccia */}
        <BoxCm x={shower.x + shower.w - 3} y={shower.trayHeightCm + 1.5} z={shower.z + shower.d - 3} w={3.5} h={shower.glassHeightCm} d={3.5} color="#2f343a" roughness={0.35} metalness={0.6} />
        <BoxCm x={shower.x} y={shower.trayHeightCm + shower.glassHeightCm - 1} z={shower.z + shower.d - 3} w={shower.w} h={3} d={3} color="#2f343a" roughness={0.35} metalness={0.6} />
        <BoxCm x={shower.x + shower.w - 3} y={shower.trayHeightCm + shower.glassHeightCm - 1} z={shower.z} w={3} h={3} d={shower.d} color="#2f343a" roughness={0.35} metalness={0.6} />
        {/* Colonna doccia & soffione su parete Ovest */}
        <BoxCm x={shower.x + 2} y={95} z={shower.z + 56} w={3.5} h={108} d={3.5} color="#cfd4da" roughness={0.22} metalness={0.85} />
        <BoxCm x={shower.x + 4} y={200} z={shower.z + 56} w={26} h={3} d={3.5} color="#cfd4da" roughness={0.22} metalness={0.85} />
        <mesh position={[cmToM(shower.x + 28), cmToM(198), cmToM(shower.z + 58)]}>
          <cylinderGeometry args={[0.11, 0.11, 0.015, 24]} />
          <meshStandardMaterial color="#cfd4da" roughness={0.2} metalness={0.88} />
        </mesh>
      </group>

      {/* Lavabo compatto su parete Est */}
      <group>
        <BoxCm x={sink.x} y={50} z={sink.z} w={sink.w} h={32} d={sink.d} color="#b89872" roughness={0.5} />
        <BoxCm x={sink.x - 1} y={82} z={sink.z - 1} w={sink.w + 1} h={4} d={sink.d + 2} color="#f7f7f5" roughness={0.22} />
        {/* Vasca lavabo */}
        <BoxCm x={sink.x + 4} y={85.2} z={sink.z + 5} w={28} h={1.2} d={40} color="#dce2e6" roughness={0.18} />
        {/* Miscelatore */}
        <BoxCm x={sink.x + 31} y={86} z={sink.z + 23.5} w={4} h={13} d={3} color="#cfd4da" roughness={0.2} metalness={0.88} />
        <BoxCm x={sink.x + 22} y={97} z={sink.z + 23.5} w={12} h={2.5} d={3} color="#cfd4da" roughness={0.2} metalness={0.88} />
        {/* Specchio bagno */}
        <BoxCm x={sink.x + sink.w - 2.5} y={108} z={sink.z + 2} w={2} h={72} d={sink.d - 4} color="#c3d4dc" roughness={0.08} metalness={0.88} />
      </group>

      {/* WC su parete Est */}
      <group>
        {/* Placca scarico a muro */}
        <BoxCm x={wc.x + wc.w - 1.5} y={102} z={wc.z + 10} w={1.5} h={14} d={18} color="#cfd4da" roughness={0.25} metalness={0.75} />
        {/* Corpo WC */}
        <BoxCm x={wc.x + 6} y={4} z={wc.z + 2} w={wc.w - 6} h={36} d={wc.d - 4} color="#f5f6f7" roughness={0.2} />
        {/* Sedile/coperchio */}
        <BoxCm x={wc.x + 3} y={40} z={wc.z + 1} w={wc.w - 8} h={4} d={wc.d - 2} color="#ffffff" roughness={0.18} />
      </group>

      {/* Bidet su parete Est */}
      <group>
        <BoxCm x={bidet.x + 6} y={4} z={bidet.z + 2} w={bidet.w - 6} h={35} d={bidet.d - 4} color="#f5f6f7" roughness={0.2} />
        <BoxCm x={bidet.x + 12} y={38.5} z={bidet.z + 6} w={28} h={1.6} d={26} color="#e2e7ea" roughness={0.16} />
        <BoxCm x={bidet.x + 42} y={39} z={bidet.z + 17} w={8} h={8} d={4} color="#cfd4da" roughness={0.2} metalness={0.88} />
      </group>

      {/* ================================================================= */}
      {/* LAVATRICE RUOTATA DI 90° (oblò rivolto a Nord -Z)                 */}
      {/* ================================================================= */}
      <group>
        {/* Corpo lavatrice */}
        <BoxCm
          x={washingMachine.x}
          y={0}
          z={washingMachine.z}
          w={washingMachine.w}
          h={washingMachine.h}
          d={washingMachine.d}
          color="#f3f4f6"
          roughness={0.26}
          metalness={0.08}
        />
        {/* Pannello comandi superiore frontale (lato Nord = z min) */}
        <BoxCm
          x={washingMachine.x + 3}
          y={68}
          z={washingMachine.z - 1}
          w={washingMachine.w - 6}
          h={13}
          d={2}
          color="#e0e3e7"
          roughness={0.3}
        />
        {/* Cassetto detersivo */}
        <BoxCm x={washingMachine.x + 6} y={71} z={washingMachine.z - 1.8} w={14} h={7} d={1} color="#c9ced4" roughness={0.35} />
        {/* Display digitale */}
        <BoxCm x={washingMachine.x + 38} y={71} z={washingMachine.z - 1.8} w={15} h={6} d={1} color="#1f242c" roughness={0.2} />
        {/* Manopola programmi */}
        <mesh
          position={[cmToM(washingMachine.x + 30), cmToM(74), cmToM(washingMachine.z - 2)]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.028, 0.028, 0.02, 18]} />
          <meshStandardMaterial color="#8f96a0" roughness={0.3} metalness={0.65} />
        </mesh>

        {/* OBLÒ FRONTALE RIVOLTO A NORD (-Z) */}
        <group position={[cmToM(washingMachine.x + 30), cmToM(39), cmToM(washingMachine.z - 1.2)]}>
          {/* Cornice esterna */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.175, 0.024, 14, 32]} />
            <meshStandardMaterial color="#2c3138" roughness={0.28} metalness={0.55} />
          </mesh>
          {/* Vetro oblò */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.015, 28]} />
            <meshStandardMaterial color="#2a3d4c" roughness={0.1} metalness={0.7} opacity={0.82} transparent />
          </mesh>
        </group>

        {/* Area verifica apertura oblò (45 cm liberi verso Nord) */}
        <BoxCm
          x={washingMachine.x}
          y={1.8}
          z={washingMachine.z - washingMachine.doorSwingClearanceCm}
          w={washingMachine.w}
          h={0.5}
          d={washingMachine.doorSwingClearanceCm}
          color="#1d7a52"
          opacity={0.14}
          transparent
          castShadow={false}
          receiveShadow={false}
        />
        <primitive object={clearanceOutline} />
      </group>
    </group>
  );
}
