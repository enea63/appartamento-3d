import { useEffect, useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  LOAD_BEARING_PILLAR,
  ROOMS,
  WARDROBE_DEFAULTS,
  cmToM,
  getNearestObstacleMeasurement,
  getTransformedItemRect,
  type ApartmentAnalysis,
  type BathSinkMode,
  type BedsideMode,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type RoomId,
} from '../../data/floorplan';

interface LabelsAndAlertsProps {
  visible: boolean;
  activeRoom: RoomId;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  bedsideMode: BedsideMode;
  bathSinkMode: BathSinkMode;
  overrides: FurnitureOverrides;
  analysis: ApartmentAnalysis;
  editMode: boolean;
  measureMode?: boolean;
  selectedFurnitureId: EditableFurnitureId | null;
  onSelectRoom: (room: RoomId) => void;
}

const LABEL_Z_RANGE: [number, number] = [10, 0];

/** Linea di quota 3D live tra il mobile selezionato e il muro/ostacolo più vicino */
function LiveDimensionLine({
  selectedId,
  wardrobeWidthCm,
  wardrobeDepthCm,
  bedsideMode,
  bathSinkMode,
  overrides,
}: {
  selectedId: EditableFurnitureId;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  bedsideMode: BedsideMode;
  bathSinkMode: BathSinkMode;
  overrides: FurnitureOverrides;
}) {
  const measurement = useMemo(
    () =>
      getNearestObstacleMeasurement(
        selectedId,
        wardrobeWidthCm,
        wardrobeDepthCm,
        overrides,
        bedsideMode,
        bathSinkMode
      ),
    [selectedId, wardrobeWidthCm, wardrobeDepthCm, overrides, bedsideMode, bathSinkMode]
  );

  const lineObj = useMemo(() => {
    if (!measurement) return null;
    const [x1, z1] = measurement.fromCm;
    const [x2, z2] = measurement.toCm;
    const y = cmToM(6.5);
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * 6;
    const pz = (dx / len) * 6;

    const pts = [
      new THREE.Vector3(cmToM(x1), y, cmToM(z1)),
      new THREE.Vector3(cmToM(x2), y, cmToM(z2)),
      new THREE.Vector3(cmToM(x1 - px), y, cmToM(z1 - pz)),
      new THREE.Vector3(cmToM(x1 + px), y, cmToM(z1 + pz)),
      new THREE.Vector3(cmToM(x2 - px), y, cmToM(z2 - pz)),
      new THREE.Vector3(cmToM(x2 + px), y, cmToM(z2 + pz)),
    ];
    const geom = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: measurement.overlap ? '#c0352b' : measurement.gapCm < 15 ? '#d98218' : '#3a82d6',
      transparent: true,
      opacity: 0.96,
    });
    return new THREE.LineSegments(geom, mat);
  }, [measurement]);

  useEffect(() => {
    return () => {
      if (lineObj) {
        lineObj.geometry.dispose();
        (lineObj.material as THREE.Material).dispose();
      }
    };
  }, [lineObj]);

  if (!measurement || !lineObj) return null;

  const midX = (measurement.fromCm[0] + measurement.toCm[0]) / 2;
  const midZ = (measurement.fromCm[1] + measurement.toCm[1]) / 2;
  const shortTarget = measurement.targetLabel.replace(/\s*\([^)]*\)/g, '');
  const toneClass = measurement.overlap
    ? 'alert-collision'
    : measurement.gapCm < 15
      ? 'alert-warning'
      : 'live-ok';

  return (
    <group>
      <primitive object={lineObj} />
      <Html position={[cmToM(midX), cmToM(28), cmToM(midZ)]} center zIndexRange={[11, 0]}>
        <div className={`live-quota-label ${toneClass}`}>
          {measurement.overlap
            ? `⚠ ${measurement.gapCm} cm · ${shortTarget}`
            : `↔ ${measurement.gapCm} cm · ${shortTarget}`}
        </div>
      </Html>
    </group>
  );
}

