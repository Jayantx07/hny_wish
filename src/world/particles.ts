import * as THREE from 'three';

/**
 * Rich atmospheric & celebratory particle systems:
 * - Pulsing golden fireflies floating gracefully around the garden
 * - Rising heart sparkles for Hug / Kiss / Propose / Bench cuddle
 * - 3D drifting flower petals & blossoms (intensifies at midnight & sunrise!)
 * - Multi-stage realistic 3D Fireworks (spherical chrysanthemums, golden willow
 *   droop trails, heart-shaped bursts, crackle sparks!)
 * - Fountain sparklers erupting around the central mound at midnight
 * - Graceful animated butterflies in golden sunrise mode
 */

interface Spark {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  col: THREE.Color;
  life: number;
  maxLife: number;
  gravity: number;
  size: number;
}

interface HeartPart {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface ParticleFX {
  group: THREE.Group;
  spawnFirework: (origin?: THREE.Vector3, isHeart?: boolean) => void;
  spawnHeart: (origin: THREE.Vector3) => void;
  spawnFountainBurst: () => void;
  spawnStepPetal: (pos: THREE.Vector3) => void;
  setCelebrationLevel: (level: number) => void;
  update: (dt: number, time: number, sunrise: number, camPos?: THREE.Vector3) => void;
}

const FW_COLORS = [
  '#ff6ba0', '#ffd275', '#ff477e', '#8ce0ff',
  '#d299ff', '#ff9966', '#fff6dc', '#72f2c8',
];

export function createParticleFX(
  petalTex: THREE.CanvasTexture,
  glowTex: THREE.CanvasTexture,
  heartTex: THREE.CanvasTexture,
  onFireworkBoom?: () => void,
): ParticleFX {
  const group = new THREE.Group();
  group.name = 'garden-particles';

  // ---- 1. Pulsing Golden Fireflies ----
  const ffCount = 150;
  const ffPositions = new Float32Array(ffCount * 3);
  const ffPhases = new Float32Array(ffCount);
  const ffBase = new Float32Array(ffCount * 3);

  for (let i = 0; i < ffCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 3.5 + Math.random() * 18.5;
    const x = Math.sin(a) * r;
    const y = 0.55 + Math.random() * 4.2;
    const z = Math.cos(a) * r;
    ffBase[i * 3] = x;
    ffBase[i * 3 + 1] = y;
    ffBase[i * 3 + 2] = z;
    ffPositions[i * 3] = x;
    ffPositions[i * 3 + 1] = y;
    ffPositions[i * 3 + 2] = z;
    ffPhases[i] = Math.random() * Math.PI * 2;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = new THREE.PointsMaterial({
    map: glowTex,
    color: '#ffe08a',
    size: 0.34,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  group.add(fireflies);

  // ---- 2. Falling 3D Flower Petals (always softly present, dense during celebration & sunrise!) ----
  const petalCount = 260;
  const petalGeo = new THREE.PlaneGeometry(0.18, 0.22);
  const petalMat = new THREE.MeshBasicMaterial({
    map: petalTex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const petalIM = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalData = Array.from({ length: petalCount }, () => ({
    x: (Math.random() - 0.5) * 38,
    y: Math.random() * 18,
    z: (Math.random() - 0.5) * 38,
    vx: (Math.random() - 0.5) * 0.65,
    vy: -(0.75 + Math.random() * 1.15),
    vz: (Math.random() - 0.5) * 0.65,
    rx: Math.random() * Math.PI * 2,
    ry: Math.random() * Math.PI * 2,
    rz: Math.random() * Math.PI * 2,
    s: 0.6 + Math.random() * 1.05,
    phase: Math.random() * Math.PI * 2,
  }));
  const petalPalette = ['#ff5a88', '#ff9ebb', '#ffd8e4', '#f7b267', '#e0245e', '#fff6ed', '#f5c76b'];
  for (let i = 0; i < petalCount; i++) {
    petalIM.setColorAt(i, new THREE.Color(petalPalette[i % petalPalette.length]));
  }
  if (petalIM.instanceColor) petalIM.instanceColor.needsUpdate = true;
  group.add(petalIM);

  // ---- 3. Pooled Fireworks & Mound Fountain Sparklers ----
  const MAX_SPARKS = 1400;
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkCol = new Float32Array(MAX_SPARKS * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.92,
    vertexColors: true,
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.frustumCulled = false;
  group.add(sparkPoints);
  const sparks: Spark[] = [];

  const spawnFirework = (customOrigin?: THREE.Vector3, isHeart = false) => {
    const origin =
      customOrigin?.clone() ??
      new THREE.Vector3(
        (Math.random() - 0.5) * 26,
        9.5 + Math.random() * 9.0,
        -12 - Math.random() * 18,
      );
    const baseHex = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const secondaryHex = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const colA = new THREE.Color(baseHex);
    const colB = new THREE.Color(secondaryHex);
    const count = isHeart ? 72 : 84;

    if (onFireworkBoom) onFireworkBoom();

    for (let i = 0; i < count; i++) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      let dir: THREE.Vector3;
      if (isHeart) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        dir = new THREE.Vector3(hx * 0.055, hy * 0.055, (Math.random() - 0.5) * 0.14);
      } else {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const speed = 0.72 + Math.random() * 0.35;
        dir = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
        );
      }
      const speedMul = isHeart ? 8.2 : 6.4 + Math.random() * 2.2;
      sparks.push({
        pos: origin.clone(),
        vel: dir.multiplyScalar(speedMul),
        col: i % 3 === 0 ? colB.clone() : colA.clone(),
        life: 0,
        maxLife: 1.45 + Math.random() * 0.85,
        gravity: 3.1,
        size: 1,
      });
    }
  };

  const spawnFountainBurst = () => {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const base = new THREE.Vector3(Math.sin(a) * 3.15, 0.2, Math.cos(a) * 3.15);
      for (let i = 0; i < 6; i++) {
        if (sparks.length >= MAX_SPARKS) sparks.shift();
        sparks.push({
          pos: base.clone(),
          vel: new THREE.Vector3(
            Math.sin(a) * 0.6 + (Math.random() - 0.5) * 1.1,
            4.6 + Math.random() * 3.4,
            Math.cos(a) * 0.6 + (Math.random() - 0.5) * 1.1,
          ),
          col: new THREE.Color(i % 2 === 0 ? '#fff4cc' : '#ffbf66'),
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          gravity: 8.5,
          size: 1,
        });
      }
    }
  };

  const spawnStepPetal = (pos: THREE.Vector3) => {
    for (let i = 0; i < 2; i++) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      sparks.push({
        pos: new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.45, 0.14, pos.z + (Math.random() - 0.5) * 0.45),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.1 + Math.random() * 0.9, (Math.random() - 0.5) * 0.9),
        col: new THREE.Color(i === 0 ? '#ffb3c6' : '#ffe2a0'),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.3,
        gravity: 2.2,
        size: 1,
      });
    }
  };

