import type { ReactNode } from 'react';
import type * as THREE from 'three';
import { cmToM } from '../../data/floorplan';

interface BoxCmProps {
  x: number;
  y?: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  transparent?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  map?: THREE.Texture;
  bumpMap?: THREE.Texture;
  bumpScale?: number;
  polygonOffset?: boolean;
  polygonOffsetFactor?: number;
  children?: ReactNode;
  onClick?: () => void;
}

/**
 * Helper che posiziona un parallelepipedo usando coordinate in CENTIMETRI
 * dove (x, y, z) è lo spigolo minimo (Nord-Ovest-Basso).
 */
export function BoxCm({
  x,
  y = 0,
  z,
  w,
  h,
  d,
  color,
  roughness = 0.72,
  metalness = 0.04,
  opacity = 1,
  transparent = false,
  castShadow = true,
  receiveShadow = true,
  map,
  bumpMap,
  bumpScale = 0.004,
  polygonOffset = false,
  polygonOffsetFactor = 0,
  children,
  onClick,
}: BoxCmProps) {
  return (
    <mesh
      position={[cmToM(x + w / 2), cmToM(y + h / 2), cmToM(z + d / 2)]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
    >
      <boxGeometry args={[cmToM(w), cmToM(h), cmToM(d)]} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        opacity={opacity}
        transparent={transparent || opacity < 1}
        map={map}
        bumpMap={bumpMap}
        bumpScale={bumpMap ? bumpScale : 0}
        polygonOffset={polygonOffset}
        polygonOffsetFactor={polygonOffsetFactor}
      />
      {children}
    </mesh>
  );
}
