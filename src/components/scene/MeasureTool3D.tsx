import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { cmToM, type MeasurePointCm } from '../../data/floorplan';

interface MeasureTool3DProps {
  active: boolean;
  points: [MeasurePointCm | null, MeasurePointCm | null];
  onPickPoint: (pt: MeasurePointCm) => void;
}

const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -cmToM(1.6));
const TAP_MAX_MS = 1200;
const TAP_MAX_PX = 12;

/**
 * Strumento "Metro" (Tap A → Tap B):
 * - Intercetta tap puliti (< 1200 ms, spostamento < 12 px) così OrbitControls
 *   continua a ruotare/zoomare normalmente anche su software WebGL o touch lenti.
 * - Usa listener in fase capture (`pointerup` + fallback `click`) verificando
 *   `e.target === dom` per non scattare sui badge HTML.
 * - Ignora i mesh del metro (`userData.ignoreMeasure = true`) e piani ombra/helper.
 * - Fallback sul piano pavimento y = 1.6 cm se il raggio non colpisce arredi/muri.
 */
export function MeasureTool3D({ active, points, onPickPoint }: MeasureTool3DProps) {
  const { gl, camera, scene } = useThree();
  const downRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const lastHandledTapMsRef = useRef<number>(0);
  const lastWasDragRef = useRef<boolean>(false);
  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcRef = useRef(new THREE.Vector2());
  const fallbackPt = useRef(new THREE.Vector3());
  const tmpWorldPos = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!active) return;
    const dom = gl.domElement;

    const pickAtClient = (clientX: number, clientY: number) => {
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndcRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(ndcRef.current, camera);

      const candidates: THREE.Mesh[] = [];
      scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (cur.userData?.ignoreMeasure || !cur.visible) return;
          cur = cur.parent;
        }
        obj.getWorldPosition(tmpWorldPos.current);
        if (tmpWorldPos.current.y < -0.005) return;
        const mat = obj.material;
        if (Array.isArray(mat)) {
          if (mat.every((m) => m.transparent && m.opacity < 0.08)) return;
        } else if (mat && mat.transparent && mat.opacity < 0.08) {
          return;
        }
        candidates.push(obj);
      });

      let chosen: THREE.Vector3 | null = null;
      try {
        const hits = raycasterRef.current.intersectObjects(candidates, false);
        if (hits.length > 0) {
          chosen = hits[0].point;
        }
      } catch {
        // Fallback sul piano pavimento se un mesh custom non espone bounds validi
      }

      if (!chosen) {
        if (raycasterRef.current.ray.intersectPlane(FLOOR_PLANE, fallbackPt.current)) {
          chosen = fallbackPt.current;
        }
      }
      if (!chosen) return;

      onPickPoint({
        x: Math.round(chosen.x / 0.01),
        z: Math.round(chosen.z / 0.01),
        y: Math.max(1.6, Math.round(chosen.y / 0.01)),
      });
    };

    const onDown = (e: PointerEvent) => {
      if (e.target !== dom) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      downRef.current = { t: performance.now(), x: e.clientX, y: e.clientY };
      lastWasDragRef.current = false;
    };

    const onUp = (e: PointerEvent) => {
      const d = downRef.current;
      downRef.current = null;
      if (!d) return;
      const dt = performance.now() - d.t;
      const distPx = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (distPx > TAP_MAX_PX) {
        lastWasDragRef.current = true;
        return;
      }
      if (dt <= TAP_MAX_MS) {
        lastWasDragRef.current = false;
        lastHandledTapMsRef.current = performance.now();
        pickAtClient(e.clientX, e.clientY);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (e.target !== dom) return;
      const wasDrag = lastWasDragRef.current;
      lastWasDragRef.current = false;
      if (wasDrag) return;
      if (performance.now() - lastHandledTapMsRef.current > 180) {
        lastHandledTapMsRef.current = performance.now();
        pickAtClient(e.clientX, e.clientY);
      }
    };

    dom.addEventListener('pointerdown', onDown, true);
    dom.addEventListener('pointerup', onUp, true);
    dom.addEventListener('click', onClick, true);
    return () => {
      dom.removeEventListener('pointerdown', onDown, true);
      dom.removeEventListener('pointerup', onUp, true);
      dom.removeEventListener('click', onClick, true);
    };
  }, [active, gl, camera, scene, onPickPoint]);

  const [ptA, ptB] = points;

  const lineObj = useMemo(() => {
    if (!ptA || !ptB) return null;
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(cmToM(ptA.x), cmToM(Math.max(4, ptA.y + 2)), cmToM(ptA.z)),
      new THREE.Vector3(cmToM(ptB.x), cmToM(Math.max(4, ptB.y + 2)), cmToM(ptB.z)),
    ]);
    const mat = new THREE.LineBasicMaterial({ color: '#f5b962', depthTest: false, transparent: true, opacity: 0.96 });
    const l = new THREE.Line(geom, mat);
    l.renderOrder = 999;
    l.userData.ignoreMeasure = true;
    return l;
  }, [ptA, ptB]);

  useEffect(() => {
    return () => {
      if (lineObj) {
        lineObj.geometry.dispose();
        (lineObj.material as THREE.Material).dispose();
      }
    };
  }, [lineObj]);

  if (!ptA && !ptB) return null;

  const planDistCm = ptA && ptB ? Math.round(Math.hypot(ptB.x - ptA.x, ptB.z - ptA.z)) : 0;
  const dxCm = ptA && ptB ? Math.abs(Math.round(ptB.x - ptA.x)) : 0;
  const dzCm = ptA && ptB ? Math.abs(Math.round(ptB.z - ptA.z)) : 0;

  return (
    <group userData={{ ignoreMeasure: true }}>
      {ptA && (
        <group position={[cmToM(ptA.x), cmToM(Math.max(3, ptA.y + 1.5)), cmToM(ptA.z)]} userData={{ ignoreMeasure: true }}>
          <mesh userData={{ ignoreMeasure: true }} renderOrder={1000}>
            <sphereGeometry args={[0.06, 16, 16]} />
            <meshBasicMaterial color="#e07a3d" depthTest={false} />
          </mesh>
          <Html position={[0, 0.16, 0]} center zIndexRange={[15, 0]}>
            <div className="measure-pin">A</div>
          </Html>
        </group>
      )}

      {ptB && (
        <group position={[cmToM(ptB.x), cmToM(Math.max(3, ptB.y + 1.5)), cmToM(ptB.z)]} userData={{ ignoreMeasure: true }}>
          <mesh userData={{ ignoreMeasure: true }} renderOrder={1000}>
            <sphereGeometry args={[0.06, 16, 16]} />
            <meshBasicMaterial color="#3c9ae0" depthTest={false} />
          </mesh>
          <Html position={[0, 0.16, 0]} center zIndexRange={[15, 0]}>
            <div className="measure-pin b">B</div>
          </Html>
        </group>
      )}

      {lineObj && <primitive object={lineObj} />}

      {ptA && ptB && (
        <Html
          position={[
            cmToM((ptA.x + ptB.x) / 2),
            cmToM(Math.max(ptA.y, ptB.y) + 22),
            cmToM((ptA.z + ptB.z) / 2),
          ]}
          center
          zIndexRange={[16, 0]}
        >
          <div className="measure-result-badge">
            {planDistCm} cm <span className="measure-delta">(ΔX {dxCm} · ΔZ {dzCm})</span>
          </div>
        </Html>
      )}
    </group>
  );
}
