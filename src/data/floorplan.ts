/**
 * Dati metrici del rilievo architettonico dell'appartamento (unità in CENTIMETRI, scala 1:50).
 * Base geometrica: pianta PDF del geometra `piante_appartamentino_Antonio.pdf`
 *                  + rilievo quotato IMG-20261231-WA0000.jpg (107392_3.jpg)
 * Riferimento finiture bagno: lastre beige/tortora + fascia centrale a listelli (106629.jpg)
 *
 * Sistema di coordinate:
 * - X: Ovest → Est  (-48 .. 843 cm) [0 = filo interno parete Ovest tratto basso Cucina]
 * - Z: Nord  → Sud  (-153 .. 392 cm) [0 = filo interno parete Nord Cucina/Bagno, 372 = filo interno parete Sud]
 * - Y: Quota verticale (0 .. 270 cm)
 */

export const CM = 0.01;
export const cmToM = (cm: number): number => cm * CM;

export type RoomId = 'full' | 'cucina' | 'bagno' | 'camera' | 'disimpegno';
export type FurnitureRoomId = 'camera' | 'bagno' | 'cucina';
export type WallMode = 'full' | 'cutaway' | 'hidden';
export type ViewMode = 'orbit' | 'walk';
export type WalkPresetId = 'ingresso' | 'cucina' | 'bagno' | 'camera' | 'davanti-armadio';
export type BedroomLayoutPresetId = 'armadio-245' | 'test-armadio-275';
export type BedroomLayoutSwitchId = 'wardrobe-west' | 'wardrobe-south';
export type BathSinkMode = 'standard' | 'shelf-slim';
export type BedsideMode = 'shelves' | 'nightstands';
export type LightingMode = 'day' | 'evening';
export type CheckSeverity = 'ok' | 'warning' | 'collision';

export interface MeasurePointCm {
  x: number;
  z: number;
  y: number;
}

export type EditableFurnitureId =
  | 'wardrobe'
  | 'bed'
  | 'daybed'
  | 'wallMirror'
  | 'pcDesk'
  | 'pcChair'
  | 'bookcase'
  | 'washer'
  | 'wc'
  | 'bidet'
  | 'sink'
  | 'shower'
  | 'table'
  | 'fridge'
  | 'linearKitchen';

export interface FurnitureTransform {
  dxCm: number;
  dzCm: number;
  rotDeg: number;
  locked?: boolean;
}

export type FurnitureOverrides = Partial<Record<EditableFurnitureId, FurnitureTransform>>;

