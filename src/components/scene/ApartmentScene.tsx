import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CAMERA_PRESETS,
  cmToM,
  type ApartmentAnalysis,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type RoomId,
  type ViewMode,
  type WalkPresetId,
  type WallMode,
} from '../../data/floorplan';
import { Structure } from './Structure';
import { KitchenFurniture } from './KitchenFurniture';
import { BathroomFurniture } from './BathroomFurniture';
import { BedroomFurniture } from './BedroomFurniture';
import { LabelsAndAlerts } from './LabelsAndAlerts';
import { FirstPersonController, type WalkInput } from './FirstPersonController';

interface ApartmentSceneProps {
  activeRoom: RoomId;
  transitionNonce: number;
  wallMode: WallMode;
  showLabels: boolean;
  awningOpen: boolean;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  analysis: ApartmentAnalysis;
  editMode: boolean;
  selectedFurnitureId: EditableFurnitureId | null;
  overrides: FurnitureOverrides;
  isDraggingFurniture: boolean;
  viewMode: ViewMode;
  walkPreset: WalkPresetId;
  walkNonce: number;
  walkFov: number;
  walkPassthrough: boolean;
  walkInputRef: MutableRefObject<WalkInput>;
  onSelectRoom: (room: RoomId) => void;
  onSelectFurniture: (id: EditableFurnitureId) => void;
  onDragStart: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
}

/** Environment map procedurale leggera via RoomEnvironment per riflessi realistici su specchi, vetri e metalli */
function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.45;
    }
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene]);

  return null;
}

function CameraRig({
  activeRoom,
  transitionNonce,
  orbitEnabled,
}: {
  activeRoom: RoomId;
  transitionNonce: number;
  orbitEnabled: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();
  const isTransitioningRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === activeRoom) ?? CAMERA_PRESETS[0];
    const baseTarget = new THREE.Vector3(
      cmToM(preset.targetCm[0]),
      cmToM(preset.targetCm[1]),
      cmToM(preset.targetCm[2])
    );
    const basePos = new THREE.Vector3(
      cmToM(preset.positionCm[0]),
      cmToM(preset.positionCm[1]),
      cmToM(preset.positionCm[2])
    );

    const aspect = size.width / Math.max(1, size.height);
    if (aspect < 1.0) {
      const distanceScale =
        activeRoom === 'full' ? Math.min(2.2, 1.18 / aspect) : Math.min(1.65, 1.02 / aspect);
      const offset = basePos.clone().sub(baseTarget).multiplyScalar(distanceScale);
      basePos.copy(baseTarget).add(offset);
    }

    desiredPosRef.current.copy(basePos);
    desiredTargetRef.current.copy(baseTarget);

    if (transitionNonce === 0) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
    } else {
      isTransitioningRef.current = true;
    }
  }, [activeRoom, transitionNonce, camera, size.width, size.height]);

  useFrame((_, delta) => {
    if (!isTransitioningRef.current || !controlsRef.current || !orbitEnabled) return;
    const t = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPosRef.current, t);
    controlsRef.current.target.lerp(desiredTargetRef.current, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.03 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.03
    ) {
      camera.position.copy(desiredPosRef.current);
      controlsRef.current.target.copy(desiredTargetRef.current);
      controlsRef.current.update();
      isTransitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.8}
      zoomSpeed={0.95}
      panSpeed={0.85}
      minPolarAngle={0.1}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minDistance={2.2}
      maxDistance={26}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        isTransitioningRef.current = false;
      }}
    />
  );
}

