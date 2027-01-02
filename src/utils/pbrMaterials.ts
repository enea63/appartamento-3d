import * as THREE from 'three';

/**
 * Libreria procedurale PBR condivisa (zero asset esterni, caching + disposal):
 * - Parquet/gres effetto legno CASTAGNO caldo e profondo (color + bump)
 * - Lastre pietra beige/tortora + fascia centrale a listelli/muretto sfalsati (106629.jpg)
 * - Gres balcone, intonaco opaco, tessuto bouclé/lino
 * - Tappeto materico essenziale per Camera
 * - Coste volumi MANGA raggruppati per 8 serie reali riconoscibili
 * - Texture glow morbido per LED caldo dietro la testiera letto
 */

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface TexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/** Parquet/gres effetto legno CASTAGNO caldo e profondo con venature e fughe */
export function createParquetTextures(baseHex = '#7d4d2d'): TexturePair {
  const cColor = document.createElement('canvas');
  cColor.width = 512;
  cColor.height = 512;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = 512;
  cBump.height = 512;
  const bCtx = cBump.getContext('2d')!;

  const rBase = parseInt(baseHex.slice(1, 3), 16);
  const gBase = parseInt(baseHex.slice(3, 5), 16);
  const bBase = parseInt(baseHex.slice(5, 7), 16);
  const rnd = seededRand(42);

  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const plankH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = Math.round((rnd() - 0.5) * 24);
    const r = Math.max(0, Math.min(255, rBase + shade));
    const g = Math.max(0, Math.min(255, gBase + Math.round(shade * 0.72)));
    const b = Math.max(0, Math.min(255, bBase + Math.round(shade * 0.52)));
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, i * plankH, 512, plankH);

    // Venature castagno profonde e riflessi ambrati
    for (let k = 0; k < 18; k++) {
      const gy = i * plankH + 2 + (k * (plankH - 4)) / 18;
      const alpha = 0.08 + rnd() * 0.14;
      ctx.strokeStyle =
        rnd() > 0.3
          ? `rgba(42, 22, 10, ${alpha})`
          : `rgba(176, 122, 74, ${alpha * 0.65})`;
      ctx.lineWidth = 0.8 + rnd() * 1.3;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        170,
        gy + (rnd() - 0.5) * 8,
        340,
        gy + (rnd() - 0.5) * 8,
        512,
        gy
      );
      ctx.stroke();

      bCtx.strokeStyle = `rgba(140, 140, 140, ${alpha + 0.08})`;
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      bCtx.lineTo(512, gy);
      bCtx.stroke();
    }

    // Fughe scure e giunto di testa sfalsato
    const jointX = Math.floor(((i * 193) % 410) + 38);
    ctx.fillStyle = 'rgba(34, 18, 8, 0.58)';
    ctx.fillRect(0, i * plankH, 512, 2);
    ctx.fillRect(jointX, i * plankH, 2, plankH);

    bCtx.fillStyle = '#323232';
    bCtx.fillRect(0, i * plankH, 512, 2.2);
    bCtx.fillRect(jointX, i * plankH, 2.2, plankH);
  }

  const map = new THREE.CanvasTexture(cColor);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.4, 2.4);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.4, 2.4);

  return { map, bumpMap };
}

