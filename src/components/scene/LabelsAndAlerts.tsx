import { Html } from '@react-three/drei';
import {
  LOAD_BEARING_PILLAR,
  ROOMS,
  WARDROBE_DEFAULTS,
  cmToM,
  getTransformedItemRect,
  type ApartmentAnalysis,
  type FurnitureOverrides,
  type RoomId,
} from '../../data/floorplan';

interface LabelsAndAlertsProps {
  visible: boolean;
  activeRoom: RoomId;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  overrides: FurnitureOverrides;
  analysis: ApartmentAnalysis;
  onSelectRoom: (room: RoomId) => void;
}

const LABEL_Z_RANGE: [number, number] = [10, 0];

export function LabelsAndAlerts({
  visible,
  activeRoom,
  wardrobeWidthCm,
  wardrobeDepthCm,
  overrides,
  analysis,
  onSelectRoom,
}: LabelsAndAlertsProps) {
  if (!visible) return null;

  const wardrobe = getTransformedItemRect('wardrobe', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const washer = getTransformedItemRect('washer', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const fridge = getTransformedItemRect('fridge', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const table = getTransformedItemRect('table', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const pcDesk = getTransformedItemRect('pcDesk', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const bookcase = getTransformedItemRect('bookcase', wardrobeWidthCm, wardrobeDepthCm, overrides);
  const daybed = getTransformedItemRect('daybed', wardrobeWidthCm, wardrobeDepthCm, overrides);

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
      {showRoomOverviewLabels && (
        <Html
          position={[cmToM(ROOMS.balcone.x + ROOMS.balcone.w / 2), cmToM(34), cmToM(-68)]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className="room-label" style={{ pointerEvents: 'none' }}>
            <div className="room-label-name">Balcone</div>
            <div className="room-label-dim">lungo e stretto</div>
          </div>
        </Html>
      )}

      {(showRoomOverviewLabels || showKitchenDetails) && (
        <Html
          position={[cmToM(128), cmToM(showKitchenDetails ? 18 : 30), cmToM(showKitchenDetails ? 255 : 215)]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className="room-label" onClick={() => onSelectRoom('cucina')}>
            <div className="room-label-name">Cucina</div>
            <div className="room-label-dim">270×292 cm</div>
          </div>
        </Html>
      )}

      {(showRoomOverviewLabels || showBathDetails) && (
        <Html
          position={[cmToM(364), cmToM(showBathDetails ? 16 : 30), cmToM(showBathDetails ? 140 : 138)]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className="room-label" onClick={() => onSelectRoom('bagno')}>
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
          <div className="room-label" onClick={() => onSelectRoom('disimpegno')}>
            <div className="room-label-name">Disimpegno</div>
            <div className="room-label-dim">168×90 · libero</div>
          </div>
        </Html>
      )}

      {(showRoomOverviewLabels || showBedroomDetails) && (
        <Html
          position={[cmToM(642), cmToM(28), cmToM(showBedroomDetails ? 150 : 62)]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className="room-label" onClick={() => onSelectRoom('camera')}>
            <div className="room-label-name">Camera</div>
            <div className="room-label-dim">312×372 cm</div>
          </div>
        </Html>
      )}

      {(showRoomOverviewLabels || showBedroomDetails) && (
        <Html
          position={[
            cmToM(wardrobe.x + wardrobe.w / 2),
            cmToM(WARDROBE_DEFAULTS.heightCm + 24),
            cmToM(wardrobe.z + wardrobe.d / 2),
          ]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className={`fixture-label ${wardrobeAlertClass}`}>
            Armadio {wardrobeWidthCm} cm
            {analysis.gaps.wardrobeToDoorSwingCm < -10
              ? ` · arco ${analysis.gaps.wardrobeToDoorSwingCm} cm`
              : analysis.wardrobeSeverity === 'warning'
                ? ` · ${analysis.gaps.wardrobeToDoorSwingCm < 5 ? `porta ${analysis.gaps.wardrobeToDoorSwingCm} cm` : `letto ${analysis.gaps.wardrobeToBedCm} cm`}`
                : ' · OK'}
          </div>
        </Html>
      )}

      {showKitchenDetails && (
        <>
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
          <Html position={[cmToM(363), cmToM(96), cmToM(6)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Termosifone incassato</div>
          </Html>
          <Html position={[cmToM(408), cmToM(120), cmToM(212)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Doccia 120×80</div>
          </Html>
          <Html position={[cmToM(422), cmToM(66), cmToM(100)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Respiro {analysis.gaps.bidetToShowerCm} cm</div>
          </Html>
        </>
      )}

      {showBedroomDetails && (
        <>
          <Html position={[cmToM(pcDesk.x + pcDesk.w / 2), cmToM(135), cmToM(pcDesk.z + pcDesk.d / 2)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Nicchia PC 156×60 · 2×27"</div>
          </Html>
          <Html position={[cmToM(bookcase.x + bookcase.w / 2), cmToM(232), cmToM(bookcase.z + 28)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Libreria ad angolo</div>
          </Html>
          <Html position={[cmToM(daybed.x + daybed.w / 2), cmToM(95), cmToM(daybed.z + daybed.d / 2)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Lettino/Divano 190×85</div>
          </Html>
          <Html
            position={[
              cmToM(LOAD_BEARING_PILLAR.x + LOAD_BEARING_PILLAR.w / 2),
              cmToM(130),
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
    </group>
  );
}
