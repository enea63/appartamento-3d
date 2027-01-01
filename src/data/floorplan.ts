/**
 * Dati metrici del rilievo architettonico dell'appartamento (unità in CENTIMETRI, scala 1:50).
 * Base geometrica: pianta quotata IMG-20261231-WA0000.jpg (107392_3.jpg)
 * Riferimento arredi: vista 3D arredata 1798827397983.jpg (image_10d06a75-bbdd-448e-896d-282269be864e.jpg)
 *
 * Sistema di coordinate:
 * - X: Ovest → Est  (-18 .. 823 cm) [0 = filo interno parete Ovest tratto basso Cucina]
 * - Z: Nord  → Sud  (-123 .. 372 cm) [0 = filo interno parete Nord Cucina/Bagno, 372 = filo interno parete Sud]
 * - Y: Quota verticale (0 .. 270 cm)
 */

export const CM = 0.01;
export const cmToM = (cm: number): number => cm * CM;

export type RoomId = 'full' | 'cucina' | 'bagno' | 'camera' | 'disimpegno';
export type WallMode = 'full' | 'cutaway' | 'hidden';
export type ViewMode = 'orbit' | 'walk';
export type WalkPresetId = 'ingresso' | 'cucina' | 'bagno' | 'camera';
export type CheckSeverity = 'ok' | 'warning' | 'collision';

export type EditableFurnitureId =
  | 'wardrobe'
  | 'bed'
  | 'daybed'
  | 'pcDesk'
  | 'bookcase'
  | 'washer'
  | 'sink'
  | 'wc'
  | 'bidet'
  | 'fridge'
  | 'table';

export interface FurnitureTransform {
  dxCm: number;
  dzCm: number;
  rotDeg: number;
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

export interface ApartmentAnalysis {
  checks: ClearanceCheck[];
  wardrobeSeverity: CheckSeverity;
  itemSeverities: Record<EditableFurnitureId, CheckSeverity>;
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
    bookcaseToRadiatorCm: number;
    windowWallMinGapCm: number;
  };
}

export interface EditableFurnitureMeta {
  id: EditableFurnitureId;
  label: string;
  room: string;
  heightCm: number;
}

export const LAYOUT_STORAGE_KEY = 'appartamento3d_layout_v1';

// ---------------------------------------------------------------------------
// Costanti generali di struttura (cm)
// ---------------------------------------------------------------------------

export const STRUCTURE = {
  wallHeightCm: 270,
  cutawayWallHeightCm: 92,
  wallExtCm: 20,
  wallIntCm: 10,
  slabThicknessCm: 18,
  floorFinishCm: 1.5,
  totalDepthCm: 372,
  centerCm: [405, 0, 135] as [number, number, number],
} as const;

// ---------------------------------------------------------------------------
// Stanze e vani secondo rilievo CAD quotato (cm)
// ---------------------------------------------------------------------------

