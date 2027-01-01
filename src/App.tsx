import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LAYOUT_STORAGE_KEY,
  WARDROBE_DEFAULTS,
  ZERO_TRANSFORM,
  analyzeApartmentLayout,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type RoomId,
  type ViewMode,
  type WalkPresetId,
  type WallMode,
} from './data/floorplan';
import { ApartmentScene } from './components/scene/ApartmentScene';
import type { WalkInput } from './components/scene/FirstPersonController';
import { HudOverlay } from './components/ui/HudOverlay';

const WALL_CYCLE: WallMode[] = ['cutaway', 'full', 'hidden'];

interface LayoutSnapshot {
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  overrides: FurnitureOverrides;
}

function loadSavedLayout(): LayoutSnapshot {
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) {
      return {
        wardrobeWidthCm: WARDROBE_DEFAULTS.widthCm,
        wardrobeDepthCm: WARDROBE_DEFAULTS.depthCm,
        overrides: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<LayoutSnapshot>;
    return {
      wardrobeWidthCm:
        typeof parsed.wardrobeWidthCm === 'number'
          ? parsed.wardrobeWidthCm
          : WARDROBE_DEFAULTS.widthCm,
      wardrobeDepthCm:
        typeof parsed.wardrobeDepthCm === 'number'
          ? parsed.wardrobeDepthCm
          : WARDROBE_DEFAULTS.depthCm,
      overrides:
        parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
    };
  } catch {
    return {
      wardrobeWidthCm: WARDROBE_DEFAULTS.widthCm,
      wardrobeDepthCm: WARDROBE_DEFAULTS.depthCm,
      overrides: {},
    };
  }
}

function cloneOverrides(o: FurnitureOverrides): FurnitureOverrides {
  const out: FurnitureOverrides = {};
  for (const [k, v] of Object.entries(o)) {
    if (v) out[k as EditableFurnitureId] = { ...v };
  }
  return out;
}

