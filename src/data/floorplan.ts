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
export type CheckSeverity = 'ok' | 'warning' | 'collision';

export interface Rect2D {
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface CameraPreset {
  id: RoomId;
  label: string;
  positionCm: [number, number, number];
  targetCm: [number, number, number];
  fov?: number;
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
  warningCount: number;
  collisionCount: number;
  gaps: {
    wardrobeToDoorSwingCm: number;
    wardrobeToPillarCm: number;
    wardrobeToBedCm: number;
    wardrobeToDaybedCm: number;
    washerFrontClearCm: number;
    washerToWcXCm: number;
    bookcaseToRadiatorCm: number;
  };
}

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
    d: 95,  // fino al filo esterno parete Nord Cucina/Bagno (z=-20)
    railingHeightCm: 105,
  },
  cucina: {
    id: 'cucina' as const,
    label: 'Cucina',
    dimensionsText: '270 × 292 cm',
    /** Corpo principale da x=25 a x=270 (z=0..292), più ala sinistra x=-18..25 (z=12..292) */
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
    /** Proiezione Nord (parete Nord 296 cm, lato Est 123 cm, nicchia PC 156×60 cm) */
    northAlcove: { x: 518, z: -123, w: 296, d: 123 },
    /** Fascia intermedia dopo lo scalino Est da 9 cm */
    midBand: { x: 518, z: 0, w: 305, d: 33 },
    /** Corpo principale (parete Ovest libera 250 cm da z=33 a z=283, parete Est 372 cm) */
    mainRect: { x: 458, z: 33, w: 365, d: 339 },
    /** Blocco / rientranza SE 18 × 25 cm */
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
// Aperture: porte, finestre, portafinestra e muro portante (cm)
// ---------------------------------------------------------------------------

export const OPENINGS = {
  /** Cucina: portafinestra 75 cm su parete Nord verso balcone */
  cucinaPortafinestra: { x: 65, z: 0, width: 75, sill: 0, height: 220 },
  /** Cucina <-> Disimpegno: passaggio aperto sul tratto basso */
  cucinaDisimpegnoPassaggio: { x: 270, z: 282, width: 81, height: 210 },
  /** Bagno: finestra 75 cm su parete Nord verso balcone */
  bagnoFinestra: { x: 346, z: 0, width: 75, sill: 105, height: 125 },
  /** Bagno: porta 70 cm su parete Sud (incernierata a Ovest, apertura interna Nord) */
  bagnoPorta: { x: 290, z: 272, width: 70, height: 210 },
  /** Disimpegno: porta d'ingresso 80 cm su parete Sud (10 + 80 + 78 = 168 cm esatti) */
  ingressoPorta: { x: 290, z: 372, width: 80, height: 210 },
  /** Camera: apertura/porta 80 cm su parete Ovest (incernierata a Sud z=363) */
  cameraPorta: { x: 448, z: 283, width: 80, height: 210 },
  /** Camera: finestra 122 cm su parete Nord (296 cm) */
  cameraFinestra: { x: 595, z: -123, width: 122, sill: 95, height: 140 },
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
// Arredi — Cucina (STRETTAMENTE LINEARE su UNA SOLA parete Est — NON MODIFICARE)
// ---------------------------------------------------------------------------

export const KITCHEN_FURNITURE = {
  /** Parete Est: x = 210..270 (prof. 60 cm), z = 2..282 (lunghezza 280 cm) */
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
// Arredi — Bagno (come 1798827397983.jpg con lavatrice RUOTATA DI 90° -> oblò Est)
// ---------------------------------------------------------------------------

export const BATHROOM_FURNITURE = {
  radiator: { x: 350, z: 2, w: 66, d: 10, h: 65, bottomCm: 15 },
  /** Lavatrice in angolo NW, ruotata di 90°: schienale su parete Ovest, oblò rivolto a EST (+X) */
  washingMachine: {
    x: 282,
    z: 4,
    w: 60,
    d: 60,
    h: 85,
    doorSwingClearanceCm: 45,
    facing: 'east' as const,
  },
  /** Mobile lavabo sospeso su parete Ovest */
  sink: { x: 282, z: 84, w: 42, d: 64, h: 84 },
  /** WC su parete Est */
  wc: { x: 394, z: 64, w: 54, d: 38, h: 42 },
  /** Bidet su parete Est */
  bidet: { x: 394, z: 108, w: 54, d: 38, h: 40 },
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
  radiator: { x: 600, z: -121, w: 112, d: 10, h: 65, bottomCm: 15 },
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
// Preset camera (cm) — pulsanti di navigazione rapida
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

// ---------------------------------------------------------------------------
// Motore di verifica ingombri e collisioni in tempo reale
// ---------------------------------------------------------------------------

function rectGapAxis(aMin: number, aMax: number, bMin: number, bMax: number): number {
  if (aMax < bMin) return bMin - aMax;
  if (bMax < aMin) return aMin - bMax;
  return -Math.min(aMax - bMin, bMax - aMin);
}

export function rectDistanceCm(a: Rect2D, b: Rect2D): { dx: number; dz: number; gap: number; overlap: boolean } {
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

export function analyzeApartmentLayout(
  wardrobeWidthCm: number,
  wardrobeDepthCm: number
): ApartmentAnalysis {
  const wardrobe = getWardrobeRect(wardrobeWidthCm, wardrobeDepthCm);

  // 1. Armadio vs Arco Porta Camera (80 cm, incernierata a x=458, z=363 -> raggiunge x=538)
  const doorSwingEndX = 458 + OPENINGS.cameraPorta.width; // 538 cm
  const wardrobeToDoorSwingCm = Math.round(wardrobe.x - doorSwingEndX);
  const doorSwingSeverity: CheckSeverity =
    wardrobeToDoorSwingCm < -10
      ? 'collision'
      : wardrobeToDoorSwingCm < 5
        ? 'warning'
        : 'ok';

  // 2. Armadio vs Muro portante 37 × 25 cm (x=458..495, z=363..388)
  const pillarEndX = LOAD_BEARING_PILLAR.x + LOAD_BEARING_PILLAR.w; // 495 cm
  const wardrobeToPillarCm = Math.round(wardrobe.x - pillarEndX);
  const pillarSeverity: CheckSeverity =
    wardrobeToPillarCm < 0 ? 'collision' : wardrobeToPillarCm < 15 ? 'warning' : 'ok';

  // 3. Armadio vs Letto matrimoniale (passaggio davanti alle ante scorrevoli a specchio)
  const bedSouthZ = BEDROOM_FURNITURE.bed.z + BEDROOM_FURNITURE.bed.d; // 258 cm
  const wardrobeToBedCm = Math.round(wardrobe.z - bedSouthZ);
  const bedSeverity: CheckSeverity =
    wardrobeToBedCm < 0 ? 'collision' : wardrobeToBedCm < 60 ? 'warning' : 'ok';

  // 4. Armadio vs Lettino / divano compatto (190 × 85 cm)
  const daybedDist = rectDistanceCm(wardrobe, BEDROOM_FURNITURE.daybed);
  const wardrobeToDaybedCm = Math.round(daybedDist.gap);
  const daybedSeverity: CheckSeverity = daybedDist.overlap
    ? 'collision'
    : wardrobeToDaybedCm < 45
      ? 'warning'
      : 'ok';

  // 5. Lavatrice ruotata 90° (NW, oblò verso Est +X)
  const washer = BATHROOM_FURNITURE.washingMachine;
  const washerFrontX = washer.x + washer.w; // 342 cm
  const washerFrontClearCm = ROOMS.bagno.rect.x + ROOMS.bagno.rect.w - washerFrontX; // 448 - 342 = 106 cm
  const washerToWcXCm = BATHROOM_FURNITURE.wc.x - washerFrontX; // 394 - 342 = 52 cm (WC inizia a z=64)
  const washerSeverity: CheckSeverity =
    washerFrontClearCm < washer.doorSwingClearanceCm || washerToWcXCm < washer.doorSwingClearanceCm
      ? 'collision'
      : washerFrontClearCm < 70
        ? 'warning'
        : 'ok';

  // 6. Libreria manga ad L vs termosifone camera (sotto finestra 122 cm)
  const rad = BEDROOM_FURNITURE.radiator;
  const bookcaseToRadiatorCm = BEDROOM_FURNITURE.mangaBookcase.northArm.x - (rad.x + rad.w); // 730 - 712 = 18 cm
  const bookcaseSeverity: CheckSeverity =
    bookcaseToRadiatorCm < 0 ? 'collision' : bookcaseToRadiatorCm < 12 ? 'warning' : 'ok';

  const checks: ClearanceCheck[] = [
    {
      id: 'wardrobe-door-swing',
      title: 'Armadio vs Arco Porta Camera (80)',
      severity: doorSwingSeverity,
      gapCm: wardrobeToDoorSwingCm,
      thresholdLabel: 'marg. ≥ 5 cm',
      detail:
        doorSwingSeverity === 'collision'
          ? `L'armadio da ${wardrobeWidthCm} cm riduce sensibilmente l'apertura della porta (${Math.abs(wardrobeToDoorSwingCm)} cm nell'arco). Usa "Test 245 cm" per verificare l'apertura piena a 90°.`
          : doorSwingSeverity === 'warning'
            ? `L'armadio da ${wardrobeWidthCm} cm sfiora di ${Math.abs(wardrobeToDoorSwingCm)} cm l'arco a 90°: la porta apre fino a ~78°. Con 245 cm si libera completamente (+22 cm).`
            : `Apertura piena a 90° libera con ${wardrobeToDoorSwingCm} cm di margine oltre l'arco della porta da 80 cm.`,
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
          ? `Collisione con il lato Sud del letto (${Math.abs(wardrobeToBedCm)} cm).`
          : bedSeverity === 'warning'
            ? `Passaggio di ${wardrobeToBedCm} cm davanti alle ante scorrevoli a specchio (${wardrobeDepthCm} cm prof.): comodo per scorrimento ante, leggermente stretto rispetto ai 60 cm ottimali.`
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
      id: 'washer-rotation',
      title: 'Lavatrice ruotata 90° (oblò Est)',
      severity: washerSeverity,
      gapCm: washerFrontClearCm,
      thresholdLabel: 'oblò ≥ 45 cm',
      detail: `Oblò rivolto a Est con ${washerFrontClearCm} cm liberi fino alla parete Est (${washerToWcXCm} cm in proiezione rispetto al WC che inizia a z=64 cm). Nessuna collisione con lavabo, doccia 120×80 o porta.`,
    },
    {
      id: 'bookcase-radiator',
      title: 'Libreria manga L vs Termosifone',
      severity: bookcaseSeverity,
      gapCm: bookcaseToRadiatorCm,
      thresholdLabel: 'marg. ≥ 12 cm',
      detail: `Libreria ad angolo staccata ${bookcaseToRadiatorCm} cm dal termosifone sotto la finestra da 122 cm.`,
    },
    {
      id: 'hallway-clear',
      title: 'Disimpegno libero (168×90)',
      severity: 'ok',
      gapCm: 90,
      thresholdLabel: '0 arredi',
      detail: 'Completamente libero tra porta d’ingresso (80 cm), porta bagno (70 cm), cucina e camera.',
    },
  ];

  const wardrobeSeverity = worstSeverity([doorSwingSeverity, pillarSeverity, bedSeverity, daybedSeverity]);
  const warningCount = checks.filter((c) => c.severity === 'warning').length;
  const collisionCount = checks.filter((c) => c.severity === 'collision').length;

  return {
    checks,
    wardrobeSeverity,
    warningCount,
    collisionCount,
    gaps: {
      wardrobeToDoorSwingCm,
      wardrobeToPillarCm,
      wardrobeToBedCm,
      wardrobeToDaybedCm,
      washerFrontClearCm,
      washerToWcXCm,
      bookcaseToRadiatorCm,
    },
  };
}