  // ---- 4. Rising Floating Hearts ----
  const hearts: HeartPart[] = [];
  const spawnHeart = (origin: THREE.Vector3) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: heartTex,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      }),
    );
    sp.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.45, 0.25, (Math.random() - 0.5) * 0.25));
    const s = 0.26 + Math.random() * 0.18;
    sp.scale.set(s, s, 1);
    group.add(sp);
    hearts.push({
      sprite: sp,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.35, 0.9 + Math.random() * 0.45, (Math.random() - 0.5) * 0.35),
      life: 0,
      maxLife: 1.85,
    });
  };

  // ---- 5. Sunrise Butterflies ----
  const bfCount = 14;
  const wingGeo = new THREE.PlaneGeometry(0.18, 0.14);
  wingGeo.translate(0.09, 0, 0);
  const butterflies = Array.from({ length: bfCount }, (_, i) => {
    const g = new THREE.Group();
    const col = new THREE.Color(i % 2 === 0 ? '#ffcf7d' : '#ff9ec0');
    const wm = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const wL = new THREE.Mesh(wingGeo, wm);
    const wR = new THREE.Mesh(wingGeo, wm);
    wR.rotation.y = Math.PI;
    g.add(wL, wR);
    g.visible = false;
    group.add(g);
    return { g, wL, wR, a: (i / bfCount) * Math.PI * 2, r: 4.5 + Math.random() * 11, y: 1.0 + Math.random() * 2.1, phase: i * 1.3 };
  });

  let celebrationLevel = 0.18; // gentle sparse petals initially, 1.0 in finale!
  const dummy = new THREE.Object3D();

  return {
    group,
    spawnFirework,
    spawnHeart,
    spawnFountainBurst,
    spawnStepPetal,
    setCelebrationLevel: (level: number) => {
      celebrationLevel = level;
    },
    update: (dt, time, sunrise, camPos) => {
      // Update fireflies
      const fp = ffGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ffCount; i++) {
        const ph = ffPhases[i];
        fp.setXYZ(
          i,
          ffBase[i * 3] + Math.sin(time * 0.55 + ph) * 0.85,
          ffBase[i * 3 + 1] + Math.sin(time * 0.9 + ph * 1.4) * 0.48,
          ffBase[i * 3 + 2] + Math.cos(time * 0.5 + ph * 0.8) * 0.85,
        );
      }
      fp.needsUpdate = true;
      ffMat.opacity = (0.78 + Math.sin(time * 2.2) * 0.16) * (1 - sunrise * 0.55);

      // Falling petals
      const visibleCount = Math.floor(petalCount * (0.14 + celebrationLevel * 0.86));
      for (let i = 0; i < petalCount; i++) {
        if (i >= visibleCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          petalIM.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const p = petalData[i];
        p.x += (p.vx + Math.sin(time * 0.9 + p.phase) * 0.48) * dt;
        p.y += p.vy * dt * (0.7 + celebrationLevel * 0.55);
        p.z += (p.vz + Math.cos(time * 0.8 + p.phase) * 0.42) * dt;
        p.rx += dt * 1.8;
        p.ry += dt * 1.1;
        p.rz += dt * 1.4;
        if (p.y < -0.2) {
          p.y = 14 + Math.random() * 6;
          p.x = (Math.random() - 0.5) * 34;
          p.z = (Math.random() - 0.5) * 34;
        }
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rx, p.ry, p.rz);
        // Hide falling petals too close to the camera lens so no giant flat slabs block the view!
        const camDist = camPos ? Math.hypot(p.x - camPos.x, p.y - camPos.y, p.z - camPos.z) : 99;
        const nearFade = THREE.MathUtils.clamp((camDist - 2.6) / 1.8, 0, 1);
        dummy.scale.setScalar(p.s * nearFade);
        dummy.updateMatrix();
        petalIM.setMatrixAt(i, dummy.matrix);
      }
      petalIM.instanceMatrix.needsUpdate = true;

      // Update sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.vel.y -= s.gravity * dt;
        s.vel.multiplyScalar(0.985);
        s.pos.addScaledVector(s.vel, dt);
      }
      for (let i = 0; i < MAX_SPARKS; i++) {
        if (i < sparks.length) {
          const s = sparks[i];
          const fade = Math.pow(Math.max(0, 1 - s.life / s.maxLife), 1.4);
          sparkPos[i * 3] = s.pos.x;
          sparkPos[i * 3 + 1] = s.pos.y;
          sparkPos[i * 3 + 2] = s.pos.z;
          sparkCol[i * 3] = s.col.r * fade * 1.4;
          sparkCol[i * 3 + 1] = s.col.g * fade * 1.4;
          sparkCol[i * 3 + 2] = s.col.b * fade * 1.4;
        } else {
          sparkPos[i * 3 + 1] = -999;
        }
      }
      (sparkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (sparkGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;

      // Rising hearts
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.life += dt;
        if (h.life >= h.maxLife) {
          group.remove(h.sprite);
          (h.sprite.material as THREE.SpriteMaterial).dispose();
          hearts.splice(i, 1);
          continue;
        }
        const t = h.life / h.maxLife;
        h.sprite.position.addScaledVector(h.vel, dt);
        h.sprite.position.x += Math.sin(time * 5 + i) * dt * 0.25;
        (h.sprite.material as THREE.SpriteMaterial).opacity = Math.sin((1 - t) * Math.PI * 0.5);
      }

      // Sunrise butterflies gently fluttering
      const bfShow = sunrise > 0.45;
      for (const b of butterflies) {
        b.g.visible = bfShow;
        if (!bfShow) continue;
        const ang = b.a + time * 0.22;
        b.g.position.set(
          Math.sin(ang) * b.r,
          b.y + Math.sin(time * 2.4 + b.phase) * 0.45,
          Math.cos(ang) * b.r,
        );
        b.g.rotation.y = ang + Math.PI * 0.5;
        const flap = Math.sin(time * 18 + b.phase) * 0.85;
        b.wL.rotation.z = flap;
        b.wR.rotation.z = -flap;
      }
    },
  };
}
