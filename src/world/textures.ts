import * as THREE from 'three';
import type { MonthMemory } from '../config';

/**
 * High-resolution procedural botanical, surface, particle, and fallback art
 * textures — generated crisp at runtime so every bloom, leaf, stone, plank,
 * lantern, and moon crater looks genuinely lush and photographic with zero
 * broken external assets.
 */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureColorTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Smooth seeded PRNG for deterministic rich textures */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Detailed delicate flower petal texture (grayscale-tinted white so instance colors bloom naturally!) */
export function createPetalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Soft shaded base-to-tip petal gradient with gentle ruffled heart notch
  const grad = ctx.createLinearGradient(0, 240, 0, 14);
  grad.addColorStop(0.0, '#c8c4c2');
  grad.addColorStop(0.22, '#e8e5e4');
  grad.addColorStop(0.65, '#f9f8f7');
  grad.addColorStop(1.0, '#ffffff');

  ctx.beginPath();
  ctx.moveTo(128, 246);
  ctx.bezierCurveTo(64, 212, 16, 134, 42, 62);
  ctx.bezierCurveTo(58, 18, 102, 10, 128, 30);
  ctx.bezierCurveTo(154, 10, 198, 18, 214, 62);
  ctx.bezierCurveTo(240, 134, 192, 212, 128, 246);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Delicate translucent botanical veins
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(175, 168, 168, 0.28)';
  ctx.lineWidth = 1.4;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(128 + i * 2, 248);
    ctx.quadraticCurveTo(128 + i * 11, 138, 128 + i * 16, 16);
    ctx.stroke();
  }
  // Subtle micro silk grain
  const rng = mulberry32(101);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(150,145,145,0.06)';
    ctx.fillRect(rng() * 256, rng() * 256, 2, 6);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Realistic rose / dahlia petal with veined velvet sheen and gentle cup shading */
export function createLeafTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 250, 0, 10);
  grad.addColorStop(0.0, '#1e421e');
  grad.addColorStop(0.35, '#2f6327');
  grad.addColorStop(0.75, '#468236');
  grad.addColorStop(1.0, '#619e45');

  ctx.beginPath();
  ctx.moveTo(128, 246);
  ctx.bezierCurveTo(60, 210, 26, 130, 62, 54);
  ctx.bezierCurveTo(86, 18, 114, 14, 128, 6);
  ctx.bezierCurveTo(142, 14, 170, 18, 194, 54);
  ctx.bezierCurveTo(230, 130, 196, 210, 128, 246);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Central midrib and diagonal veins
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(130, 188, 92, 0.55)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(128, 248);
  ctx.quadraticCurveTo(129, 130, 128, 8);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(148, 206, 102, 0.36)';
  for (let y = 215; y > 28; y -= 22) {
    const spread = Math.sin(((y - 20) / 210) * Math.PI) * 76 + 18;
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(128 - spread * 0.55, y - 10, 128 - spread, y - 26);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(128 + spread * 0.55, y - 10, 128 + spread, y - 26);
    ctx.stroke();
  }
  // Subtle dark edge shading for botanical depth
  const edge = ctx.createRadialGradient(128, 128, 40, 128, 128, 126);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(14,32,12,0.34)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Rich photorealistic grass & mossy soil ground textures */
export function createGrassTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [rc, rctx] = makeCanvas(size, size);
  const rng = mulberry32(4242);

  ctx.fillStyle = '#203b21';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, size, size);

  // Soft mossy patches
  for (let i = 0; i < 240; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = rng();
    const col =
      tone < 0.35
        ? 'rgba(22, 46, 24, 0.32)'
        : tone < 0.7
          ? 'rgba(42, 74, 34, 0.28)'
          : 'rgba(60, 92, 40, 0.22)';
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blades texture
  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 6 + rng() * 14;
    const ang = -Math.PI / 2 + (rng() - 0.5) * 1.1;
    const hueShift = rng();
    ctx.strokeStyle =
      hueShift < 0.33
        ? `rgba(28, 60, 26, ${0.45 + rng() * 0.3})`
        : hueShift < 0.66
          ? `rgba(52, 92, 40, ${0.4 + rng() * 0.35})`
          : `rgba(82, 122, 54, ${0.35 + rng() * 0.3})`;
    ctx.lineWidth = 1 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    const rv = Math.floor(175 + rng() * 65);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureColorTex(c, 18, 18),
    roughnessMap: configureDataTex(rc, 18, 18),
  };
}

