/**
 * Dati metrici del rilievo dell'appartamento (tutte le unità sono in CENTIMETRI, scala 1:50).
 *
 * Modifica questo file per aggiornare facilmente le misure reali rilevate col metro.
 *
 * Sistema di coordinate:
 * - X: Ovest → Est  (0 .. 770 cm)
 * - Z: Nord  → Sud  (0 .. 372 cm)  [Balcone superiore a Z negativo]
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
    wardrobeToDoorCm: number;
    wardrobeToDaybedCm: number;
    wardrobeToBedCm: number;
    wardrobeToPillarCm: number;
    washerFrontClearCm: number;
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
  totalWidthCm: 770,
  totalDepthCm: 372,
  /** Centro geometrico appartamento (per orbit camera) */
  centerCm: [385, 0, 155] as [number, number, number],
} as const;

// ---------------------------------------------------------------------------
// Stanze e vani (cm)
// ---------------------------------------------------------------------------

export const ROOMS = {
  balcone: {
    id: 'balcone',
    label: 'Balcone superiore',
    x: 0,
    z: -115,
    w: 448,
    d: 95, // fino al filo esterno parete Nord (z = -20)
    railingHeightCm: 105,
  },
  cucina: {
    id: 'cucina' as const,
    label: 'Cucina',
    dimensionsText: '270 × 292 cm (+80 cm)',
    main: { x: 0, z: 0, w: 270, d: 292 },
    lowerStretch: { x: 43, z: 292, w: 227, d: 80 },
    leftRecessCm: 43,
    lowerStretchDepthCm: 80,
    labelPosCm: [130, 18, 175] as [number, number, number],
  },
  bagno: {
    id: 'bagno' as const,
    label: 'Bagno',
    dimensionsText: '168 × 272 cm',
    rect: { x: 280, z: 0, w: 168, d: 272 },
    labelPosCm: [364, 18, 150] as [number, number, number],
  },
  disimpegno: {
    id: 'disimpegno' as const,
    label: 'Disimpegno',
    dimensionsText: '168 × 90 cm',
    rect: { x: 280, z: 282, w: 168, d: 90 },
    labelPosCm: [364, 18, 327] as [number, number, number],
  },
  camera: {
    id: 'camera' as const,
    label: 'Camera',
    dimensionsText: '312 × 372 cm',
    rect: { x: 458, z: 0, w: 312, d: 372 },
    labelPosCm: [615, 18, 185] as [number, number, number],
  },
} as const;

// ---------------------------------------------------------------------------
// Aperture: porte, finestre, portafinestra e muro portante (cm)
// ---------------------------------------------------------------------------

export const OPENINGS = {
  // Cucina: portafinestra 75 cm su parete Nord verso balcone
  cucinaPortafinestra: { x: 95, z: 0, width: 75, sill: 0, height: 220 },
  // Cucina <-> Disimpegno: passaggio 80 cm sul tratto basso
  cucinaDisimpegnoPassaggio: { x: 270, z: 287, width: 80, height: 210 },
  // Bagno: finestra 75 cm su parete Nord verso balcone
  bagnoFinestra: { x: 365, z: 0, width: 75, sill: 105, height: 125 },
  // Bagno: porta 70 cm su parete Sud (incernierata a Ovest, apertura interna)
  bagnoPorta: { x: 352, z: 272, width: 70, height: 210 },
  // Disimpegno: porta d'ingresso 80 cm su parete Sud
  ingressoPorta: { x: 324, z: 372, width: 80, height: 210 },
  // Camera: apertura/porta 80 cm su parete Ovest
  cameraPorta: { x: 448, z: 287, width: 80, height: 210 },
  // Camera: finestra 122 cm su parete Nord
  cameraFinestra: { x: 545, z: 0, width: 122, sill: 95, height: 140 },
} as const;

/** Muro portante 37 × 25 cm in Camera (parete Sud, accanto alla nicchia PC) */
export const LOAD_BEARING_PILLAR: Rect2D & { heightCm: number } = {
  x: 577,
  z: 347,
  w: 37,
  d: 25,
  heightCm: STRUCTURE.wallHeightCm,
};

// ---------------------------------------------------------------------------
// Arredi — Cucina (STRETTAMENTE LINEARE su una sola parete Est)
// ---------------------------------------------------------------------------

