import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  KITCHEN_FURNITURE,
  getBaseFurnitureRect,
  isFurnitureLocked,
  type CheckSeverity,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type LightingMode,
} from '../../data/floorplan';
import { createSoftGlowTexture } from '../../utils/pbrMaterials';
import { BoxCm } from './BoxCm';
import { EditableFurnitureGroup } from './EditableFurnitureGroup';

interface KitchenFurnitureProps {
  editMode: boolean;
  allowLongPress: boolean;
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
 * Cucina STRETTAMENTE LINEARE su UNA SOLA PARETE (parete Est, x = 210..270, z = 2..282).
 * INVARIATA — nessuna composizione ad angolo / a L / doppia.
 * Il blocco lineare è bloccato di default (sbloccabile dal pannello "Blocca mobile").
 */
export function KitchenFurniture({
  editMode,
  allowLongPress,
  lightingMode,
  selectedId,
  overrides,
  itemSeverities,
  onSelectItem,
  onDragStart,
  onLongPressActivate,
  onDragMove,
  onDragEnd,
}: KitchenFurnitureProps) {
  const { linearRun, fridge, table } = KITCHEN_FURNITURE;
  const glowTex = useMemo(() => createSoftGlowTexture(), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);
  const runX = linearRun.x;
  const depth = linearRun.depthCm;
  const counterH = linearRun.counterHeightCm;
  const wallBottom = linearRun.wallUnitBottomCm;
  const wallUnitH = linearRun.wallUnitHeightCm;
  const wallUnitD = linearRun.wallUnitDepthCm;

  const frontColor = '#ded8ce';
  const oakAccent = '#a9855c';
  const counterColor = '#33363b';
  const wallUnitColor = '#eae6de';

  const linearBase = getBaseFurnitureRect('linearKitchen', 275, 62);
  const fridgeBase = getBaseFurnitureRect('fridge', 275, 62);
  const tableBase = getBaseFurnitureRect('table', 275, 62);

  return (
    <group>
      {/* Blocco cucina lineare — INVARIATO, bloccato di default */}
      <EditableFurnitureGroup
        id="linearKitchen"
        baseRect={linearBase}
        heightCm={linearRun.tallHeightCm + 4}
        transform={overrides.linearKitchen}
        editMode={editMode}
        isSelected={selectedId === 'linearKitchen'}
        locked={isFurnitureLocked('linearKitchen', overrides)}
        severity={itemSeverities.linearKitchen}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        {/* Schienale / paraschizzi lungo la parete Est */}
        <BoxCm
          x={runX + depth - 1.5}
          y={counterH}
          z={62}
          w={1.5}
          h={wallBottom - counterH}
          d={220}
          color="#d7d2c8"
          roughness={0.42}
          castShadow={false}
        />

        {/* Moduli strictly linear su parete Est — INVARIATI */}
        {linearRun.modules.map((mod) => {
          if (mod.kind === 'tall-oven') {
            return (
              <group key={mod.id}>
                <BoxCm x={runX + 3} y={0} z={mod.z} w={depth - 3} h={10} d={mod.lengthCm} color="#2c2e33" roughness={0.5} />
                <BoxCm x={runX + 2} y={10} z={mod.z + 0.5} w={depth - 2} h={linearRun.tallHeightCm - 10} d={mod.lengthCm - 1} color={frontColor} roughness={0.45} />
                <BoxCm x={runX} y={linearRun.tallHeightCm} z={mod.z} w={depth} h={4} d={mod.lengthCm} color={oakAccent} roughness={0.55} />
                <BoxCm x={runX - 0.8} y={84} z={mod.z + 4} w={3} h={58} d={52} color="#1b1d20" roughness={0.18} metalness={0.6} />
                <BoxCm x={runX - 2.2} y={136} z={mod.z + 9} w={2} h={2} d={42} color="#c2c5ca" roughness={0.25} metalness={0.85} />
                <BoxCm x={runX - 0.8} y={148} z={mod.z + 4} w={3} h={36} d={52} color="#202327" roughness={0.2} metalness={0.55} />
                <BoxCm x={runX - 1.2} y={154} z={mod.z + 9} w={1} h={24} d={34} color="#0c0e11" roughness={0.08} metalness={0.85} />
                <BoxCm x={runX - 0.8} y={76} z={mod.z + 8} w={1.5} h={1.8} d={44} color="#3a3d42" roughness={0.35} metalness={0.6} />
              </group>
            );
          }

          return (
            <group key={mod.id}>
              <BoxCm x={runX + 4} y={0} z={mod.z} w={depth - 4} h={10} d={mod.lengthCm} color="#2c2e33" roughness={0.5} />
              <BoxCm x={runX + 1.5} y={10} z={mod.z + 0.5} w={depth - 1.5} h={counterH - 14} d={mod.lengthCm - 1} color={frontColor} roughness={0.45} />
              <BoxCm x={runX} y={counterH - 22} z={mod.z + 2} w={1.5} h={1.2} d={mod.lengthCm - 4} color="#968f84" roughness={0.5} />
              <BoxCm x={runX} y={counterH - 4} z={mod.z} w={depth} h={4} d={mod.lengthCm} color={counterColor} roughness={0.32} metalness={0.18} />

              <BoxCm
                x={runX + depth - wallUnitD}
                y={wallBottom}
                z={mod.z + 0.5}
                w={wallUnitD}
                h={wallUnitH}
                d={mod.lengthCm - 1}
                color={mod.kind === 'hob' ? '#d8d3ca' : wallUnitColor}
                roughness={0.42}
              />
              <BoxCm
                x={runX + depth - wallUnitD}
                y={wallBottom - 2}
                z={mod.z}
                w={wallUnitD}
                h={2}
                d={mod.lengthCm}
                color={oakAccent}
                roughness={0.55}
              />

              {mod.kind === 'sink' && (
                <group>
                  <BoxCm x={runX + 7} y={counterH - 0.5} z={mod.z + 10} w={46} h={1.4} d={60} color="#17191c" roughness={0.38} metalness={0.15} />
                  <BoxCm x={runX + 10} y={counterH - 0.1} z={mod.z + 13} w={40} h={0.6} d={54} color="#0b0c0e" roughness={0.25} metalness={0.2} />
                  <BoxCm x={runX + 52} y={counterH} z={mod.z + 39} w={4} h={28} d={4} color="#26292e" roughness={0.28} metalness={0.75} />
                  <BoxCm x={runX + 36} y={counterH + 26} z={mod.z + 39} w={20} h={3.5} d={3.5} color="#26292e" roughness={0.28} metalness={0.75} />
                  <BoxCm x={runX + 36} y={counterH + 21} z={mod.z + 39} w={3} h={6} d={3.5} color="#26292e" roughness={0.28} metalness={0.75} />
                </group>
              )}

              {mod.kind === 'hob' && (
                <group>
                  <BoxCm x={runX + 8} y={counterH} z={mod.z + 8} w={46} h={1.4} d={64} color="#202327" roughness={0.24} metalness={0.55} />
                  {[
                    [runX + 19, mod.z + 22],
                    [runX + 41, mod.z + 22],
                    [runX + 19, mod.z + 54],
                    [runX + 41, mod.z + 54],
                  ].map(([bx, bz], idx) => (
                    <group key={idx}>
                      <BoxCm x={bx - 7} y={counterH + 1.4} z={bz - 7} w={14} h={1.8} d={14} color="#111315" roughness={0.6} metalness={0.35} />
                      <mesh position={[bx * 0.01, (counterH + 2.2) * 0.01, bz * 0.01]}>
                        <cylinderGeometry args={[0.042, 0.046, 0.022, 16]} />
                        <meshStandardMaterial color="#3b4048" roughness={0.3} metalness={0.8} />
                      </mesh>
                    </group>
                  ))}
                  <BoxCm
                    x={runX + depth - 42}
                    y={wallBottom - 8}
                    z={mod.z + 5}
                    w={42}
                    h={8}
                    d={70}
                    color="#3b3e44"
                    roughness={0.35}
                    metalness={0.65}
                  />
                </group>
              )}
            </group>
          );
        })}

        {/* Barra LED calda sottopensile (3200K) + alone morbido sullo schienale in modalità Notte */}
        <group>
          <mesh position={[(runX + depth - 24 + 1.3) * 0.01, (wallBottom - 2.2) * 0.01, (63 + 108) * 0.01]}>
            <boxGeometry args={[0.026, 0.012, 2.16]} />
            <meshStandardMaterial
              color={lightingMode === 'evening' ? '#ffe4b8' : '#e6ddd0'}
              emissive="#ffb35c"
              emissiveIntensity={lightingMode === 'evening' ? 3.2 : 0.45}
              roughness={0.28}
            />
          </mesh>
          <mesh
            position={[(runX + depth - 2.0) * 0.01, (wallBottom - 26) * 0.01, (63 + 108) * 0.01]}
            rotation={[0, -Math.PI / 2, 0]}
          >
            <planeGeometry args={[2.32, 0.56]} />
            <meshBasicMaterial
              map={glowTex}
              color="#ffba6b"
              transparent
              opacity={lightingMode === 'evening' ? 0.52 : 0.08}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      </EditableFurnitureGroup>

      {/* FRIGORIFERO libero lato sinistro (Ovest) — modificabile */}
      <EditableFurnitureGroup
        id="fridge"
        baseRect={fridgeBase}
        heightCm={fridge.h}
        transform={overrides.fridge}
        editMode={editMode}
        isSelected={selectedId === 'fridge'}
        locked={isFurnitureLocked('fridge', overrides)}
        severity={itemSeverities.fridge}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={fridge.x} y={0} z={fridge.z} w={fridge.w} d={fridge.d} h={fridge.h} color="#bcc2c9" roughness={0.3} metalness={0.55} />
        <BoxCm x={fridge.x + fridge.w - 0.5} y={76} z={fridge.z + 2} w={1.2} h={1.6} d={fridge.d - 4} color="#4f545c" roughness={0.35} />
        <BoxCm x={fridge.x + fridge.w} y={90} z={fridge.z + fridge.d - 10} w={3.2} h={42} d={2.5} color="#42464c" roughness={0.28} metalness={0.75} />
        <BoxCm x={fridge.x + fridge.w} y={32} z={fridge.z + fridge.d - 10} w={3.2} h={28} d={2.5} color="#42464c" roughness={0.28} metalness={0.75} />
      </EditableFurnitureGroup>

      {/* TAVOLO COMPATTO libero lato sinistro + 2 sedie — modificabile */}
      <EditableFurnitureGroup
        id="table"
        baseRect={tableBase}
        heightCm={table.h}
        transform={overrides.table}
        editMode={editMode}
        isSelected={selectedId === 'table'}
        locked={isFurnitureLocked('table', overrides)}
        severity={itemSeverities.table}
        onSelect={onSelectItem}
        onDragStart={onDragStart}
        onLongPressActivate={onLongPressActivate}
        allowLongPress={allowLongPress}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      >
        <BoxCm x={table.x} y={table.h - 3.5} z={table.z} w={table.w} h={3.5} d={table.d} color="#b78f63" roughness={0.48} />
        {[
          [table.x + 4, table.z + 4],
          [table.x + table.w - 8, table.z + 4],
          [table.x + 4, table.z + table.d - 8],
          [table.x + table.w - 8, table.z + table.d - 8],
        ].map(([lx, lz], i) => (
          <BoxCm key={i} x={lx} y={0} z={lz} w={4} h={table.h - 3.5} d={4} color="#2c2f35" roughness={0.4} metalness={0.5} />
        ))}

        {/* Sedia Nord */}
        <group>
          <BoxCm x={table.x + 18} y={44} z={table.z - 22} w={38} h={3.5} d={36} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 18} y={47} z={table.z - 22} w={38} h={34} d={3.5} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 20} y={0} z={table.z - 20} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z - 20} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 20} y={0} z={table.z + 9} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z + 9} w={3} h={44} d={3} color="#2c2f35" />
        </group>

        {/* Sedia Sud */}
        <group>
          <BoxCm x={table.x + 18} y={44} z={table.z + table.d - 14} w={38} h={3.5} d={36} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 18} y={47} z={table.z + table.d + 18.5} w={38} h={34} d={3.5} color="#44484f" roughness={0.62} />
          <BoxCm x={table.x + 20} y={0} z={table.z + table.d - 12} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z + table.d - 12} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 20} y={0} z={table.z + table.d + 17} w={3} h={44} d={3} color="#2c2f35" />
          <BoxCm x={table.x + 51} y={0} z={table.z + table.d + 17} w={3} h={44} d={3} color="#2c2f35" />
        </group>
      </EditableFurnitureGroup>
    </group>
  );
}