/** Realistic weathered cream-gray stone block PBR texture for pavers */
export function createStoneTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);
  const rng = mulberry32(9911);

  ctx.fillStyle = '#c8c3b9';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, size, size);

  // Mottled mineral stone noise
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * 24;
    const bright = rng() > 0.45;
    ctx.fillStyle = bright
      ? `rgba(225, 220, 208, ${0.06 + rng() * 0.12})`
      : `rgba(116, 112, 102, ${0.06 + rng() * 0.14})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = bright ? 165 : 95;
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.16)`;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Subtle green moss creeping along borders
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.25, size / 2, size / 2, size * 0.68);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(46, 68, 42, 0.26)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Micro speckle pores
  for (let i = 0; i < 2000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,252,245,0.12)' : 'rgba(70,68,62,0.15)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureColorTex(c, 1, 1),
    bumpMap: configureDataTex(bc, 1, 1),
  };
}

/** Realistic warm cedar wood plank deck texture */
export function createWoodTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  const rng = mulberry32(7731);

  const plankCount = 8;
  const ph = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y0 = i * ph;
    const baseR = 166 + Math.floor((rng() - 0.5) * 28);
    const baseG = 128 + Math.floor((rng() - 0.5) * 22);
    const baseB = 98 + Math.floor((rng() - 0.5) * 18);
    ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    ctx.fillRect(0, y0, 512, ph);

    bctx.fillStyle = '#a4a4a4';
    bctx.fillRect(0, y0, 512, ph);

    // Wood grain lines
    for (let g = 0; g < 26; g++) {
      const gy = y0 + rng() * ph;
      ctx.strokeStyle =
        rng() > 0.5
          ? `rgba(88, 56, 36, ${0.14 + rng() * 0.16})`
          : `rgba(218, 184, 148, ${0.12 + rng() * 0.14})`;
      ctx.lineWidth = 0.8 + rng() * 2;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (rng() - 0.5) * 6, 340, gy + (rng() - 0.5) * 6, 512, gy);
      ctx.stroke();

      bctx.strokeStyle = rng() > 0.5 ? 'rgba(65,65,65,0.2)' : 'rgba(180,180,180,0.18)';
      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(512, gy);
      bctx.stroke();
    }

    // Dark plank seam
    ctx.fillStyle = '#473021';
    ctx.fillRect(0, y0, 512, 3);
    bctx.fillStyle = '#202020';
    bctx.fillRect(0, y0, 512, 4);

    // Subtle nail dots
    ctx.fillStyle = 'rgba(56, 40, 30, 0.55)';
    for (const nx of [26, 486]) {
      ctx.beginPath();
      ctx.arc(nx, y0 + ph * 0.3, 2.2, 0, Math.PI * 2);
      ctx.arc(nx, y0 + ph * 0.7, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    map: configureColorTex(c, 2, 2),
    bumpMap: configureDataTex(bc, 2, 2),
  };
}

/** Soft radial glow sprite for lamp halos, fireflies, fairy lights, and fireworks */
export function createGlowTexture(innerColor = '#ffffff', midColor = 'rgba(255,232,190,0.45)'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, innerColor);
  g.addColorStop(0.22, midColor);
  g.addColorStop(0.55, 'rgba(255,214,160,0.12)');
  g.addColorStop(1.0, 'rgba(255,214,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Heart glow particle sprite for kiss/hug/propose moments */
export function createHeartTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 58, 4, 64, 64, 54);
  g.addColorStop(0, '#fff2f6');
  g.addColorStop(0.35, '#ff86ad');
  g.addColorStop(1, '#d83868');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 108);
  ctx.bezierCurveTo(18, 76, 12, 38, 38, 26);
  ctx.bezierCurveTo(54, 18, 64, 34, 64, 42);
  ctx.bezierCurveTo(64, 34, 74, 18, 90, 26);
  ctx.bezierCurveTo(116, 38, 110, 76, 64, 108);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic cratered full-moon surface texture */