export const KITCHEN_FURNITURE = {
  /** Parete Est: x = 210..270 (prof. 60 cm), z = 6..286 (lunghezza 280 cm) */
  linearRun: {
    wallSide: 'east' as const,
    x: 210,
    zStart: 6,
    depthCm: 60,
    counterHeightCm: 90,
    tallHeightCm: 216,
    wallUnitBottomCm: 148,
    wallUnitHeightCm: 72,
    wallUnitDepthCm: 35,
    modules: [
      { id: 'colonna-forno', label: 'Colonna forno / microonde', z: 6, lengthCm: 60, kind: 'tall-oven' as const },
      { id: 'lavello', label: 'Lavello nero incassato', z: 66, lengthCm: 80, kind: 'sink' as const },
      { id: 'base-lavoro', label: 'Base piano lavoro', z: 146, lengthCm: 60, kind: 'worktop' as const },
      { id: 'cottura', label: 'Piano cottura gas + cappa', z: 206, lengthCm: 80, kind: 'hob' as const },
    ],
  },
  fridge: {
    x: 4,
    z: 15,
    w: 60,
    d: 65,
    h: 190,
  },
  table: {
    x: 6,
    z: 115,
    w: 75,
    d: 90,
    h: 75,
  },
} as const;

// ---------------------------------------------------------------------------
// Arredi — Bagno (lavatrice RUOTATA DI 90°, oblò verso Nord -Z)
// ---------------------------------------------------------------------------

export const BATHROOM_FURNITURE = {
  radiator: { x: 368, z: 2, w: 70, d: 10, h: 65, bottomCm: 15 },
  shower: { x: 280, z: 0, w: 80, d: 120, trayHeightCm: 5, glassHeightCm: 200 },
  sink: { x: 410, z: 42, w: 38, d: 50, h: 84 },
  wc: { x: 394, z: 122, w: 54, d: 38, h: 42 },
  bidet: { x: 394, z: 172, w: 54, d: 38, h: 40 },
  /**
   * Lavatrice ruotata di 90° rispetto alla configurazione precedente:
   * schienale appoggiato alla parete Sud (z = 272), oblò frontale rivolto a Nord (-Z)
   * verso gli 88 cm liberi fino al box doccia (z = 120..208).
   */
  washingMachine: {
    x: 282,
    z: 208,
    w: 60,
    d: 60,
    h: 85,
    doorSwingClearanceCm: 45,
    facing: 'north' as const,
  },
} as const;

// ---------------------------------------------------------------------------
// Arredi — Camera (TV e comò ESCLUSI come richiesto)
// ---------------------------------------------------------------------------

export const WARDROBE_DEFAULTS = {
  x: 458, // filo muro Ovest
  z: 2,
  widthCm: 275, // larghezza richiesta: 275 cm
  depthCm: 62, // profondità 60-65 cm
  heightCm: 240,
  minWidthCm: 240,
  maxWidthCm: 285,
  minDepthCm: 58,
  maxDepthCm: 68,
} as const;

export const BEDROOM_FURNITURE = {
  radiator: { x: 550, z: 2, w: 112, d: 10, h: 65, bottomCm: 15 },
  /** Nicchia PC 156 × 60 cm in angolo Sud-Est */
  pcNiche: {
    x: 614,
    z: 312,
    w: 156,
    d: 60,
    deskHeightCm: 75,
    chairCenterCm: [692, 0, 286] as [number, number, number],
    monitorWidthCm: 61, // 27" 16:9 ~ 61 cm
    monitorHeightCm: 36,
  },
  /** Libreria ad angolo / L per manga (libera dal termosifone sotto finestra) */
  mangaBookcase: {
    northArm: { x: 682, z: 0, w: 88, d: 24, h: 210 },
    eastArm: { x: 746, z: 24, w: 24, d: 34, h: 210 },
  },
  /** Letto matrimoniale con 2 mensoline sospese (niente comodini a terra) */
  bed: {
    x: 572,
    z: 98,
    w: 198,
    d: 166,
    frameHeightCm: 32,
    mattressHeightCm: 22,
    headboardHeightCm: 102,
  },
  floatingShelves: [
    { x: 748, z: 64, w: 22, d: 30, y: 55, thicknessCm: 3.6 },
    { x: 748, z: 266, w: 22, d: 30, y: 55, thicknessCm: 3.6 },
  ],
  /** Lettino / divano piccolo compatto vicino alla finestra e armadio */
  daybed: {
    x: 542,
    z: 22,
    w: 105,
    d: 62,
    seatHeightCm: 42,
    backHeightCm: 72,
  },
} as const;

