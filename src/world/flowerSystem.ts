import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * True 3D Volumetric Flower & Foliage Builder.
 * Instead of flat cardboard billboards, every rose, dahlia, peony, daisy, lily,
 * foliage vine, and grass blade is crafted from sculpted curved 3D petals &
 * leaves, rendered via InstancedMesh with subtle wind-sway vertex shader
 * displacement and luminous petal shading — giving the garden cinema-grade
 * depth and silky 60fps performance on both desktop and mobile!
 */

export interface FlowerSpec {
  position: THREE.Vector3;
  rotation?: THREE.Euler;
  scale?: number;
  color: string;
  centerColor?: string;
  type: 'rose' | 'dahlia' | 'daisy' | 'lily';
}

export interface SharedWindUniform {
  uTime: { value: number };
}

/** Curves a flat PlaneGeometry into a lush cupped botanical petal */
function makeCuppedPetal(
  width: number,
  length: number,
  cup: number,
  curlTip: number,
  segsX = 3,
  segsY = 5,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, segsX, segsY);
  // Shift base to origin (y=0)
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = THREE.MathUtils.clamp(y / length, 0, 1); // 0 base -> 1 tip
    const u = THREE.MathUtils.clamp(x / (width * 0.5), -1, 1); // -1 .. 1

    // Graceful teardrop silhouette taper
    const silhouette = Math.sin(Math.pow(v, 0.7) * Math.PI) * 0.9 + 0.14 * (1 - v);
    const nx = x * silhouette;
    // Cup inward along X, curl gently back near tip
    const nz = cup * (1 - u * u) * Math.sin(v * Math.PI) - curlTip * Math.pow(v, 2.2) + Math.abs(u) * cup * 0.28;
    // Slight forward flare
    pos.setXYZ(i, nx, y, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Builds a rich volumetric multi-whorl Garden Rose head (origin at base, faces +Y) */
export function buildRoseHeadGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const golden = 2.3999632;

  // Inner tight bud whorl
  for (let i = 0; i < 5; i++) {
    const p = makeCuppedPetal(0.11, 0.14, 0.045, 0.012, 2, 4);
    p.rotateX(0.32 + i * 0.02);
    p.rotateY(i * golden);
    p.translate(Math.cos(i * golden) * 0.016, 0.02, Math.sin(i * golden) * 0.016);
    parts.push(p);
  }
  // Mid cupped whorl
  for (let i = 0; i < 7; i++) {
    const p = makeCuppedPetal(0.16, 0.18, 0.052, 0.045, 3, 4);
    p.rotateX(0.68 + (i % 2) * 0.06);
    p.rotateY(i * golden + 0.4);
    p.translate(Math.cos(i * golden + 0.4) * 0.032, 0.012, Math.sin(i * golden + 0.4) * 0.032);
    parts.push(p);
  }
  // Outer lush flared petals
  for (let i = 0; i < 9; i++) {
    const p = makeCuppedPetal(0.21, 0.21, 0.04, 0.08, 3, 4);
    p.rotateX(1.12 + (i % 3) * 0.05);
    p.rotateY(i * golden + 1.1);
    p.translate(Math.cos(i * golden + 1.1) * 0.048, 0, Math.sin(i * golden + 1.1) * 0.048);
    parts.push(p);
  }

  return normalizeGeometry(mergeGeometries(parts, false)!);
}

/** Builds a dense spherical Dahlia / Peony bloom using golden-angle phyllotaxis */
export function buildDahliaHeadGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const golden = 2.3999632;
  const total = 34;

  for (let i = 0; i < total; i++) {
    const t = i / (total - 1); // 0 center -> 1 outer
    const angle = i * golden;
    const width = 0.075 + t * 0.055;
    const length = 0.1 + t * 0.12;
    const tilt = 0.18 + Math.pow(t, 0.85) * 1.38;
    const p = makeCuppedPetal(width, length, 0.028, 0.025, 2, 3);
    p.rotateX(tilt);
    p.rotateY(angle);
    const r = 0.012 + t * 0.055;
    p.translate(Math.cos(angle) * r, (1 - t) * 0.06, Math.sin(angle) * r);
    parts.push(p);
  }

  return normalizeGeometry(mergeGeometries(parts, false)!);
}

/** Builds a crisp radiating Daisy / Cosmos petal ring (center added separately!) */
export function buildDaisyHeadGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const p = makeCuppedPetal(0.082, 0.24, 0.014, 0.04, 2, 4);
    p.rotateX(Math.PI * 0.48 + (i % 2) * 0.07);
    p.rotateY(a);
    p.translate(Math.cos(a) * 0.036, 0, Math.sin(a) * 0.036);
    parts.push(p);
  }
  return normalizeGeometry(mergeGeometries(parts, false)!);
}

