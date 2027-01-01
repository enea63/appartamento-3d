import { useCallback, useMemo, useState } from 'react';
import {
  WARDROBE_DEFAULTS,
  analyzeApartmentLayout,
  type RoomId,
  type WallMode,
} from './data/floorplan';
import { ApartmentScene } from './components/scene/ApartmentScene';
import { HudOverlay } from './components/ui/HudOverlay';

const WALL_CYCLE: WallMode[] = ['cutaway', 'full', 'hidden'];

export function App() {
  const [activeRoom, setActiveRoom] = useState<RoomId>('full');
  const [transitionNonce, setTransitionNonce] = useState(0);
  const [wallMode, setWallMode] = useState<WallMode>('cutaway');
  const [showLabels, setShowLabels] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [wardrobeWidthCm, setWardrobeWidthCm] = useState<number>(WARDROBE_DEFAULTS.widthCm);
  const [wardrobeDepthCm, setWardrobeDepthCm] = useState<number>(WARDROBE_DEFAULTS.depthCm);

  const analysis = useMemo(
    () => analyzeApartmentLayout(wardrobeWidthCm, wardrobeDepthCm),
    [wardrobeWidthCm, wardrobeDepthCm]
  );

  const handleSelectRoom = useCallback((room: RoomId) => {
    setActiveRoom(room);
    setTransitionNonce((n) => n + 1);
  }, []);

  const handleResetView = useCallback(() => {
    setActiveRoom('full');
    setTransitionNonce((n) => n + 1);
  }, []);

  const handleCycleWalls = useCallback(() => {
    setWallMode((prev) => {
      const idx = WALL_CYCLE.indexOf(prev);
      return WALL_CYCLE[(idx + 1) % WALL_CYCLE.length];
    });
  }, []);

  const handleToggleLabels = useCallback(() => {
    setShowLabels((prev) => !prev);
  }, []);

  const handleToggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  const handleResetWardrobe = useCallback(() => {
    setWardrobeWidthCm(WARDROBE_DEFAULTS.widthCm);
    setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
  }, []);

  const handleTestWardrobe245 = useCallback(() => {
    setWardrobeWidthCm(WARDROBE_DEFAULTS.testWidthCm);
    setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
  }, []);

  return (
    <main className="app-shell">
      <ApartmentScene
        activeRoom={activeRoom}
        transitionNonce={transitionNonce}
        wallMode={wallMode}
        showLabels={showLabels}
        wardrobeWidthCm={wardrobeWidthCm}
        wardrobeDepthCm={wardrobeDepthCm}
        analysis={analysis}
        onSelectRoom={handleSelectRoom}
      />

      <HudOverlay
        activeRoom={activeRoom}
        wallMode={wallMode}
        showLabels={showLabels}
        drawerOpen={drawerOpen}
        wardrobeWidthCm={wardrobeWidthCm}
        wardrobeDepthCm={wardrobeDepthCm}
        analysis={analysis}
        onSelectRoom={handleSelectRoom}
        onCycleWalls={handleCycleWalls}
        onToggleLabels={handleToggleLabels}
        onResetView={handleResetView}
        onToggleDrawer={handleToggleDrawer}
        onChangeWardrobeWidth={setWardrobeWidthCm}
        onChangeWardrobeDepth={setWardrobeDepthCm}
        onResetWardrobe={handleResetWardrobe}
        onTestWardrobe245={handleTestWardrobe245}
      />
    </main>
  );
}

export default App;