export function createStoneTileTextures(
  baseColors: string[],
  groutHex: string,
  cols = 4,
  rows = 4,
  repeatX = 2,
  repeatY = 2,
  seed = 77
): TexturePair {
  const cColor = document.createElement('canvas');
  cColor.width = 512;
  cColor.height = 512;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = 512;
  cBump.height = 512;
  const bCtx = cBump.getContext('2d')!;

  const rnd = seededRand(seed);
  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#484848';
  bCtx.fillRect(0, 0, 512, 512);

  const cellW = 512 / cols;
  const cellH = 512 / rows;
  const grout = 3;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = c * cellW + grout / 2;
      const ty = r * cellH + grout / 2;
      const tw = cellW - grout;
      const th = cellH - grout;

      ctx.fillStyle = baseColors[Math.floor(rnd() * baseColors.length)];
      ctx.fillRect(tx, ty, tw, th);

      const bumpVal = 192 + Math.round((rnd() - 0.5) * 18);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(tx, ty, tw, th);

      for (let k = 0; k < 24; k++) {
        const vx = tx + rnd() * tw;
        const vy = ty + rnd() * th;
        const vw = 18 + rnd() * 58;
        const vh = 2 + rnd() * 9;
        const light = rnd() > 0.45;
        ctx.fillStyle = light
          ? `rgba(248, 243, 234, ${0.04 + rnd() * 0.06})`
          : `rgba(110, 96, 80, ${0.04 + rnd() * 0.06})`;
        const x0 = Math.max(tx, vx - vw / 2);
        ctx.fillRect(x0, vy, Math.min(vw, tx + tw - x0), Math.min(vh, ty + th - vy));

        bCtx.fillStyle = light ? 'rgba(225,225,225,0.09)' : 'rgba(130,130,130,0.09)';
        bCtx.fillRect(x0, vy, Math.min(vw, tx + tw - x0), Math.min(vh, ty + th - vy));
      }
    }
  }

  const map = new THREE.CanvasTexture(cColor);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  return { map, bumpMap };
}

/** Fascia centrale a listelli/muretto sfalsati nei toni sabbia, grigio-beige, tortora e avorio */
export function createBathroomListelliTextures(): TexturePair {
  const cColor = document.createElement('canvas');
  cColor.width = 512;
  cColor.height = 256;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = 512;
  cBump.height = 256;
  const bCtx = cBump.getContext('2d')!;

  const palette = ['#dfd5c5', '#b8ae9f', '#a39788', '#eee7da', '#cbbda9', '#c3b7a8'];
  const rnd = seededRand(106629);

  ctx.fillStyle = '#7e7468';
  ctx.fillRect(0, 0, 512, 256);
  bCtx.fillStyle = '#2a2a2a';
  bCtx.fillRect(0, 0, 512, 256);

  const courses = 6;
  const courseH = 256 / courses;
  for (let row = 0; row < courses; row++) {
    let x = row % 2 === 0 ? 0 : -46;
    const y = row * courseH;
    while (x < 512) {
      const w = 68 + Math.round(rnd() * 88);
      const col = palette[Math.floor(rnd() * palette.length)];
      const bumpLevel = 135 + Math.round(rnd() * 105);

      const drawX = Math.max(0, x + 2);
      const drawW = Math.min(512, x + w - 2) - drawX;
      if (drawW > 2) {
        ctx.fillStyle = col;
        ctx.fillRect(drawX, y + 2, drawW, courseH - 4);
        bCtx.fillStyle = `rgb(${bumpLevel},${bumpLevel},${bumpLevel})`;
        bCtx.fillRect(drawX, y + 2, drawW, courseH - 4);

        for (let s = 0; s < 5; s++) {
          const sy = y + 4 + rnd() * (courseH - 9);
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,250,242,0.13)' : 'rgba(72,62,52,0.13)';
          ctx.fillRect(drawX, sy, drawW, 1.5 + rnd() * 2.5);
          bCtx.fillStyle = rnd() > 0.5 ? 'rgba(250,250,250,0.22)' : 'rgba(60,60,60,0.22)';
          bCtx.fillRect(drawX, sy, drawW, 2);
        }
      }
      x += w;
    }
  }

  const map = new THREE.CanvasTexture(cColor);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.5, 1);

  return { map, bumpMap };
}

export function createPlasterBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  const rnd = seededRand(901);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 122 + Math.round((rnd() - 0.5) * 28);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

