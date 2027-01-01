import * as THREE from 'three';
import {
  buildRoseHeadGeometry,
  buildDahliaHeadGeometry,
  buildDaisyHeadGeometry,
  buildLeafGeometry,
  applyWindShader,
  type SharedWindUniform,
} from './flowerSystem';

/**
 * Generates razor-crisp monumental floating 3D floral typography
 * ("Kashish", "2026", "2027") where EVERY 3D rose, dahlia, and daisy locks
 * mathematically 1:1 onto its subtle glowing serif canvas spine — zero
 * double-vision, crystal-clear on both desktop and mobile!
 */

interface SampledPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  kind: 0 | 1 | 2;
}

interface SampledTextLayout {
  points: SampledPoint[];
  canvas: HTMLCanvasElement;
  spineW: number;
  spineH: number;
  spineOffsetX: number;
  spineOffsetY: number;
}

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

function sampleTextLayout(
  text: string,
  worldWidth: number,
  worldHeight: number,
  stepPx: number,
  depth: number,
  fontStr: string,
  seed: number,
  maxPoints: number,
  fillColor: string,
): SampledTextLayout {
  const cw = 1200;
  const ch = 320;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fontStr;
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fff';
  ctx.strokeText(text, cw / 2, ch / 2);
  ctx.fillText(text, cw / 2, ch / 2);

  const img = ctx.getImageData(0, 0, cw, ch).data;
  const rng = mulberry32(seed);
  const candidates: Array<[number, number]> = [];

  for (let y = 0; y < ch; y += stepPx) {
    for (let x = 0; x < cw; x += stepPx) {
      const idx = (y * cw + x) * 4;
      if (img[idx + 3] > 150) {
        candidates.push([x, y]);
      }
    }
  }

  let minX = cw;
  let maxX = 0;
  let minY = ch;
  let maxY = 0;
  for (const [x, y] of candidates) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5;
  const fitScale = Math.min(worldWidth / spanX, worldHeight / spanY);

  // Paint the EXACT same canvas in soft glowing tint for 100.00% pixel-aligned spine!
  ctx.clearRect(0, 0, cw, ch);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fontStr;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20, 14, 26, 0.25)';
  ctx.strokeText(text, cw / 2, ch / 2);
  ctx.fillStyle = fillColor;
  ctx.fillText(text, cw / 2, ch / 2);

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const picked = candidates.slice(0, maxPoints);
  const points = picked.map(([px, py]) => {
    const r = rng();
    const kind: 0 | 1 | 2 = r < 0.38 ? 0 : r < 0.72 ? 1 : 2;
    return {
      x: (px - midX) * fitScale + (rng() - 0.5) * 0.012,
      y: -(py - midY) * fitScale + (rng() - 0.5) * 0.012,
      z: (rng() - 0.5) * depth,
      scale: 0.78 + rng() * 0.38,
      rotX: Math.PI * 0.5 + (rng() - 0.5) * 0.35,
      rotY: (rng() - 0.5) * 0.3,
      rotZ: (rng() - 0.5) * Math.PI * 2,
      kind,
    };
  });

  return {
    points,
    canvas,
    spineW: cw * fitScale,
    spineH: ch * fitScale,
    spineOffsetX: (cw / 2 - midX) * fitScale,
    spineOffsetY: -(ch / 2 - midY) * fitScale,
  };
}

function makeExactSpineMesh(layout: SampledTextLayout, opacity = 0.78): THREE.Mesh {
  const tex = new THREE.CanvasTexture(layout.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(layout.spineW, layout.spineH), mat);
  m.position.set(layout.spineOffsetX, layout.spineOffsetY, -0.02);
  return m;
}