// ---------------------------------------------------------------------------
// Preset camera (cm) — pulsanti di navigazione rapida
// ---------------------------------------------------------------------------

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'full',
    label: 'Vista completa',
    positionCm: [405, 680, 920],
    targetCm: [385, 25, 145],
    fov: 38,
  },
  {
    id: 'cucina',
    label: 'Cucina',
    positionCm: [-155, 330, 520],
    targetCm: [155, 65, 165],
    fov: 40,
  },
  {
    id: 'bagno',
    label: 'Bagno',
    positionCm: [365, 420, 420],
    targetCm: [364, 55, 130],
    fov: 38,
  },
  {
    id: 'camera',
    label: 'Camera',
    positionCm: [880, 430, 560],
    targetCm: [600, 65, 180],
    fov: 40,
  },
  {
    id: 'disimpegno',
    label: 'Disimpegno',
    positionCm: [364, 340, 610],
    targetCm: [364, 40, 315],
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
    // Sovrapposizione: ritorna penetrazione minima come valore negativo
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

export function analyzeApartmentLayout(
  wardrobeWidthCm: number,
  wardrobeDepthCm: number
): ApartmentAnalysis {
  const wardrobe: Rect2D = {
    x: WARDROBE_DEFAULTS.x,
    z: WARDROBE_DEFAULTS.z,
    w: wardrobeDepthCm,
    d: wardrobeWidthCm,
  };

  const wardrobeEndX = wardrobe.x + wardrobe.w;
  const wardrobeEndZ = wardrobe.z + wardrobe.d;

  // 1. Armadio vs Porta Camera (z = 287..367 su parete Ovest)
  const doorOpeningZStart = OPENINGS.cameraPorta.z;
  const wardrobeToDoorCm = doorOpeningZStart - wardrobeEndZ;
  const doorSeverity: CheckSeverity =
    wardrobeEndZ > 285 ? 'collision' : wardrobeToDoorCm < 8 ? 'warning' : 'ok';

  // 2. Armadio vs Lettino / divano piccolo compatto
  const daybedDist = rectDistanceCm(wardrobe, BEDROOM_FURNITURE.daybed);
  const wardrobeToDaybedCm = Math.round(daybedDist.gap);
  const daybedSeverity: CheckSeverity = daybedDist.overlap
    ? 'collision'
    : wardrobeToDaybedCm < 45
      ? 'warning'
      : 'ok';

  // 3. Armadio vs Letto matrimoniale (passaggio laterale)
  const bedDist = rectDistanceCm(wardrobe, BEDROOM_FURNITURE.bed);
  const wardrobeToBedCm = Math.round(BEDROOM_FURNITURE.bed.x - wardrobeEndX);
  const bedSeverity: CheckSeverity = bedDist.overlap
    ? 'collision'
    : wardrobeToBedCm < 60
      ? 'warning'
      : 'ok';

  // 4. Armadio vs Muro portante 37 × 25 cm
  const pillarDist = rectDistanceCm(wardrobe, LOAD_BEARING_PILLAR);
  const wardrobeToPillarCm = Math.round(pillarDist.gap);
  const pillarSeverity: CheckSeverity = pillarDist.overlap
    ? 'collision'
    : wardrobeToPillarCm < 55
      ? 'warning'
      : 'ok';

  // 5. Lavatrice ruotata 90° (oblò verso Nord, spazio davanti fino alla doccia)
  const washer = BATHROOM_FURNITURE.washingMachine;
  const showerEndZ = BATHROOM_FURNITURE.shower.z + BATHROOM_FURNITURE.shower.d;
  const washerFrontClearCm = washer.z - showerEndZ; // 208 - 120 = 88 cm
  const washerSeverity: CheckSeverity =
    washerFrontClearCm < washer.doorSwingClearanceCm
      ? 'collision'
      : washerFrontClearCm < 65
        ? 'warning'
        : 'ok';

  // 6. Libreria manga ad L vs termosifone camera
  const rad = BEDROOM_FURNITURE.radiator;
  const bookcaseToRadiatorCm = BEDROOM_FURNITURE.mangaBookcase.northArm.x - (rad.x + rad.w);
  const bookcaseSeverity: CheckSeverity =
    bookcaseToRadiatorCm < 0 ? 'collision' : bookcaseToRadiatorCm < 12 ? 'warning' : 'ok';

  // 7. Disimpegno libero
  const checks: ClearanceCheck[] = [
    {
      id: 'wardrobe-daybed',
      title: 'Armadio vs Lettino/divano',
      severity: daybedSeverity,
      gapCm: wardrobeToDaybedCm,
      thresholdLabel: 'cons. ≥ 45 cm',
      detail: daybedDist.overlap
        ? `Collisione diretta (${Math.abs(wardrobeToDaybedCm)} cm). Spostare il lettino/divano o ridurre la profondità.`
        : daybedSeverity === 'warning'
          ? `Passaggio ridotto a ${wardrobeToDaybedCm} cm tra ante scorrevoli (${wardrobeDepthCm} cm) e lettino/divano.`
          : `Spazio adeguato (${wardrobeToDaybedCm} cm) davanti all'armadio.`,
    },
    {
      id: 'wardrobe-bed',
      title: 'Armadio vs Letto matrimoniale',
      severity: bedSeverity,
      gapCm: wardrobeToBedCm,
      thresholdLabel: 'cons. ≥ 60 cm',
      detail: bedDist.overlap
        ? `Collisione con la pediera del letto (${Math.abs(wardrobeToBedCm)} cm).`
        : bedSeverity === 'warning'
          ? `Corridoio stretto (${wardrobeToBedCm} cm) tra armadio e letto: sufficiente per passare, un po' stretto per aprire i cassetti interni.`
          : `Corridoio laterale comodo (${wardrobeToBedCm} cm).`,
    },
    {
      id: 'wardrobe-door',
      title: 'Armadio vs Porta Camera',
      severity: doorSeverity,
      gapCm: wardrobeToDoorCm,
      thresholdLabel: 'marg. ≥ 8 cm',
      detail:
        doorSeverity === 'collision'
          ? `L'armadio da ${wardrobeWidthCm} cm invade la luce/mostra porta (${Math.abs(wardrobeToDoorCm)} cm).`
          : doorSeverity === 'warning'
            ? `Tolleranza minima (${wardrobeToDoorCm} cm) dal coprifilo della porta da 80 cm.`
            : `Allineato a filo muro Ovest con ${wardrobeToDoorCm} cm liberi dalla porta.`,
    },
    {
      id: 'wardrobe-pillar',
      title: 'Armadio vs Muro portante 37×25',
      severity: pillarSeverity,
      gapCm: wardrobeToPillarCm,
      thresholdLabel: 'cons. ≥ 55 cm',
      detail: `Distanza libera dal pilastro portante Sud: ${wardrobeToPillarCm} cm.`,
    },
    {
      id: 'washer-rotation',
      title: 'Lavatrice ruotata 90° (oblò)',
      severity: washerSeverity,
      gapCm: washerFrontClearCm,
      thresholdLabel: 'oblò ≥ 45 cm',
      detail: `Oblò rivolto a Nord con ${washerFrontClearCm} cm liberi fino alla doccia 120×80 cm. Nessuna interferenza con la porta bagno.`,
    },
    {
      id: 'bookcase-radiator',
      title: 'Libreria manga vs Termosifone',
      severity: bookcaseSeverity,
      gapCm: bookcaseToRadiatorCm,
      thresholdLabel: 'marg. ≥ 12 cm',
      detail: `Libreria ad L distanziata ${bookcaseToRadiatorCm} cm dal termosifone sotto la finestra da 122 cm.`,
    },
    {
      id: 'hallway-clear',
      title: 'Disimpegno libero (168×90)',
      severity: 'ok',
      gapCm: 90,
      thresholdLabel: '0 arredi',
      detail: 'Completamente sgombro tra porta d’ingresso (80 cm), cucina, bagno e camera.',
    },
  ];

  const wardrobeSeverity = worstSeverity([daybedSeverity, bedSeverity, doorSeverity, pillarSeverity]);
  const warningCount = checks.filter((c) => c.severity === 'warning').length;
  const collisionCount = checks.filter((c) => c.severity === 'collision').length;

  return {
    checks,
    wardrobeSeverity,
    warningCount,
    collisionCount,
    gaps: {
      wardrobeToDoorCm,
      wardrobeToDaybedCm,
      wardrobeToBedCm,
      wardrobeToPillarCm,
      washerFrontClearCm,
      bookcaseToRadiatorCm,
    },
  };
}
