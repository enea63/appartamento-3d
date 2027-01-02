import * as THREE from 'three';

/**
 * Libreria procedurale PBR condivisa e leggera (zero asset esterni, caching + disposal):
 * - Lastre pietra beige/tortora satinate + fascia centrale a listelli/muretto sfalsati (replica 106629.jpg)
 * - Parquet rovere naturale (color + bump)
 * - Gres porcellanato bagno e cotto/gres balcone (color + bump)
 * - Micro-bump intonaco murario (elimina effetto plastica sulle pareti opache)
 * - Micro-bump tessuto bouclé/lino per letto e divano
 * - Telo tendone parasole rigato sabbia/avorio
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

export function createParquetTextures(baseHex = '#cca87e'): TexturePair {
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
    const shade = Math.round((rnd() - 0.5) * 18);
    ctx.fillStyle = `rgb(${rBase + shade}, ${gBase + shade}, ${bBase + shade})`;
    ctx.fillRect(0, i * plankH, 512, plankH);

    // Venature sottili legno rovere
    for (let g = 0; g < 14; g++) {
      const gy = i * plankH + 3 + (g * (plankH - 6)) / 14;
      const alpha = 0.05 + rnd() * 0.1;
      ctx.strokeStyle = rnd() > 0.35 ? `rgba(105, 76, 46, ${alpha})` : `rgba(240, 224, 198, ${alpha * 0.7})`;
      ctx.lineWidth = 0.8 + rnd() * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        170,
        gy + (rnd() - 0.5) * 7,
        340,
        gy + (rnd() - 0.5) * 7,
        512,
        gy
      );
      ctx.stroke();

      bCtx.strokeStyle = `rgba(150, 150, 150, ${alpha + 0.08})`;
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      bCtx.lineTo(512, gy);
      bCtx.stroke();
    }

    // Fuga orizzontale e giunto di testa sfalsato
    const jointX = Math.floor(((i * 193) % 410) + 38);
    ctx.fillStyle = 'rgba(72, 52, 34, 0.36)';
    ctx.fillRect(0, i * plankH, 512, 1.8);
    ctx.fillRect(jointX, i * plankH, 1.8, plankH);

    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, i * plankH, 512, 2);
    bCtx.fillRect(jointX, i * plankH, 2, plankH);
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

      const base = baseColors[Math.floor(rnd() * baseColors.length)];
      ctx.fillStyle = base;
      ctx.fillRect(tx, ty, tw, th);

      const bumpVal = 192 + Math.round((rnd() - 0.5) * 18);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(tx, ty, tw, th);

      // Nuvolatura minerale travertino/pietra satinata
      for (let k = 0; k < 24; k++) {
        const vx = tx + rnd() * tw;
        const vy = ty + rnd() * th;
        const vw = 18 + rnd() * 58;
        const vh = 2 + rnd() * 9;
        const light = rnd() > 0.45;
        ctx.fillStyle = light
          ? `rgba(248, 243, 234, ${0.04 + rnd() * 0.06})`
          : `rgba(110, 96, 80, ${0.04 + rnd() * 0.06})`;
        ctx.fillRect(Math.max(tx, vx - vw / 2), vy, Math.min(vw, tx + tw - Math.max(tx, vx - vw / 2)), Math.min(vh, ty + th - vy));

        bCtx.fillStyle = light ? 'rgba(225,225,225,0.09)' : 'rgba(130,130,130,0.09)';
        bCtx.fillRect(Math.max(tx, vx - vw / 2), vy, Math.min(vw, tx + tw - Math.max(tx, vx - vw / 2)), Math.min(vh, ty + th - vy));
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

/**
 * Fascia centrale a listelli/muretto sfalsati nei toni sabbia, grigio-beige, tortora e avorio
 * (replica fedele della foto allegata 106629.jpg, con mappa rilievo accentuata).
 */
export function createBathroomListelliTextures(): TexturePair {
  const cColor = document.createElement('canvas');
  cColor.width = 512;
  cColor.height = 256;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = 512;
  cBump.height = 256;
  const bCtx = cBump.getContext('2d')!;

  const palette = [
    '#dfd5c5', // sabbia chiara
    '#b8ae9f', // grigio-beige
    '#a39788', // tortora
    '#eee7da', // avorio caldo
    '#cbbda9', // beige pietra
    '#c3b7a8', // tortora chiaro
  ];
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
      const bumpLevel = 135 + Math.round(rnd() * 105); // rilievo a spacco reale!

      const drawX = Math.max(0, x + 2);
      const drawW = Math.min(512, x + w - 2) - drawX;
      if (drawW > 2) {
        ctx.fillStyle = col;
        ctx.fillRect(drawX, y + 2, drawW, courseH - 4);
        bCtx.fillStyle = `rgb(${bumpLevel},${bumpLevel},${bumpLevel})`;
        bCtx.fillRect(drawX, y + 2, drawW, courseH - 4);

        // Micro-striature pietra tagliata a spacco
        for (let s = 0; s < 5; s++) {
          const sy = y + 4 + rnd() * (courseH - 9);
          ctx.fillStyle =
            rnd() > 0.5 ? 'rgba(255,250,242,0.13)' : 'rgba(72,62,52,0.13)';
          ctx.fillRect(drawX, sy, drawW, 1.5 + rnd() * 2.5);
          bCtx.fillStyle =
            rnd() > 0.5 ? 'rgba(250,250,250,0.22)' : 'rgba(60,60,60,0.22)';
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
  // Trama sottile acrilico esterno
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

export function disposeTexturePair(pair: TexturePair): void {
  pair.map.dispose();
  pair.bumpMap.dispose();
}