export function createMoonTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rng = mulberry32(2026);
  const g = ctx.createRadialGradient(210, 200, 40, 256, 256, 256);
  g.addColorStop(0, '#fffef7');
  g.addColorStop(0.7, '#f0ecdc');
  g.addColorStop(1, '#d2cebe');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Soft lunar maria patches
  for (let i = 0; i < 18; i++) {
    const x = 110 + rng() * 290;
    const y = 110 + rng() * 290;
    const r = 24 + rng() * 68;
    const mg = ctx.createRadialGradient(x, y, 0, x, y, r);
    mg.addColorStop(0, 'rgba(155, 152, 146, 0.24)');
    mg.addColorStop(1, 'rgba(155, 152, 146, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Craters
  for (let i = 0; i < 42; i++) {
    const x = 80 + rng() * 352;
    const y = 80 + rng() * 352;
    const r = 4 + rng() * 14;
    ctx.strokeStyle = 'rgba(140, 138, 130, 0.2)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates bespoke, gallery-quality painterly botanical & romantic fallback
 * artwork for each month when the user hasn't dropped a real photo in
 * `public/photos/<month>.jpg` yet!
 */
export function createFallbackMonthTexture(month: MonthMemory): {
  texture: THREE.CanvasTexture;
  dataUrl: string;
} {
  const [c, ctx] = makeCanvas(640, 800);
  const rng = mulberry32(month.index * 997 + 123);
  const [c0, c1, c2, c3] = month.palette;

  // Lush atmospheric painterly twilight/seasonal wash
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, c3);
  sky.addColorStop(0.55, c2);
  sky.addColorStop(1, '#1a1528');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 640, 800);

  // Soft golden-hour or moonlight radial haze
  const haze = ctx.createRadialGradient(320, 290, 20, 320, 320, 360);
  haze.addColorStop(0, c0);
  haze.addColorStop(0.45, c1);
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, 640, 800);
  ctx.globalAlpha = 1;

  // Delicate drifting twinkling stars / fairy bokeh lights
  for (let i = 0; i < 34; i++) {
    const x = rng() * 640;
    const y = rng() * 560;
    const r = 8 + rng() * 44;
    const bg = ctx.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, 'rgba(255, 250, 236, 0.55)');
    bg.addColorStop(0.4, 'rgba(255, 224, 186, 0.16)');
    bg.addColorStop(1, 'rgba(255, 224, 186, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Organic layered botanical meadow / swaying silhouette hill at bottom
  ctx.fillStyle = 'rgba(24, 18, 32, 0.58)';
  ctx.beginPath();
  ctx.moveTo(0, 800);
  ctx.lineTo(0, 560);
  ctx.bezierCurveTo(180, 500, 420, 600, 640, 520);
  ctx.lineTo(640, 800);
  ctx.closePath();
  ctx.fill();

  // Hand-painted soft petal blossom cluster (natural irregular overlapping petals!)
  const paintBlossom = (cx: number, cy: number, rad: number, inner: string, outer: string) => {
    const n = 7;
    const rot0 = rng() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = rot0 + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const pg = ctx.createRadialGradient(rad * 0.35, 0, 2, rad * 0.45, 0, rad * 0.65);
      pg.addColorStop(0, inner);
      pg.addColorStop(1, outer);
      ctx.fillStyle = pg;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.ellipse(rad * 0.48, 0, rad * 0.48, rad * 0.31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f7d47c';
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.14, 0, Math.PI * 2);
    ctx.fill();
  };

  // Gentle curved floral stems
  ctx.strokeStyle = 'rgba(64, 98, 62, 0.72)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const bx = 120 + i * 78 + (rng() - 0.5) * 32;
    const topY = 300 + rng() * 190;
    const topX = bx + (rng() - 0.5) * 70;
    ctx.beginPath();
    ctx.moveTo(bx, 680);
    ctx.quadraticCurveTo((bx + topX) * 0.5 + (rng() - 0.5) * 40, (680 + topY) * 0.5, topX, topY);
    ctx.stroke();

    // Soft leaves
    for (let l = 0; l < 2; l++) {
      const lx = bx + (topX - bx) * (0.35 + l * 0.3);
      const ly = 680 + (topY - 680) * (0.35 + l * 0.3);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate((l === 0 ? -0.7 : 0.7) + (rng() - 0.5) * 0.4);
      ctx.fillStyle = 'rgba(72, 114, 68, 0.75)';
      ctx.beginPath();
      ctx.ellipse(0, -18, 12, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    paintBlossom(topX, topY, 38 + rng() * 34, '#fffaf0', i % 2 === 0 ? c1 : c0);
  }

  // Soft tiny glowing crescent moon / star emblem in upper sky
  ctx.save();
  ctx.translate(320, 175);
  ctx.fillStyle = 'rgba(255, 248, 224, 0.92)';
  ctx.shadowColor = 'rgba(255, 232, 180, 0.7)';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Warm gold double-border gallery frame accent inside canvas
  ctx.strokeStyle = 'rgba(255, 244, 222, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 592, 752);

  // Subtle romantic month caption at bottom
  const bottomGrad = ctx.createLinearGradient(0, 560, 0, 800);
  bottomGrad.addColorStop(0, 'rgba(14,12,24,0)');
  bottomGrad.addColorStop(1, 'rgba(14,12,24,0.72)');
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, 560, 640, 240);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 250, 242, 0.96)';
  ctx.font = '500 56px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(month.label, 320, 712);
  ctx.fillStyle = 'rgba(245, 216, 158, 0.8)';
  ctx.font = '400 20px "Inter", sans-serif';
  ctx.fillText('2026', 320, 748);

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, dataUrl: c.toDataURL('image/jpeg', 0.92) };
}
