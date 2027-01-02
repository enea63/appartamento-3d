import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EDITABLE_FURNITURE_META,
  EXTERIOR_FEATURES,
  LAYOUT_STORAGE_KEY,
  WALK_CONFIG,
  WARDROBE_DEFAULTS,
  ZERO_TRANSFORM,
  analyzeApartmentLayout,
  applyBedroomPreset,
  clampTransformToWalls,
  isFurnitureLocked,
  type BedroomLayoutPresetId,
  type BedsideMode,
  type EditableFurnitureId,
  type FurnitureOverrides,
  type FurnitureRoomId,
  type LightingMode,
  type RoomId,
  type ViewMode,
  type WalkPresetId,
  type WallMode,
} from './data/floorplan';
import { ApartmentScene } from './components/scene/ApartmentScene';
import type { WalkInput } from './components/scene/FirstPersonController';
import { HudOverlay } from './components/ui/HudOverlay';

const WALL_CYCLE: WallMode[] = ['cutaway', 'full', 'hidden'];
const VALID_FURNITURE_IDS = new Set<string>(EDITABLE_FURNITURE_META.map((m) => m.id));

interface LayoutSnapshot {
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  bedsideMode: BedsideMode;
  overrides: FurnitureOverrides;
}

function loadSavedLayout(): LayoutSnapshot {
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) {
      return {
        wardrobeWidthCm: WARDROBE_DEFAULTS.widthCm,
        wardrobeDepthCm: WARDROBE_DEFAULTS.depthCm,
        bedsideMode: 'shelves',
        overrides: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<LayoutSnapshot>;
    return {
      wardrobeWidthCm:
        typeof parsed.wardrobeWidthCm === 'number'
          ? Math.max(WARDROBE_DEFAULTS.minWidthCm, Math.min(WARDROBE_DEFAULTS.maxWidthCm, Math.round(parsed.wardrobeWidthCm)))
          : WARDROBE_DEFAULTS.widthCm,
      wardrobeDepthCm:
        typeof parsed.wardrobeDepthCm === 'number'
          ? Math.max(WARDROBE_DEFAULTS.minDepthCm, Math.min(WARDROBE_DEFAULTS.maxDepthCm, Math.round(parsed.wardrobeDepthCm)))
          : WARDROBE_DEFAULTS.depthCm,
      bedsideMode: parsed.bedsideMode === 'nightstands' ? 'nightstands' : 'shelves',
      overrides:
        parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
    };
  } catch {
    return {
      wardrobeWidthCm: WARDROBE_DEFAULTS.widthCm,
      wardrobeDepthCm: WARDROBE_DEFAULTS.depthCm,
      bedsideMode: 'shelves',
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

function normalizeRotDeg(deg: number): number {
  const nextRot = ((Math.round(deg) % 360) + 360) % 360;
  return nextRot > 180 ? nextRot - 360 : nextRot;
}

export function App() {
  const initial = useMemo(() => loadSavedLayout(), []);

  const [activeRoom, setActiveRoom] = useState<RoomId>('full');
  const [transitionNonce, setTransitionNonce] = useState(0);
  const [wallMode, setWallMode] = useState<WallMode>('cutaway');
  const [showLabels, setShowLabels] = useState(true);
  const [awningOpen, setAwningOpen] = useState<boolean>(EXTERIOR_FEATURES.awning.defaultOpen);
  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [bedsideMode, setBedsideMode] = useState<BedsideMode>(initial.bedsideMode);
  const [constrainToWalls, setConstrainToWalls] = useState<boolean>(false); // SPENTO di default: spostamento libero!
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [wardrobeWidthCm, setWardrobeWidthCm] = useState<number>(initial.wardrobeWidthCm);
  const [wardrobeDepthCm, setWardrobeDepthCm] = useState<number>(initial.wardrobeDepthCm);
  const [overrides, setOverrides] = useState<FurnitureOverrides>(initial.overrides);
  const [undoStack, setUndoStack] = useState<LayoutSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<LayoutSnapshot[]>([]);

  const [editMode, setEditMode] = useState(false);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<EditableFurnitureId | null>(null);
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false);
  const dragStartSnapRef = useRef<LayoutSnapshot | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('orbit');
  const [walkPreset, setWalkPreset] = useState<WalkPresetId>('ingresso');
  const [walkNonce, setWalkNonce] = useState(0);
  const [walkFov, setWalkFov] = useState<number>(WALK_CONFIG.defaultFov);
  const [walkPassthrough, setWalkPassthrough] = useState(false);
  const walkInputRef = useRef<WalkInput>({ moveX: 0, moveY: 0 });

  useEffect(() => {
    try {
      const payload: LayoutSnapshot = {
        wardrobeWidthCm,
        wardrobeDepthCm,
        bedsideMode,
        overrides,
      };
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [wardrobeWidthCm, wardrobeDepthCm, bedsideMode, overrides]);

  const isModified = useMemo(() => {
    if (
      wardrobeWidthCm !== WARDROBE_DEFAULTS.widthCm ||
      wardrobeDepthCm !== WARDROBE_DEFAULTS.depthCm ||
      bedsideMode !== 'shelves'
    ) {
      return true;
    }
    return Object.entries(overrides).some(([id, t]) => {
      if (!t) return false;
      const defLocked = EDITABLE_FURNITURE_META.find((m) => m.id === id)?.defaultLocked ?? false;
      const lockChanged = typeof t.locked === 'boolean' && t.locked !== defLocked;
      return t.dxCm !== 0 || t.dzCm !== 0 || t.rotDeg !== 0 || lockChanged;
    });
  }, [wardrobeWidthCm, wardrobeDepthCm, bedsideMode, overrides]);

  const activeBedroomPreset = useMemo<BedroomLayoutPresetId | null>(() => {
    const w = overrides.wardrobe ?? ZERO_TRANSFORM;
    const d = overrides.daybed ?? ZERO_TRANSFORM;
    const b = overrides.bed ?? ZERO_TRANSFORM;
    if (
      w.dxCm === 0 &&
      w.dzCm === 0 &&
      w.rotDeg === 0 &&
      d.dxCm === 0 &&
      d.dzCm === 0 &&
      d.rotDeg === 0 &&
      b.dxCm === 0 &&
      b.dzCm === 0 &&
      b.rotDeg === 0
    ) {
      if (wardrobeWidthCm === 245) return 'armadio-245';
      if (wardrobeWidthCm === 275) return 'test-armadio-275';
    }
    return null;
  }, [wardrobeWidthCm, overrides]);

  const analysis = useMemo(
    () => analyzeApartmentLayout(wardrobeWidthCm, wardrobeDepthCm, overrides, bedsideMode),
    [wardrobeWidthCm, wardrobeDepthCm, overrides, bedsideMode]
  );

  const captureSnapshot = useCallback(
    (): LayoutSnapshot => ({
      wardrobeWidthCm,
      wardrobeDepthCm,
      bedsideMode,
      overrides: cloneOverrides(overrides),
    }),
    [wardrobeWidthCm, wardrobeDepthCm, bedsideMode, overrides]
  );

  const pushUndo = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-29), captureSnapshot()]);
    setRedoStack([]);
  }, [captureSnapshot]);

  const handleUndoLayout = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-29), captureSnapshot()]);
      setWardrobeWidthCm(last.wardrobeWidthCm);
      setWardrobeDepthCm(last.wardrobeDepthCm);
      setBedsideMode(last.bedsideMode);
      setOverrides(last.overrides);
      return prev.slice(0, -1);
    });
  }, [captureSnapshot]);

  const handleRedoLayout = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-29), captureSnapshot()]);
      setWardrobeWidthCm(next.wardrobeWidthCm);
      setWardrobeDepthCm(next.wardrobeDepthCm);
      setBedsideMode(next.bedsideMode);
      setOverrides(next.overrides);
      return prev.slice(0, -1);
    });
  }, [captureSnapshot]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedoLayout();
        else handleUndoLayout();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedoLayout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndoLayout, handleRedoLayout]);

  const handleSelectRoom = useCallback((room: RoomId) => {
    setActiveRoom(room);
    setTransitionNonce((n) => n + 1);
  }, []);

  const handleResetView = useCallback(() => {
    setActiveRoom('full');
    setTransitionNonce((n) => n + 1);
  }, []);

  const handleCycleWalls = useCallback(() => {
    setWallMode((prev) => WALL_CYCLE[(WALL_CYCLE.indexOf(prev) + 1) % WALL_CYCLE.length]);
  }, []);

  const handleToggleLabels = useCallback(() => setShowLabels((prev) => !prev), []);
  const handleToggleAwning = useCallback(() => setAwningOpen((prev) => !prev), []);
  const handleToggleLighting = useCallback(
    () => setLightingMode((prev) => (prev === 'day' ? 'evening' : 'day')),
    []
  );
  const handleToggleBedsideMode = useCallback(() => {
    pushUndo();
    setBedsideMode((prev) => (prev === 'shelves' ? 'nightstands' : 'shelves'));
  }, [pushUndo]);
  const handleToggleConstrainToWalls = useCallback(() => setConstrainToWalls((prev) => !prev), []);
  const handleToggleDrawer = useCallback(() => setDrawerOpen((prev) => !prev), []);

  const handleApplyBedroomPreset = useCallback(
    (presetId: BedroomLayoutPresetId) => {
      pushUndo();
      const next = applyBedroomPreset(presetId, overrides);
      setWardrobeWidthCm(next.wardrobeWidthCm);
      setWardrobeDepthCm(next.wardrobeDepthCm);
      setOverrides(next.overrides);
    },
    [pushUndo, overrides]
  );

  const handleResetWardrobe = useCallback(() => {
    pushUndo();
    setWardrobeWidthCm(WARDROBE_DEFAULTS.widthCm);
    setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
  }, [pushUndo]);

  const handleTestWardrobe275 = useCallback(() => {
    pushUndo();
    setWardrobeWidthCm(WARDROBE_DEFAULTS.altTestWidthCm);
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

  const handleToggleLockFurniture = useCallback(
    (id: EditableFurnitureId) => {
      pushUndo();
      setOverrides((prev) => {
        const cur = prev[id] ?? ZERO_TRANSFORM;
        return {
          ...prev,
          [id]: { ...cur, locked: !isFurnitureLocked(id, prev) },
        };
      });
    },
    [pushUndo]
  );

  const handleDragStart = useCallback(
    (id: EditableFurnitureId) => {
      if (isFurnitureLocked(id, overrides)) return;
      dragStartSnapRef.current = captureSnapshot();
      setIsDraggingFurniture(true);
    },
    [overrides, captureSnapshot]
  );

  const handleLongPressActivate = useCallback(
    (id: EditableFurnitureId) => {
      if (isFurnitureLocked(id, overrides)) return;
      setViewMode('orbit');
      setEditMode(true);
      setDrawerOpen(false);
      setSelectedFurnitureId(id);
      dragStartSnapRef.current = captureSnapshot();
      setIsDraggingFurniture(true);
    },
    [overrides, captureSnapshot]
  );

  const handleDragMove = useCallback(
    (id: EditableFurnitureId, dxCm: number, dzCm: number) => {
      setOverrides((prev) => {
        if (isFurnitureLocked(id, prev)) return prev;
        const cur = prev[id] ?? ZERO_TRANSFORM;
        const next = constrainToWalls
          ? clampTransformToWalls(
              id,
              dxCm,
              dzCm,
              cur.rotDeg,
              cur.dxCm,
              cur.dzCm,
              wardrobeWidthCm,
              wardrobeDepthCm
            )
          : { dxCm, dzCm };
        if (cur.dxCm === next.dxCm && cur.dzCm === next.dzCm) return prev;
        return { ...prev, [id]: { ...cur, dxCm: next.dxCm, dzCm: next.dzCm } };
      });
    },
    [constrainToWalls, wardrobeWidthCm, wardrobeDepthCm]
  );

  const handleDragEnd = useCallback(() => {
    setIsDraggingFurniture(false);
    if (dragStartSnapRef.current) {
      const snap = dragStartSnapRef.current;
      dragStartSnapRef.current = null;
      setUndoStack((prev) => [...prev.slice(-29), snap]);
      setRedoStack([]);
    }
  }, []);

  const handleSliderStart = useCallback(() => {
    dragStartSnapRef.current = captureSnapshot();
  }, [captureSnapshot]);

  const handleSliderEnd = useCallback(() => {
    if (dragStartSnapRef.current) {
      const snap = dragStartSnapRef.current;
      dragStartSnapRef.current = null;
      setUndoStack((prev) => [...prev.slice(-29), snap]);
      setRedoStack([]);
    }
  }, []);

  const handleSetFurnitureOffset = useCallback(
    (id: EditableFurnitureId, axis: 'x' | 'z', valueCm: number) => {
      setOverrides((prev) => {
        if (isFurnitureLocked(id, prev)) return prev;
        const cur = prev[id] ?? ZERO_TRANSFORM;
        const clampedVal = Math.max(-850, Math.min(850, Math.round(valueCm)));
        const rawDx = axis === 'x' ? clampedVal : cur.dxCm;
        const rawDz = axis === 'z' ? clampedVal : cur.dzCm;
        const next = constrainToWalls
          ? clampTransformToWalls(
              id,
              rawDx,
              rawDz,
              cur.rotDeg,
              cur.dxCm,
              cur.dzCm,
              wardrobeWidthCm,
              wardrobeDepthCm
            )
          : { dxCm: rawDx, dzCm: rawDz };
        return {
          ...prev,
          [id]: { ...cur, dxCm: next.dxCm, dzCm: next.dzCm },
        };
      });
    },
    [constrainToWalls, wardrobeWidthCm, wardrobeDepthCm]
  );

  const handleNudgeFurniture = useCallback(
    (id: EditableFurnitureId, dxDelta: number, dzDelta: number) => {
      if (isFurnitureLocked(id, overrides)) return;
      pushUndo();
      setOverrides((prev) => {
        const cur = prev[id] ?? ZERO_TRANSFORM;
        const rawDx = cur.dxCm + dxDelta;
        const rawDz = cur.dzCm + dzDelta;
        const next = constrainToWalls
          ? clampTransformToWalls(
              id,
              rawDx,
              rawDz,
              cur.rotDeg,
              cur.dxCm,
              cur.dzCm,
              wardrobeWidthCm,
              wardrobeDepthCm
            )
          : { dxCm: rawDx, dzCm: rawDz };
        return {
          ...prev,
          [id]: { ...cur, dxCm: next.dxCm, dzCm: next.dzCm },
        };
      });
    },
    [pushUndo, overrides, constrainToWalls, wardrobeWidthCm, wardrobeDepthCm]
  );

  const handleRotateFurniture = useCallback(
    (id: EditableFurnitureId, degDelta: number) => {
      if (isFurnitureLocked(id, overrides)) return;
      pushUndo();
      setOverrides((prev) => {
        const cur = prev[id] ?? ZERO_TRANSFORM;
        return {
          ...prev,
          [id]: { ...cur, rotDeg: normalizeRotDeg(cur.rotDeg + degDelta) },
        };
      });
    },
    [pushUndo, overrides]
  );

  const handleResetRoom = useCallback(
    (roomId: FurnitureRoomId) => {
      pushUndo();
      if (roomId === 'camera') {
        setWardrobeWidthCm(WARDROBE_DEFAULTS.widthCm);
        setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
        setBedsideMode('shelves');
      }
      setOverrides((prev) => {
        const next = cloneOverrides(prev);
        for (const meta of EDITABLE_FURNITURE_META) {
          if (meta.roomId === roomId) delete next[meta.id];
        }
        return next;
      });
    },
    [pushUndo]
  );

  const handleResetLayout = useCallback(() => {
    pushUndo();
    setWardrobeWidthCm(WARDROBE_DEFAULTS.widthCm);
    setWardrobeDepthCm(WARDROBE_DEFAULTS.depthCm);
    setBedsideMode('shelves');
    setOverrides({});
  }, [pushUndo]);

  const handleExportJson = useCallback(async () => {
    const json = JSON.stringify(
      {
        unit: 'cm',
        scale: '1:50',
        version: 6,
        wardrobeWidthCm,
        wardrobeDepthCm,
        bedsideMode,
        overrides,
        analysisSummary: {
          warningCount: analysis.warningCount,
          collisionCount: analysis.collisionCount,
          parkedOutsideIds: analysis.parkedOutsideIds,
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
      // clipboard blocked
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
      // ignore
    }
  }, [wardrobeWidthCm, wardrobeDepthCm, bedsideMode, overrides, analysis]);

  const handleImportJson = useCallback(
    (rawText: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(rawText) as {
          wardrobeWidthCm?: unknown;
          wardrobeDepthCm?: unknown;
          bedsideMode?: unknown;
          overrides?: Record<string, Partial<{ dxCm: unknown; dzCm: unknown; rotDeg: unknown; locked: unknown }>>;
        };
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, message: 'JSON non valido.' };
        }
        const nextWidth =
          typeof parsed.wardrobeWidthCm === 'number' && Number.isFinite(parsed.wardrobeWidthCm)
            ? Math.max(WARDROBE_DEFAULTS.minWidthCm, Math.min(WARDROBE_DEFAULTS.maxWidthCm, Math.round(parsed.wardrobeWidthCm)))
            : WARDROBE_DEFAULTS.widthCm;
        const nextDepth =
          typeof parsed.wardrobeDepthCm === 'number' && Number.isFinite(parsed.wardrobeDepthCm)
            ? Math.max(WARDROBE_DEFAULTS.minDepthCm, Math.min(WARDROBE_DEFAULTS.maxDepthCm, Math.round(parsed.wardrobeDepthCm)))
            : WARDROBE_DEFAULTS.depthCm;
        const nextBedside: BedsideMode =
          parsed.bedsideMode === 'nightstands' ? 'nightstands' : 'shelves';

        const nextOverrides: FurnitureOverrides = {};
        if (parsed.overrides && typeof parsed.overrides === 'object') {
          for (const [k, v] of Object.entries(parsed.overrides)) {
            if (!VALID_FURNITURE_IDS.has(k) || !v || typeof v !== 'object') continue;
            const id = k as EditableFurnitureId;
            const dxCm = typeof v.dxCm === 'number' && Number.isFinite(v.dxCm) ? Math.round(v.dxCm) : 0;
            const dzCm = typeof v.dzCm === 'number' && Number.isFinite(v.dzCm) ? Math.round(v.dzCm) : 0;
            const rotDeg = typeof v.rotDeg === 'number' && Number.isFinite(v.rotDeg) ? normalizeRotDeg(v.rotDeg) : 0;
            nextOverrides[id] = {
              dxCm,
              dzCm,
              rotDeg,
              ...(typeof v.locked === 'boolean' ? { locked: v.locked } : {}),
            };
          }
        }
        pushUndo();
        setWardrobeWidthCm(nextWidth);
        setWardrobeDepthCm(nextDepth);
        setBedsideMode(nextBedside);
        setOverrides(nextOverrides);
        return { ok: true, message: 'Layout importato!' };
      } catch {
        return { ok: false, message: 'Errore sintassi JSON.' };
      }
    },
    [pushUndo]
  );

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

  const handleChangeWalkFov = useCallback((fov: number) => {
    setWalkFov(Math.max(WALK_CONFIG.minFov, Math.min(WALK_CONFIG.maxFov, Math.round(fov))));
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
        awningOpen={awningOpen}
        lightingMode={lightingMode}
        bedsideMode={bedsideMode}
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
        walkFov={walkFov}
        walkPassthrough={walkPassthrough}
        walkInputRef={walkInputRef}
        onSelectRoom={handleSelectRoom}
        onSelectFurniture={handleSelectFurniture}
        onDragStart={handleDragStart}
        onLongPressActivate={handleLongPressActivate}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
      />

      <HudOverlay
        activeRoom={activeRoom}
        wallMode={wallMode}
        showLabels={showLabels}
        awningOpen={awningOpen}
        lightingMode={lightingMode}
        bedsideMode={bedsideMode}
        constrainToWalls={constrainToWalls}
        drawerOpen={drawerOpen}
        wardrobeWidthCm={wardrobeWidthCm}
        wardrobeDepthCm={wardrobeDepthCm}
        analysis={analysis}
        editMode={editMode}
        selectedFurnitureId={selectedFurnitureId}
        overrides={overrides}
        activeBedroomPreset={activeBedroomPreset}
        isModified={isModified}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        viewMode={viewMode}
        walkPreset={walkPreset}
        walkFov={walkFov}
        walkPassthrough={walkPassthrough}
        walkInputRef={walkInputRef}
        onSelectRoom={handleSelectRoom}
        onCycleWalls={handleCycleWalls}
        onToggleLabels={handleToggleLabels}
        onToggleAwning={handleToggleAwning}
        onToggleLighting={handleToggleLighting}
        onToggleBedsideMode={handleToggleBedsideMode}
        onToggleConstrainToWalls={handleToggleConstrainToWalls}
        onResetView={handleResetView}
        onToggleDrawer={handleToggleDrawer}
        onChangeWardrobeWidth={setWardrobeWidthCm}
        onChangeWardrobeDepth={setWardrobeDepthCm}
        onResetWardrobe={handleResetWardrobe}
        onTestWardrobe275={handleTestWardrobe275}
        onApplyBedroomPreset={handleApplyBedroomPreset}
        onToggleEditMode={handleToggleEditMode}
        onSelectFurniture={handleSelectFurniture}
        onToggleLockFurniture={handleToggleLockFurniture}
        onSliderStart={handleSliderStart}
        onSliderEnd={handleSliderEnd}
        onSetFurnitureOffset={handleSetFurnitureOffset}
        onNudgeFurniture={handleNudgeFurniture}
        onRotateFurniture={handleRotateFurniture}
        onUndoLayout={handleUndoLayout}
        onRedoLayout={handleRedoLayout}
        onResetRoom={handleResetRoom}
        onResetLayout={handleResetLayout}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onToggleWalkMode={handleToggleWalkMode}
        onSelectWalkPreset={handleSelectWalkPreset}
        onChangeWalkFov={handleChangeWalkFov}
        onToggleWalkPassthrough={handleToggleWalkPassthrough}
      />
    </main>
  );
}

export default App;