export function createFabricBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      ctx.fillStyle = (x + y) % 8 === 0 ? '#c4c4c4' : '#6c6c6c';
      ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = (x + y) % 8 === 0 ? '#787878' : '#b8b8b8';
      ctx.fillRect(x, y + 2, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export function createAwningStripeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e8dfd0' : '#b89f80';
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  ctx.fillStyle = 'rgba(80, 62, 42, 0.06)';
  for (let y = 0; y < 128; y += 3) {
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tappeto moderno bouclé / lino greige-avorio caldo (#d8d0c4 / #cfc6b8) con bordatura tortora/antracite discreta */
export function createBoucleRugTextures(): TexturePair {
  const size = 512;
  const cColor = document.createElement('canvas');
  cColor.width = size;
  cColor.height = size;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bCtx = cBump.getContext('2d')!;

  const rnd = seededRand(717);
  const tones = ['#dfd8cc', '#d8d0c4', '#cfc6b8', '#c6bdb0'];

  ctx.fillStyle = '#d8d0c4';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Micro-trama tessile bouclé opaca (nodi intrecciati regolari + variazione organica)
  for (let y = 0; y < size; y += 4) {
    const rowShift = (y / 4) % 2 === 0 ? 0 : 2;
    for (let x = -2; x < size; x += 4) {
      const pick = rnd();
      const tone = tones[Math.min(tones.length - 1, Math.floor(pick * tones.length))];
      const w = 3 + (rnd() > 0.65 ? 1 : 0);
      const h = 2 + (rnd() > 0.55 ? 1 : 0);
      ctx.fillStyle = tone;
      ctx.fillRect(x + rowShift, y, w, h);

      const bv = 104 + Math.round((pick - 0.5) * 68);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + rowShift, y, w, h);
    }
  }

  // Leggero melange orizzontale effetto lino pettinato
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = `rgba(118, 108, 96, ${0.028 + rnd() * 0.025})`;
    ctx.fillRect(0, y, size, 1.5);
  }

  // Sottile bordatura sartoriale perimetrale (tortora 4px + antracite morbido 2px)
  ctx.strokeStyle = '#8f8578';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  ctx.strokeStyle = '#3a3d42';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/** Texture glow morbida per retroilluminazione LED calda dietro la testiera */
export function createSoftGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 200, 128, 0.95)');
  grad.addColorStop(0.45, 'rgba(255, 168, 86, 0.42)');
  grad.addColorStop(1, 'rgba(255, 140, 50, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// Coste volumi MANGA REALI raggruppati per serie (8 serie riconoscibili)
// ---------------------------------------------------------------------------

export type MangaSeriesId =
  | 'one-piece'
  | 'berserk'
  | 'naruto'
  | 'chainsaw-man'
  | 'jujutsu-kaisen'
  | 'black-clover'
  | 'dragon-ball'
  | 'attack-on-titan';

export interface MangaSeriesDef {
  id: MangaSeriesId;
  label: string;
  heightCm: number;
  spines: string[];
  accent: string;
  numberBg: string;
  numberFg: string;
  connectedMotif?: boolean;
  darkLogo?: boolean;
}

export const MANGA_SERIES_DEFS: Record<MangaSeriesId, MangaSeriesDef> = {
  'one-piece': {
    id: 'one-piece',
    label: 'One Piece',
    heightCm: 18.2,
    spines: ['#1f86bf', '#2391cc', '#1d7db3', '#2898d4', '#2287bd'],
    accent: '#e44234',
    numberBg: '#ffffff',
    numberFg: '#164d75',
  },
  berserk: {
    id: 'berserk',
    label: 'Berserk',
    heightCm: 20.8,
    spines: ['#16171b', '#1c1d22', '#141519', '#191b20'],
    accent: '#be2626',
    numberBg: '#be2626',
    numberFg: '#f4f4f4',
    darkLogo: true,
  },
  naruto: {
    id: 'naruto',
    label: 'Naruto',
    heightCm: 18.2,
    spines: ['#e66e22', '#ee7c2e', '#d96218', '#eb7426'],
    accent: '#1f2328',
    numberBg: '#ffffff',
    numberFg: '#1f2328',
  },
  'chainsaw-man': {
    id: 'chainsaw-man',
    label: 'Chainsaw Man',
    heightCm: 18.2,
    spines: ['#d43528', '#e3bd26', '#181a1f', '#cf2f56', '#33a89a'],
    accent: '#ffffff',
    numberBg: '#181a1f',
    numberFg: '#ffffff',
  },
  'jujutsu-kaisen': {
    id: 'jujutsu-kaisen',
    label: 'Jujutsu Kaisen',
    heightCm: 18.2,
    spines: ['#1d212b', '#222736', '#1b2029', '#252a38'],
    accent: '#c4324e',
    numberBg: '#f2f2f2',
    numberFg: '#1c2028',
  },
  'black-clover': {
    id: 'black-clover',
    label: 'Black Clover',
    heightCm: 18.2,
    spines: ['#202228', '#292c34', '#1d1f25', '#25272f'],
    accent: '#c9a24b',
    numberBg: '#f4f1ea',
    numberFg: '#1b1d22',
  },
  'dragon-ball': {
    id: 'dragon-ball',
    label: 'Dragon Ball',
    heightCm: 18.6,
    spines: ['#e39424', '#d9841d', '#ec9e2c', '#c93a28', '#e39424'],
    accent: '#c83424',
    numberBg: '#fff8e8',
    numberFg: '#b82a1e',
    connectedMotif: true,
  },
  'attack-on-titan': {
    id: 'attack-on-titan',
    label: 'Attack on Titan',
    heightCm: 18.4,
    spines: ['#5b3726', '#4a2d20', '#2b2421', '#663c28'],
    accent: '#b82c2c',
    numberBg: '#f2eee6',
    numberFg: '#2a1f1a',
  },
};

export function createMangaSeriesBlockTexture(
  seriesId: MangaSeriesId,
  volumeCount = 8
): TexturePair {
  const def = MANGA_SERIES_DEFS[seriesId];
  const w = 256;
  const h = 128;

  const cColor = document.createElement('canvas');
  cColor.width = w;
  cColor.height = h;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const bCtx = cBump.getContext('2d')!;

  bCtx.fillStyle = '#d4d4d4';
  bCtx.fillRect(0, 0, w, h);

  const volW = w / volumeCount;
  for (let i = 0; i < volumeCount; i++) {
    const vx = i * volW;
    const baseCol = def.spines[i % def.spines.length];
    ctx.fillStyle = baseCol;
    ctx.fillRect(vx, 0, volW, h);

    // Riquadro numero volume in alto (stile Star Comics / Planet Manga / Jump)
    ctx.fillStyle = def.numberBg;
    ctx.fillRect(vx + volW * 0.2, 8, volW * 0.6, 16);
    ctx.fillStyle = def.numberFg;
    ctx.fillRect(vx + volW * 0.36, 13, volW * 0.28, 6);

    // Banda grafica titolo verticale centrale
    ctx.fillStyle = def.accent;
    ctx.fillRect(vx + volW * 0.24, 32, volW * 0.52, 46);

    // Dettaglio logo / miniatura personaggio
    ctx.fillStyle = def.darkLogo ? '#d6d6d6' : 'rgba(255,255,255,0.85)';
    ctx.fillRect(vx + volW * 0.32, 38, volW * 0.36, 16);
    if (seriesId === 'berserk') {
      // Sottile marchio argentato/rosso
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(vx + volW * 0.43, 62, volW * 0.14, 14);
    }

    // Miniatura riquadro inferiore o logo editore
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillRect(vx + volW * 0.25, 102, volW * 0.5, 14);

    // Solco scuro di separazione tra un volume e l'altro
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(vx, 0, 2, h);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(vx, 0, 2.4, h);
  }

  // Illustrazione continua sulle coste (stile Dragon Ball)
  if (def.connectedMotif) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 92);
    ctx.bezierCurveTo(w * 0.33, 74, w * 0.66, 102, w, 82);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);

  return { map, bumpMap };
}

export function disposeTexturePair(pair: TexturePair): void {
  pair.map.dispose();
  pair.bumpMap.dispose();
}
