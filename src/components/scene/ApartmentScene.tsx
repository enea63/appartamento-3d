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
  type BedsideMode,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type LightingMode,
  type RoomId,
  type ViewMode,
  type WalkPresetId,
  type WallMode,
} from '../../data/floorplan';
import { Structure } from './Structure';
import { KitchenFurniture } from './KitchenFurniture';
import { BathroomFurniture } from './BathroomFurniture';
import { BedroomFurniture } from './BedroomFurniture';
import { ElectricalFixtures } from './ElectricalFixtures';
import { LabelsAndAlerts } from './LabelsAndAlerts';
import { FirstPersonController, type WalkInput } from './FirstPersonController';

interface ApartmentSceneProps {
  activeRoom: RoomId;
  transitionNonce: number;
  wallMode: WallMode;
  showLabels: boolean;
  awningOpen: boolean;
  lightingMode: LightingMode;
  bedsideMode: BedsideMode;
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
  onLongPressActivate: (id: EditableFurnitureId) => void;
  onDragMove: (id: EditableFurnitureId, dxCm: number, dzCm: number) => void;
  onDragEnd: () => void;
}

/** Environment map procedurale leggera via RoomEnvironment per riflessi realistici su specchi, vetri e metalli */
function StudioEnvironment({ lightingMode }: { lightingMode: LightingMode }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    if ('environmentIntensity' in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
        lightingMode === 'evening' ? 0.18 : 0.45;
    }
  }, [scene, lightingMode]);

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
  lightingMode,
  bedsideMode,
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
  onLongPressActivate,
  onDragMove,
  onDragEnd,
}: ApartmentSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const effectiveWallMode: WallMode = viewMode === 'walk' ? 'full' : wallMode;
  const isEvening = lightingMode === 'evening';
  const allowLongPress = viewMode === 'orbit';
  const bgHex = isEvening ? '#171a22' : '#eae5dc';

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
          toneMappingExposure: isEvening ? 1.08 : 1.03,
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
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 26, 54]} />

        <StudioEnvironment lightingMode={lightingMode} />

        {/* Illuminazione Giorno / Sera (3000K-3500K in Sera) */}
        <hemisphereLight
          args={
            isEvening
              ? ['#3b4968', '#261e19', viewMode === 'walk' ? 0.34 : 0.28]
              : ['#fffdf8', '#c8beb0', viewMode === 'walk' ? 1.1 : 0.86]
          }
        />
        <directionalLight
          position={[8.2, 13.8, 7.2]}
          intensity={isEvening ? 0.26 : 1.45}
          color={isEvening ? '#8ea5cc' : '#fff7e8'}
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
        {/* Luce naturale finestra Nord (lunare tenue in Sera) */}
        <directionalLight
          position={[4.5, 4.2, -9.5]}
          intensity={isEvening ? 0.14 : 0.62}
          color={isEvening ? '#6d88ba' : '#e5f0ff'}
        />
        {/* Rimbalzo caldo interno */}
        <directionalLight
          position={[-6.5, 6.5, 3.5]}
          intensity={isEvening ? 0.12 : 0.34}
          color={isEvening ? '#52443a' : '#f8ede0'}
        />

        {/* Luci calde interne ~3000K-3300K (attive in Sera e potenziate in Walk) */}
        {(isEvening || viewMode === 'walk') && (
          <>
            {/* Retroilluminazione testiera letto (3000K) */}
            <pointLight
              position={[cmToM(808 + (overrides.bed?.dxCm ?? 0)), cmToM(114), cmToM(161 + (overrides.bed?.dzCm ?? 0))]}
              intensity={isEvening ? 2.6 : 0.55}
              distance={5.5}
              decay={2}
              color="#ffae5a"
            />
            {/* Scrivania PC (zona monitor e tastiera) */}
            <pointLight
              position={[cmToM(560), cmToM(132), cmToM(-45)]}
              intensity={isEvening ? 2.0 : 0.45}
              distance={5.0}
              decay={2}
              color="#ffd69e"
            />
            {/* Cucina lineare (sottopensile calda) */}
            <pointLight
              position={[cmToM(188), cmToM(178), cmToM(168)]}
              intensity={isEvening ? 3.2 : 0.85}
              distance={6.8}
              decay={2}
              color="#ffdca8"
            />
            {/* Bagno */}
            <pointLight
              position={[cmToM(352), cmToM(210), cmToM(120)]}
              intensity={isEvening ? 2.6 : 0.8}
              distance={5.8}
              decay={2}
              color="#fff0d6"
            />
            {/* Disimpegno / ingresso */}
            <pointLight
              position={[cmToM(364), cmToM(215), cmToM(325)]}
              intensity={isEvening ? 2.1 : 0.45}
              distance={5.2}
              decay={2}
              color="#ffe2b5"
            />
            {/* Camera luce diffusa calda di complemento */}
            <pointLight
              position={[cmToM(640), cmToM(220), cmToM(165)]}
              intensity={isEvening ? 2.2 : 0.75}
              distance={7.5}
              decay={2}
              color="#ffdfae"
            />
          </>
        )}

        <ContactShadows
          position={[cmToM(405), cmToM(-18.1), cmToM(118)]}
          opacity={isEvening ? 0.55 : 0.36}
          scale={20}
          blur={2.4}
          far={4.2}
          resolution={256}
          color={isEvening ? '#090b10' : '#352f27'}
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

        <ElectricalFixtures wallMode={effectiveWallMode} lightingMode={lightingMode} />

        <KitchenFurniture
          editMode={editMode && viewMode === 'orbit'}
          allowLongPress={allowLongPress}
          lightingMode={lightingMode}
          selectedId={selectedFurnitureId}
          overrides={overrides}
          itemSeverities={analysis.itemSeverities}
          onSelectItem={onSelectFurniture}
          onDragStart={onDragStart}
          onLongPressActivate={onLongPressActivate}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
        <BathroomFurniture
          editMode={editMode && viewMode === 'orbit'}
          allowLongPress={allowLongPress}
          selectedId={selectedFurnitureId}
          overrides={overrides}
          itemSeverities={analysis.itemSeverities}
          onSelectItem={onSelectFurniture}
          onDragStart={onDragStart}
          onLongPressActivate={onLongPressActivate}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
        <BedroomFurniture
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          bedsideMode={bedsideMode}
          lightingMode={lightingMode}
          allowLongPress={allowLongPress}
          analysis={analysis}
          editMode={editMode && viewMode === 'orbit'}
          selectedId={selectedFurnitureId}
          overrides={overrides}
          onSelectItem={onSelectFurniture}
          onDragStart={onDragStart}
          onLongPressActivate={onLongPressActivate}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />

        <LabelsAndAlerts
          visible={showLabels && viewMode === 'orbit'}
          activeRoom={activeRoom}
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          bedsideMode={bedsideMode}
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
            bedsideMode={bedsideMode}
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
