import { Html } from '@react-three/drei';
import {
  LOAD_BEARING_PILLAR,
  ROOMS,
  WARDROBE_DEFAULTS,
  cmToM,
  getWardrobeRect,
  type ApartmentAnalysis,
  type RoomId,
} from '../../data/floorplan';

interface LabelsAndAlertsProps {
  visible: boolean;
  activeRoom: RoomId;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  analysis: ApartmentAnalysis;
  onSelectRoom: (room: RoomId) => void;
}

const LABEL_Z_RANGE: [number, number] = [10, 0];

export function LabelsAndAlerts({
  visible,
  activeRoom,
  wardrobeWidthCm,
  wardrobeDepthCm,
  analysis,
  onSelectRoom,
}: LabelsAndAlertsProps) {
  if (!visible) return null;

  const wardrobe = getWardrobeRect(wardrobeWidthCm, wardrobeDepthCm);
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
      {/* Etichette principali delle stanze */}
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

      {/* Badge stato armadio (visibile in Vista completa e Camera) */}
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

      {/* Dettagli Cucina */}
      {showKitchenDetails && (
        <>
          <Html position={[cmToM(238), cmToM(168), cmToM(142)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Cucina lineare (1 parete)</div>
          </Html>
          <Html position={[cmToM(16), cmToM(208), cmToM(48)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Frigorifero</div>
          </Html>
          <Html position={[cmToM(35), cmToM(92), cmToM(185)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Tavolo libero</div>
          </Html>
        </>
      )}

      {/* Dettagli Bagno */}
      {showBathDetails && (
        <>
          <Html position={[cmToM(312), cmToM(108), cmToM(34)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Lavatrice 90° · oblò Est</div>
          </Html>
          <Html position={[cmToM(383), cmToM(98), cmToM(14)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Termosifone</div>
          </Html>
          <Html position={[cmToM(408), cmToM(120), cmToM(212)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Doccia 120×80</div>
          </Html>
        </>
      )}

      {/* Dettagli Camera */}
      {showBedroomDetails && (
        <>
          <Html position={[cmToM(548), cmToM(135), cmToM(-45)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Nicchia PC 156×60 · 2×27"</div>
          </Html>
          <Html position={[cmToM(772), cmToM(232), cmToM(-95)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Libreria ad angolo</div>
          </Html>
          <Html position={[cmToM(500), cmToM(95), cmToM(155)]} center zIndexRange={LABEL_Z_RANGE}>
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

      {/* Dettagli Disimpegno */}
      {showHallDetails && (
        <Html position={[cmToM(330), cmToM(108), cmToM(378)]} center zIndexRange={LABEL_Z_RANGE}>
          <div className="fixture-label">Ingresso 80 cm</div>
        </Html>
      )}
    </group>
  );
}