export interface Rect2D {
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface WallCollider extends Rect2D {
  id: string;
  label: string;
  isWindowWall?: boolean;
}

export interface CameraPreset {
  id: RoomId;
  label: string;
  positionCm: [number, number, number];
  targetCm: [number, number, number];
  fov?: number;
}

export interface WalkPreset {
  id: WalkPresetId;
  label: string;
  positionCm: [number, number]; // [x, z]
  yawRad: number; // 0 = guarda verso Nord (-Z)
}

export interface ClearanceCheck {
  id: string;
  title: string;
  severity: CheckSeverity;
  gapCm: number;
  thresholdLabel: string;
  detail: string;
}

export interface NearestObstacleMeasurement {
  fromCm: [number, number];
  toCm: [number, number];
  gapCm: number;
  targetLabel: string;
  overlap: boolean;
}

export interface ApartmentAnalysis {
  checks: ClearanceCheck[];
  wardrobeSeverity: CheckSeverity;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
  parkedOutsideIds: EditableFurnitureId[];
  warningCount: number;
  collisionCount: number;
  gaps: {
    wardrobeToDoorSwingCm: number;
    wardrobeToPillarCm: number;
    wardrobeToBedCm: number;
    wardrobeToDaybedCm: number;
    washerFrontClearCm: number;
    washerToWcXCm: number;
    wcToRadiatorCm: number;
    wcToBidetCm: number;
    bidetToShowerCm: number;
    bathSinkToShowerCm: number;
    bathSinkToDoorSwingCm: number;
    bookcaseToRadiatorCm: number;
    windowWallMinGapCm: number;
  };
}

export interface EditableFurnitureMeta {
  id: EditableFurnitureId;
  label: string;
  room: string;
  roomId: FurnitureRoomId;
  heightCm: number;
  defaultLocked?: boolean;
}

export const LAYOUT_STORAGE_KEY = 'appartamento3d_layout_v7';
export const SLOT_1_STORAGE_KEY = 'appartamento3d_slot_1_v7';
export const SLOT_2_STORAGE_KEY = 'appartamento3d_slot_2_v7';

// ---------------------------------------------------------------------------
// Costanti generali di struttura (cm) — muri finestra 30 cm da PDF geometra
// ---------------------------------------------------------------------------

export const STRUCTURE = {
  wallHeightCm: 270,
  cutawayWallHeightCm: 130, // Mostra mazzette, davanzali e fascia listelli bagno (98..140 cm)
  wallExtCm: 20,
  windowWallCm: 30,
  windowRevealCm: 11,
  windowFrameCm: 8,
  wallIntCm: 10,
  slabThicknessCm: 18,
  floorFinishCm: 1.5,
  totalDepthCm: 372,
  centerCm: [405, 0, 128] as [number, number, number],
} as const;

// Envelope esterno dell'appartamento (usato per rilevare mobili parcheggiati fuori sagoma)
export const APARTMENT_OUTER_BOUNDS: Rect2D = {
  x: -52,
  z: -156,
  w: 900, // fino a x = 848
  d: 552, // fino a z = 396
};

// ---------------------------------------------------------------------------
// Stanze e vani secondo rilievo CAD quotato (cm)
// ---------------------------------------------------------------------------

export const ROOMS = {
  /**
   * Balcone superiore chiuso lateralmente dai muri reali Ovest (x=-18) ed Est (x=488):
   * ringhiera STRETTAMENTE DRITTA/LINEARE sul solo lato frontale Nord (NO angolo / NO L).
   */
  balcone: {
    id: 'balcone',
    label: 'Balcone',
    x: -18,
    z: -148,
    w: 506,
    d: 118,
    railingHeightCm: 105,
    railingSide: 'north-only' as const,
  },
  cucina: {
    id: 'cucina' as const,
    label: 'Cucina',
    dimensionsText: '270 × 292 cm',
    northWing: { x: 25, z: 0, w: 245, d: 12 },
    main: { x: -18, z: 12, w: 288, d: 280 },
    lowerStretch: { x: 0, z: 292, w: 270, d: 80 },
    leftRecessWidthCm: 43,
    leftRecessNorthCm: 12,
    leftRecessSouthCm: 18,
    lowerStretchDepthCm: 80,
    labelPosCm: [128, 22, 185] as [number, number, number],
  },
  bagno: {
    id: 'bagno' as const,
    label: 'Bagno',
    dimensionsText: '168 × 272 cm',
    rect: { x: 280, z: 0, w: 168, d: 272 },
    labelPosCm: [364, 22, 136] as [number, number, number],
  },
  disimpegno: {
    id: 'disimpegno' as const,
    label: 'Disimpegno',
    dimensionsText: '168 × 90 cm',
    rect: { x: 280, z: 282, w: 168, d: 90 },
    labelPosCm: [364, 22, 327] as [number, number, number],
  },
  camera: {
    id: 'camera' as const,
    label: 'Camera',
    dimensionsText: '312 × 372 cm',
    northAlcove: { x: 518, z: -123, w: 296, d: 123 },
    midBand: { x: 518, z: 0, w: 305, d: 33 },
    mainRect: { x: 458, z: 33, w: 365, d: 339 },
    sePillar: { x: 805, z: 363, w: 18, d: 25 },
    pareteNordCm: 296,
    upperEastCm: 123,
    eastStepCm: 9,
    seRecessCm: 18,
    pcNicheLengthCm: 156,
    pcNicheDepthCm: 60,
    westWallCm: 250,
    labelPosCm: [635, 22, 65] as [number, number, number],
  },
} as const;

// ---------------------------------------------------------------------------
// Elementi esterni balcone: caldaia murale bianca (sinistra portafinestra) + tendone
// ---------------------------------------------------------------------------

export const EXTERIOR_FEATURES = {
  /** Caldaia murale bianca subito a SINISTRA uscendo dalla portafinestra della cucina (x=72) */
  boiler: {
    x: 18,
    z: -58,
    w: 42,
    d: 28,
    h: 72,
    bottomCm: 112,
  },
  /** Tendone da sole esterno fissato in alto sul balcone (CHIUSO/ARROTOLATO di default) */
  awning: {
    x: -12,
    z: -43,
    w: 494,
    cassetteH: 14,
    cassetteD: 14,
    y: 242,
    extendedDepthCm: 102,
    defaultOpen: false,
  },
} as const;

// ---------------------------------------------------------------------------
// Aperture e muri finestra / spalle esplicite da PDF geometra (cm)
// ---------------------------------------------------------------------------

export const OPENINGS = {
  /** Cucina: portafinestra 75 cm su parete Nord 30 cm (spalla Ovest 47 + luce 75 + spalla Est 123 = 245 cm) */
  cucinaPortafinestra: { x: 72, z: 0, width: 75, sill: 0, height: 220 },
  /** Cucina <-> Disimpegno: passaggio aperto sul tratto basso */
  cucinaDisimpegnoPassaggio: { x: 270, z: 282, width: 81, height: 210 },
  /** Bagno: finestra 75 cm su parete Nord 30 cm (spalla Ovest 50 + luce 75 + spalla Est 43 = 168 cm esatti) */
  bagnoFinestra: { x: 330, z: 0, width: 75, sill: 102, height: 128 },
  /** Bagno: porta 70 cm su parete Sud (incernierata a Ovest, apertura interna Nord) */
  bagnoPorta: { x: 290, z: 272, width: 70, height: 210 },
  /** Disimpegno: porta d'ingresso 80 cm su parete Sud (10 + 80 + 78 = 168 cm esatti) */
  ingressoPorta: { x: 290, z: 372, width: 80, height: 210 },
  /** Camera: apertura/porta 80 cm su parete Ovest (incernierata a Sud z=363) */
  cameraPorta: { x: 448, z: 283, width: 80, height: 210 },
  /** Camera: finestra 122 cm su parete Nord 296 cm sp. 30 cm (spalla Ovest 55 + luce 122 + spalla Est 119 = 296 cm) */
  cameraFinestra: { x: 573, z: -123, width: 122, sill: 95, height: 140 },
} as const;

export const WINDOW_WALLS = {
  cucina: {
    id: 'muro-finestra-cucina',
    label: 'Muro portafinestra Cucina (47 / 75 / 123 cm, sp. 30)',
    zInner: 0,
    thicknessCm: 30,
    revealDepthCm: 11,
    xStart: 25,
    xEnd: 270,
    westShoulderCm: 47,
    openingWidthCm: 75,
    eastShoulderCm: 123,
    openingX: 72,
    sillCm: 0,
    heightCm: 220,
    niche: null,
  },
  bagno: {
    id: 'muro-finestra-bagno',
    label: 'Muro finestra Bagno (50 / 75 / 43 cm, sp. 30)',
    zInner: 0,
    thicknessCm: 30,
    revealDepthCm: 11,
    xStart: 280,
    xEnd: 448,
    westShoulderCm: 50,
    openingWidthCm: 75,
    eastShoulderCm: 43,
    openingX: 330,
    sillCm: 102,
    heightCm: 128,
    niche: { x: 333, z: -9, w: 69, d: 9, h: 98 },
    innerSill: { x: 329, z: -11, w: 77, d: 13, y: 99, h: 3 },
  },
  camera: {
    id: 'muro-finestra-camera',
    label: 'Muro finestra Camera (55 / 122 / 119 cm, sp. 30)',
    zInner: -123,
    thicknessCm: 30,
    revealDepthCm: 11,
    xStart: 518,
    xEnd: 814,
    westShoulderCm: 55,
    openingWidthCm: 122,
    eastShoulderCm: 119,
    openingX: 573,
    sillCm: 95,
    heightCm: 140,
    niche: { x: 577, z: -131, w: 114, d: 8, h: 92 },
    innerSill: { x: 572, z: -134, w: 124, d: 13.5, y: 92.5, h: 3 },
  },
} as const;

/** Muro portante 37 × 25 cm in Camera (attaccato al muro della porta, lato Sud) */
export const LOAD_BEARING_PILLAR: Rect2D & { heightCm: number } = {
  x: 458,
  z: 363,
  w: 37,
  d: 25,
  heightCm: STRUCTURE.wallHeightCm,
};

/** Ingombro rettangolare arco porta Camera 80 cm (cerniera x=458, z=363) */
export const CAMERA_DOOR_SWING_RECT: Rect2D = {
  x: 458,
  z: 363 - OPENINGS.cameraPorta.width, // 283
  w: OPENINGS.cameraPorta.width,       // 80
  d: OPENINGS.cameraPorta.width,       // 80
};

/** Ingombro rettangolare arco porta Bagno 70 cm (cerniera x=290, z=272, apertura interna Nord) */
export const BATH_DOOR_SWING_RECT: Rect2D = {
  x: 290,
  z: 272 - OPENINGS.bagnoPorta.width,  // 202
  w: OPENINGS.bagnoPorta.width,        // 70
  d: OPENINGS.bagnoPorta.width,        // 70
};

// ---------------------------------------------------------------------------
// Collider completi muri (spalle chiuse sinistre, muri laterali balcone, muri finestra 30 cm)
// ---------------------------------------------------------------------------

export const WALL_COLLIDERS: WallCollider[] = [
  // Chiusura laterale Ovest balcone + spalla sinistra chiusa finestra Cucina
  { id: 'balc-west-wall', label: 'Muro laterale Ovest balcone', x: -48, z: -153, w: 30, d: 165 },
  { id: 'balc-rail-north', label: 'Ringhiera frontale Nord balcone', x: -18, z: -150, w: 506, d: 8 },
  { id: 'cuc-n-shoulder-w', label: 'Spalla Ovest portafinestra Cucina (chiusa)', x: -48, z: -30, w: 120, d: 30, isWindowWall: true },
  { id: 'cuc-n-opening', label: 'Portafinestra Cucina (75 cm)', x: 72, z: -30, w: 75, d: 30, isWindowWall: true },
  { id: 'cuc-n-shoulder-e', label: 'Spalla Est portafinestra Cucina (123 cm)', x: 147, z: -30, w: 123, d: 30, isWindowWall: true },
  // Cucina rientranza sinistra (43 / 12 / 18 / 80 cm)
  { id: 'cuc-nw-step-v', label: 'Dentello NW Cucina (12 cm)', x: 5, z: 0, w: 20, d: 12 },
  { id: 'cuc-nw-step-h', label: 'Rientranza NW Cucina (43 cm)', x: -38, z: -8, w: 63, d: 20 },
  { id: 'cuc-west-main', label: 'Parete Ovest Cucina', x: -38, z: 12, w: 20, d: 300 },
  { id: 'cuc-sw-step', label: 'Rientranza SW Cucina (18 cm)', x: -18, z: 292, w: 18, d: 20 },
  { id: 'cuc-west-lower', label: 'Parete Ovest tratto basso (80 cm)', x: -20, z: 312, w: 20, d: 80 },
  // Bagno parete Nord (sp. 30 cm: 50 / 75 / 43 cm con nicchia 9 cm sottofinestra)
  { id: 'bag-n-shoulder-w', label: 'Spalla Ovest finestra Bagno (50 cm)', x: 280, z: -30, w: 50, d: 30, isWindowWall: true },
  { id: 'bag-n-sill-back', label: 'Muro sottofinestra Bagno (nicchia 9 cm)', x: 330, z: -30, w: 75, d: 21, isWindowWall: true },
  { id: 'bag-n-shoulder-e', label: 'Spalla Est finestra Bagno (43 cm)', x: 405, z: -30, w: 43, d: 30, isWindowWall: true },
  // Blocco murario pieno tra Bagno e nicchia PC (chiude qualsiasi cavità)
  { id: 'bag-cam-bridge', label: 'Setto pieno Bagno/Nicchia Camera', x: 448, z: -30, w: 70, d: 63 },
  // Camera proiezione Nord (parete Ovest nicchia PC 30 cm + parete Nord 296 cm sp. 30 cm: 55/122/119)
  { id: 'cam-pc-west', label: 'Parete Ovest nicchia PC / Est balcone', x: 488, z: -153, w: 30, d: 186 },
  { id: 'cam-n-shoulder-w', label: 'Spalla Ovest finestra Camera (55 cm)', x: 488, z: -153, w: 85, d: 30, isWindowWall: true },
  { id: 'cam-n-sill-back', label: 'Muro sottofinestra Camera (nicchia 8 cm)', x: 573, z: -153, w: 122, d: 22, isWindowWall: true },
  { id: 'cam-n-shoulder-e', label: 'Spalla Est finestra Camera (119 cm)', x: 695, z: -153, w: 139, d: 30, isWindowWall: true },
  { id: 'cam-e-upper', label: 'Parete Est alta Camera (123 cm)', x: 814, z: -123, w: 20, d: 123 },
  { id: 'cam-e-step', label: 'Scalino Est Camera (9 cm)', x: 814, z: -20, w: 29, d: 20 },
  { id: 'cam-e-main', label: 'Parete Est principale Camera (372 cm)', x: 823, z: 0, w: 20, d: 392 },
  // Parete Sud continua (con luce porta ingresso 80 cm chiusa per camminata)
  { id: 'south-west', label: 'Parete Sud Cucina/Ingresso', x: 0, z: 372, w: 290, d: 20 },
  { id: 'south-door-ingresso', label: 'Porta ingresso (80 cm)', x: 290, z: 372, w: 80, d: 20 },
  { id: 'south-east', label: 'Parete Sud Disimpegno/Camera', x: 370, z: 372, w: 473, d: 20 },
  // Divisori interni (lasciano aperte le luci porte: Cucina 81 cm, Bagno 70 cm, Camera 80 cm)
  { id: 'int-cuc-bag', label: 'Divisorio Cucina/Bagno', x: 270, z: 0, w: 10, d: 282 },
  { id: 'int-cuc-jamb', label: 'Spalla Sud passaggio Cucina', x: 270, z: 363, w: 10, d: 9 },
  { id: 'int-bag-jamb-w', label: 'Spalla Ovest porta Bagno', x: 280, z: 272, w: 10, d: 10 },
  { id: 'int-bag-wall-e', label: 'Parete Sud Bagno', x: 360, z: 272, w: 88, d: 10 },
  { id: 'int-bag-cam', label: 'Divisorio Bagno/Camera (250 cm)', x: 448, z: 0, w: 10, d: 283 },
  { id: 'int-cam-jamb-s', label: 'Spalla Sud porta Camera', x: 448, z: 363, w: 10, d: 9 },
  // Muro portante 37 × 25 cm + blocco SE 18 × 25 cm
  { id: 'pillar-load-bearing', label: 'Muro portante 37×25 cm', x: 458, z: 363, w: 37, d: 25 },
  { id: 'pillar-se', label: 'Blocco SE Camera 18×25 cm', x: 805, z: 363, w: 18, d: 25 },
];

// ---------------------------------------------------------------------------
// Arredi — Cucina (STRETTAMENTE LINEARE su UNA SOLA parete Est — default locked)
// ---------------------------------------------------------------------------

export const KITCHEN_FURNITURE = {
  linearRun: {
    wallSide: 'east' as const,
    x: 210,
    zStart: 2,
    depthCm: 60,
    lengthCm: 280,
    counterHeightCm: 90,
    tallHeightCm: 216,
    wallUnitBottomCm: 148,
    wallUnitHeightCm: 72,
    wallUnitDepthCm: 35,
    modules: [
      { id: 'colonna-forno', label: 'Colonna forno / microonde', z: 2, lengthCm: 60, kind: 'tall-oven' as const },
      { id: 'lavello', label: 'Lavello nero incassato', z: 62, lengthCm: 80, kind: 'sink' as const },
      { id: 'base-lavoro', label: 'Base piano lavoro', z: 142, lengthCm: 60, kind: 'worktop' as const },
      { id: 'cottura', label: 'Piano cottura gas + cappa', z: 202, lengthCm: 80, kind: 'hob' as const },
    ],
  },
  fridge: { x: -14, z: 16, w: 60, d: 65, h: 190 },
  table: { x: -10, z: 145, w: 90, d: 80, h: 75 },
} as const;

// ---------------------------------------------------------------------------
// Arredi — Bagno (doccia WALK-IN vetro solo 120 cm + soffione parete opposta + accessori)
// ---------------------------------------------------------------------------

export const BATHROOM_FURNITURE = {
  radiator: {
    x: 336,
    z: -8.5,
    w: 63,
    d: 10,
    h: 64,
    bottomCm: 14,
    nicheDepthCm: 9,
    protrusionCm: 1.5,
  },
  /** Lavatrice NW ruotata di 90°: schienale su parete Ovest, oblò rivolto a EST (+X) */
  washingMachine: {
    x: 282,
    z: 8,
    w: 60,
    d: 60,
    h: 85,
    doorSwingClearanceCm: 45,
    facing: 'east' as const,
  },
  /** Mobile lavabo sospeso su parete Ovest */
  sink: { x: 282, z: 86, w: 42, d: 64, h: 84 },
  /** WC spostato vicino finestra Nord (z = 18..56) */
  wc: { x: 396, z: 18, w: 52, d: 38, h: 42 },
  /** Bidet vicino WC: lascia ben 42 cm liberi per l'ingresso walk-in alla doccia! */
  bidet: { x: 396, z: 72, w: 52, d: 38, h: 40 },
  /** Doccia WALK-IN 120 × 80 cm: solo vetro fisso lato lungo Ovest (120 cm), soffione su parete Sud opposta */
  shower: {
    x: 368,
    z: 152,
    w: 80,
    d: 120,
    trayHeightCm: 4.5,
    glassHeightCm: 200,
    walkIn: true,
    glassSide: 'west-120' as const,
    headWall: 'south-80' as const,
  },
  /** Accessori realistici nero opaco / acciaio spazzolato */
  accessories: {
    robeHooks: {
      x: 445.5,
      z1: 128,
      z2: 140,
      y: 162,
    },
    towelHolder: {
      x: 280,
      z: 158,
      d: 26,
      y: 94,
    },
  },
  /** Configurazione alternativa: Mensola legno + lavabo da appoggio + mobiletto slim a sinistra (Sud) */
  shelfSlimSink: {
    envelope: { x: 280.9, z: 84, w: 46, d: 110 },
    shelf: { x: 280.9, z: 84, w: 46, d: 68, y: 77, thicknessCm: 6 },
    vessel: { cx: 305, cz: 118, rx: 15.5, rz: 19.5, y: 83, h: 14 },
    slimCabinet: { x: 280.9, z: 152.2, w: 27.1, d: 41.8, y: 38, h: 45 },
    rightTowelBar: { x: 288, z: 80.5, w: 34, d: 3.2, y: 74 },
  },
} as const;

// ---------------------------------------------------------------------------
// Arredi — Camera (nuova disposizione: armadio 245 cm di lato al letto, divano a nicchia PC,
// specchio da parete sul lato opposto del divano, monitor 27" sospesi + canalina cavi)
// ---------------------------------------------------------------------------

export const WARDROBE_DEFAULTS = {
  xEnd: 805,
  zEnd: 372,
  widthCm: 245,     // misura base richiesta v5 (0 collisioni / 0 avvisi!)
  altTestWidthCm: 275, // misura alternativa testabile via slider o preset
  depthCm: 62,
  heightCm: 240,
  minWidthCm: 240,
  maxWidthCm: 305,
  minDepthCm: 58,
  maxDepthCm: 68,
} as const;

export const BEDROOM_FURNITURE = {
  radiator: { x: 580, z: -130, w: 108, d: 10, h: 64, bottomCm: 15, nicheDepthCm: 8, protrusionCm: 3 },
  /** Nicchia PC 156 × 60 cm con doppio monitor 27" sospeso su braccio doppio + canalina portacavi */
  pcNiche: {
    x: 518,
    z: -120,
    w: 60,
    d: 150,
    nicheLengthCm: 156,
    nicheDepthCm: 60,
    deskHeightCm: 75,
    monitorWidthCm: 61,
    monitorHeightCm: 36,
  },
  pcChair: { x: 576, z: -71, w: 52, d: 52, h: 106 },
  /** Libreria ad angolo / L per manga in angolo Nord-Est (staccata 42 cm dal termosifone) */
  mangaBookcase: {
    northArm: { x: 730, z: -123, w: 84, d: 26, h: 215 },
    eastArm: { x: 788, z: -97, w: 26, d: 94, h: 215 },
  },
  /** Letto matrimoniale con testiera su parete Est (centrato a z=78..244 -> 66 cm davanti armadio 245!) */
  bed: {
    x: 623,
    z: 78,
    w: 200,
    d: 166,
    frameHeightCm: 32,
    mattressHeightCm: 22,
    headboardHeightCm: 102,
  },
  /** 2 mensoline sospese laterali (modalità default 'shelves') */
  floatingShelves: [
    { x: 795, z: 40, w: 28, d: 34, y: 54, thicknessCm: 3.6 },
    { x: 795, z: 248, w: 28, d: 34, y: 54, thicknessCm: 3.6 },
  ],
  /** 2 comodini bassi scuri/neri ai lati letto (modalità 'nightstands') */
  nightstands: [
    { x: 781, z: 34, w: 42, d: 40, h: 46 },
    { x: 781, z: 248, w: 42, d: 40, h: 46 },
  ],
  /** Lettino / divano compatto 190 × 85 cm attaccato alla rientranza della parete scrivania PC (z=33) */
  daybed: {
    x: 458,
    z: 34,
    w: 85,
    d: 190,
    seatHeightCm: 42,
    backHeightCm: 74,
  },
  /** Specchio da parete a figura intera (48 × 178 cm) inclinato 3.5° senza compenetrare il muro Ovest */
  wallMirror: {
    x: 458.5,
    z: 230,
    w: 14,
    d: 48,
    h: 178,
    tiltRad: 0.061,
  },
} as const;

// ---------------------------------------------------------------------------
// Metadati arredi modificabili — TUTTI i 15 arredi dell'appartamento
// ---------------------------------------------------------------------------

export const EDITABLE_FURNITURE_META: EditableFurnitureMeta[] = [
  // Camera (priorità)
  { id: 'wardrobe', label: 'Armadio specchio', room: 'Camera', roomId: 'camera', heightCm: WARDROBE_DEFAULTS.heightCm },
  { id: 'bed', label: 'Letto + mensole', room: 'Camera', roomId: 'camera', heightCm: BEDROOM_FURNITURE.bed.headboardHeightCm },
  { id: 'daybed', label: 'Lettino / Divano', room: 'Camera', roomId: 'camera', heightCm: BEDROOM_FURNITURE.daybed.backHeightCm },
  { id: 'wallMirror', label: 'Specchio parete', room: 'Camera', roomId: 'camera', heightCm: BEDROOM_FURNITURE.wallMirror.h },
  { id: 'pcDesk', label: 'Scrivania PC', room: 'Camera', roomId: 'camera', heightCm: 120 },
  { id: 'pcChair', label: 'Sedia PC', room: 'Camera', roomId: 'camera', heightCm: BEDROOM_FURNITURE.pcChair.h },
  { id: 'bookcase', label: 'Libreria manga L', room: 'Camera', roomId: 'camera', heightCm: BEDROOM_FURNITURE.mangaBookcase.northArm.h },
  // Bagno
  { id: 'washer', label: 'Lavatrice 90°', room: 'Bagno', roomId: 'bagno', heightCm: BATHROOM_FURNITURE.washingMachine.h },
  { id: 'wc', label: 'WC', room: 'Bagno', roomId: 'bagno', heightCm: BATHROOM_FURNITURE.wc.h },
  { id: 'bidet', label: 'Bidet', room: 'Bagno', roomId: 'bagno', heightCm: BATHROOM_FURNITURE.bidet.h },
  { id: 'sink', label: 'Lavabo bagno', room: 'Bagno', roomId: 'bagno', heightCm: BATHROOM_FURNITURE.sink.h },
  { id: 'shower', label: 'Doccia walk-in 120×80', room: 'Bagno', roomId: 'bagno', heightCm: BATHROOM_FURNITURE.shower.glassHeightCm + BATHROOM_FURNITURE.shower.trayHeightCm },
  // Cucina
  { id: 'table', label: 'Tavolo cucina', room: 'Cucina', roomId: 'cucina', heightCm: KITCHEN_FURNITURE.table.h },
  { id: 'fridge', label: 'Frigorifero', room: 'Cucina', roomId: 'cucina', heightCm: KITCHEN_FURNITURE.fridge.h },
  { id: 'linearKitchen', label: 'Cucina lineare', room: 'Cucina', roomId: 'cucina', heightCm: KITCHEN_FURNITURE.linearRun.tallHeightCm + 4, defaultLocked: true },
];

export const ZERO_TRANSFORM: FurnitureTransform = { dxCm: 0, dzCm: 0, rotDeg: 0 };

export function isFurnitureLocked(id: EditableFurnitureId, overrides: FurnitureOverrides): boolean {
  const explicit = overrides[id]?.locked;
  if (typeof explicit === 'boolean') return explicit;
  return EDITABLE_FURNITURE_META.find((m) => m.id === id)?.defaultLocked ?? false;
}

// ---------------------------------------------------------------------------
// Preset rapidi Camera (245 cm di default di lato al letto vs test 275 cm)
// ---------------------------------------------------------------------------

export const BEDROOM_LAYOUT_PRESETS: Array<{
  id: BedroomLayoutPresetId;
  label: string;
  shortLabel: string;
  wardrobeWidthCm: number;
  wardrobeDepthCm: number;
  description: string;
}> = [
  {
    id: 'armadio-245',
    label: 'Armadio 245 cm',
    shortLabel: '245 cm',
    wardrobeWidthCm: 245,
    wardrobeDepthCm: 62,
    description: 'Armadio 245×62 cm di lato al letto (0 avvisi, porta 80 cm libera +22 cm).',
  },
  {
    id: 'test-armadio-275',
    label: 'Test 275 cm',
    shortLabel: '275 cm',
    wardrobeWidthCm: 275,
    wardrobeDepthCm: 62,
    description: 'Verifica ingombro armadio 275×62 cm rispetto all’arco porta da 80 cm.',
  },
];

export function applyBedroomPreset(
  presetId: BedroomLayoutPresetId,
  currentOverrides: FurnitureOverrides
): { wardrobeWidthCm: number; wardrobeDepthCm: number; overrides: FurnitureOverrides } {
  const next: FurnitureOverrides = {};
  for (const meta of EDITABLE_FURNITURE_META) {
    const cur = currentOverrides[meta.id];
    if (meta.roomId !== 'camera') {
      if (cur) next[meta.id] = { ...cur };
    } else if (typeof cur?.locked === 'boolean') {
      next[meta.id] = { dxCm: 0, dzCm: 0, rotDeg: 0, locked: cur.locked };
    }
  }
  return {
    wardrobeWidthCm: presetId === 'test-armadio-275' ? 275 : 245,
    wardrobeDepthCm: WARDROBE_DEFAULTS.depthCm,
    overrides: next,
  };
}

export function detectBedroomLayoutSwitch(
  overrides: FurnitureOverrides
): BedroomLayoutSwitchId {
  return Math.abs(overrides.wardrobe?.rotDeg ?? 0) >= 45 ? 'wardrobe-west' : 'wardrobe-south';
}

/**
 * Switch atomico Camera:
 * - 'wardrobe-south' (Layout B — default): armadio su parete Sud, divano a nicchia PC, specchio su parete Ovest.
 * - 'wardrobe-west'  (Layout A): armadio su parete Ovest (specchi verso Est, rot -90°),
 *   divano su parete Sud (seduta verso Nord, rot +90°), specchio su parete Sud accanto al divano (rot +90°).
 * Preserva eventuali flag `locked` e non tocca cucina/bagno.
 */
export function applyBedroomLayoutSwitch(
  targetLayout: BedroomLayoutSwitchId,
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  currentOverrides: FurnitureOverrides
): FurnitureOverrides {
  const next: FurnitureOverrides = {};
  for (const [k, v] of Object.entries(currentOverrides)) {
    if (v) next[k as EditableFurnitureId] = { ...v };
  }

  const preserveLock = (id: EditableFurnitureId, t: FurnitureTransform): FurnitureTransform => {
    const lk = currentOverrides[id]?.locked;
    return typeof lk === 'boolean' ? { ...t, locked: lk } : t;
  };

  if (targetLayout === 'wardrobe-south') {
    next.wardrobe = preserveLock('wardrobe', { dxCm: 0, dzCm: 0, rotDeg: 0 });
    next.daybed = preserveLock('daybed', { dxCm: 0, dzCm: 0, rotDeg: 0 });
    next.wallMirror = preserveLock('wallMirror', { dxCm: 0, dzCm: 0, rotDeg: 0 });
    return next;
  }

  // Layout A: Armadio su parete Ovest (x = 458..458+D, z = 35..35+W) rivolto a Est (+X)
  const baseW = getWardrobeRect(wardrobeWidthCm, wardrobeDepthCm);
  const cx0 = baseW.x + baseW.w / 2;
  const cz0 = baseW.z + baseW.d / 2;
  const zTarget = wardrobeWidthCm <= 248 ? 35 : 34;
  const wDx = Math.ceil(458 + wardrobeDepthCm / 2 - cx0);
  const wDz = Math.ceil(zTarget + wardrobeWidthCm / 2 - cz0);

  next.wardrobe = preserveLock('wardrobe', { dxCm: wDx, dzCm: wDz, rotDeg: -90 });
  // Lettino/divano su parete Sud (x=590.5..780.5, z=286.5..371.5) seduta rivolta a Nord (-Z)
  next.daybed = preserveLock('daybed', { dxCm: 185, dzCm: 200, rotDeg: 90 });
  // Specchio figura intera su parete Sud (x=539.5..587.5, z=357.0..371.0) rivolto a Nord (-Z)
  next.wallMirror = preserveLock('wallMirror', { dxCm: 98, dzCm: 110, rotDeg: 90 });
  return next;
}

export function getBaseFurnitureRect(
  id: EditableFurnitureId,
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  bathSinkMode: BathSinkMode = 'standard'
): Rect2D {
  switch (id) {
    case 'wardrobe':
      return getWardrobeRect(wardrobeWidthCm, wardrobeDepthCm);
    case 'bed':
      return {
        x: BEDROOM_FURNITURE.bed.x,
        z: BEDROOM_FURNITURE.bed.z,
        w: BEDROOM_FURNITURE.bed.w,
        d: BEDROOM_FURNITURE.bed.d,
      };
    case 'daybed':
      return {
        x: BEDROOM_FURNITURE.daybed.x,
        z: BEDROOM_FURNITURE.daybed.z,
        w: BEDROOM_FURNITURE.daybed.w,
        d: BEDROOM_FURNITURE.daybed.d,
      };
    case 'wallMirror':
      return {
        x: BEDROOM_FURNITURE.wallMirror.x,
        z: BEDROOM_FURNITURE.wallMirror.z,
        w: BEDROOM_FURNITURE.wallMirror.w,
        d: BEDROOM_FURNITURE.wallMirror.d,
      };
    case 'pcDesk':
      return {
        x: BEDROOM_FURNITURE.pcNiche.x,
        z: BEDROOM_FURNITURE.pcNiche.z,
        w: BEDROOM_FURNITURE.pcNiche.w,
        d: BEDROOM_FURNITURE.pcNiche.d,
      };
    case 'pcChair':
      return {
        x: BEDROOM_FURNITURE.pcChair.x,
        z: BEDROOM_FURNITURE.pcChair.z,
        w: BEDROOM_FURNITURE.pcChair.w,
        d: BEDROOM_FURNITURE.pcChair.d,
      };
    case 'bookcase':
      return {
        x: BEDROOM_FURNITURE.mangaBookcase.northArm.x,
        z: BEDROOM_FURNITURE.mangaBookcase.northArm.z,
        w: BEDROOM_FURNITURE.mangaBookcase.northArm.w,
        d: BEDROOM_FURNITURE.mangaBookcase.northArm.d + BEDROOM_FURNITURE.mangaBookcase.eastArm.d,
      };
    case 'washer':
      return {
        x: BATHROOM_FURNITURE.washingMachine.x,
        z: BATHROOM_FURNITURE.washingMachine.z,
        w: BATHROOM_FURNITURE.washingMachine.w,
        d: BATHROOM_FURNITURE.washingMachine.d,
      };
    case 'sink':
      if (bathSinkMode === 'shelf-slim') {
        const env = BATHROOM_FURNITURE.shelfSlimSink.envelope;
        return { x: env.x, z: env.z, w: env.w, d: env.d };
      }
      return {
        x: BATHROOM_FURNITURE.sink.x,
        z: BATHROOM_FURNITURE.sink.z,
        w: BATHROOM_FURNITURE.sink.w,
        d: BATHROOM_FURNITURE.sink.d,
      };
    case 'wc':
      return {
        x: BATHROOM_FURNITURE.wc.x,
        z: BATHROOM_FURNITURE.wc.z,
        w: BATHROOM_FURNITURE.wc.w,
        d: BATHROOM_FURNITURE.wc.d,
      };
    case 'bidet':
      return {
        x: BATHROOM_FURNITURE.bidet.x,
        z: BATHROOM_FURNITURE.bidet.z,
        w: BATHROOM_FURNITURE.bidet.w,
        d: BATHROOM_FURNITURE.bidet.d,
      };
    case 'shower':
      return {
        x: BATHROOM_FURNITURE.shower.x,
        z: BATHROOM_FURNITURE.shower.z,
        w: BATHROOM_FURNITURE.shower.w,
        d: BATHROOM_FURNITURE.shower.d,
      };
    case 'fridge':
      return {
        x: KITCHEN_FURNITURE.fridge.x,
        z: KITCHEN_FURNITURE.fridge.z,
        w: KITCHEN_FURNITURE.fridge.w,
        d: KITCHEN_FURNITURE.fridge.d,
      };
    case 'table':
      return {
        x: KITCHEN_FURNITURE.table.x,
        z: KITCHEN_FURNITURE.table.z,
        w: KITCHEN_FURNITURE.table.w,
        d: KITCHEN_FURNITURE.table.d,
      };
    case 'linearKitchen':
      return {
        x: KITCHEN_FURNITURE.linearRun.x,
        z: KITCHEN_FURNITURE.linearRun.zStart,
        w: KITCHEN_FURNITURE.linearRun.depthCm,
        d: KITCHEN_FURNITURE.linearRun.lengthCm,
      };
  }
}

export function getTransformedRect(base: Rect2D, t?: FurnitureTransform): Rect2D {
  const dx = t?.dxCm ?? 0;
  const dz = t?.dzCm ?? 0;
  const rad = ((t?.rotDeg ?? 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  const effW = base.w * c + base.d * s;
  const effD = base.w * s + base.d * c;
  const cx = base.x + base.w / 2 + dx;
  const cz = base.z + base.d / 2 + dz;
  return {
    x: cx - effW / 2,
    z: cz - effD / 2,
    w: effW,
    d: effD,
  };
}

export function getTransformedItemRect(
  id: EditableFurnitureId,
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  overrides: FurnitureOverrides,
  bathSinkMode: BathSinkMode = 'standard'
): Rect2D {
  return getTransformedRect(
    getBaseFurnitureRect(id, wardrobeWidthCm, wardrobeDepthCm, bathSinkMode),
    overrides[id]
  );
}

/** Vero se il mobile è stato "parcheggiato" completamente fuori dalla sagoma esterna dell'appartamento */
export function isParkedOutsideApartment(rect: Rect2D): boolean {
  const b = APARTMENT_OUTER_BOUNDS;
  return (
    rect.x + rect.w < b.x ||
    rect.x > b.x + b.w ||
    rect.z + rect.d < b.z ||
    rect.z > b.z + b.d
  );
}

/**
 * Se `Vincola ai muri` è attivo, impedisce al mobile di attraversare i muri (scivolamento su X e Z).
 * Quando è spento (DEFAULT), restituisce sempre il movimento richiesto libero anche fuori casa.
 */
export function clampTransformToWalls(
  id: EditableFurnitureId,
  targetDx: number,
  targetDz: number,
  rotDeg: number,
  prevDx: number,
  prevDz: number,
  wardrobeWidthCm: number,
  wardrobeDepthCm: number
): { dxCm: number; dzCm: number } {
  const base = getBaseFurnitureRect(id, wardrobeWidthCm, wardrobeDepthCm);
  const hitsWall = (dx: number, dz: number) => {
    const r = getTransformedRect(base, { dxCm: dx, dzCm: dz, rotDeg });
    return WALL_COLLIDERS.some((w) => {
      const d = rectDistanceCm(r, w);
      return d.overlap && d.gap < -1.0;
    });
  };

  if (!hitsWall(targetDx, targetDz)) {
    return { dxCm: targetDx, dzCm: targetDz };
  }
  if (!hitsWall(targetDx, prevDz)) {
    return { dxCm: targetDx, dzCm: prevDz };
  }
  if (!hitsWall(prevDx, targetDz)) {
    return { dxCm: prevDx, dzCm: targetDz };
  }
  return { dxCm: prevDx, dzCm: prevDz };
}

// ---------------------------------------------------------------------------
// Preset camera orbitale e preset modalità "Cammina" (altezza occhi 165 cm, FOV 82°)
// ---------------------------------------------------------------------------

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'full',
    label: 'Vista completa',
    positionCm: [405, 810, 990],
    targetCm: [405, 30, 118],
    fov: 38,
  },
  {
    id: 'cucina',
    label: 'Cucina',
    positionCm: [-175, 370, 520],
    targetCm: [120, 68, 160],
    fov: 40,
  },
  {
    id: 'bagno',
    label: 'Bagno',
    positionCm: [364, 460, 445],
    targetCm: [364, 68, 136],
    fov: 38,
  },
  {
    id: 'camera',
    label: 'Camera',
    positionCm: [635, 585, 665],
    targetCm: [635, 68, 120],
    fov: 40,
  },
  {
    id: 'disimpegno',
    label: 'Disimpegno',
    positionCm: [364, 360, 620],
    targetCm: [364, 48, 320],
    fov: 38,
  },
];

export const WALK_CONFIG = {
  eyeHeightCm: 165,
  defaultFov: 82,
  minFov: 65,
  maxFov: 95,
  radiusCm: 18,
  speedCmPerSec: 165,
} as const;

export const WALK_PRESETS: WalkPreset[] = [
  { id: 'ingresso', label: 'Ingresso', positionCm: [332, 352], yawRad: 0 },
  { id: 'cucina', label: 'Cucina', positionCm: [135, 336], yawRad: 0.08 },
  { id: 'bagno', label: 'Bagno', positionCm: [326, 248], yawRad: -0.14 },
  { id: 'camera', label: 'Camera', positionCm: [482, 318], yawRad: -0.62 },
  { id: 'davanti-armadio', label: 'Armadio', positionCm: [568, 272], yawRad: -2.62 },
];

// ---------------------------------------------------------------------------
// Motore di verifica ingombri, collisioni e quota live al vicino più prossimo
// ---------------------------------------------------------------------------

function rectGapAxis(aMin: number, aMax: number, bMin: number, bMax: number): number {
  if (aMax < bMin) return bMin - aMax;
  if (bMax < aMin) return aMin - bMax;
  return -Math.min(aMax - bMin, bMax - aMin);
}

export function rectDistanceCm(
  a: Rect2D,
  b: Rect2D
): { dx: number; dz: number; gap: number; overlap: boolean } {
  const dx = rectGapAxis(a.x, a.x + a.w, b.x, b.x + b.w);
  const dz = rectGapAxis(a.z, a.z + a.d, b.z, b.z + b.d);
  if (dx < 0 && dz < 0) {
    return { dx, dz, gap: -Math.min(-dx, -dz), overlap: true };
  }
  if (dx >= 0 && dz >= 0) {
    return { dx, dz, gap: Math.hypot(dx, dz), overlap: false };
  }
  return { dx, dz, gap: Math.max(dx, dz), overlap: false };
}

function closestPointsBetweenRects(
  a: Rect2D,
  b: Rect2D
): { fromCm: [number, number]; toCm: [number, number]; gapCm: number; overlap: boolean } {
  const dist = rectDistanceCm(a, b);
  const aCx = a.x + a.w / 2;
  const aCz = a.z + a.d / 2;
  const bCx = b.x + b.w / 2;
  const bCz = b.z + b.d / 2;

  if (dist.overlap) {
    return {
      fromCm: [aCx, aCz],
      toCm: [bCx, bCz],
      gapCm: Math.round(dist.gap),
      overlap: true,
    };
  }

  const overlapXMin = Math.max(a.x, b.x);
  const overlapXMax = Math.min(a.x + a.w, b.x + b.w);
  if (overlapXMax >= overlapXMin) {
    const x = (overlapXMin + overlapXMax) / 2;
    const zA = aCz < bCz ? a.z + a.d : a.z;
    const zB = aCz < bCz ? b.z : b.z + b.d;
    return {
      fromCm: [x, zA],
      toCm: [x, zB],
      gapCm: Math.round(dist.gap),
      overlap: false,
    };
  }

  const overlapZMin = Math.max(a.z, b.z);
  const overlapZMax = Math.min(a.z + a.d, b.z + b.d);
  if (overlapZMax >= overlapZMin) {
    const z = (overlapZMin + overlapZMax) / 2;
    const xA = aCx < bCx ? a.x + a.w : a.x;
    const xB = aCx < bCx ? b.x : b.x + b.w;
    return {
      fromCm: [xA, z],
      toCm: [xB, z],
      gapCm: Math.round(dist.gap),
      overlap: false,
    };
  }

  const xA = aCx < bCx ? a.x + a.w : a.x;
  const zA = aCz < bCz ? a.z + a.d : a.z;
  const xB = aCx < bCx ? b.x : b.x + b.w;
  const zB = aCz < bCz ? b.z : b.z + b.d;
  return {
    fromCm: [xA, zA],
    toCm: [xB, zB],
    gapCm: Math.round(dist.gap),
    overlap: false,
  };
}

function worstSeverity(severities: CheckSeverity[]): CheckSeverity {
  if (severities.includes('collision')) return 'collision';
  if (severities.includes('warning')) return 'warning';
  return 'ok';
}

export function getWardrobeRect(wardrobeWidthCm: number, wardrobeDepthCm: number): Rect2D {
  return {
    x: WARDROBE_DEFAULTS.xEnd - wardrobeWidthCm,
    z: WARDROBE_DEFAULTS.zEnd - wardrobeDepthCm,
    w: wardrobeWidthCm,
    d: wardrobeDepthCm,
  };
}

export function getBathRadiatorProtrusionRect(): Rect2D {
  const r = BATHROOM_FURNITURE.radiator;
  return { x: r.x, z: 0, w: r.w, d: r.protrusionCm };
}

export function getCamRadiatorProtrusionRect(): Rect2D {
  const r = BEDROOM_FURNITURE.radiator;
  return { x: r.x, z: -123, w: r.w, d: r.protrusionCm };
}

export function getWasherDoorClearanceRect(washerRect: Rect2D, rotDeg = 0): Rect2D {
  const d = BATHROOM_FURNITURE.washingMachine.doorSwingClearanceCm;
  const rad = ((rotDeg % 360) * Math.PI) / 180;
  const fx = Math.cos(rad);
  const fz = -Math.sin(rad);
  if (Math.abs(fx) >= Math.abs(fz)) {
    return fx >= 0
      ? { x: washerRect.x + washerRect.w, z: washerRect.z, w: d, d: washerRect.d }
      : { x: washerRect.x - d, z: washerRect.z, w: d, d: washerRect.d };
  }
  return fz >= 0
    ? { x: washerRect.x, z: washerRect.z + washerRect.d, w: washerRect.w, d }
    : { x: washerRect.x, z: washerRect.z - d, w: washerRect.w, d };
}

/** Trasforma i 2 comodini bassi solidalmente al letto matrimoniale */
export function getBedsideNightstandRects(bedTransform?: FurnitureTransform): [Rect2D, Rect2D] {
  const bed = BEDROOM_FURNITURE.bed;
  const bedCx = bed.x + bed.w / 2;
  const bedCz = bed.z + bed.d / 2;
  const dx = bedTransform?.dxCm ?? 0;
  const dz = bedTransform?.dzCm ?? 0;
  const rad = ((bedTransform?.rotDeg ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const absC = Math.abs(cos);
  const absS = Math.abs(sin);

  const transformOne = (ns: { x: number; z: number; w: number; d: number }): Rect2D => {
    const cx0 = ns.x + ns.w / 2 - bedCx;
    const cz0 = ns.z + ns.d / 2 - bedCz;
    const rx = cx0 * cos + cz0 * sin;
    const rz = -cx0 * sin + cz0 * cos;
    const effW = ns.w * absC + ns.d * absS;
    const effD = ns.w * absS + ns.d * absC;
    return {
      x: bedCx + dx + rx - effW / 2,
      z: bedCz + dz + rz - effD / 2,
      w: effW,
      d: effD,
    };
  };

  return [
    transformOne(BEDROOM_FURNITURE.nightstands[0]),
    transformOne(BEDROOM_FURNITURE.nightstands[1]),
  ];
}

/** Trasforma i sotto-rettangoli reali del lavabo bagno (singolo o a L: Mensola + Mobiletto Slim) */
export function getBathSinkCollisionRects(
  bathSinkMode: BathSinkMode,
  sinkTransform?: FurnitureTransform
): Rect2D[] {
  if (bathSinkMode === 'standard') {
    return [
      getTransformedRect(
        {
          x: BATHROOM_FURNITURE.sink.x,
          z: BATHROOM_FURNITURE.sink.z,
          w: BATHROOM_FURNITURE.sink.w,
          d: BATHROOM_FURNITURE.sink.d,
        },
        sinkTransform
      ),
    ];
  }

  const { envelope, shelf, slimCabinet } = BATHROOM_FURNITURE.shelfSlimSink;
  const envCx = envelope.x + envelope.w / 2;
  const envCz = envelope.z + envelope.d / 2;
  const dx = sinkTransform?.dxCm ?? 0;
  const dz = sinkTransform?.dzCm ?? 0;
  const rad = ((sinkTransform?.rotDeg ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const absC = Math.abs(cos);
  const absS = Math.abs(sin);

  const transformSub = (r: { x: number; z: number; w: number; d: number }): Rect2D => {
    const cx0 = r.x + r.w / 2 - envCx;
    const cz0 = r.z + r.d / 2 - envCz;
    const rx = cx0 * cos + cz0 * sin;
    const rz = -cx0 * sin + cz0 * cos;
    const effW = r.w * absC + r.d * absS;
    const effD = r.w * absS + r.d * absC;
    return {
      x: envCx + dx + rx - effW / 2,
      z: envCz + dz + rz - effD / 2,
      w: effW,
      d: effD,
    };
  };

  return [transformSub(shelf), transformSub(slimCabinet)];
}

export function getWalkFurnitureObstacles(
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  overrides: FurnitureOverrides,
  bedsideMode: BedsideMode = 'shelves',
  bathSinkMode: BathSinkMode = 'standard'
): Rect2D[] {
  const base: Rect2D[] = [];
  for (const meta of EDITABLE_FURNITURE_META) {
    if (meta.id === 'sink') {
      base.push(...getBathSinkCollisionRects(bathSinkMode, overrides.sink));
    } else {
      base.push(getTransformedItemRect(meta.id, wardrobeWidthCm, wardrobeDepthCm, overrides, bathSinkMode));
    }
  }
  if (bedsideMode === 'nightstands') {
    base.push(...getBedsideNightstandRects(overrides.bed));
  }
  return base;
}

export function getNearestObstacleMeasurement(
  id: EditableFurnitureId,
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  overrides: FurnitureOverrides,
  bedsideMode: BedsideMode = 'shelves',
  bathSinkMode: BathSinkMode = 'standard'
): NearestObstacleMeasurement | null {
  const target = getTransformedItemRect(id, wardrobeWidthCm, wardrobeDepthCm, overrides, bathSinkMode);
  const candidates: Array<{ label: string; rect: Rect2D; skipIfZero?: boolean }> = [];

  for (const w of WALL_COLLIDERS) {
    candidates.push({ label: w.label, rect: w, skipIfZero: true });
  }
  candidates.push({ label: 'Termosifone bagno', rect: getBathRadiatorProtrusionRect() });
  candidates.push({ label: 'Termosifone camera', rect: getCamRadiatorProtrusionRect() });
  candidates.push({ label: 'Arco porta Camera 80', rect: CAMERA_DOOR_SWING_RECT });
  candidates.push({ label: 'Arco porta Bagno 70', rect: BATH_DOOR_SWING_RECT });

  for (const meta of EDITABLE_FURNITURE_META) {
    if (meta.id === id) continue;
    if (meta.id === 'sink') {
      const subRects = getBathSinkCollisionRects(bathSinkMode, overrides.sink);
      subRects.forEach((sr, idx) => {
        candidates.push({
          label:
            bathSinkMode === 'shelf-slim'
              ? idx === 0
                ? 'Mensola lavabo'
                : 'Mobiletto slim'
              : meta.label,
          rect: sr,
        });
      });
      continue;
    }
    candidates.push({
      label: meta.label,
      rect: getTransformedItemRect(meta.id, wardrobeWidthCm, wardrobeDepthCm, overrides, bathSinkMode),
    });
  }
  if (bedsideMode === 'nightstands' && id !== 'bed') {
    const [n1, n2] = getBedsideNightstandRects(overrides.bed);
    candidates.push({ label: 'Comodino Nord', rect: n1 });
    candidates.push({ label: 'Comodino Sud', rect: n2 });
  }

  let worstCollision: NearestObstacleMeasurement | null = null;
  let nearestClear: NearestObstacleMeasurement | null = null;
  let nearestFlush: NearestObstacleMeasurement | null = null;

  for (const c of candidates) {
    const res = closestPointsBetweenRects(target, c.rect);
    if (res.overlap && res.gapCm < -1) {
      if (!worstCollision || res.gapCm < worstCollision.gapCm) {
        worstCollision = { ...res, targetLabel: c.label };
      }
      continue;
    }
    if (res.gapCm > 1) {
      if (!nearestClear || res.gapCm < nearestClear.gapCm) {
        nearestClear = { ...res, targetLabel: c.label };
      }
    } else if (!c.skipIfZero) {
      if (!nearestFlush || res.gapCm < nearestFlush.gapCm) {
        nearestFlush = { ...res, targetLabel: c.label };
      }
    }
  }

  return worstCollision ?? nearestClear ?? nearestFlush;
}

export function analyzeApartmentLayout(
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  overrides: FurnitureOverrides = {},
  bedsideMode: BedsideMode = 'shelves',
  bathSinkMode: BathSinkMode = 'standard'
): ApartmentAnalysis {
  const rects = {} as Record<EditableFurnitureId, Rect2D>;
  const itemSeverities = {} as Record<EditableFurnitureId, CheckSeverity>;
  const parkedOutsideIds: EditableFurnitureId[] = [];

  for (const meta of EDITABLE_FURNITURE_META) {
    const r = getTransformedItemRect(meta.id, wardrobeWidthCm, wardrobeDepthCm, overrides, bathSinkMode);
    rects[meta.id] = r;
    itemSeverities[meta.id] = 'ok';
    if (isParkedOutsideApartment(r)) {
      parkedOutsideIds.push(meta.id);
    }
  }

  const sinkSubRects = getBathSinkCollisionRects(bathSinkMode, overrides.sink);

  const isParked = (id: EditableFurnitureId) => parkedOutsideIds.includes(id);
  const bumpSeverity = (id: EditableFurnitureId, sev: CheckSeverity) => {
    itemSeverities[id] = worstSeverity([itemSeverities[id], sev]);
  };

  const showerRect = rects.shower;
  const bathRadRect = getBathRadiatorProtrusionRect();
  const camRadRect = getCamRadiatorProtrusionRect();

  // 1. Armadio vs Arco Porta Camera 80 cm (skip se parcheggiato fuori casa)
  const wardrobeDoorDist = rectDistanceCm(rects.wardrobe, CAMERA_DOOR_SWING_RECT);
  const wardrobeToDoorSwingCm = Math.round(wardrobeDoorDist.gap);
  const doorSwingSeverity: CheckSeverity = isParked('wardrobe')
    ? 'ok'
    : wardrobeToDoorSwingCm < -10
      ? 'collision'
      : wardrobeToDoorSwingCm < 2
        ? 'warning'
        : 'ok';
  bumpSeverity('wardrobe', doorSwingSeverity);

  if (!isParked('daybed')) {
    const daybedDoorDist = rectDistanceCm(rects.daybed, CAMERA_DOOR_SWING_RECT);
    if (daybedDoorDist.overlap && daybedDoorDist.gap < -5) {
      bumpSeverity('daybed', 'collision');
    }
  }

  // 2. Armadio vs Muro portante 37 × 25 cm
  const pillarDist = rectDistanceCm(rects.wardrobe, LOAD_BEARING_PILLAR);
  const wardrobeToPillarCm = Math.round(pillarDist.gap);
  const pillarSeverity: CheckSeverity = isParked('wardrobe')
    ? 'ok'
    : pillarDist.overlap
      ? 'collision'
      : wardrobeToPillarCm < 15
        ? 'warning'
        : 'ok';
  bumpSeverity('wardrobe', pillarSeverity);

  // 3. Armadio vs Letto matrimoniale
  const bedDist = rectDistanceCm(rects.wardrobe, rects.bed);
  const wardrobeToBedCm = Math.round(bedDist.gap);
  const bedSeverity: CheckSeverity =
    isParked('wardrobe') || isParked('bed')
      ? 'ok'
      : bedDist.overlap
        ? 'collision'
        : wardrobeToBedCm < 60
          ? 'warning'
          : 'ok';
  bumpSeverity('wardrobe', bedSeverity);
  if (!isParked('wardrobe') && !isParked('bed') && bedDist.overlap) bumpSeverity('bed', 'collision');

  // 4. Armadio vs Lettino / divano (190 × 85 cm)
  const daybedDist = rectDistanceCm(rects.wardrobe, rects.daybed);
  const wardrobeToDaybedCm = Math.round(daybedDist.gap);
  const daybedSeverity: CheckSeverity =
    isParked('wardrobe') || isParked('daybed')
      ? 'ok'
      : daybedDist.overlap
        ? 'collision'
        : wardrobeToDaybedCm < 45
          ? 'warning'
          : 'ok';
  bumpSeverity('wardrobe', daybedSeverity);
  if (!isParked('wardrobe') && !isParked('daybed') && daybedDist.overlap) {
    bumpSeverity('daybed', 'collision');
  }

  // 5. Bagno: WC & Bidet vicino finestra vs Doccia walk-in 120×80 e Termosifone incassato
  const wcToRadiatorDist = rectDistanceCm(rects.wc, bathRadRect);
  const wcToRadiatorCm = Math.round(wcToRadiatorDist.gap);
  const wcToBidetDist = rectDistanceCm(rects.wc, rects.bidet);
  const wcToBidetCm = Math.round(wcToBidetDist.gap);
  const bidetToShowerDist = rectDistanceCm(rects.bidet, showerRect);
  const bidetToShowerCm = Math.round(bidetToShowerDist.gap);
  const wcToShowerDist = rectDistanceCm(rects.wc, showerRect);
  const bidetToRadiatorDist = rectDistanceCm(rects.bidet, bathRadRect);

  const bathActive = !isParked('wc') && !isParked('bidet') && !isParked('shower');
  const radiatorContact =
    (!isParked('wc') && wcToRadiatorDist.overlap) ||
    (!isParked('bidet') && bidetToRadiatorDist.overlap) ||
    (!isParked('washer') && rectDistanceCm(rects.washer, bathRadRect).overlap);

  const sanitariSeverity: CheckSeverity = !bathActive
    ? 'ok'
    : bidetToShowerDist.overlap || wcToShowerDist.overlap || wcToBidetDist.overlap || radiatorContact
      ? 'collision'
      : bidetToShowerCm < 20
        ? 'warning'
        : 'ok';
  if (!isParked('bidet') && !isParked('shower') && bidetToShowerDist.overlap) {
    bumpSeverity('bidet', 'collision');
    bumpSeverity('shower', 'collision');
  }
  if (!isParked('wc') && !isParked('bidet') && wcToBidetDist.overlap) {
    bumpSeverity('wc', 'collision');
    bumpSeverity('bidet', 'collision');
  }
  if (!isParked('wc') && wcToRadiatorDist.overlap) bumpSeverity('wc', 'collision');
  if (!isParked('bidet') && bidetToRadiatorDist.overlap) bumpSeverity('bidet', 'collision');

  // 5b. Lavabo bagno (Standard vs Mensola + Appoggio + Mobile Slim) vs vetro doccia 120 cm e porta 70 cm
  const sinkRefRectForShower =
    bathSinkMode === 'shelf-slim' && sinkSubRects.length > 1 ? sinkSubRects[1] : sinkSubRects[0];
  const bathSinkToShowerCm = Math.round(rectDistanceCm(sinkRefRectForShower, showerRect).gap);
  const bathSinkToDoorSwingCm = Math.round(
    Math.min(...sinkSubRects.map((sr) => rectDistanceCm(sr, BATH_DOOR_SWING_RECT).gap))
  );
  const bathSinkHitsOther =
    !isParked('sink') &&
    sinkSubRects.some(
      (sr) =>
        (!isParked('shower') && rectDistanceCm(sr, showerRect).overlap && rectDistanceCm(sr, showerRect).gap < -1) ||
        (!isParked('washer') && rectDistanceCm(sr, rects.washer).overlap && rectDistanceCm(sr, rects.washer).gap < -1) ||
        (rectDistanceCm(sr, BATH_DOOR_SWING_RECT).overlap && rectDistanceCm(sr, BATH_DOOR_SWING_RECT).gap < -1)
    );
  const bathSinkSeverity: CheckSeverity = isParked('sink')
    ? 'ok'
    : bathSinkHitsOther || bathSinkToShowerCm < 0 || bathSinkToDoorSwingCm < 0
      ? 'collision'
      : bathSinkToShowerCm < 40 || bathSinkToDoorSwingCm < 2
        ? 'warning'
        : 'ok';
  bumpSeverity('sink', bathSinkSeverity);

  // 6. Lavatrice ruotata 90° (NW, oblò Est)
  const washerRot = overrides.washer?.rotDeg ?? 0;
  const washerDoorZone = getWasherDoorClearanceRect(rects.washer, washerRot);
  const washerFrontClearCm = Math.round(
    ROOMS.bagno.rect.x + ROOMS.bagno.rect.w - (rects.washer.x + rects.washer.w)
  );
  const washerToWcXCm = Math.round(rects.wc.x - (rects.washer.x + rects.washer.w));
  const washerBlockedBySink =
    !isParked('sink') && sinkSubRects.some((sr) => rectDistanceCm(washerDoorZone, sr).overlap);
  const washerBlockedByFixture =
    !isParked('washer') &&
    (rectDistanceCm(washerDoorZone, showerRect).overlap ||
      washerBlockedBySink ||
      rectDistanceCm(washerDoorZone, rects.wc).overlap ||
      rectDistanceCm(washerDoorZone, rects.bidet).overlap);
  const washerSeverity: CheckSeverity = isParked('washer')
    ? 'ok'
    : washerBlockedByFixture || rectDistanceCm(rects.washer, bathRadRect).overlap
      ? 'collision'
      : washerFrontClearCm < 45
        ? 'warning'
        : 'ok';
  bumpSeverity('washer', washerSeverity);

  // 7. Muri finestra (30 cm), spalle chiuse e luci infissi
  const wallCollisions: string[] = [];
  let windowWallMinGapCm = 999;

  for (const meta of EDITABLE_FURNITURE_META) {
    if (isParked(meta.id)) continue;
    const testRects = meta.id === 'sink' ? sinkSubRects : [rects[meta.id]];
    for (const r of testRects) {
      for (const w of WALL_COLLIDERS) {
        const dist = rectDistanceCm(r, w);
        if (w.isWindowWall && dist.gap < windowWallMinGapCm) {
          windowWallMinGapCm = Math.round(dist.gap);
        }
        if (dist.overlap && dist.gap < -1.2) {
          wallCollisions.push(`${meta.label} ↔ ${w.label} (${Math.round(Math.abs(dist.gap))} cm)`);
          bumpSeverity(meta.id, 'collision');
        }
      }
    }
  }
  if (windowWallMinGapCm === 999) windowWallMinGapCm = 0;

  const cucinaWindowZone: Rect2D = {
    x: OPENINGS.cucinaPortafinestra.x,
    z: 0,
    w: OPENINGS.cucinaPortafinestra.width,
    d: 35,
  };
  const kitchenWindowBlocked =
    (!isParked('fridge') && rectDistanceCm(rects.fridge, cucinaWindowZone).overlap) ||
    (!isParked('table') && rectDistanceCm(rects.table, cucinaWindowZone).overlap);
  if (kitchenWindowBlocked) {
    wallCollisions.push('Arredo davanti alla portafinestra Cucina (75 cm)');
  }
  const windowWallSeverity: CheckSeverity = wallCollisions.length > 0 ? 'collision' : 'ok';

  // 8. Libreria manga ad L vs termosifone incassato Camera
  const bookcaseRadDist = rectDistanceCm(rects.bookcase, camRadRect);
  const bookcaseToRadiatorCm = Math.round(bookcaseRadDist.gap);
  const bookcaseSeverity: CheckSeverity = isParked('bookcase')
    ? 'ok'
    : bookcaseRadDist.overlap
      ? 'collision'
      : bookcaseToRadiatorCm < 12
        ? 'warning'
        : 'ok';
  bumpSeverity('bookcase', bookcaseSeverity);

  // 9. Collisioni generiche tra i 15 arredi (usa i sub-rect reali a L per 'sink')
  const pairOverlaps: string[] = [];
  for (let i = 0; i < EDITABLE_FURNITURE_META.length; i++) {
    const aMeta = EDITABLE_FURNITURE_META[i];
    if (isParked(aMeta.id)) continue;
    const aRects = aMeta.id === 'sink' ? sinkSubRects : [rects[aMeta.id]];
    for (let j = i + 1; j < EDITABLE_FURNITURE_META.length; j++) {
      const bMeta = EDITABLE_FURNITURE_META[j];
      if (isParked(bMeta.id)) continue;
      if (
        (aMeta.id === 'pcDesk' && bMeta.id === 'pcChair') ||
        (aMeta.id === 'pcChair' && bMeta.id === 'pcDesk')
      ) {
        continue;
      }
      const bRects = bMeta.id === 'sink' ? sinkSubRects : [rects[bMeta.id]];
      const hit = aRects.some((ar) =>
        bRects.some((br) => {
          const d = rectDistanceCm(ar, br);
          return d.overlap && d.gap < -1;
        })
      );
      if (hit) {
        pairOverlaps.push(`${aMeta.label} ↔ ${bMeta.label}`);
        bumpSeverity(aMeta.id, 'collision');
        bumpSeverity(bMeta.id, 'collision');
      }
    }
  }

  const checks: ClearanceCheck[] = [
    {
      id: 'window-walls-check',
      title: 'Muri finestra (sp. 30 cm), spalle e balcone',
      severity: windowWallSeverity,
      gapCm: Math.max(0, windowWallMinGapCm),
      thresholdLabel: 'spalle chiuse',
      detail:
        wallCollisions.length > 0
          ? `Contatto rilevato: ${wallCollisions.slice(0, 2).join('; ')}.`
          : `Spalla sinistra finestra chiusa, balcone con ringhiera dritta solo lato Nord, caldaia a sinistra portafinestra (12 cm luce), spalle 47/75/123 · 50/75/43 · 55/122/119 cm.`,
    },
    {
      id: 'sanitari-doccia-check',
      title: 'WC / Bidet vs Doccia walk-in 120×80',
      severity: sanitariSeverity,
      gapCm: bidetToShowerCm,
      thresholdLabel: 'respiro ≥ 20 cm',
      detail: radiatorContact
        ? `Contatto reale rilevato con il termosifone incassato (sporgenza 1.5 cm).`
        : `Ingresso walk-in aperto con ${bidetToShowerCm} cm tra bidet e vetro fisso 120 cm (WC–bidet: ${wcToBidetCm} cm). Soffione su parete Sud opposta.`,
    },
    {
      id: 'bath-sink-clearance',
      title:
        bathSinkMode === 'shelf-slim'
          ? 'Mensola + Lavabo appoggio + Mobile Slim'
          : 'Mobile lavabo sospeso standard',
      severity: bathSinkSeverity,
      gapCm: bathSinkToShowerCm,
      thresholdLabel: 'doccia ≥ 40 · porta ≥ 2 cm',
      detail:
        bathSinkMode === 'shelf-slim'
          ? `Mobiletto slim prof. 27 cm (vs mensola 46 cm): luce ${bathSinkToShowerCm} cm verso vetro doccia 120 cm e +${bathSinkToDoorSwingCm} cm da arco porta 70 cm. Porta-asciugamani riposizionato a destra.`
          : `Lavabo sospeso 42×64 cm: luce ${bathSinkToShowerCm} cm verso doccia 120 cm e +${bathSinkToDoorSwingCm} cm da arco porta 70 cm.`,
    },
    {
      id: 'washer-rotation',
      title: 'Lavatrice ruotata 90° (oblò Est)',
      severity: washerSeverity,
      gapCm: washerFrontClearCm,
      thresholdLabel: 'oblò ≥ 45 cm',
      detail: washerBlockedByFixture
        ? `L'area di apertura oblò (45 cm) entra in collisione con un sanitario o box doccia.`
        : `Oblò rivolto a Est con ${washerFrontClearCm} cm liberi (${washerToWcXCm} cm in X dal WC). Porta-asciugamani e ganci liberi.`,
    },
    {
      id: 'wardrobe-door-swing',
      title: 'Armadio vs Arco Porta Camera (80)',
      severity: doorSwingSeverity,
      gapCm: wardrobeToDoorSwingCm,
      thresholdLabel: 'marg. ≥ 2 cm',
      detail: isParked('wardrobe')
        ? 'Armadio parcheggiato temporaneamente fuori dalla sagoma appartamento.'
        : doorSwingSeverity === 'collision'
          ? `L'armadio da ${wardrobeWidthCm} cm invade l'arco porta (${Math.abs(wardrobeToDoorSwingCm)} cm).`
          : doorSwingSeverity === 'warning'
            ? `L'armadio da ${wardrobeWidthCm} cm sfiora di ${Math.abs(wardrobeToDoorSwingCm)} cm l'arco a 90°: con 245 cm è completamente libero.`
            : `Apertura piena a 90° libera con +${wardrobeToDoorSwingCm} cm oltre l'arco porta da 80 cm.`,
    },
    {
      id: 'wardrobe-pillar',
      title: 'Armadio vs Muro portante 37×25',
      severity: pillarSeverity,
      gapCm: wardrobeToPillarCm,
      thresholdLabel: 'marg. ≥ 15 cm',
      detail: isParked('wardrobe')
        ? 'Armadio fuori sagoma.'
        : pillarSeverity === 'collision'
          ? `Collisione diretta con il muro portante 37×25 cm (${Math.abs(wardrobeToPillarCm)} cm).`
          : `Distanza libera dal muro portante attaccato alla porta: ${wardrobeToPillarCm} cm.`,
    },
    {
      id: 'wardrobe-bed',
      title: 'Armadio vs Letto matrimoniale',
      severity: bedSeverity,
      gapCm: wardrobeToBedCm,
      thresholdLabel: 'cons. ≥ 60 cm',
      detail: isParked('wardrobe') || isParked('bed')
        ? 'Uno degli arredi è temporaneamente fuori sagoma.'
        : bedSeverity === 'collision'
          ? `Collisione con il letto matrimoniale (${Math.abs(wardrobeToBedCm)} cm).`
          : bedSeverity === 'warning'
            ? `Passaggio di ${wardrobeToBedCm} cm davanti alle ante scorrevoli a specchio.`
            : `Passaggio comodo (${wardrobeToBedCm} cm) davanti all'armadio da ${wardrobeWidthCm} cm.`,
    },
    {
      id: 'wardrobe-daybed',
      title: 'Armadio vs Lettino/divano (190×85)',
      severity: daybedSeverity,
      gapCm: wardrobeToDaybedCm,
      thresholdLabel: 'cons. ≥ 45 cm',
      detail: isParked('wardrobe') || isParked('daybed')
        ? 'Uno degli arredi è fuori sagoma.'
        : daybedDist.overlap
          ? `Collisione con il lettino/divano (${Math.abs(wardrobeToDaybedCm)} cm).`
          : `Distanza tra divano e armadio: ${wardrobeToDaybedCm} cm. Specchio staccato dal muro.`,
    },
    {
      id: 'bookcase-radiator',
      title: 'Libreria manga L vs Termosifone',
      severity: bookcaseSeverity,
      gapCm: bookcaseToRadiatorCm,
      thresholdLabel: 'marg. ≥ 12 cm',
      detail: `Libreria ad angolo staccata ${bookcaseToRadiatorCm} cm dal termosifone sotto la finestra da 122 cm.`,
    },
  ];

  if (parkedOutsideIds.length > 0) {
    checks.unshift({
      id: 'parked-outside-info',
      title: `Mobili parcheggiati fuori (${parkedOutsideIds.length})`,
      severity: 'ok',
      gapCm: 0,
      thresholdLabel: 'spostamento libero',
      detail: `Fuori sagoma per riorganizzazione: ${parkedOutsideIds
        .map((pid) => EDITABLE_FURNITURE_META.find((m) => m.id === pid)?.label ?? pid)
        .join(', ')}.`,
    });
  }

  if (pairOverlaps.length > 0) {
    checks.unshift({
      id: 'furniture-pair-overlap',
      title: 'Collisioni tra arredi',
      severity: 'collision',
      gapCm: 0,
      thresholdLabel: '0 sovrapposizioni',
      detail: `Sovrapposizioni rilevate: ${pairOverlaps.slice(0, 3).join(', ')}.`,
    });
  }

  // 10. Comodini bassi / Mensole sospese ai lati del letto
  if (bedsideMode === 'nightstands' && !isParked('bed')) {
    const [nsNorth, nsSouth] = getBedsideNightstandRects(overrides.bed);
    const nsToBookcase = !isParked('bookcase')
      ? Math.round(rectDistanceCm(nsNorth, rects.bookcase).gap)
      : 999;
    const nsToWardrobe = !isParked('wardrobe')
      ? Math.round(rectDistanceCm(nsSouth, rects.wardrobe).gap)
      : 999;
    const nsToDaybed = !isParked('daybed')
      ? Math.round(rectDistanceCm(nsSouth, rects.daybed).gap)
      : 999;
    const minNsGap = Math.min(nsToBookcase, nsToWardrobe, nsToDaybed);
    const nsWallHit = WALL_COLLIDERS.some(
      (w) =>
        (rectDistanceCm(nsNorth, w).overlap && rectDistanceCm(nsNorth, w).gap < -1.2) ||
        (rectDistanceCm(nsSouth, w).overlap && rectDistanceCm(nsSouth, w).gap < -1.2)
    );
    const nsSeverity: CheckSeverity =
      minNsGap < 0 || nsWallHit ? 'collision' : minNsGap < 10 ? 'warning' : 'ok';
    if (nsSeverity === 'collision') {
      bumpSeverity('bed', 'collision');
      if (nsToWardrobe < 0) bumpSeverity('wardrobe', 'collision');
    }
    checks.push({
      id: 'bedside-clearance',
      title: 'Comodini bassi ai lati letto',
      severity: nsSeverity,
      gapCm: minNsGap === 999 ? 0 : minNsGap,
      thresholdLabel: 'marg. ≥ 10 cm',
      detail: nsWallHit
        ? 'Un comodino basso tocca una parete o un pilastro.'
        : `Comodino Sud → Armadio: ${nsToWardrobe === 999 ? 'fuori' : `${nsToWardrobe} cm`} · Nord → Libreria: ${nsToBookcase === 999 ? 'fuori' : `${nsToBookcase} cm`}.`,
    });
  } else {
    checks.push({
      id: 'bedside-clearance',
      title: 'Mensoline sospese ai lati letto',
      severity: 'ok',
      gapCm: 0,
      thresholdLabel: '0 ingombro terra',
      detail: '2 mensoline sospese (nessun comodino a terra; commutabile in Comodini bassi).',
    });
  }

  const hallRect = ROOMS.disimpegno.rect;
  const hallBlocked = EDITABLE_FURNITURE_META.some(
    (m) => !isParked(m.id) && rectDistanceCm(rects[m.id], hallRect).overlap
  );
  checks.push({
    id: 'hallway-clear',
    title: 'Disimpegno libero (168×90)',
    severity: hallBlocked ? 'warning' : 'ok',
    gapCm: hallBlocked ? 0 : 90,
    thresholdLabel: '0 arredi',
    detail: hallBlocked
      ? 'Un arredo spostato entra nel disimpegno (168×90 cm).'
      : 'Completamente libero tra porta d’ingresso (80 cm), porta bagno (70 cm), cucina e camera.',
  });

  const wardrobeSeverity = worstSeverity([
    doorSwingSeverity,
    pillarSeverity,
    bedSeverity,
    daybedSeverity,
    itemSeverities.wardrobe,
  ]);
  const warningCount = checks.filter((c) => c.severity === 'warning').length;
  const collisionCount = checks.filter((c) => c.severity === 'collision').length;

  return {
    checks,
    wardrobeSeverity,
    itemSeverities,
    parkedOutsideIds,
    warningCount,
    collisionCount,
    gaps: {
      wardrobeToDoorSwingCm,
      wardrobeToPillarCm,
      wardrobeToBedCm,
      wardrobeToDaybedCm,
      washerFrontClearCm,
      washerToWcXCm,
      wcToRadiatorCm,
      wcToBidetCm,
      bidetToShowerCm,
      bathSinkToShowerCm,
      bathSinkToDoorSwingCm,
      bookcaseToRadiatorCm,
      windowWallMinGapCm,
    },
  };
}