export function ApartmentScene({
  activeRoom,
  transitionNonce,
  wallMode,
  showLabels,
  awningOpen,
  wardrobeWidthCm,
  wardrobeDepthCm,
  analysis,
  editMode,
  selectedFurnitureId,
  overrides,
  isDraggingFurniture,
  viewMode,
  walkPreset,
  walkNonce,
  walkFov,
  walkPassthrough,
  walkInputRef,
  onSelectRoom,
  onSelectFurniture,
  onDragStart,
  onDragMove,
  onDragEnd,
}: ApartmentSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const effectiveWallMode: WallMode = viewMode === 'walk' ? 'full' : wallMode;

  return (
    <div className="canvas-layer">
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{ fov: 38, near: 0.05, far: 80, position: [4.05, 7.6, 9.8] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.03,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          const handleRestored = () => {
            setContextLost(false);
          };
          dom.addEventListener('webglcontextlost', handleLost, false);
          dom.addEventListener('webglcontextrestored', handleRestored, false);
        }}
      >
        <color attach="background" args={['#eae5dc']} />
        <fog attach="fog" args={['#eae5dc', 26, 54]} />

        <StudioEnvironment />

        {/* Illuminazione cinematografica morbida da studio architettonico */}
        <hemisphereLight args={['#fffdf8', '#c8beb0', viewMode === 'walk' ? 1.1 : 0.86]} />
        <directionalLight
          position={[8.2, 13.8, 7.2]}
          intensity={1.45}
          color="#fff7e8"
          castShadow
          shadow-mapSize={[1536, 1536]}
          shadow-camera-left={-7.5}
          shadow-camera-right={10.5}
          shadow-camera-top={8.5}
          shadow-camera-bottom={-6.5}
          shadow-camera-near={1}
          shadow-camera-far={30}
          shadow-bias={-0.0003}
          shadow-normalBias={0.02}
        />
        {/* Luce naturale morbida dalla finestra Nord */}
        <directionalLight position={[4.5, 4.2, -9.5]} intensity={0.62} color="#e5f0ff" />
        {/* Rimbalzo caldo interno laterale */}
        <directionalLight position={[-6.5, 6.5, 3.5]} intensity={0.34} color="#f8ede0" />

        {viewMode === 'walk' && (
          <>
            <pointLight position={[1.3, 2.35, 1.5]} intensity={0.85} distance={7} color="#fff6e6" />
            <pointLight position={[3.6, 2.35, 1.3]} intensity={0.85} distance={6} color="#f5f8fc" />
            <pointLight position={[6.5, 2.35, 1.5]} intensity={0.95} distance={8} color="#fff6e8" />
          </>
        )}

        <ContactShadows
          position={[cmToM(405), cmToM(-18.1), cmToM(118)]}
          opacity={0.36}
          scale={20}
          blur={2.4}
          far={4.2}
          resolution={256}
          color="#352f27"
        />

        <Structure
          wallMode={effectiveWallMode}
          activeRoom={activeRoom}
          awningOpen={awningOpen}
          disableRoomClick={editMode || viewMode === 'walk'}
          doorSwingSeverity={
            analysis.gaps.wardrobeToDoorSwingCm < -10
              ? 'collision'
              : analysis.gaps.wardrobeToDoorSwingCm < 2
                ? 'warning'
                : 'ok'
          }
          onSelectRoom={onSelectRoom}
        />

        <KitchenFurniture
          editMode={editMode && viewMode === 'orbit'}
          selectedId={selectedFurnitureId}
          overrides={overrides}
          itemSeverities={analysis.itemSeverities}
          onSelectItem={onSelectFurniture}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
        <BathroomFurniture
          editMode={editMode && viewMode === 'orbit'}
          selectedId={selectedFurnitureId}
          overrides={overrides}
          itemSeverities={analysis.itemSeverities}
          onSelectItem={onSelectFurniture}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
        <BedroomFurniture
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          analysis={analysis}
          editMode={editMode && viewMode === 'orbit'}
          selectedId={selectedFurnitureId}
          overrides={overrides}
          onSelectItem={onSelectFurniture}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />

        <LabelsAndAlerts
          visible={showLabels && viewMode === 'orbit'}
          activeRoom={activeRoom}
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          overrides={overrides}
          analysis={analysis}
          editMode={editMode && viewMode === 'orbit'}
          selectedFurnitureId={selectedFurnitureId}
          onSelectRoom={onSelectRoom}
        />

        {viewMode === 'orbit' ? (
          <CameraRig
            activeRoom={activeRoom}
            transitionNonce={transitionNonce}
            orbitEnabled={!isDraggingFurniture}
          />
        ) : (
          <FirstPersonController
            active={true}
            presetId={walkPreset}
            presetNonce={walkNonce}
            walkFov={walkFov}
            passthrough={walkPassthrough}
            walkInputRef={walkInputRef}
            wardrobeWidthCm={wardrobeWidthCm}
            wardrobeDepthCm={wardrobeDepthCm}
            overrides={overrides}
          />
        )}
      </Canvas>

      {contextLost && (
        <div className="webgl-lost-banner" role="alert">
          Contesto WebGL interrotto. Ripristino automatico in corso…
        </div>
      )}
    </div>
  );
}