/** Builds a graceful flared 6-petal trumpet Lily */
export function buildLilyHeadGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const p = makeCuppedPetal(isOuter ? 0.13 : 0.15, 0.28, 0.032, 0.11, 2, 5);
    p.rotateX(isOuter ? 0.78 : 0.68);
    p.rotateY(a);
    p.translate(Math.cos(a) * 0.018, 0, Math.sin(a) * 0.018);
    parts.push(p);
  }
  return normalizeGeometry(mergeGeometries(parts, false)!);
}

/** Arched realistic botanical leaf cluster */
export function buildLeafGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.18, 0.34, 3, 5);
  geo.translate(0, 0.17, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = THREE.MathUtils.clamp(y / 0.34, 0, 1);
    const arch = -Math.pow(v, 1.8) * 0.11;
    const vFold = Math.abs(x) * 0.18;
    pos.setZ(i, arch + vFold);
  }
  geo.computeVertexNormals();
  return normalizeGeometry(geo);
}

/** Cluster of 3 curved grass blades for dense lush meadows */
export function buildGrassClumpGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const angles = [0, 2.09, 4.18];
  const heights = [0.46, 0.38, 0.52];
  const bends = [0.13, 0.16, 0.1];

  for (let b = 0; b < 3; b++) {
    const h = heights[b];
    const g = new THREE.PlaneGeometry(0.055, h, 1, 4);
    g.translate(0, h * 0.5, 0);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = THREE.MathUtils.clamp(y / h, 0, 1);
      const x = pos.getX(i) * (1 - t * 0.92);
      const z = Math.pow(t, 1.9) * bends[b];
      pos.setXYZ(i, x, y, z);
    }
    g.rotateY(angles[b]);
    g.translate(Math.cos(angles[b]) * 0.04, 0, Math.sin(angles[b]) * 0.04);
    g.computeVertexNormals();
    parts.push(g);
  }
  return normalizeGeometry(mergeGeometries(parts, false)!);
}

function normalizeGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.deleteAttribute('tangent');
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}

/**
 * Adds gentle organic wind sway to a MeshStandardMaterial via `onBeforeCompile`.
 * Keeps full PBR lighting, shadows, and instance color tinting intact!
 */
