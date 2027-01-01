import * as THREE from 'three';
import { MONTH_MEMORIES, type MonthMemory } from '../config';
import {
  FlowerFieldBuilder,
  buildGrassClumpGeometry,
  applyWindShader,
  type SharedWindUniform,
} from './flowerSystem';
import {
  createFallbackMonthTexture,
  createGrassTextures,
  createStoneTexture,
  createWoodTexture,
} from './textures';
import { MONTH_PHOTOS } from 'virtual:month-photos';

export interface MemoryFrameInfo {
  month: MonthMemory;
  group: THREE.Group;
  position: THREE.Vector3;
  standSpot: THREE.Vector3;
  angle: number;
  photoUrl: string;
  isCustomPhoto: boolean;
  starSprite: THREE.Sprite;
  discovered: boolean;
  glowRing: THREE.Mesh;
}

export interface BuiltGarden {
  group: THREE.Group;
  frames: MemoryFrameInfo[];
  benchSpot: THREE.Vector3;
  benchFacingAngle: number;
  lampHalos: THREE.Sprite[];
  bulbMeshes: THREE.Mesh[];
  heroLights: THREE.PointLight[];
  update: (time: number, sunrise: number) => void;
}

/** Shared spatial constants used by GardenEngine for smooth collision & camera framing */
export const GARDEN_METRICS = {
  moundRadius: 3.1,
  plazaOuterR: 7.3,
  pondInnerR: 7.3,
  pondOuterR: 13.0,
  walkInnerR: 13.0,
  walkOuterR: 17.5,
  frameRadius: 18.0,
  archZ: 15.2,
  southPathHalfWidth: 2.3,
  sideBridgeHalfWidth: 1.85,
  benchAngle: 0.56, // ~32 deg east-south-east so "2026" is clearly readable behind bench!
  benchR: 10.6,
};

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

/** Helper to check if a polar position is on one of the walkable stone bridges */
export function isOnBridge(x: number, z: number): boolean {
  const hw = GARDEN_METRICS.southPathHalfWidth + 0.15;
  const sw = GARDEN_METRICS.sideBridgeHalfWidth + 0.15;
  // South grand entrance bridge (+Z)
  if (z > 6.5 && z < 14.0 && Math.abs(x) < hw) return true;
  // North garden bridge (-Z)
  if (z < -6.5 && z > -14.0 && Math.abs(x) < sw) return true;
  // East & West bridges
  if (Math.abs(x) > 6.5 && Math.abs(x) < 14.0 && Math.abs(z) < sw) return true;
  return false;
}

export function isOnDock(x: number, z: number): boolean {
  const ba = GARDEN_METRICS.benchAngle;
  const sin = Math.sin(ba);
  const cos = Math.cos(ba);
  // Rotate point into dock-local frame (u along radial outward, v tangential)
  const u = x * sin + z * cos;
  const v = x * cos - z * sin;
  return u >= 8.2 && u <= 13.7 && Math.abs(v) <= 2.45;
}

