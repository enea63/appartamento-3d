import { useEffect, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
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
  const effectiveWallMode: WallMode = viewMode === 'walk' ? 'full' : wallMode;

  return (
    <div className="canvas-layer">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 38, near: 0.05, far: 80, position: [4.05, 6.8, 9.2] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#f2efe9']} />
        <fog attach="fog" args={['#f2efe9', 26, 52]} />

        {/* Illuminazione studio + rimbalzo luce finestra Nord + fill Walk */}
        <hemisphereLight args={['#fffdf9', '#c8c0b4', viewMode === 'walk' ? 1.18 : 0.94]} />
        <directionalLight
          position={[8.5, 13.5, 7.5]}
          intensity={1.36}
          color="#fffaf0"
          castShadow
          shadow-mapSize={[1536, 1536]}
          shadow-camera-left={-7}
          shadow-camera-right={10}
          shadow-camera-top={8}
          shadow-camera-bottom={-6}
          shadow-camera-near={1}
          shadow-camera-far={30}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-6, 7, -5]} intensity={0.44} color="#dce8f5" />
        {/* Rimbalzo morbido luce naturale dalla finestra Nord (122 cm) verso lo specchio armadio */}
        <directionalLight position={[6.3, 2.4, -2.5]} intensity={0.38} color="#edf5ff" />

        {viewMode === 'walk' && (
          <>
            <pointLight position={[1.3, 2.35, 1.5]} intensity={0.9} distance={7} color="#fff6e6" />
            <pointLight position={[3.6, 2.35, 1.3]} intensity={0.9} distance={6} color="#f5f8fc" />
            <pointLight position={[6.5, 2.35, 1.5]} intensity={1.0} distance={8} color="#fff6e8" />
          </>
        )}

        <ContactShadows
          position={[cmToM(405), cmToM(-18.1), cmToM(128)]}
          opacity={0.34}
          scale={19}
          blur={2.2}
          far={4}
          resolution={256}
          color="#3b362e"
        />

        <Structure
          wallMode={effectiveWallMode}
          activeRoom={activeRoom}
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
    </div>
  );
}