export function applyWindShader(
  mat: THREE.MeshStandardMaterial,
  wind: SharedWindUniform,
  amplitude = 0.045,
  freq = 1.6,
  useHeightMask = true,
): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = wind.uTime;
    shader.uniforms.uWindAmp = { value: amplitude };
    shader.uniforms.uWindFreq = { value: freq };
    shader.uniforms.uUseHeight = { value: useHeightMask ? 1.0 : 0.0 };

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uWindTime;
      uniform float uWindAmp;
      uniform float uWindFreq;
      uniform float uUseHeight;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 instPos = vec3(0.0);
      #endif
      float wPhase = uWindTime * uWindFreq + instPos.x * 0.43 + instPos.z * 0.37;
      float hMask = mix(1.0, clamp(transformed.y * 2.2, 0.0, 1.0), uUseHeight);
      transformed.x += sin(wPhase) * uWindAmp * hMask;
      transformed.z += cos(wPhase * 0.81 + 1.3) * uWindAmp * 0.72 * hMask;`,
    );
  };
  mat.customProgramCacheKey = () => `wind-${amplitude.toFixed(3)}-${freq.toFixed(2)}-${useHeightMask ? 1 : 0}`;
}

/**
 * Helper collector that batches thousands of flowers of each species into just
 * 4 draw calls (+ centers + leaves + stems)!
 */
export class FlowerFieldBuilder {
  private roses: Array<{ m: THREE.Matrix4; c: THREE.Color }> = [];
  private dahlias: Array<{ m: THREE.Matrix4; c: THREE.Color }> = [];
  private daisies: Array<{ m: THREE.Matrix4; c: THREE.Color; center: THREE.Color }> = [];
  private lilies: Array<{ m: THREE.Matrix4; c: THREE.Color; center: THREE.Color }> = [];
  private leaves: Array<{ m: THREE.Matrix4; c: THREE.Color }> = [];
  private stems: Array<{ m: THREE.Matrix4; c: THREE.Color }> = [];

  private tmpObj = new THREE.Object3D();

  addFlower(spec: FlowerSpec, addStem = false, stemHeight = 0.45): void {
    const scale = spec.scale ?? 1;
    const rot = spec.rotation ?? new THREE.Euler();

    this.tmpObj.position.copy(spec.position);
    this.tmpObj.rotation.copy(rot);
    this.tmpObj.scale.setScalar(scale);
    this.tmpObj.updateMatrix();
    const mat = this.tmpObj.matrix.clone();
    const col = new THREE.Color(spec.color);

    if (spec.type === 'rose') {
      this.roses.push({ m: mat, c: col });
    } else if (spec.type === 'dahlia') {
      this.dahlias.push({ m: mat, c: col });
    } else if (spec.type === 'daisy') {
      this.daisies.push({
        m: mat,
        c: col,
        center: new THREE.Color(spec.centerColor ?? '#f2be42'),
      });
    } else {
      this.lilies.push({
        m: mat,
        c: col,
        center: new THREE.Color(spec.centerColor ?? '#e59d34'),
      });
    }

    if (addStem) {
      this.tmpObj.position.set(
        spec.position.x,
        spec.position.y - stemHeight * 0.5,
        spec.position.z,
      );
      this.tmpObj.rotation.set(rot.x * 0.2, rot.y, rot.z * 0.2);
      this.tmpObj.scale.set(scale * 0.85, stemHeight, scale * 0.85);
      this.tmpObj.updateMatrix();
      this.stems.push({ m: this.tmpObj.matrix.clone(), c: new THREE.Color('#2c5827') });
    }
  }

  addLeaf(pos: THREE.Vector3, rot: THREE.Euler, scale: number, tint = '#ffffff'): void {
    this.tmpObj.position.copy(pos);
    this.tmpObj.rotation.copy(rot);
    this.tmpObj.scale.setScalar(scale);
    this.tmpObj.updateMatrix();
    this.leaves.push({ m: this.tmpObj.matrix.clone(), c: new THREE.Color(tint) });
  }

  buildGroup(
    petalTex: THREE.CanvasTexture,
    leafTex: THREE.CanvasTexture,
    wind: SharedWindUniform,
  ): THREE.Group {
    const group = new THREE.Group();
    group.name = 'volumetric-flower-garden';

    const makeFlowerMat = (rough = 0.58, emissiveStrength = 0.24) => {
      const m = new THREE.MeshStandardMaterial({
        map: petalTex,
        alphaTest: 0.14,
        transparent: false,
        side: THREE.DoubleSide,
        roughness: rough,
        metalness: 0.0,
        emissive: new THREE.Color('#472c38'),
        emissiveIntensity: emissiveStrength,
      });
      applyWindShader(m, wind, 0.025, 1.45, false);
      return m;
    };

    const populate = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      items: Array<{ m: THREE.Matrix4; c: THREE.Color }>,
      name: string,
      castShadow = false,
    ) => {
      if (items.length === 0) return;
      const im = new THREE.InstancedMesh(geo, mat, items.length);
      im.name = name;
      im.castShadow = castShadow;
      im.receiveShadow = true;
      for (let i = 0; i < items.length; i++) {
        im.setMatrixAt(i, items[i].m);
        im.setColorAt(i, items[i].c);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      group.add(im);
    };

    populate(buildRoseHeadGeometry(), makeFlowerMat(0.56, 0.22), this.roses, 'inst-roses');
    populate(buildDahliaHeadGeometry(), makeFlowerMat(0.52, 0.22), this.dahlias, 'inst-dahlias');
    populate(buildDaisyHeadGeometry(), makeFlowerMat(0.62, 0.18), this.daisies, 'inst-daisies');
    populate(buildLilyHeadGeometry(), makeFlowerMat(0.46, 0.24), this.lilies, 'inst-lilies');

    // Pollen centers for daisies & lilies
    const centerGeo = new THREE.SphereGeometry(0.056, 8, 6);
    centerGeo.scale(1, 0.58, 1);
    const centerMat = new THREE.MeshStandardMaterial({
      roughness: 0.85,
      metalness: 0.0,
      emissive: new THREE.Color('#3b2404'),
      emissiveIntensity: 0.18,
    });
    applyWindShader(centerMat, wind, 0.028, 1.45, false);

    const allCenters = [
      ...this.daisies.map((d) => ({ m: d.m, c: d.center })),
      ...this.lilies.map((d) => ({ m: d.m, c: d.center })),
    ];
    populate(centerGeo, centerMat, allCenters, 'inst-pollen-centers');

    // Lush veined botanical leaves
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.65,
      metalness: 0.04,
    });
    applyWindShader(leafMat, wind, 0.036, 1.35, true);
    populate(buildLeafGeometry(), leafMat, this.leaves, 'inst-leaves');

    // Stems
    const stemGeo = new THREE.CylinderGeometry(0.011, 0.016, 1.0, 5);
    const stemMat = new THREE.MeshStandardMaterial({
      color: '#2e5d28',
      roughness: 0.85,
    });
    populate(stemGeo, stemMat, this.stems, 'inst-stems');

    return group;
  }
}