export function App() {
  const initial = useMemo(() => loadSavedLayout(), []);

  const [activeRoom, setActiveRoom] = useState<RoomId>('full');
  const [transitionNonce, setTransitionNonce] = useState(0);
  const [wallMode, setWallMode] = useState<WallMode>('cutaway');
  const [showLabels, setShowLabels] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [wardrobeWidthCm, setWardrobeWidthCm] = useState<number>(initial.wardrobeWidthCm);
  const [wardrobeDepthCm, setWardrobeDepthCm] = useState<number>(initial.wardrobeDepthCm);
  const [overrides, setOverrides] = useState<FurnitureOverrides>(initial.overrides);
  const [undoStack, setUndoStack] = useState<LayoutSnapshot[]>([]);

  const [editMode, setEditMode] = useState(false);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<EditableFurnitureId | null>(null);
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false);
  const dragStartSnapRef = useRef<LayoutSnapshot | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('orbit');
  const [walkPreset, setWalkPreset] = useState<WalkPresetId>('ingresso');
  const [walkNonce, setWalkNonce] = useState(0);
  const [walkPassthrough, setWalkPassthrough] = useState(false);
  const walkInputRef = useRef<WalkInput>({ moveX: 0, moveY: 0 });

  // Persistenza automatica in localStorage
  useEffect(() => {
    try {
      const payload: LayoutSnapshot = { wardrobeWidthCm, wardrobeDepthCm, overrides };
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [wardrobeWidthCm, wardrobeDepthCm, overrides]);

  const isModified = useMemo(() => {
    if (
      wardrobeWidthCm !== WARDROBE_DEFAULTS.widthCm ||
      wardrobeDepthCm !== WARDROBE_DEFAULTS.depthCm
    ) {
      return true;
    }
    return Object.values(overrides).some(
      (t) => t && (t.dxCm !== 0 || t.dzCm !== 0 || t.rotDeg !== 0)
    );
  }, [wardrobeWidthCm, wardrobeDepthCm, overrides]);

  const analysis = useMemo(
    () => analyzeApartmentLayout(wardrobeWidthCm, wardrobeDepthCm, overrides),
    [wardrobeWidthCm, wardrobeDepthCm, overrides]
  );

  const pushUndo = useCallback(() => {
    setUndoStack((prev) => [
      ...prev.slice(-29),
      { wardrobeWidthCm, wardrobeDepthCm, overrides: cloneOverrides(overrides) },
    ]);
  }, [wardrobeWidthCm, wardrobeDepthCm, overrides]);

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
    pushUndo();
    setWardrobeWidthCm(WARDROBE_DEFAULTS.widthCm);
    setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
  }, [pushUndo]);

  const handleTestWardrobe245 = useCallback(() => {
    pushUndo();
    setWardrobeWidthCm(WARDROBE_DEFAULTS.testWidthCm);
    setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
  }, [pushUndo]);

  const handleToggleEditMode = useCallback(() => {
    setEditMode((prev) => {
      const next = !prev;
      if (next) {
        setViewMode('orbit');
        setSelectedFurnitureId((cur) => cur ?? 'wardrobe');
        setDrawerOpen(false);
      } else {
        setIsDraggingFurniture(false);
      }
      return next;
    });
  }, []);

  const handleSelectFurniture = useCallback((id: EditableFurnitureId) => {
    setSelectedFurnitureId(id);
  }, []);

  const handleDragStart = useCallback(
    (_id: EditableFurnitureId) => {
      dragStartSnapRef.current = {
        wardrobeWidthCm,
        wardrobeDepthCm,
        overrides: cloneOverrides(overrides),
      };
      setIsDraggingFurniture(true);
    },
    [wardrobeWidthCm, wardrobeDepthCm, overrides]
  );

  const handleDragMove = useCallback((id: EditableFurnitureId, dxCm: number, dzCm: number) => {
    setOverrides((prev) => {
      const cur = prev[id] ?? ZERO_TRANSFORM;
      if (cur.dxCm === dxCm && cur.dzCm === dzCm) return prev;
      return { ...prev, [id]: { ...cur, dxCm, dzCm } };
    });
  }, []);

  const handleDragEnd = useCallback(() => {
    setIsDraggingFurniture(false);
    if (dragStartSnapRef.current) {
      const snap = dragStartSnapRef.current;
      dragStartSnapRef.current = null;
      setUndoStack((prev) => [...prev.slice(-29), snap]);
    }
  }, []);

  const handleNudgeFurniture = useCallback(
    (id: EditableFurnitureId, dxDelta: number, dzDelta: number) => {
      pushUndo();
      setOverrides((prev) => {
        const cur = prev[id] ?? ZERO_TRANSFORM;
        return {
          ...prev,
          [id]: { ...cur, dxCm: cur.dxCm + dxDelta, dzCm: cur.dzCm + dzDelta },
        };
      });
    },
    [pushUndo]
  );

  const handleRotateFurniture = useCallback(
    (id: EditableFurnitureId, degDelta: number) => {
      pushUndo();
      setOverrides((prev) => {
        const cur = prev[id] ?? ZERO_TRANSFORM;
        const nextRot = (((cur.rotDeg + degDelta) % 360) + 360) % 360;
        const normalized = nextRot > 180 ? nextRot - 360 : nextRot;
        return {
          ...prev,
          [id]: { ...cur, rotDeg: normalized },
        };
      });
    },
    [pushUndo]
  );

  const handleUndoLayout = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setWardrobeWidthCm(last.wardrobeWidthCm);
      setWardrobeDepthCm(last.wardrobeDepthCm);
      setOverrides(last.overrides);
      return prev.slice(0, -1);
    });
  }, []);

  const handleResetLayout = useCallback(() => {
    pushUndo();
    setWardrobeWidthCm(WARDROBE_DEFAULTS.widthCm);
    setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
    setOverrides({});
  }, [pushUndo]);

  const handleExportJson = useCallback(async () => {
    const json = JSON.stringify(
      {
        unit: 'cm',
        scale: '1:50',
        wardrobeWidthCm,
        wardrobeDepthCm,
        overrides,
        analysisSummary: {
          warningCount: analysis.warningCount,
          collisionCount: analysis.collisionCount,
          gaps: analysis.gaps,
        },
      },
      null,
      2
    );
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(json);
      }
    } catch {
      // clipboard blocked — download still works
    }
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'appartamento-3d-layout.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore download failures
    }
  }, [wardrobeWidthCm, wardrobeDepthCm, overrides, analysis]);

  const handleToggleWalkMode = useCallback(() => {
    setViewMode((prev) => {
      const next: ViewMode = prev === 'walk' ? 'orbit' : 'walk';
      if (next === 'walk') {
        setEditMode(false);
        setDrawerOpen(false);
        setIsDraggingFurniture(false);
        setWalkNonce((n) => n + 1);
      } else {
        walkInputRef.current.moveX = 0;
        walkInputRef.current.moveY = 0;
        setTransitionNonce((n) => n + 1);
      }
      return next;
    });
  }, []);

  const handleSelectWalkPreset = useCallback((id: WalkPresetId) => {
    setWalkPreset(id);
    setWalkNonce((n) => n + 1);
  }, []);

  const handleToggleWalkPassthrough = useCallback(() => {
    setWalkPassthrough((prev) => !prev);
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
        editMode={editMode}
        selectedFurnitureId={selectedFurnitureId}
        overrides={overrides}
        isDraggingFurniture={isDraggingFurniture}
        viewMode={viewMode}
        walkPreset={walkPreset}
        walkNonce={walkNonce}
        walkPassthrough={walkPassthrough}
        walkInputRef={walkInputRef}
        onSelectRoom={handleSelectRoom}
        onSelectFurniture={handleSelectFurniture}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
      />

      <HudOverlay
        activeRoom={activeRoom}
        wallMode={wallMode}
        showLabels={showLabels}
        drawerOpen={drawerOpen}
        wardrobeWidthCm={wardrobeWidthCm}
        wardrobeDepthCm={wardrobeDepthCm}
        analysis={analysis}
        editMode={editMode}
        selectedFurnitureId={selectedFurnitureId}
        overrides={overrides}
        isModified={isModified}
        canUndo={undoStack.length > 0}
        viewMode={viewMode}
        walkPreset={walkPreset}
        walkPassthrough={walkPassthrough}
        walkInputRef={walkInputRef}
        onSelectRoom={handleSelectRoom}
        onCycleWalls={handleCycleWalls}
        onToggleLabels={handleToggleLabels}
        onResetView={handleResetView}
        onToggleDrawer={handleToggleDrawer}
        onChangeWardrobeWidth={setWardrobeWidthCm}
        onChangeWardrobeDepth={setWardrobeDepthCm}
        onResetWardrobe={handleResetWardrobe}
        onTestWardrobe245={handleTestWardrobe245}
        onToggleEditMode={handleToggleEditMode}
        onSelectFurniture={handleSelectFurniture}
        onNudgeFurniture={handleNudgeFurniture}
        onRotateFurniture={handleRotateFurniture}
        onUndoLayout={handleUndoLayout}
        onResetLayout={handleResetLayout}
        onExportJson={handleExportJson}
        onToggleWalkMode={handleToggleWalkMode}
        onSelectWalkPreset={handleSelectWalkPreset}
        onToggleWalkPassthrough={handleToggleWalkPassthrough}
      />
    </main>
  );
}

export default App;