export function LabelsAndAlerts({
  visible,
  activeRoom,
  wardrobeWidthCm,
  wardrobeDepthCm,
  bedsideMode,
  bathSinkMode,
  overrides,
  analysis,
  editMode,
  measureMode = false,
  selectedFurnitureId,
  onSelectRoom,
}: LabelsAndAlertsProps) {
  const showLiveQuota = editMode && selectedFurnitureId !== null;
  if (!visible && !showLiveQuota) return null;

  const roomLabelStyle = measureMode ? ({ pointerEvents: 'none' } as const) : undefined;
  const handleRoomClick = (room: RoomId) => {
    if (measureMode) return;
    onSelectRoom(room);
  };

  const wardrobe = getTransformedItemRect('wardrobe', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const washer = getTransformedItemRect('washer', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const fridge = getTransformedItemRect('fridge', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const table = getTransformedItemRect('table', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const pcDesk = getTransformedItemRect('pcDesk', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const bookcase = getTransformedItemRect('bookcase', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const daybed = getTransformedItemRect('daybed', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const wallMirror = getTransformedItemRect('wallMirror', wardrobeWidthCm, wardrobeDepthCm, overrides);

  const wardrobeAlertClass =
    analysis.wardrobeSeverity === 'collision'
      ? 'alert-collision'
      : analysis.wardrobeSeverity === 'warning'
        ? 'alert-warning'
        : '';

  const showRoomOverviewLabels = activeRoom === 'full';
  const showKitchenDetails = activeRoom === 'cucina';
  const showBathDetails = activeRoom === 'bagno';
  const showBedroomDetails = activeRoom === 'camera';
  const showHallDetails = activeRoom === 'disimpegno';

  return (
    <group>
      {showLiveQuota && selectedFurnitureId && (
        <LiveDimensionLine
          selectedId={selectedFurnitureId}
          wardrobeWidthCm={wardrobeWidthCm}
          wardrobeDepthCm={wardrobeDepthCm}
          bedsideMode={bedsideMode}
          bathSinkMode={bathSinkMode}
          overrides={overrides}
        />
      )}

      {visible && (
        <>
          {showRoomOverviewLabels && (
            <Html
              position={[cmToM(ROOMS.balcone.x + ROOMS.balcone.w / 2), cmToM(34), cmToM(-92)]}
              center
              zIndexRange={LABEL_Z_RANGE}
            >
              <div className="room-label" style={{ pointerEvents: 'none' }}>
                <div className="room-label-name">Balcone</div>
                <div className="room-label-dim">ringhiera dritta</div>
              </div>
            </Html>
          )}

          {(showRoomOverviewLabels || showKitchenDetails) && (
            <Html
              position={[cmToM(128), cmToM(showKitchenDetails ? 18 : 30), cmToM(showKitchenDetails ? 255 : 215)]}
              center
              zIndexRange={LABEL_Z_RANGE}
            >
              <div className="room-label" style={roomLabelStyle} onClick={() => handleRoomClick('cucina')}>
                <div className="room-label-name">Cucina</div>
                <div className="room-label-dim">270×292 cm</div>
              </div>
            </Html>
          )}

          {(showRoomOverviewLabels || showBathDetails) && (
            <Html
              position={[cmToM(364), cmToM(showBathDetails ? 14 : 30), cmToM(showBathDetails ? 186 : 138)]}
              center
              zIndexRange={LABEL_Z_RANGE}
            >
              <div className="room-label" style={roomLabelStyle} onClick={() => handleRoomClick('bagno')}>
                <div className="room-label-name">Bagno</div>
                <div className="room-label-dim">168×272 cm</div>
              </div>
            </Html>
          )}

          {(showRoomOverviewLabels || showHallDetails) && (
            <Html
              position={[cmToM(364), cmToM(26), cmToM(328)]}
              center
              zIndexRange={LABEL_Z_RANGE}
            >
              <div className="room-label" style={roomLabelStyle} onClick={() => handleRoomClick('disimpegno')}>
                <div className="room-label-name">Disimpegno</div>
                <div className="room-label-dim">168×90 · libero</div>
              </div>
            </Html>
          )}

          {(showRoomOverviewLabels || showBedroomDetails) && (
            <Html
              position={[cmToM(642), cmToM(28), cmToM(showBedroomDetails ? 148 : 32)]}
              center
              zIndexRange={LABEL_Z_RANGE}
            >
              <div className="room-label" style={roomLabelStyle} onClick={() => handleRoomClick('camera')}>
                <div className="room-label-name">Camera</div>
                <div className="room-label-dim">312×372 cm</div>
              </div>
            </Html>
          )}

          {/* Badge Armadio spostato più in basso e in alto sopra la fascia così non copre "Camera" */}
          {(showRoomOverviewLabels || showBedroomDetails) && (
            <Html
              position={[
                cmToM(wardrobe.x + wardrobe.w / 2),
                cmToM(WARDROBE_DEFAULTS.heightCm + 30),
                cmToM(wardrobe.z + wardrobe.d * 0.72),
              ]}
              center
              zIndexRange={LABEL_Z_RANGE}
            >
              <div className={`fixture-label ${wardrobeAlertClass}`}>
                Armadio {wardrobeWidthCm} cm
                {analysis.parkedOutsideIds.includes('wardrobe')
                  ? ' · fuori'
                  : analysis.gaps.wardrobeToDoorSwingCm < -10
                    ? ` · arco ${analysis.gaps.wardrobeToDoorSwingCm} cm`
                    : analysis.wardrobeSeverity === 'warning'
                      ? ` · ${analysis.gaps.wardrobeToDoorSwingCm < 2 ? `porta ${analysis.gaps.wardrobeToDoorSwingCm} cm` : `letto ${analysis.gaps.wardrobeToBedCm} cm`}`
                      : ' · OK'}
              </div>
            </Html>
          )}

          {showKitchenDetails && (
            <>
              <Html position={[cmToM(39), cmToM(196), cmToM(-44)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Caldaia</div>
              </Html>
              <Html position={[cmToM(238), cmToM(168), cmToM(142)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Cucina lineare (1 parete)</div>
              </Html>
              <Html position={[cmToM(fridge.x + fridge.w / 2), cmToM(208), cmToM(fridge.z + fridge.d / 2)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Frigorifero</div>
              </Html>
              <Html position={[cmToM(table.x + table.w / 2), cmToM(92), cmToM(table.z + table.d / 2)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Tavolo libero</div>
              </Html>
            </>
          )}

          {showBathDetails && (
            <>
              <Html position={[cmToM(washer.x + washer.w / 2), cmToM(108), cmToM(washer.z + washer.d / 2)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Lavatrice 90° · oblò Est</div>
              </Html>
              <Html position={[cmToM(408), cmToM(126), cmToM(232)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Walk-in 120×80</div>
              </Html>
              <Html position={[cmToM(422), cmToM(72), cmToM(108)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Respiro {analysis.gaps.bidetToShowerCm} cm</div>
              </Html>
              <Html
                position={[cmToM(bathSinkMode === 'shelf-slim' ? 305 : 290), cmToM(118), cmToM(bathSinkMode === 'shelf-slim' ? 148 : 170)]}
                center
                zIndexRange={LABEL_Z_RANGE}
              >
                <div className="fixture-label">
                  {bathSinkMode === 'shelf-slim'
                    ? `Mensola + Slim · ${analysis.gaps.bathSinkToShowerCm} cm`
                    : 'Porta-asciugamani'}
                </div>
              </Html>
            </>
          )}

          {showBedroomDetails && (
            <>
              <Html position={[cmToM(pcDesk.x + pcDesk.w / 2), cmToM(142), cmToM(pcDesk.z + pcDesk.d / 2)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">2×27" sospesi + canalina</div>
              </Html>
              <Html position={[cmToM(bookcase.x + bookcase.w / 2), cmToM(232), cmToM(bookcase.z + 28)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">Libreria ad angolo</div>
              </Html>
              <Html position={[cmToM(daybed.x + daybed.w / 2), cmToM(95), cmToM(daybed.z + daybed.d / 2)]} center zIndexRange={LABEL_Z_RANGE}>
                <div className="fixture-label">
                  {daybed.z > 250 ? 'Divano (parete Sud)' : 'Divano (a nicchia PC)'}
                </div>
              </Html>
              <Html
                position={[
                  cmToM(wallMirror.x < 500 ? wallMirror.x + 38 : wallMirror.x + wallMirror.w / 2),
                  cmToM(188),
                  cmToM(wallMirror.z + wallMirror.d / 2),
                ]}
                center
                zIndexRange={LABEL_Z_RANGE}
              >
                <div className="fixture-label">Specchio parete</div>
              </Html>
              <Html
                position={[
                  cmToM(LOAD_BEARING_PILLAR.x + LOAD_BEARING_PILLAR.w / 2 + 24),
                  cmToM(145),
                  cmToM(LOAD_BEARING_PILLAR.z + 12),
                ]}
                center
                zIndexRange={LABEL_Z_RANGE}
              >
                <div className="fixture-label">Portante 37×25</div>
              </Html>
            </>
          )}

          {showHallDetails && (
            <Html position={[cmToM(330), cmToM(108), cmToM(378)]} center zIndexRange={LABEL_Z_RANGE}>
              <div className="fixture-label">Ingresso 80 cm</div>
            </Html>
          )}
        </>
      )}
    </group>
  );
}