export const ROOMS = {
  balcone: {
    id: 'balcone',
    label: 'Balcone',
    x: 25,
    z: -115,
    w: 473, // da rientranza NW cucina (x=25) al muro esterno Ovest proiezione Nord camera (x=498)
    d: 95, // fino al filo esterno parete Nord Cucina/Bagno (z=-20)
    railingHeightCm: 105,
  },
  cucina: {
    id: 'cucina' as const,
    label: 'Cucina',
    dimensionsText: '270 × 292 cm',
    northWing: { x: 25, z: 0, w: 245, d: 12 },
    main: { x: -18, z: 12, w: 288, d: 280 },
    lowerStretch: { x: 0, z: 292, w: 270, d: 80 },
    leftRecessWidthCm: 43,   // rientranza sinistra NW: x = -18..25
    leftRecessNorthCm: 12,   // dentello verticale NW
    leftRecessSouthCm: 18,   // rientranza SW a z = 292
    lowerStretchDepthCm: 80, // tratto basso Sud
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
// Aperture e muri finestra / spalle esplicite da rilievo del geometra (cm)
// ---------------------------------------------------------------------------

export const OPENINGS = {
  /** Cucina: portafinestra 75 cm su parete Nord verso balcone (spalla Ovest 40 + luce 75 + spalla Est 130 = 245 cm) */
  cucinaPortafinestra: { x: 65, z: 0, width: 75, sill: 0, height: 220 },
  /** Cucina <-> Disimpegno: passaggio aperto sul tratto basso */
  cucinaDisimpegnoPassaggio: { x: 270, z: 282, width: 81, height: 210 },
  /** Bagno: finestra 75 cm su parete Nord (spalla Ovest 46 + luce 75 + spalla Est 47 = 168 cm esatti) */
  bagnoFinestra: { x: 326, z: 0, width: 75, sill: 102, height: 128 },
  /** Bagno: porta 70 cm su parete Sud (incernierata a Ovest, apertura interna Nord) */
  bagnoPorta: { x: 290, z: 272, width: 70, height: 210 },
  /** Disimpegno: porta d'ingresso 80 cm su parete Sud (10 + 80 + 78 = 168 cm esatti) */
  ingressoPorta: { x: 290, z: 372, width: 80, height: 210 },
  /** Camera: apertura/porta 80 cm su parete Ovest (incernierata a Sud z=363) */
  cameraPorta: { x: 448, z: 283, width: 80, height: 210 },
  /** Camera: finestra 122 cm su parete Nord 296 cm (spalla Ovest 77 + luce 122 + spalla Est 97 = 296 cm) */
  cameraFinestra: { x: 595, z: -123, width: 122, sill: 95, height: 140 },
} as const;

export const WINDOW_WALLS = {
  cucina: {
    id: 'muro-finestra-cucina',
    label: 'Muro portafinestra Cucina (40 / 75 / 130 cm)',
    zInner: 0,
    xStart: 25,
    xEnd: 270,
    westShoulderCm: 40,
    openingWidthCm: 75,
    eastShoulderCm: 130,
    openingX: 65,
    sillCm: 0,
    heightCm: 220,
    niche: null,
  },
  bagno: {
    id: 'muro-finestra-bagno',
    label: 'Muro finestra Bagno (46 / 75 / 47 cm)',
    zInner: 0,
    xStart: 280,
    xEnd: 448,
    westShoulderCm: 46,
    openingWidthCm: 75,
    eastShoulderCm: 47,
    openingX: 326,
    sillCm: 102,
    heightCm: 128,
    /** Nicchia sottofinestra profonda 7 cm per incasso termosifone */
    niche: { x: 328, z: -7, w: 71, d: 7, h: 98 },
    innerSill: { x: 325, z: 0, w: 77, d: 2, y: 99, h: 3 },
  },
  camera: {
    id: 'muro-finestra-camera',
    label: 'Muro finestra Camera (77 / 122 / 97 cm)',
    zInner: -123,
    xStart: 518,
    xEnd: 814,
    westShoulderCm: 77,
    openingWidthCm: 122,
    eastShoulderCm: 97,
    openingX: 595,
    sillCm: 95,
    heightCm: 140,
    /** Nicchia sottofinestra profonda 5 cm per incasso parziale termosifone */
    niche: { x: 598, z: -128, w: 116, d: 5, h: 92 },
    innerSill: { x: 593, z: -123, w: 126, d: 2.5, y: 92.5, h: 3 },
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

// ---------------------------------------------------------------------------
// Collider completi muri (inclusi muri finestra, spalle, nicchia PC, pilastri)
// ---------------------------------------------------------------------------

export const WALL_COLLIDERS: WallCollider[] = [
  // Cucina parete Nord (muro portafinestra + spalle)
  { id: 'cuc-n-shoulder-w', label: 'Spalla Ovest portafinestra Cucina', x: 5, z: -20, w: 60, d: 20, isWindowWall: true },
  { id: 'cuc-n-opening', label: 'Portafinestra Cucina (75 cm)', x: 65, z: -20, w: 75, d: 20, isWindowWall: true },
  { id: 'cuc-n-shoulder-e', label: 'Spalla Est portafinestra Cucina', x: 140, z: -20, w: 130, d: 20, isWindowWall: true },
  // Cucina rientranza sinistra (43 / 12 / 18 / 80 cm)
  { id: 'cuc-nw-step-v', label: 'Dentello NW Cucina (12 cm)', x: 5, z: 0, w: 20, d: 12 },
  { id: 'cuc-nw-step-h', label: 'Rientranza NW Cucina (43 cm)', x: -38, z: -8, w: 63, d: 20 },
  { id: 'cuc-west-main', label: 'Parete Ovest Cucina', x: -38, z: 12, w: 20, d: 300 },
  { id: 'cuc-sw-step', label: 'Rientranza SW Cucina (18 cm)', x: -18, z: 292, w: 18, d: 20 },
  { id: 'cuc-west-lower', label: 'Parete Ovest tratto basso (80 cm)', x: -20, z: 312, w: 20, d: 80 },
  // Bagno parete Nord (46 / 75 / 47 cm con spalla e sottofinestra)
  { id: 'bag-n-shoulder-w', label: 'Spalla Ovest finestra Bagno (46 cm)', x: 280, z: -20, w: 46, d: 20, isWindowWall: true },
  { id: 'bag-n-sill-back', label: 'Muro sottofinestra Bagno (nicchia)', x: 326, z: -20, w: 75, d: 13, isWindowWall: true },
  { id: 'bag-n-shoulder-e', label: 'Spalla Est finestra Bagno (47 cm)', x: 401, z: -20, w: 47, d: 20, isWindowWall: true },
  { id: 'bag-cam-bridge', label: 'Setto tra Bagno e nicchia Camera', x: 448, z: -20, w: 70, d: 20 },
  // Camera proiezione Nord (parete Nord 296 cm, nicchia PC 156×60 cm, lato Est 123 / 9 cm)
  { id: 'cam-pc-west', label: 'Parete Ovest nicchia PC (156 cm)', x: 498, z: -143, w: 20, d: 176 },
  { id: 'cam-pc-step', label: 'Spalla Sud nicchia PC (60 cm)', x: 448, z: 13, w: 70, d: 20 },
  { id: 'cam-n-shoulder-w', label: 'Spalla Ovest finestra Camera (77 cm)', x: 498, z: -143, w: 97, d: 20, isWindowWall: true },
  { id: 'cam-n-sill-back', label: 'Muro sottofinestra Camera (nicchia)', x: 595, z: -143, w: 122, d: 15, isWindowWall: true },
  { id: 'cam-n-shoulder-e', label: 'Spalla Est finestra Camera (97 cm)', x: 717, z: -143, w: 117, d: 20, isWindowWall: true },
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
// Arredi — Cucina (STRETTAMENTE LINEARE su UNA SOLA parete Est — NON MODIFICARE)
// ---------------------------------------------------------------------------

export const KITCHEN_FURNITURE = {
  /** Parete Est: x = 210..270 (prof. 60 cm), z = 2..282 (lunghezza 280 cm) — FISSA */
  linearRun: {
    wallSide: 'east' as const,
    x: 210,
    zStart: 2,
    depthCm: 60,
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
  fridge: {
    x: -14,
    z: 16,
    w: 60,
    d: 65,
    h: 190,
  },
  table: {
    x: -10,
    z: 145,
    w: 90,
    d: 80,
    h: 75,
  },
} as const;

// ---------------------------------------------------------------------------
// Arredi — Bagno (termosifone incassato + WC/bidet verso finestra + lavatrice 90°)
// ---------------------------------------------------------------------------

export const BATHROOM_FURNITURE = {
  /**
   * Termosifone sotto finestra incassato nella nicchia da 7 cm:
   * sporge solo 3.5 cm nella stanza (z = 0..3.5), non intralcia WC/bidet/lavatrice.
   */
  radiator: {
    x: 330,
    z: -6.5,
    w: 67,
    d: 10,
    h: 64,
    bottomCm: 14,
    nicheDepthCm: 7,
    protrusionCm: 3.5,
  },
  /** Lavatrice in angolo NW, ruotata di 90°: schienale su parete Ovest, oblò rivolto a EST (+X) */
  washingMachine: {
    x: 282,
    z: 6,
    w: 60,
    d: 60,
    h: 85,
    doorSwingClearanceCm: 45,
    facing: 'east' as const,
  },
  /** Mobile lavabo sospeso su parete Ovest */
  sink: { x: 282, z: 84, w: 42, d: 64, h: 84 },
  /** WC spostato più vicino alla finestra Nord (z = 26..64) */
  wc: { x: 396, z: 26, w: 52, d: 38, h: 42 },
  /** Bidet spostato più vicino al WC per aumentare il respiro dalla doccia (32 cm liberi!) */
  bidet: { x: 396, z: 82, w: 52, d: 38, h: 40 },
  /** Doccia rettangolare 120 × 80 cm in angolo Sud-Est */
  shower: { x: 368, z: 152, w: 80, d: 120, trayHeightCm: 5, glassHeightCm: 200 },
} as const;

// ---------------------------------------------------------------------------
// Arredi — Camera (come 1798827397983.jpg — TV e comò ESCLUSI)
// ---------------------------------------------------------------------------

/** Armadio 2 ante scorrevoli a specchio su parete Sud, ancorato al blocco SE 18 cm (xEnd = 805) */
export const WARDROBE_DEFAULTS = {
  xEnd: 805,
  zEnd: 372,
  widthCm: 275,     // misura base richiesta
  testWidthCm: 245, // test rapido compatibilità arco porta 80 cm
  depthCm: 62,
  heightCm: 240,
  minWidthCm: 240,
  maxWidthCm: 305,
  minDepthCm: 58,
  maxDepthCm: 68,
} as const;

export const BEDROOM_FURNITURE = {
  /** Termosifone leggermente incassato nella nicchia sottofinestra Camera (prof. 5 cm) */
  radiator: { x: 600, z: -127, w: 112, d: 10, h: 64, bottomCm: 15, nicheDepthCm: 5, protrusionCm: 5 },
  /** Nicchia PC 156 × 60 cm in angolo Nord-Ovest con doppio monitor 27" */
  pcNiche: {
    x: 518,
    z: -120,
    w: 60,
    d: 150,
    nicheLengthCm: 156,
    nicheDepthCm: 60,
    deskHeightCm: 75,
    chairCenterCm: [602, 0, -45] as [number, number, number],
    monitorWidthCm: 61,
    monitorHeightCm: 36,
  },
  /** Libreria ad angolo / L per manga in angolo Nord-Est (staccata 18 cm dal termosifone) */
  mangaBookcase: {
    northArm: { x: 730, z: -123, w: 84, d: 26, h: 215 },
    eastArm: { x: 788, z: -97, w: 26, d: 94, h: 215 },
  },
  /** Letto matrimoniale con testiera su parete Est (372 cm) */
  bed: {
    x: 623,
    z: 92,
    w: 200,
    d: 166,
    frameHeightCm: 32,
    mattressHeightCm: 22,
    headboardHeightCm: 102,
  },
  /** 2 mensoline sospese laterali (nessun comodino a terra) */
  floatingShelves: [
    { x: 795, z: 54, w: 28, d: 34, y: 54, thicknessCm: 3.6 },
    { x: 795, z: 262, w: 28, d: 34, y: 54, thicknessCm: 3.6 },
  ],
  /** Lettino / divano compatto 190 × 85 cm lungo la parete Ovest (250 cm) */
  daybed: {
    x: 458,
    z: 60,
    w: 85,
    d: 190,
    seatHeightCm: 42,
    backHeightCm: 74,
  },
} as const;

// ---------------------------------------------------------------------------
// Metadati arredi modificabili ("Modifica mobili")
// ---------------------------------------------------------------------------

export const EDITABLE_FURNITURE_META: EditableFurnitureMeta[] = [
  { id: 'wardrobe', label: 'Armadio specchio', room: 'Camera', heightCm: WARDROBE_DEFAULTS.heightCm },
  { id: 'bed', label: 'Letto + mensole', room: 'Camera', heightCm: BEDROOM_FURNITURE.bed.headboardHeightCm },
  { id: 'daybed', label: 'Lettino / Divano', room: 'Camera', heightCm: BEDROOM_FURNITURE.daybed.backHeightCm },
  { id: 'pcDesk', label: 'Scrivania PC', room: 'Camera', heightCm: 120 },
  { id: 'bookcase', label: 'Libreria manga L', room: 'Camera', heightCm: BEDROOM_FURNITURE.mangaBookcase.northArm.h },
  { id: 'washer', label: 'Lavatrice 90°', room: 'Bagno', heightCm: BATHROOM_FURNITURE.washingMachine.h },
  { id: 'sink', label: 'Lavabo bagno', room: 'Bagno', heightCm: BATHROOM_FURNITURE.sink.h },
  { id: 'wc', label: 'WC', room: 'Bagno', heightCm: BATHROOM_FURNITURE.wc.h },
  { id: 'bidet', label: 'Bidet', room: 'Bagno', heightCm: BATHROOM_FURNITURE.bidet.h },
  { id: 'fridge', label: 'Frigorifero', room: 'Cucina', heightCm: KITCHEN_FURNITURE.fridge.h },
  { id: 'table', label: 'Tavolo cucina', room: 'Cucina', heightCm: KITCHEN_FURNITURE.table.h },
];

export const ZERO_TRANSFORM: FurnitureTransform = { dxCm: 0, dzCm: 0, rotDeg: 0 };

export function getBaseFurnitureRect(
  id: EditableFurnitureId,
  wardrobeWidthCm: number,
  wardrobeDepthCm: number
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
    case 'pcDesk':
      return {
        x: BEDROOM_FURNITURE.pcNiche.x,
        z: BEDROOM_FURNITURE.pcNiche.z,
        w: BEDROOM_FURNITURE.pcNiche.w,
        d: BEDROOM_FURNITURE.pcNiche.d,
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
  overrides: FurnitureOverrides
): Rect2D {
  return getTransformedRect(
    getBaseFurnitureRect(id, wardrobeWidthCm, wardrobeDepthCm),
    overrides[id]
  );
}

// ---------------------------------------------------------------------------
// Preset camera orbitale e preset modalità "Cammina" (altezza occhi 165 cm)
// ---------------------------------------------------------------------------

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'full',
    label: 'Vista completa',
    positionCm: [410, 760, 960],
    targetCm: [405, 25, 135],
    fov: 38,
  },
  {
    id: 'cucina',
    label: 'Cucina',
    positionCm: [-170, 350, 520],
    targetCm: [130, 65, 175],
    fov: 40,
  },
  {
    id: 'bagno',
    label: 'Bagno',
    positionCm: [364, 430, 430],
    targetCm: [364, 55, 136],
    fov: 38,
  },
  {
    id: 'camera',
    label: 'Camera',
    positionCm: [640, 560, 640],
    targetCm: [645, 65, 130],
    fov: 40,
  },
  {
    id: 'disimpegno',
    label: 'Disimpegno',
    positionCm: [364, 340, 610],
    targetCm: [364, 40, 320],
    fov: 38,
  },
];

export const WALK_CONFIG = {
  eyeHeightCm: 165,
  fov: 70,
  radiusCm: 20,
  speedCmPerSec: 165,
} as const;

export const WALK_PRESETS: WalkPreset[] = [
  { id: 'ingresso', label: 'Ingresso', positionCm: [335, 340], yawRad: 0 },
  { id: 'cucina', label: 'Cucina', positionCm: [142, 248], yawRad: 0.22 },
  { id: 'bagno', label: 'Bagno', positionCm: [350, 212], yawRad: 0 },
  { id: 'camera', label: 'Camera', positionCm: [584, 210], yawRad: -0.15 },
];

// ---------------------------------------------------------------------------
// Motore di verifica ingombri e collisioni in tempo reale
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

/** Rettangolo della sporgenza reale in stanza del termosifone incassato del bagno */
export function getBathRadiatorProtrusionRect(): Rect2D {
  const r = BATHROOM_FURNITURE.radiator;
  return { x: r.x, z: 0, w: r.w, d: r.protrusionCm };
}

/** Rettangolo della sporgenza reale in stanza del termosifone incassato della camera */
export function getCamRadiatorProtrusionRect(): Rect2D {
  const r = BEDROOM_FURNITURE.radiator;
  return { x: r.x, z: -123, w: r.w, d: r.protrusionCm };
}

/** Area 45 cm di apertura oblò davanti alla lavatrice (ruota insieme alla lavatrice) */
export function getWasherDoorClearanceRect(washerRect: Rect2D, rotDeg = 0): Rect2D {
  const d = BATHROOM_FURNITURE.washingMachine.doorSwingClearanceCm;
  const rad = ((rotDeg % 360) * Math.PI) / 180;
  // Base facing is East (+X): (+cos(rad), -sin(rad))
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

export function getWalkFurnitureObstacles(
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  overrides: FurnitureOverrides
): Rect2D[] {
  const linearRun: Rect2D = {
    x: KITCHEN_FURNITURE.linearRun.x,
    z: KITCHEN_FURNITURE.linearRun.zStart,
    w: KITCHEN_FURNITURE.linearRun.depthCm,
    d: 280,
  };
  const shower: Rect2D = {
    x: BATHROOM_FURNITURE.shower.x,
    z: BATHROOM_FURNITURE.shower.z,
    w: BATHROOM_FURNITURE.shower.w,
    d: BATHROOM_FURNITURE.shower.d,
  };
  const editableIds: EditableFurnitureId[] = [
    'wardrobe',
    'bed',
    'daybed',
    'pcDesk',
    'bookcase',
    'washer',
    'sink',
    'wc',
    'bidet',
    'fridge',
    'table',
  ];
  return [
    linearRun,
    shower,
    ...editableIds.map((id) =>
      getTransformedItemRect(id, wardrobeWidthCm, wardrobeDepthCm, overrides)
    ),
  ];
}

export function analyzeApartmentLayout(
  wardrobeWidthCm: number,
  wardrobeDepthCm: number,
  overrides: FurnitureOverrides = {}
): ApartmentAnalysis {
  const rects: Record<EditableFurnitureId, Rect2D> = {
    wardrobe: getTransformedItemRect('wardrobe', wardrobeWidthCm, wardrobeDepthCm, overrides),
    bed: getTransformedItemRect('bed', wardrobeWidthCm, wardrobeDepthCm, overrides),
    daybed: getTransformedItemRect('daybed', wardrobeWidthCm, wardrobeDepthCm, overrides),
    pcDesk: getTransformedItemRect('pcDesk', wardrobeWidthCm, wardrobeDepthCm, overrides),
    bookcase: getTransformedItemRect('bookcase', wardrobeWidthCm, wardrobeDepthCm, overrides),
    washer: getTransformedItemRect('washer', wardrobeWidthCm, wardrobeDepthCm, overrides),
    sink: getTransformedItemRect('sink', wardrobeWidthCm, wardrobeDepthCm, overrides),
    wc: getTransformedItemRect('wc', wardrobeWidthCm, wardrobeDepthCm, overrides),
    bidet: getTransformedItemRect('bidet', wardrobeWidthCm, wardrobeDepthCm, overrides),
    fridge: getTransformedItemRect('fridge', wardrobeWidthCm, wardrobeDepthCm, overrides),
    table: getTransformedItemRect('table', wardrobeWidthCm, wardrobeDepthCm, overrides),
  };

  const itemSeverities: Record<EditableFurnitureId, CheckSeverity> = {
    wardrobe: 'ok',
    bed: 'ok',
    daybed: 'ok',
    pcDesk: 'ok',
    bookcase: 'ok',
    washer: 'ok',
    sink: 'ok',
    wc: 'ok',
    bidet: 'ok',
    fridge: 'ok',
    table: 'ok',
  };

  const bumpSeverity = (id: EditableFurnitureId, sev: CheckSeverity) => {
    itemSeverities[id] = worstSeverity([itemSeverities[id], sev]);
  };

  const showerRect: Rect2D = {
    x: BATHROOM_FURNITURE.shower.x,
    z: BATHROOM_FURNITURE.shower.z,
    w: BATHROOM_FURNITURE.shower.w,
    d: BATHROOM_FURNITURE.shower.d,
  };
  const bathRadRect = getBathRadiatorProtrusionRect();
  const camRadRect = getCamRadiatorProtrusionRect();

  // 1. Armadio vs Arco Porta Camera (80 cm, incernierata a x=458, z=363 -> raggiunge x=538)
  const doorSwingEndX = 458 + OPENINGS.cameraPorta.width; // 538 cm
  const wardrobeToDoorSwingCm = Math.round(rects.wardrobe.x - doorSwingEndX);
  const doorSwingSeverity: CheckSeverity =
    rects.wardrobe.z + rects.wardrobe.d > 283 && rects.wardrobe.z < 372
      ? wardrobeToDoorSwingCm < -10
        ? 'collision'
        : wardrobeToDoorSwingCm < 5
          ? 'warning'
          : 'ok'
      : 'ok';
  bumpSeverity('wardrobe', doorSwingSeverity);

  // 2. Armadio vs Muro portante 37 × 25 cm
  const pillarDist = rectDistanceCm(rects.wardrobe, LOAD_BEARING_PILLAR);
  const wardrobeToPillarCm = Math.round(pillarDist.gap);
  const pillarSeverity: CheckSeverity = pillarDist.overlap
    ? 'collision'
    : wardrobeToPillarCm < 15
      ? 'warning'
      : 'ok';
  bumpSeverity('wardrobe', pillarSeverity);

  // 3. Armadio vs Letto matrimoniale
  const bedDist = rectDistanceCm(rects.wardrobe, rects.bed);
  const wardrobeToBedCm = Math.round(bedDist.gap);
  const bedSeverity: CheckSeverity = bedDist.overlap
    ? 'collision'
    : wardrobeToBedCm < 60
      ? 'warning'
      : 'ok';
  bumpSeverity('wardrobe', bedSeverity);
  if (bedDist.overlap) bumpSeverity('bed', 'collision');

  // 4. Armadio vs Lettino / divano (190 × 85 cm)
  const daybedDist = rectDistanceCm(rects.wardrobe, rects.daybed);
  const wardrobeToDaybedCm = Math.round(daybedDist.gap);
  const daybedSeverity: CheckSeverity = daybedDist.overlap
    ? 'collision'
    : wardrobeToDaybedCm < 45
      ? 'warning'
      : 'ok';
  bumpSeverity('wardrobe', daybedSeverity);
  if (daybedDist.overlap) bumpSeverity('daybed', 'collision');

  // 5. Bagno: WC & Bidet spostati verso finestra vs Doccia 120×80 e Termosifone incassato
  const wcToRadiatorDist = rectDistanceCm(rects.wc, bathRadRect);
  const wcToRadiatorCm = Math.round(wcToRadiatorDist.gap);
  const wcToBidetDist = rectDistanceCm(rects.wc, rects.bidet);
  const wcToBidetCm = Math.round(wcToBidetDist.gap);
  const bidetToShowerDist = rectDistanceCm(rects.bidet, showerRect);
  const bidetToShowerCm = Math.round(bidetToShowerDist.gap);
  const wcToShowerDist = rectDistanceCm(rects.wc, showerRect);
  const bidetToRadiatorDist = rectDistanceCm(rects.bidet, bathRadRect);
  // Esclude il termosifone incassato dai falsi allarmi di vicinanza: allerta SOLO su contatto reale (< 0)
  const radiatorContact =
    wcToRadiatorDist.overlap ||
    bidetToRadiatorDist.overlap ||
    rectDistanceCm(rects.washer, bathRadRect).overlap;

  const sanitariSeverity: CheckSeverity =
    bidetToShowerDist.overlap ||
    wcToShowerDist.overlap ||
    wcToBidetDist.overlap ||
    radiatorContact
      ? 'collision'
      : bidetToShowerCm < 20
        ? 'warning'
        : 'ok';
  if (bidetToShowerDist.overlap || wcToBidetDist.overlap || bidetToRadiatorDist.overlap) {
    bumpSeverity('bidet', 'collision');
  }
  if (wcToShowerDist.overlap || wcToBidetDist.overlap || wcToRadiatorDist.overlap) {
    bumpSeverity('wc', 'collision');
  }

  // 6. Lavatrice ruotata 90° (NW, oblò verso Est +X) vs WC, bidet, doccia e porta 70 cm
  const washerRot = overrides.washer?.rotDeg ?? 0;
  const washerDoorZone = getWasherDoorClearanceRect(rects.washer, washerRot);
  const washerFrontClearCm = Math.round(
    ROOMS.bagno.rect.x + ROOMS.bagno.rect.w - (rects.washer.x + rects.washer.w)
  );
  const washerToWcXCm = Math.round(rects.wc.x - (rects.washer.x + rects.washer.w));
  const washerBlockedByFixture =
    rectDistanceCm(washerDoorZone, showerRect).overlap ||
    rectDistanceCm(washerDoorZone, rects.sink).overlap ||
    rectDistanceCm(washerDoorZone, rects.wc).overlap ||
    rectDistanceCm(washerDoorZone, rects.bidet).overlap;
  const washerSeverity: CheckSeverity =
    washerBlockedByFixture || rectDistanceCm(rects.washer, bathRadRect).overlap
      ? 'collision'
      : washerFrontClearCm < 45
        ? 'warning'
        : 'ok';
  bumpSeverity('washer', washerSeverity);

  // 7. Muri finestra, spalle e luci infissi (controllo reale contro WALL_COLLIDERS)
  const wallCollisions: string[] = [];
  let windowWallMinGapCm = 999;

  for (const meta of EDITABLE_FURNITURE_META) {
    const r = rects[meta.id];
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
  if (windowWallMinGapCm === 999) windowWallMinGapCm = 0;

  // Controllo ingombro luce portafinestra Cucina (frigo/tavolo davanti al varco 75 cm)
  const cucinaWindowZone: Rect2D = { x: 65, z: 0, w: 75, d: 35 };
  const kitchenWindowBlocked =
    rectDistanceCm(rects.fridge, cucinaWindowZone).overlap ||
    rectDistanceCm(rects.table, cucinaWindowZone).overlap;
  if (kitchenWindowBlocked) {
    wallCollisions.push('Arredo davanti alla portafinestra Cucina (75 cm)');
  }
  const windowWallSeverity: CheckSeverity =
    wallCollisions.length > 0 ? 'collision' : 'ok';

  // 8. Libreria manga ad L vs termosifone incassato Camera
  const bookcaseRadDist = rectDistanceCm(rects.bookcase, camRadRect);
  const bookcaseToRadiatorCm = Math.round(bookcaseRadDist.gap);
  const bookcaseSeverity: CheckSeverity = bookcaseRadDist.overlap
    ? 'collision'
    : bookcaseToRadiatorCm < 12
      ? 'warning'
      : 'ok';
  bumpSeverity('bookcase', bookcaseSeverity);

  // 9. Collisioni generiche tra arredi mobili spostati dall'utente (inclusa cucina lineare fissa)
  const linearKitchenRect: Rect2D = {
    x: KITCHEN_FURNITURE.linearRun.x,
    z: KITCHEN_FURNITURE.linearRun.zStart,
    w: KITCHEN_FURNITURE.linearRun.depthCm,
    d: 280,
  };
  const pairOverlaps: string[] = [];
  for (let i = 0; i < EDITABLE_FURNITURE_META.length; i++) {
    const aMeta = EDITABLE_FURNITURE_META[i];
    const aRect = rects[aMeta.id];
    if (rectDistanceCm(aRect, linearKitchenRect).overlap && rectDistanceCm(aRect, linearKitchenRect).gap < -1) {
      pairOverlaps.push(`${aMeta.label} ↔ Cucina lineare`);
      bumpSeverity(aMeta.id, 'collision');
    }
    for (let j = i + 1; j < EDITABLE_FURNITURE_META.length; j++) {
      const bMeta = EDITABLE_FURNITURE_META[j];
      const d = rectDistanceCm(aRect, rects[bMeta.id]);
      if (d.overlap && d.gap < -1) {
        pairOverlaps.push(`${aMeta.label} ↔ ${bMeta.label}`);
        bumpSeverity(aMeta.id, 'collision');
        bumpSeverity(bMeta.id, 'collision');
      }
    }
  }

  const checks: ClearanceCheck[] = [
    {
      id: 'window-walls-check',
      title: 'Muri finestra, spalle e luci infissi',
      severity: windowWallSeverity,
      gapCm: Math.max(0, windowWallMinGapCm),
      thresholdLabel: 'spalle esatte',
      detail:
        wallCollisions.length > 0
          ? `Contatto rilevato: ${wallCollisions.slice(0, 2).join('; ')}.`
          : `Spalle verificate — Cucina 40/75/130 cm, Bagno 46/75/47 cm (nicchia 7 cm), Camera 77/122/97 cm (nicchia 5 cm). Nessuna sporgenza su muri o luci.`,
    },
    {
      id: 'sanitari-doccia-check',
      title: 'WC / Bidet vs Doccia 120×80 e Termosifone',
      severity: sanitariSeverity,
      gapCm: bidetToShowerCm,
      thresholdLabel: 'respiro ≥ 20 cm',
      detail: radiatorContact
        ? `Contatto reale rilevato con il termosifone incassato (sporgenza 3.5 cm).`
        : `Bidet distanziato ${bidetToShowerCm} cm dalla doccia 120×80 (WC–bidet: ${wcToBidetCm} cm). Termosifone incassato (sporge 3.5 cm, ${wcToRadiatorCm} cm dal WC): escluso da falsi allarmi.`,
    },
    {
      id: 'washer-rotation',
      title: 'Lavatrice ruotata 90° (oblò Est)',
      severity: washerSeverity,
      gapCm: washerFrontClearCm,
      thresholdLabel: 'oblò ≥ 45 cm',
      detail: washerBlockedByFixture
        ? `L'area di apertura oblò (45 cm) entra in collisione con un sanitario o box doccia.`
        : `Oblò rivolto a Est con ${washerFrontClearCm} cm liberi fino alla parete Est (${washerToWcXCm} cm in X dal WC). Nessuna interferenza con porta 70 cm o doccia.`,
    },
    {
      id: 'wardrobe-door-swing',
      title: 'Armadio vs Arco Porta Camera (80)',
      severity: doorSwingSeverity,
      gapCm: wardrobeToDoorSwingCm,
      thresholdLabel: 'marg. ≥ 5 cm',
      detail:
        doorSwingSeverity === 'collision'
          ? `L'armadio da ${wardrobeWidthCm} cm invade sensibilmente l'arco della porta (${Math.abs(wardrobeToDoorSwingCm)} cm). Prova "Test 245 cm".`
          : doorSwingSeverity === 'warning'
            ? `L'armadio da ${wardrobeWidthCm} cm sfiora di ${Math.abs(wardrobeToDoorSwingCm)} cm l'arco a 90°: la porta apre fino a ~78°. Con 245 cm è libera (+22 cm).`
            : `Apertura piena a 90° libera con ${wardrobeToDoorSwingCm} cm di margine oltre l'arco porta da 80 cm.`,
    },
    {
      id: 'wardrobe-pillar',
      title: 'Armadio vs Muro portante 37×25',
      severity: pillarSeverity,
      gapCm: wardrobeToPillarCm,
      thresholdLabel: 'marg. ≥ 15 cm',
      detail:
        pillarSeverity === 'collision'
          ? `Collisione diretta con il muro portante da 37×25 cm (${Math.abs(wardrobeToPillarCm)} cm).`
          : `Distanza libera dal muro portante attaccato alla porta: ${wardrobeToPillarCm} cm.`,
    },
    {
      id: 'wardrobe-bed',
      title: 'Armadio vs Letto matrimoniale',
      severity: bedSeverity,
      gapCm: wardrobeToBedCm,
      thresholdLabel: 'cons. ≥ 60 cm',
      detail:
        bedSeverity === 'collision'
          ? `Collisione con il letto matrimoniale (${Math.abs(wardrobeToBedCm)} cm).`
          : bedSeverity === 'warning'
            ? `Passaggio di ${wardrobeToBedCm} cm davanti alle ante scorrevoli a specchio (${wardrobeDepthCm} cm prof.).`
            : `Passaggio comodo (${wardrobeToBedCm} cm) davanti alle ante scorrevoli a specchio.`,
    },
    {
      id: 'wardrobe-daybed',
      title: 'Armadio vs Lettino/divano (190×85)',
      severity: daybedSeverity,
      gapCm: wardrobeToDaybedCm,
      thresholdLabel: 'cons. ≥ 45 cm',
      detail: daybedDist.overlap
        ? `Collisione con il lettino/divano (${Math.abs(wardrobeToDaybedCm)} cm).`
        : `Spazio libero tra armadio e lettino/divano: ${wardrobeToDaybedCm} cm.`,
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

  // Disimpegno sempre verificato
  const hallRect = ROOMS.disimpegno.rect;
  const hallBlocked = EDITABLE_FURNITURE_META.some((m) => rectDistanceCm(rects[m.id], hallRect).overlap);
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
      bookcaseToRadiatorCm,
      windowWallMinGapCm,
    },
  };
}