/** Floating "Kashish" delicate white-rose, daisy & golden-chamomile sculpture */
export function createFloralNameSign(
  name: string,
  petalTex: THREE.CanvasTexture,
  leafTex: THREE.CanvasTexture,
  wind: SharedWindUniform,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `floral-name-${name}`;

  const fontStr = '700 225px "Cormorant Garamond", Georgia, serif';
  const layout = sampleTextLayout(
    name,
    5.8,
    1.78,
    3,
    0.12,
    fontStr,
    1337,
    1120,
    'rgba(255, 248, 232, 0.88)',
  );

  group.add(makeExactSpineMesh(layout, 0.78));

  const points = layout.points;
  const rng = mulberry32(1414);
  const palette = ['#ffffff', '#fffaf0', '#f9efd2', '#ffeef2', '#f7f5f0', '#f5e19a'];
  const obj = new THREE.Object3D();

  const buckets: SampledPoint[][] = [[], [], []];
  for (const p of points) buckets[p.kind].push(p);

  const geos = [buildRoseHeadGeometry(), buildDahliaHeadGeometry(), buildDaisyHeadGeometry()];
  const mat = new THREE.MeshStandardMaterial({
    map: petalTex,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.02,
    emissive: new THREE.Color('#fff5e4'),
    emissiveIntensity: 0.34,
    fog: false,
  });
  applyWindShader(mat, wind, 0.008, 1.2, false);

  buckets.forEach((list, k) => {
    if (list.length === 0) return;
    const im = new THREE.InstancedMesh(geos[k], mat, list.length);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      obj.position.set(p.x, p.y, p.z);
      obj.rotation.set(p.rotX, p.rotY, p.rotZ);
      obj.scale.setScalar(p.scale * 0.29);
      obj.updateMatrix();
      im.setMatrixAt(i, obj.matrix);
      im.setColorAt(i, new THREE.Color(palette[Math.floor(rng() * palette.length)]));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
  });

  const daisies = buckets[2];
  if (daisies.length > 0) {
    const cg = new THREE.SphereGeometry(0.052, 6, 5);
    cg.scale(1, 0.6, 1);
    const cm = new THREE.MeshBasicMaterial({ color: '#f7c948', fog: false });
    const cim = new THREE.InstancedMesh(cg, cm, daisies.length);
    daisies.forEach((p, i) => {
      obj.position.set(p.x, p.y, p.z + 0.02);
      obj.rotation.set(p.rotX, p.rotY, p.rotZ);
      obj.scale.setScalar(p.scale * 0.29);
      obj.updateMatrix();
      cim.setMatrixAt(i, obj.matrix);
    });
    cim.instanceMatrix.needsUpdate = true;
    group.add(cim);
  }

  const leafCount = 150;
  const lm = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.7,
    emissive: new THREE.Color('#1d3b22'),
    emissiveIntensity: 0.25,
    fog: false,
  });
  const lim = new THREE.InstancedMesh(buildLeafGeometry(), lm, leafCount);
  for (let i = 0; i < leafCount; i++) {
    const p = points[Math.floor(rng() * points.length)];
    obj.position.set(p.x + (rng() - 0.5) * 0.03, p.y + (rng() - 0.5) * 0.03, p.z - 0.06);
    obj.rotation.set(Math.PI * 0.5 + (rng() - 0.5) * 0.45, (rng() - 0.5) * 0.35, rng() * Math.PI * 2);
    obj.scale.setScalar(0.24 + rng() * 0.2);
    obj.updateMatrix();
    lim.setMatrixAt(i, obj.matrix);
    lim.setColorAt(i, new THREE.Color(rng() > 0.5 ? '#5b8f55' : '#406e3f'));
  }
  lim.instanceMatrix.needsUpdate = true;
  if (lim.instanceColor) lim.instanceColor.needsUpdate = true;
  group.add(lim);

  return group;
}

export interface MorphingYearSign {
  group: THREE.Group;
  setMorph: (t: number, time: number) => void;
}