export function buildGarden(
  petalTex: THREE.CanvasTexture,
  leafTex: THREE.CanvasTexture,
  glowTex: THREE.CanvasTexture,
  wind: SharedWindUniform,
): BuiltGarden {
  const group = new THREE.Group();
  group.name = 'garden-environment';
  const rng = mulberry32(20261231);

  const grassTex = createGrassTextures();
  const stoneTex = createStoneTexture();
  const woodTex = createWoodTexture();

  // ---- 1. Rolling Lush Ground (with hole cutout for pond basin!) ----
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex.map,
    roughnessMap: grassTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
    color: '#a8bd98',
  });

  // Inner circular island floor
  const islandGround = new THREE.Mesh(
    new THREE.CircleGeometry(GARDEN_METRICS.plazaOuterR + 0.35, 72),
    groundMat,
  );
  islandGround.rotation.x = -Math.PI / 2;
  islandGround.position.y = 0;
  islandGround.receiveShadow = true;
  group.add(islandGround);

  // Outer rolling ground ring around the pond out to horizon
  const outerGround = new THREE.Mesh(
    new THREE.RingGeometry(GARDEN_METRICS.pondOuterR - 0.15, 130, 96, 4),
    groundMat,
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = 0;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Subtle decorative stone bank coping around pond inner & outer edges
  const bankStoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.85,
    color: '#9aa0a6',
  });
  const bankGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const bankPositions: Array<{ m: THREE.Matrix4; c: THREE.Color }> = [];
  const dummy = new THREE.Object3D();
  for (const rad of [GARDEN_METRICS.pondInnerR + 0.12, GARDEN_METRICS.pondOuterR - 0.12]) {
    const count = rad < 10 ? 78 : 138;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const sx = Math.sin(a) * rad;
      const sz = Math.cos(a) * rad;
      if (isOnBridge(sx, sz) || isOnDock(sx, sz)) continue;
      dummy.position.set(sx, -0.02 + (rng() - 0.5) * 0.05, sz);
      dummy.rotation.set(rng() * 0.3, rng() * Math.PI * 2, rng() * 0.3);
      dummy.scale.set(1.1 + rng() * 0.7, 0.48 + rng() * 0.3, 0.85 + rng() * 0.4);
      dummy.updateMatrix();
      const tone = 0.78 + rng() * 0.25;
      bankPositions.push({ m: dummy.matrix.clone(), c: new THREE.Color(tone * 0.92, tone * 0.95, tone) });
    }
  }
  const bankIM = new THREE.InstancedMesh(bankGeo, bankStoneMat, bankPositions.length);
  bankIM.receiveShadow = true;
  bankPositions.forEach((b, i) => {
    bankIM.setMatrixAt(i, b.m);
    bankIM.setColorAt(i, b.c);
  });
  bankIM.instanceMatrix.needsUpdate = true;
  if (bankIM.instanceColor) bankIM.instanceColor.needsUpdate = true;
  group.add(bankIM);

  // ---- 2. Chamfered Cobblestone Pavers (Central Plaza, Outer Ring, Bridges & Paths) ----
  const paverGeo = new THREE.BoxGeometry(0.68, 0.06, 0.48);
  const paverMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.04,
    color: '#d8d3c8',
  });
  const pavers: Array<{ m: THREE.Matrix4; c: THREE.Color }> = [];
  const addPaver = (x: number, z: number, rotY: number, sx = 1, sz = 1, y = 0.02) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(sx, 1, sz);
    dummy.updateMatrix();
    const bright = 0.88 + rng() * 0.2;
    pavers.push({
      m: dummy.matrix.clone(),
      c: new THREE.Color(bright, bright * 0.98, bright * 0.95),
    });
  };

  // Concentric plaza rings
  for (let r = 3.4; r <= 6.85; r += 0.62) {
    const circ = 2 * Math.PI * r;
    const count = Math.floor(circ / 0.78);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.round(r * 2) % 2) * (Math.PI / count);
      addPaver(Math.sin(a) * r, Math.cos(a) * r, a, 0.92 + rng() * 0.14, 0.95);
    }
  }

  // Outer circular memory walkway rings
  for (let r = 13.75; r <= 16.55; r += 0.66) {
    const circ = 2 * Math.PI * r;
    const count = Math.floor(circ / 0.86);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.round(r * 2) % 2) * (Math.PI / count);
      addPaver(Math.sin(a) * r, Math.cos(a) * r, a, 1.0, 0.98);
    }
  }

  // Dense lush entrance path foreground pavers with subtle organic gap (no corner overlap z-fighting!)
  for (let z = 7.3; z <= 32.0; z += 0.74) {
    const cols = z > 16.5 ? 3 : 4;
    const width = cols * 0.84;
    for (let c = 0; c < cols; c++) {
      const x = -width * 0.5 + 0.42 + c * 0.84 + (Math.round(z * 1.35) % 2 === 0 ? 0.04 : -0.04);
      addPaver(x, z, 0, 0.92, 0.92, z < 13.2 ? 0.06 : 0.02);
    }
  }
  // North garden exit path (z from -7.2 to -40)
  for (let z = -7.3; z >= -40.0; z -= 0.68) {
    for (let c = -1; c <= 1; c++) {
      const x = c * 0.82 + (Math.round(Math.abs(z) * 1.5) % 2 === 0 ? 0.06 : -0.06);
      addPaver(x, z, 0, 0.98, 1.0, z > -13.2 ? 0.06 : 0.02);
    }
  }
  // East & West bridge pavers
  for (const dir of [-1, 1]) {
    for (let d = 7.3; d <= 13.3; d += 0.66) {
      for (let c = -1; c <= 1; c++) {
        addPaver(dir * d, c * 0.8, Math.PI / 2, 0.98, 0.98, 0.06);
      }
    }
  }

  const paverIM = new THREE.InstancedMesh(paverGeo, paverMat, pavers.length);
  paverIM.receiveShadow = true;
  pavers.forEach((p, i) => {
    paverIM.setMatrixAt(i, p.m);
    paverIM.setColorAt(i, p.c);
  });
  paverIM.instanceMatrix.needsUpdate = true;
  if (paverIM.instanceColor) paverIM.instanceColor.needsUpdate = true;
  group.add(paverIM);

  // Subtle solid bridge decks underneath pavers so no water peeks through bridge edges
  const deckBridgeMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    roughness: 0.82,
    color: '#344731',
  });
  const sBridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 6.4), deckBridgeMat);
  sBridge.position.set(0, -0.03, 10.2);
  sBridge.receiveShadow = true;
  group.add(sBridge);
  const nBridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 6.4), deckBridgeMat);
  nBridge.position.set(0, -0.03, -10.2);
  nBridge.receiveShadow = true;
  group.add(nBridge);
  for (const dir of [-1, 1]) {
    const eb = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 3.2), deckBridgeMat);
    eb.position.set(dir * 10.2, -0.03, 0);
    eb.receiveShadow = true;
    group.add(eb);
  }

  // ---- 3. Featured Wooden Lakeside Pier & Romantic Park Bench ----
  const ba = GARDEN_METRICS.benchAngle;
  const dockGroup = new THREE.Group();
  dockGroup.position.set(Math.sin(ba) * 10.9, 0, Math.cos(ba) * 10.9);
  dockGroup.rotation.y = ba; // local +Z points outward to outer walkway, local -Z faces 2026!

  const dockWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.72,
    color: '#e5cab2',
  });
  const dockPlatform = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 5.2), dockWoodMat);
  dockPlatform.position.y = 0.06;
  dockPlatform.receiveShadow = true;
  dockPlatform.castShadow = true;
  dockGroup.add(dockPlatform);

  // Corner wooden pilings dipping into the pond
  const pilingMat = new THREE.MeshStandardMaterial({ color: '#5c402d', roughness: 0.9 });
  for (const [px, pz] of [
    [-2.2, -2.4], [2.2, -2.4], [-2.2, 2.3], [2.2, 2.3],
    [-2.2, 0], [2.2, 0],
  ]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.9, 10), pilingMat);
    piling.position.set(px, -0.1, pz);
    dockGroup.add(piling);
  }

  // Park Bench sitting cleanly on the dock facing -Z (inward toward the glowing 2026 mound!)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(0, 0.14, 0.1);
  // Couple sits facing +Z (toward outer ring/moon) OR facing -Z (toward 2026)?
  // Facing +Z puts 2026 RIGHT BEHIND them in the iconic Frame 011 shot!
  const benchMetalMat = new THREE.MeshStandardMaterial({
    color: '#1f232c',
    roughness: 0.45,
    metalness: 0.72,
  });
  const benchWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    roughness: 0.62,
    color: '#ba8258',
  });
  // Seat slats
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.055, 0.13), benchWoodMat);
    slat.position.set(0, 0.46, -0.22 + i * 0.145);
    slat.castShadow = true;
    benchGroup.add(slat);
  }
  // Backrest slats
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.11, 0.045), benchWoodMat);
    slat.position.set(0, 0.72 + i * 0.15, -0.34 - i * 0.025);
    slat.rotation.x = -0.18;
    slat.castShadow = true;
    benchGroup.add(slat);
  }
  // Iron legs & scrolled armrests
  for (const sx of [-0.94, 0.94]) {
    const fLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.06), benchMetalMat);
    fLeg.position.set(sx, 0.24, 0.2);
    const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.02, 0.06), benchMetalMat);
    bLeg.position.set(sx, 0.5, -0.34);
    bLeg.rotation.x = -0.14;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.62), benchMetalMat);
    arm.position.set(sx, 0.66, -0.06);
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), benchMetalMat);
    armPost.position.set(sx, 0.56, 0.2);
    benchGroup.add(fLeg, bLeg, arm, armPost);
  }
  dockGroup.add(benchGroup);
  group.add(dockGroup);

  const benchSpot = new THREE.Vector3(Math.sin(ba) * 10.9, 0.14, Math.cos(ba) * 10.9);
  const benchFacingAngle = ba; // faces outward (+radial) so 2026 shines right behind them!

  // ---- 4. Central Soil Mound (covered densely in real 3D blooms!) ----
  const moundGeo = new THREE.SphereGeometry(GARDEN_METRICS.moundRadius, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.5);
  moundGeo.scale(1, 0.44, 1);
  const mound = new THREE.Mesh(
    moundGeo,
    new THREE.MeshStandardMaterial({
      color: '#1b381b',
      roughness: 0.98,
    }),
  );
  mound.receiveShadow = true;
  group.add(mound);

  // ---- 5. Instantiate TRUE 3D Volumetric Flower Builder ----
  const ff = new FlowerFieldBuilder();
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const heroPalette = [
    '#d91c48', '#ff477e', '#ff7aa2', '#ffb3c6', '#fff8f2',
    '#f59b62', '#f7c56b', '#b81845', '#ffd6e0', '#ffffff',
  ];
  const coolPalette = [
    '#ffffff', '#f4f7fc', '#b6a8e8', '#897fd4', '#d8d0f7',
    '#d92452', '#ff82a8', '#fff5eb', '#7fa1e0',
  ];
  const warmPalette = [
    '#e32046', '#ff4f7a', '#ff8c78', '#ffd0a6', '#fffaf0',
    '#d6456c', '#f5a962', '#f7cbd6', '#9e1c42',
  ];

  const types: Array<'rose' | 'dahlia' | 'daisy' | 'lily'> = ['rose', 'dahlia', 'daisy', 'lily'];

  // Central giant flower mound — overflowing with dense volumetric blooms!
  for (let i = 0; i < 420; i++) {
    const u = Math.sqrt(rng());
    const r = u * (GARDEN_METRICS.moundRadius - 0.12);
    const a = rng() * Math.PI * 2;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    const domeY = Math.sqrt(Math.max(0.02, 1 - (r / GARDEN_METRICS.moundRadius) ** 2)) * 1.36;
    const normalTilt = (r / GARDEN_METRICS.moundRadius) * 0.85;
    ff.addFlower({
      position: new THREE.Vector3(x, domeY + 0.04 + rng() * 0.14, z),
      rotation: new THREE.Euler(
        Math.cos(a) * normalTilt + (rng() - 0.5) * 0.4,
        rng() * Math.PI * 2,
        -Math.sin(a) * normalTilt + (rng() - 0.5) * 0.4,
      ),
      scale: 0.9 + rng() * 0.72,
      color: pick(heroPalette),
      type: pick(types),
    });
    if (i % 2 === 0) {
      ff.addLeaf(
        new THREE.Vector3(x * 1.01, domeY - 0.02, z * 1.01),
        new THREE.Euler(Math.cos(a) * 0.9, a, rng() * 0.6),
        0.9 + rng() * 0.6,
        rng() > 0.5 ? '#7ea873' : '#58824f',
      );
    }
  }

  // Grand Entrance Path Flower Borders (framing the hero shot beautifully!)
  for (let i = 0; i < 360; i++) {
    const side = rng() > 0.5 ? 1 : -1;
    const z = 14.0 + rng() * 17.5;
    const x = side * (1.85 + rng() * 3.8);
    const pal = side < 0 ? coolPalette : warmPalette;
    const stemH = 0.28 + rng() * 0.52;
    ff.addFlower(
      {
        position: new THREE.Vector3(x, stemH, z),
        rotation: new THREE.Euler((rng() - 0.5) * 0.55, rng() * Math.PI * 2, (rng() - 0.5) * 0.55),
        scale: 0.72 + rng() * 0.78,
        color: pick(pal),
        type: pick(types),
      },
      true,
      stemH,
    );
    ff.addLeaf(
      new THREE.Vector3(x + (rng() - 0.5) * 0.16, 0.06, z + (rng() - 0.5) * 0.16),
      new THREE.Euler(0.6 + rng() * 0.5, rng() * Math.PI * 2, 0),
      0.85 + rng() * 0.55,
      '#6d9c61',
    );
  }

  // Outer Garden Circular Flower Beds (matching seasonal colors behind & between frames!)
  for (let i = 0; i < 920; i++) {
    const a = rng() * Math.PI * 2;
    const x0 = Math.sin(a);
    const z0 = Math.cos(a);
    // Skip South entrance corridor
    if (z0 > 0.88 && Math.abs(x0) < 0.16) continue;
    // Place lush borders along the outer memory walkway edge (r = 17.1..21.5) & inner edge (r = 12.8..13.55)
    const isOuter = rng() > 0.24;
    const r = isOuter ? 17.15 + rng() * 4.2 : 12.85 + rng() * 0.68;
    const x = x0 * r;
    const z = z0 * r;
    if (!isOuter && (isOnBridge(x, z) || isOnDock(x, z))) continue;

    // Color matches closest month around the circle!
    const normA = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const mIdx = Math.min(11, Math.floor((normA / (Math.PI * 2)) * 12));
    const pal = MONTH_MEMORIES[mIdx].palette;
    const stemH = isOuter ? 0.26 + rng() * 0.85 : 0.16 + rng() * 0.34;
    ff.addFlower(
      {
        position: new THREE.Vector3(x, stemH, z),
        rotation: new THREE.Euler((rng() - 0.5) * 0.6, rng() * Math.PI * 2, (rng() - 0.5) * 0.6),
        scale: isOuter ? 0.78 + rng() * 0.75 : 0.55 + rng() * 0.45,
        color: pick(pal),
        type: pick(types),
      },
      true,
      stemH,
    );
    if (rng() > 0.32) {
      ff.addLeaf(
        new THREE.Vector3(x, 0.05, z),
        new THREE.Euler(0.65 + rng() * 0.45, rng() * Math.PI * 2, 0),
        0.95 + rng() * 0.6,
        rng() > 0.5 ? '#5e8c52' : '#7ba66d',
      );
    }
  }

  // ---- 6. Lush Floral Archways (Grand Entrance + 4 Circular Path Arches) ----
  const archMetalMat = new THREE.MeshStandardMaterial({
    color: '#202624',
    roughness: 0.55,
    metalness: 0.65,
  });

  const buildFloralArch = (pos: THREE.Vector3, rotY: number, radius: number, thickness: number, palette: string[]) => {
    const ag = new THREE.Group();
    ag.position.copy(pos);
    ag.rotation.y = rotY;
    // Twin slender iron arch ribs
    for (const dz of [-0.14, 0.14]) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.036, 8, 36, Math.PI),
        archMetalMat,
      );
      rib.position.set(0, 1.5, dz);
      ag.add(rib);
      for (const sx of [-radius, radius]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 1.55, 8), archMetalMat);
        leg.position.set(sx, 0.76, dz);
        ag.add(leg);
      }
    }
    group.add(ag);

    // Populate lush volumetric blooms wrapping the arch in world coordinates
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const toWorld = (lx: number, ly: number, lz: number) =>
      new THREE.Vector3(
        pos.x + lx * cosY + lz * sinY,
        pos.y + ly,
        pos.z - lx * sinY + lz * cosY,
      );

    const bloomCount = Math.floor(radius * 68);
    for (let i = 0; i < bloomCount; i++) {
      const t = rng();
      let lx = 0;
      let ly = 0;
      if (t < 0.72) {
        const ang = rng() * Math.PI;
        const rr = radius + (rng() - 0.5) * thickness;
        lx = Math.cos(ang) * rr;
        ly = 1.5 + Math.sin(ang) * rr;
      } else {
        const sx = rng() > 0.5 ? 1 : -1;
        lx = sx * (radius + (rng() - 0.5) * thickness * 0.85);
        ly = 0.25 + rng() * 1.3;
      }
      const lz = (rng() - 0.5) * 0.62;
      ff.addFlower({
        position: toWorld(lx, ly, lz),
        rotation: new THREE.Euler((rng() - 0.5) * 1.8, rng() * Math.PI * 2, (rng() - 0.5) * 1.8),
        scale: 0.72 + rng() * 0.64,
        color: pick(palette),
        type: pick(['rose', 'dahlia', 'daisy']),
      });
      if (i % 2 === 0) {
        ff.addLeaf(
          toWorld(lx * 1.01, ly + (rng() - 0.5) * 0.12, lz + (rng() - 0.5) * 0.14),
          new THREE.Euler(rng() * 1.6, rng() * Math.PI * 2, rng() * 1.2),
          0.8 + rng() * 0.5,
          '#55854b',
        );
      }
    }
  };

  // Hero Entrance Floral Arch (framed right under "Kashish"!)
  const archBloomRadius = 2.45;
  buildFloralArch(
    new THREE.Vector3(0, 0, GARDEN_METRICS.archZ),
    0,
    archBloomRadius,
    0.58,
    ['#d91e4a', '#f25782', '#ff9eb8', '#ffffff', '#fff0f3', '#ff7096', '#ffd6e2'],
  );

  // 4 Scenic Walkway Arches curving around the circle
  for (const deg of [68, 152, 210, 294]) {
    const a = (deg * Math.PI) / 180;
    const r = 15.15;
    buildFloralArch(
      new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r),
      a + Math.PI / 2,
      2.05,
      0.46,
      ['#e85a82', '#f7b2c8', '#ffffff', '#b89be0', '#f5d2b8'],
    );
  }

  // ---- 7. 12 Ornate Botanical-Wreathed Monthly Memory Picture Frames ----
  const frames: MemoryFrameInfo[] = [];
  const startDeg = 32;
  const endDeg = 328;
  const frameMat = new THREE.MeshStandardMaterial({ color: '#f7f2e8', roughness: 0.72 });
  const backingMat = new THREE.MeshStandardMaterial({ color: '#2b2421', roughness: 0.9 });
  const texLoader = new THREE.TextureLoader();

  for (let i = 0; i < MONTH_MEMORIES.length; i++) {
    const month = MONTH_MEMORIES[i];
    const deg = startDeg + (i / 11) * (endDeg - startDeg);
    const angle = (deg * Math.PI) / 180;
    const fx = Math.sin(angle) * GARDEN_METRICS.frameRadius;
    const fz = Math.cos(angle) * GARDEN_METRICS.frameRadius;
    const standSpot = new THREE.Vector3(
      Math.sin(angle) * 15.2,
      0,
      Math.cos(angle) * 15.2,
    );

    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);
    // Face inward directly toward the circular walkway & garden center!
    fg.lookAt(0, 0, 0);

    // Subtle slender wooden easel legs grounding the frame
    for (const lx of [-0.95, 0.95]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 1.35, 6),
        archMetalMat,
      );
      leg.position.set(lx, 0.65, -0.04);
      fg.add(leg);
    }

    // Crisp museum frame mat board (centered at y = 2.08m)
    const fw = 2.28;
    const fh = 2.86;
    const board = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.09), frameMat);
    board.position.set(0, 2.15, 0);
    board.castShadow = true;
    fg.add(board);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(fw + 0.02, fh + 0.02), backingMat);
    back.position.set(0, 2.15, -0.05);
    back.rotation.y = Math.PI;
    fg.add(back);

    // Photo plane — defaults to bespoke botanical art, seamlessly upgraded if user dropped file in public/photos/!
    const fallback = createFallbackMonthTexture(month);
    const customUrl = MONTH_PHOTOS[month.id];
    const isCustomPhoto = Boolean(customUrl);
    const photoUrl = customUrl ?? fallback.dataUrl;

    // Crisp self-lit museum photo display — ZERO dark shadow overlay at night or sunrise!
    const photoMat = new THREE.MeshBasicMaterial({
      map: fallback.texture,
      color: new THREE.Color('#f4f1ec'),
      toneMapped: true,
    });
    const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.2, fh - 0.2), photoMat);
    photoMesh.position.set(0, 2.15, 0.052);
    fg.add(photoMesh);

    if (customUrl) {
      texLoader.load(
        customUrl,
        (loaded) => {
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.wrapS = THREE.ClampToEdgeWrapping;
          loaded.wrapT = THREE.ClampToEdgeWrapping;
          loaded.anisotropy = 8;
          // Aspect-preserving center-crop (cover fit) so photos fill the frame edge-to-edge cleanly!
          const img = loaded.image as HTMLImageElement;
          if (img && img.width && img.height) {
            const imgAspect = img.width / img.height;
            const boxAspect = (fw - 0.2) / (fh - 0.2);
            if (imgAspect > boxAspect) {
              const rx = boxAspect / imgAspect;
              loaded.repeat.set(rx, 1);
              loaded.offset.set((1 - rx) / 2, 0);
            } else {
              const ry = imgAspect / boxAspect;
              loaded.repeat.set(1, ry);
              loaded.offset.set(0, (1 - ry) / 2);
            }
          }
          photoMat.map = loaded;
          photoMat.needsUpdate = true;
        },
        undefined,
        () => {
          // Graceful fallback stays visible if load fails
        },
      );
    }

    // Subtle ground glow halo marking the frame spot
    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 32),
      new THREE.MeshBasicMaterial({
        color: '#f5d89e',
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.set(
      Math.sin(angle) * 15.8 - fx,
      0.035,
      Math.cos(angle) * 15.8 - fz,
    );
    // Attach ring in world coordinates inside group below instead of rotating with fg
    const worldRing = glowRing.clone();
    worldRing.position.set(Math.sin(angle) * 16.0, 0.04, Math.cos(angle) * 16.0);
    group.add(worldRing);

    // Golden discovery star above frame (appears when viewed!)
    const starSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#ffe29a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    starSprite.scale.set(0.95, 0.95, 1);
    starSprite.position.set(0, 3.82, 0.14);
    fg.add(starSprite);

    group.add(fg);

    // Lush seasonal botanical wreath wrapping the frame perimeter!
    const wreathCount = 68;
    const fRight = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle)).negate();
    const fFwd = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
    for (let k = 0; k < wreathCount; k++) {
      const side = k % 4;
      let lx = 0;
      let ly = 0;
      const t = rng() - 0.5;
      if (side === 0) { lx = t * (fw + 0.18); ly = fh * 0.5 + 0.08; }
      else if (side === 1) { lx = t * (fw + 0.18); ly = -fh * 0.5 - 0.08; }
      else if (side === 2) { lx = -fw * 0.5 - 0.08; ly = t * (fh + 0.18); }
      else { lx = fw * 0.5 + 0.08; ly = t * (fh + 0.18); }

      const wp = new THREE.Vector3(fx, 2.15 + ly, fz)
        .addScaledVector(fRight, lx + (rng() - 0.5) * 0.18)
        .addScaledVector(fFwd, 0.09 + rng() * 0.08);
      ff.addFlower({
        position: wp,
        rotation: new THREE.Euler(Math.PI * 0.5 + (rng() - 0.5) * 0.9, -angle + (rng() - 0.5) * 0.6, rng() * Math.PI * 2),
        scale: 0.48 + rng() * 0.42,
        color: pick(month.palette),
        type: pick(['rose', 'dahlia', 'daisy']),
      });
      if (k % 2 === 0) {
        ff.addLeaf(
          wp.clone().addScaledVector(fFwd, -0.05),
          new THREE.Euler(Math.PI * 0.45, -angle, rng() * Math.PI * 2),
          0.55 + rng() * 0.35,
          '#4c7a44',
        );
      }
    }

    frames.push({
      month,
      group: fg,
      position: new THREE.Vector3(fx, 2.15, fz),
      standSpot,
      angle,
      photoUrl,
      isCustomPhoto,
      starSprite,
      discovered: false,
      glowRing: worldRing,
    });
  }

  // ---- 8. Ornate Victorian Lamp Posts, Hanging Floral Baskets & Catenary Fairy Lights ----
  const lampHalos: THREE.Sprite[] = [];
  const bulbMeshes: THREE.Mesh[] = [];
  const heroLights: THREE.PointLight[] = [];

  const poleMat = new THREE.MeshStandardMaterial({
    color: '#1b1e26',
    roughness: 0.45,
    metalness: 0.78,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#fff9e6',
    emissive: '#ffcf7d',
    emissiveIntensity: 2.1,
    roughness: 0.25,
  });

  const lampTops: THREE.Vector3[] = [];
  const addLampPost = (x: number, z: number, addPointLight = false) => {
    const lg = new THREE.Group();
    lg.position.set(x, 0, z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.52, 8), poleMat);
    plinth.position.y = 0.26;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.088, 3.6, 8), poleMat);
    pole.position.y = 2.05;
    pole.castShadow = true;
    // Decorative brass collar
    const brass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: '#c49b52', metalness: 0.8, roughness: 0.3 }),
    );
    brass.position.y = 0.56;

    // Crossbar for hanging flower baskets
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 6), poleMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.y = 2.86;
    cross.rotation.y = Math.atan2(x, z);

    // Lantern head
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 4), poleMat);
    cap.position.y = 4.46;
    cap.rotation.y = Math.PI / 4;
    const baseCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), poleMat);
    baseCap.position.y = 3.84;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.48, 4), glassMat);
    glass.position.y = 4.12;
    glass.rotation.y = Math.PI / 4;

    // Soft additive bloom halo sprite
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#ffd996',
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(2.8, 2.8, 1);
    halo.position.y = 4.12;
    lampHalos.push(halo);

    lg.add(plinth, brass, pole, cross, baseCap, glass, cap, halo);
    group.add(lg);
    lampTops.push(new THREE.Vector3(x, 3.85, z));

    if (addPointLight) {
      const pl = new THREE.PointLight('#ffc878', 8.5, 14, 1.6);
      pl.position.set(x, 3.9, z);
      group.add(pl);
      heroLights.push(pl);
    }

    // Lush hanging flower baskets on each crossbar end
    const yaw = Math.atan2(x, z);
    for (const side of [-0.62, 0.62]) {
      const bx = x + Math.cos(yaw) * side;
      const bz = z - Math.sin(yaw) * side;
      for (let b = 0; b < 14; b++) {
        ff.addFlower({
          position: new THREE.Vector3(
            bx + (rng() - 0.5) * 0.42,
            2.62 + (rng() - 0.5) * 0.34,
            bz + (rng() - 0.5) * 0.42,
          ),
          rotation: new THREE.Euler(rng() * 2.2, rng() * Math.PI * 2, rng() * 1.4),
          scale: 0.52 + rng() * 0.42,
          color: pick(heroPalette),
          type: pick(['rose', 'dahlia']),
        });
      }
      ff.addLeaf(new THREE.Vector3(bx, 2.48, bz), new THREE.Euler(1.9, rng() * 6, 0), 0.72, '#4a7a42');
    }
    // Climbing roses winding up pole
    for (let c = 0; c < 6; c++) {
      const ca = c * 1.1;
      ff.addFlower({
        position: new THREE.Vector3(x + Math.cos(ca) * 0.12, 0.7 + c * 0.35, z + Math.sin(ca) * 0.12),
        rotation: new THREE.Euler(1.2, ca, 0),
        scale: 0.44 + rng() * 0.25,
        color: pick(['#d92452', '#ff7aa2', '#ffffff']),
        type: 'rose',
      });
    }
  };

  // Ring of 12 Victorian lamp posts around outer walkway (skip right behind entrance arch center!)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const x = Math.sin(a) * 13.15;
    const z = Math.cos(a) * 13.15;
    addLampPost(x, z, i % 3 === 0);
  }
  // Entrance flanking lamps widened so "Kashish" & floral arch breathe cleanly!
  addLampPost(-4.35, 16.5, true);
  addLampPost(4.35, 16.5, true);

  // Subtle low brass garden path bollards leading from gate onto plaza
  const bollardPoleMat = new THREE.MeshStandardMaterial({ color: '#8f7246', metalness: 0.72, roughness: 0.35 });
  const bollardGlassMat = new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#ffce78', emissiveIntensity: 2.3 });
  const addBollard = (x: number, z: number) => {
    const bg = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.56, 6), bollardPoleMat);
    stem.position.y = 0.28;
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 6), bollardGlassMat);
    glow.position.y = 0.64;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.09, 6), bollardPoleMat);
    cap.position.y = 0.8;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#ffd890',
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(0.95, 0.95, 1);
    halo.position.y = 0.64;
    lampHalos.push(halo);
    bg.add(stem, glow, cap, halo);
    bg.position.set(x, 0, z);
    group.add(bg);
  };
  for (let z = 8.4; z <= 24.5; z += 3.2) {
    addBollard(-1.95, z);
    addBollard(1.95, z);
  }
  // Ring of low bollards hugging the outer circle edge
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = Math.sin(a) * 16.9;
    const z = Math.cos(a) * 16.9;
    if (z > 14 && Math.abs(x) < 3) continue;
    addBollard(x, z);
  }

  // Catenary Fairy String Lights draped between neighboring lamp posts!
  const wireMat = new THREE.LineBasicMaterial({ color: '#1a1a22', transparent: true, opacity: 0.5 });
  const bulbGeo = new THREE.SphereGeometry(0.068, 7, 5);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff3d1' });
  const ringTops = lampTops.slice(0, 12);
  for (let i = 0; i < ringTops.length; i++) {
    const p0 = ringTops[i];
    const p1 = ringTops[(i + 1) % ringTops.length];
    const curvePts: THREE.Vector3[] = [];
    const segs = 12;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const pt = new THREE.Vector3().lerpVectors(p0, p1, t);
      pt.y -= Math.sin(t * Math.PI) * 0.68;
      curvePts.push(pt);
      if (s > 0 && s < segs && s % 2 === 0) {
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.copy(pt);
        group.add(bulb);
        bulbMeshes.push(bulb);
      }
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curvePts), wireMat));
  }

  // Finalize all instanced 3D volumetric flowers & leaves into just a few draw calls!
  const flowerGroup = ff.buildGroup(petalTex, leafTex, wind);
  group.add(flowerGroup);

  // ---- 9. Wind-Swaying Grass Blades Meadow ----
  const grassGeo = buildGrassClumpGeometry();
  const grassBladeMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  applyWindShader(grassBladeMat, wind, 0.075, 1.85, true);
  const grassCount = 1600;
  const grassIM = new THREE.InstancedMesh(grassGeo, grassBladeMat, grassCount);
  let gi = 0;
  for (let i = 0; i < 2400 && gi < grassCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() > 0.25 ? 16.9 + rng() * 14.0 : 12.8 + rng() * 0.9;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (z > 13.0 && Math.abs(x) < 2.1) continue;
    if (z < -13.0 && Math.abs(x) < 1.6) continue;
    if (isOnBridge(x, z) || isOnDock(x, z)) continue;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.65 + rng() * 0.85);
    dummy.updateMatrix();
    grassIM.setMatrixAt(gi, dummy.matrix);
    const gt = 0.55 + rng() * 0.45;
    grassIM.setColorAt(gi, new THREE.Color(0.22 * gt, 0.44 * gt, 0.19 * gt));
    gi++;
  }
  grassIM.count = gi;
  grassIM.instanceMatrix.needsUpdate = true;
  if (grassIM.instanceColor) grassIM.instanceColor.needsUpdate = true;
  group.add(grassIM);

  // ---- 10. Distant Rolling Hills & Silhouetted Cypress / Garden Trees ----
  const hillGeo = new THREE.CylinderGeometry(58, 66, 18, 72, 1, true);
  const hPos = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    if (hPos.getY(i) > 0) {
      const hx = hPos.getX(i);
      const hz = hPos.getZ(i);
      const ang = Math.atan2(hz, hx);
      const ridge =
        Math.sin(ang * 5.0) * 3.8 +
        Math.cos(ang * 11.0 + 1.2) * 2.1 +
        Math.sin(ang * 21.0) * 1.1;
      hPos.setY(i, 4.5 + ridge);
    }
  }
  hillGeo.computeVertexNormals();
  const hillMat = new THREE.MeshStandardMaterial({
    color: '#11162c',
    roughness: 1.0,
    side: THREE.DoubleSide,
  });
  const hills = new THREE.Mesh(hillGeo, hillMat);
  hills.position.y = 1.5;
  group.add(hills);

  // Layered organic rounded botanical canopy trees framing the far perimeter (no pointy cones!)
  const treeFoliageGeo = new THREE.IcosahedronGeometry(1.65, 1);
  const treeFoliageMat = new THREE.MeshStandardMaterial({
    color: '#1b2c25',
    roughness: 0.92,
  });
  const treeTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6);
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: '#2b2019', roughness: 0.95 });
  const treeCount = 46;
  const trunkIM = new THREE.InstancedMesh(treeTrunkGeo, treeTrunkMat, treeCount);
  const treeIM = new THREE.InstancedMesh(treeFoliageGeo, treeFoliageMat, treeCount * 3);
  let ti = 0;
  let tri = 0;
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + (rng() - 0.5) * 0.1;
    if (Math.abs(Math.sin(a)) < 0.22 && Math.abs(Math.cos(a)) > 0.78) continue;
    const r = 27.5 + rng() * 14;
    const tx = Math.sin(a) * r;
    const tz = Math.cos(a) * r;
    const ts = 0.85 + rng() * 1.15;
    dummy.position.set(tx, 1.0 * ts, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(ts);
    dummy.updateMatrix();
    trunkIM.setMatrixAt(tri++, dummy.matrix);

    for (let puff = 0; puff < 3; puff++) {
      dummy.position.set(
        tx + (rng() - 0.5) * 1.3 * ts,
        (2.4 + puff * 0.95) * ts,
        tz + (rng() - 0.5) * 1.3 * ts,
      );
      dummy.rotation.set(rng(), rng() * 6, rng());
      const ps = ts * (0.95 - puff * 0.14);
      dummy.scale.set(ps * 1.1, ps * 0.88, ps * 1.1);
      dummy.updateMatrix();
      treeIM.setMatrixAt(ti++, dummy.matrix);
    }
  }
  trunkIM.count = tri;
  treeIM.count = ti;
  trunkIM.instanceMatrix.needsUpdate = true;
  treeIM.instanceMatrix.needsUpdate = true;
  group.add(trunkIM, treeIM);

  return {
    group,
    frames,
    benchSpot,
    benchFacingAngle,
    lampHalos,
    bulbMeshes,
    heroLights,
    update: (time: number, sunrise: number) => {
      // Shift distant hills softly from night indigo to lavender sunrise haze
      hillMat.color.setHex(0x11162c).lerp(new THREE.Color('#5a5178'), sunrise);
      treeFoliageMat.color.setHex(0x1c2b26).lerp(new THREE.Color('#4a4a55'), sunrise);

      // Soft pulsing halos on lamps (dimmer in bright morning sunrise)
      const haloBase = 0.68 * (1 - sunrise * 0.55);
      for (let i = 0; i < lampHalos.length; i++) {
        (lampHalos[i].material as THREE.SpriteMaterial).opacity =
          haloBase + Math.sin(time * 2.1 + i * 0.9) * 0.06;
      }
      for (const pl of heroLights) {
        pl.intensity = 8.5 * (1 - sunrise * 0.62);
      }

      // Pulse discovery glow ring & golden star above viewed frames
      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        const ringMat = f.glowRing.material as THREE.MeshBasicMaterial;
        ringMat.opacity = f.discovered
          ? 0.08
          : 0.24 + Math.sin(time * 2.6 + i) * 0.12;
        const sm = f.starSprite.material as THREE.SpriteMaterial;
        const target = f.discovered ? 0.85 : 0;
        sm.opacity += (target - sm.opacity) * 0.08;
        if (f.discovered) {
          const s = 0.88 + Math.sin(time * 3.0 + i) * 0.12;
          f.starSprite.scale.set(s, s, 1);
        }
      }
    },
  };
}
