import { Html } from '@react-three/drei';
import {
  ROOMS,
  WARDROBE_DEFAULTS,
  cmToM,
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
      {/* Etichette stanze — visibili in Vista completa o per la stanza selezionata */}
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
          position={[cmToM(118), cmToM(showKitchenDetails ? 18 : 30), cmToM(showKitchenDetails ? 245 : 195)]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className="room-label" onClick={() => onSelectRoom('cucina')}>
            <div className="room-label-name">Cucina</div>
            <div className="room-label-dim">270×292 (+80) cm</div>
          </div>
        </Html>
      )}

      {(showRoomOverviewLabels || showBathDetails) && (
        <Html
          position={[cmToM(364), cmToM(showBathDetails ? 16 : 30), cmToM(showBathDetails ? 148 : 145)]}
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
          position={[cmToM(642), cmToM(28), cmToM(showBedroomDetails ? 205 : 190)]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className="room-label" onClick={() => onSelectRoom('camera')}>
            <div className="room-label-name">Camera</div>
            <div className="room-label-dim">312×372 cm</div>
          </div>
        </Html>
      )}

      {/* Badge stato armadio (sempre utile in Vista completa e Camera) */}
      {(showRoomOverviewLabels || showBedroomDetails) && (
        <Html
          position={[
            cmToM(WARDROBE_DEFAULTS.x + wardrobeDepthCm / 2),
            cmToM(WARDROBE_DEFAULTS.heightCm + 24),
            cmToM(WARDROBE_DEFAULTS.z + wardrobeWidthCm / 2),
          ]}
          center
          zIndexRange={LABEL_Z_RANGE}
        >
          <div className={`fixture-label ${wardrobeAlertClass}`}>
            Armadio {wardrobeWidthCm} cm
            {analysis.wardrobeSeverity === 'collision'
              ? ' · collisione!'
              : analysis.wardrobeSeverity === 'warning'
                ? ` · ${Math.min(analysis.gaps.wardrobeToDaybedCm, analysis.gaps.wardrobeToBedCm)} cm`
                : ''}
          </div>
        </Html>
      )}

      {/* Tag tecnici di dettaglio — mostrati nella vista della rispettiva stanza */}
      {showKitchenDetails && (
        <>
          <Html position={[cmToM(238), cmToM(168), cmToM(146)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Cucina lineare (1 parete)</div>
          </Html>
          <Html position={[cmToM(34), cmToM(208), cmToM(48)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Frigorifero</div>
          </Html>
          <Html position={[cmToM(44), cmToM(92), cmToM(160)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Tavolo compatto</div>
          </Html>
        </>
      )}

      {showBathDetails && (
        <>
          <Html position={[cmToM(320), cmToM(120), cmToM(56)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Doccia 120×80</div>
          </Html>
          <Html position={[cmToM(312), cmToM(108), cmToM(238)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Lavatrice 90° · oblò Nord</div>
          </Html>
          <Html position={[cmToM(403), cmToM(98), cmToM(18)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Termosifone</div>
          </Html>
        </>
      )}

      {showBedroomDetails && (
        <>
          <Html position={[cmToM(692), cmToM(132), cmToM(342)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Nicchia PC 156×60 · 2×27"</div>
          </Html>
          <Html position={[cmToM(726), cmToM(226), cmToM(20)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Libreria manga L</div>
          </Html>
          <Html position={[cmToM(595), cmToM(128), cmToM(358)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Portante 37×25</div>
          </Html>
          <Html position={[cmToM(595), cmToM(90), cmToM(53)]} center zIndexRange={LABEL_Z_RANGE}>
            <div className="fixture-label">Lettino/divano</div>
          </Html>
        </>
      )}

      {showHallDetails && (
        <Html position={[cmToM(364), cmToM(102), cmToM(378)]} center zIndexRange={LABEL_Z_RANGE}>
          <div className="fixture-label">Ingresso 80 cm</div>
        </Html>
      )}
    </group>
  );
}