/** Floating "2026" -> "2027" floral monument with exact 1:1 spine registration */
export function createMorphingYearSign(
  fromYear: string,
  toYear: string,
  petalTex: THREE.CanvasTexture,
  leafTex: THREE.CanvasTexture,
  wind: SharedWindUniform,
  baseY = 3.18,
): MorphingYearSign {
  const group = new THREE.Group();
  group.name = 'floral-year-sign';
  group.position.set(0, baseY, 0);

  const fontStr = '700 260px "Cormorant Garamond", Georgia, serif';
  const worldW = 5.4;
  const worldH = 2.02;
  const count = 1040;

  const fromLayout = sampleTextLayout(
    fromYear, worldW, worldH, 3, 0.16, fontStr, 2026, count, 'rgba(244, 248, 255, 0.9)',
  );
  const toLayout = sampleTextLayout(
    toYear, worldW, worldH, 3, 0.16, fontStr, 2027, count, 'rgba(255, 128, 162, 0.92)',
  );

  const spineFrom = makeExactSpineMesh(fromLayout, 0.82);
  const spineTo = makeExactSpineMesh(toLayout, 0);
  group.add(spineFrom, spineTo);

  const fromPts = fromLayout.points.slice().sort((a, b) => a.x - b.x);
  const toPts = toLayout.points.slice().sort((a, b) => a.x - b.x);
  const n = Math.min(fromPts.length, toPts.length);
  const rng = mulberry32(20272026);

  const fromPalette = ['#ffffff', '#eef4ff', '#dde8f8', '#fff8ee', '#f7f5f2', '#e4ecf7'];
  const toPalette = [
    '#e32856', '#ff477e', '#ff8aa3', '#f5a86b', '#ffd0d8',
    '#b81d48', '#f5c46b', '#ff5c8a', '#d12c6a', '#ff2e63',
  ];

  const geo = buildDahliaHeadGeometry();
  const mat = new THREE.MeshStandardMaterial({
    map: petalTex,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.04,
    emissive: new THREE.Color('#eef4ff'),
    emissiveIntensity: 0.42,
    fog: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = 'morphing-year-flowers';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;

  const leafCount = 190;
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.7,
    emissive: new THREE.Color('#1c3620'),
    emissiveIntensity: 0.2,
    fog: false,
  });
  applyWindShader(leafMat, wind, 0.015, 1.1, false);
  const leafMesh = new THREE.InstancedMesh(buildLeafGeometry(), leafMat, leafCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < leafCount; i++) {
    const p = fromPts[Math.floor((i / leafCount) * n)];
    dummy.position.set(p.x, p.y, p.z - 0.1);
    dummy.rotation.set(Math.PI * 0.5 + (rng() - 0.5) * 0.45, (rng() - 0.5) * 0.45, rng() * Math.PI * 2);
    dummy.scale.setScalar(0.3 + rng() * 0.22);
    dummy.updateMatrix();
    leafMesh.setMatrixAt(i, dummy.matrix);
    leafMesh.setColorAt(i, new THREE.Color(rng() > 0.5 ? '#355c35' : '#4a7a42'));
  }
  leafMesh.instanceMatrix.needsUpdate = true;
  if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  group.add(leafMesh);
  group.add(mesh);

  const colFrom = new Array<THREE.Color>(n);
  const colTo = new Array<THREE.Color>(n);
  const swirlSeed = new Float32Array(n);
  const phaseArr = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    colFrom[i] = new THREE.Color(fromPalette[Math.floor(rng() * fromPalette.length)]);
    colTo[i] = new THREE.Color(toPalette[Math.floor(rng() * toPalette.length)]);
    swirlSeed[i] = (rng() - 0.5) * 2;
    phaseArr[i] = rng() * Math.PI * 2;
  }

  const tmpCol = new THREE.Color();

  const setMorph = (rawT: number, time: number) => {
    const t = Math.max(0, Math.min(1, rawT));
    const ease = t * t * (3 - 2 * t);
    const midSwirl = Math.sin(t * Math.PI);

    group.position.y = baseY + Math.sin(time * 0.85) * 0.08;

    (spineFrom.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ease * 1.4) * 0.82);
    (spineTo.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (ease - 0.25) / 0.75) * 0.88;
    leafMesh.visible = midSwirl < 0.25;

    for (let i = 0; i < n; i++) {
      const a = fromPts[i];
      const b = toPts[i];
      const waveOffset = (a.x / worldW + 0.5) * 0.35;
      const localT = Math.max(0, Math.min(1, (t - waveOffset * 0.45) / (1 - 0.35 * 0.45)));
      const le = localT * localT * (3 - 2 * localT);
      const lBurst = Math.sin(le * Math.PI);

      const x = a.x + (b.x - a.x) * le + Math.cos(phaseArr[i] + time * 3.0) * lBurst * 0.36;
      const y =
        a.y +
        (b.y - a.y) * le +
        Math.sin(time * 1.4 + phaseArr[i]) * 0.015 +
        Math.sin(phaseArr[i] * 2.1 + time * 2.4) * lBurst * 0.32;
      const z = a.z + (b.z - a.z) * le + swirlSeed[i] * lBurst * 0.85;

      const sBase = a.scale + (b.scale - a.scale) * le;
      const s = sBase * 0.4 * (1 + lBurst * 0.5);

      dummy.position.set(x, y, z);
      dummy.rotation.set(
        a.rotX + lBurst * 1.1 + Math.sin(time + phaseArr[i]) * 0.04,
        a.rotY + Math.cos(time * 0.9 + phaseArr[i]) * 0.04,
        a.rotZ + le * 1.4 * swirlSeed[i],
      );
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      tmpCol.lerpColors(colFrom[i], colTo[i], Math.min(1, le * 1.15));
      mesh.setColorAt(i, tmpCol);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    mat.emissive.lerpColors(
      new THREE.Color('#eef4ff'),
      new THREE.Color('#ff5e8a'),
      ease,
    );
    mat.emissiveIntensity = 0.42 + ease * 0.14 + midSwirl * 0.45;
  };

  setMorph(0, 0);
  return { group, setMorph };
}
