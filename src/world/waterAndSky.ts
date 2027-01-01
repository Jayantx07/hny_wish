import * as THREE from 'three';

/**
 * Custom GLSL Sky Dome (Starry Midnight -> Twilight -> Golden-Rose Sunrise)
 * plus Shimmering Pond Water Shader (animated multi-octave ripples, Fresnel
 * moonlight & lamp reflections, underwater caustics, swimming koi fish, lotus
 * lily pads, floating paper candle lanterns, and miniature heart sailboats!).
 */

export interface SkyController {
  mesh: THREE.Mesh;
  moonGroup: THREE.Group;
  update: (time: number, sunriseProgress: number) => void;
}

export function createDynamicSky(moonTex: THREE.CanvasTexture, glowTex: THREE.CanvasTexture): SkyController {
  const skyGeo = new THREE.SphereGeometry(140, 40, 28);
  const uniforms = {
    uTime: { value: 0 },
    uSunrise: { value: 0 },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSunrise;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Deep romantic starry midnight indigo gradient
        vec3 nightZenith = vec3(0.012, 0.022, 0.088);
        vec3 nightMid    = vec3(0.032, 0.052, 0.175);
        vec3 nightHoriz  = vec3(0.095, 0.118, 0.275);
        vec3 nightCol = mix(nightHoriz, nightMid, smoothstep(0.0, 0.28, h));
        nightCol = mix(nightCol, nightZenith, smoothstep(0.22, 0.88, h));

        // Velvet twilight-lavender -> rose -> warm golden sunrise (keeps upper sky rich so fireworks POP!)
        vec3 dawnZenith = vec3(0.16, 0.14, 0.34);
        vec3 dawnMid    = vec3(0.56, 0.30, 0.42);
        vec3 dawnHoriz  = vec3(0.96, 0.58, 0.42);
        vec3 dawnCol = mix(dawnHoriz, dawnMid, smoothstep(0.0, 0.34, h));
        dawnCol = mix(dawnCol, dawnZenith, smoothstep(0.26, 0.86, h));

        vec3 col = mix(nightCol, dawnCol, uSunrise);

        // Soft glowing Milky Way band at night
        float milky = exp(-pow(abs(dir.x * 0.6 + dir.z * 0.45 - 0.1), 2.0) * 14.0) * smoothstep(0.05, 0.45, h);
        col += vec3(0.09, 0.11, 0.22) * milky * (1.0 - uSunrise) * 0.65;

        // Warm controlled rising sun glow low behind "2027" (-Z horizon!)
        vec3 sunDir = normalize(vec3(0.0, mix(-0.18, 0.09, uSunrise), -1.0));
        float sunDot = max(dot(dir, sunDir), 0.0001);
        float sunHalo = pow(sunDot, 12.0) * 0.48 + pow(sunDot, 72.0) * 0.72;
        float sunDisk = smoothstep(0.9968, 0.9986, sunDot);
        col += vec3(1.0, 0.64, 0.38) * sunHalo * smoothstep(0.1, 0.9, uSunrise);
        col += vec3(1.0, 0.90, 0.72) * sunDisk * smoothstep(0.35, 1.0, uSunrise) * 0.95;

        // Twinkling multi-layer starfield (fades softly as sun rises)
        float starVis = (1.0 - smoothstep(0.25, 0.85, uSunrise)) * smoothstep(0.04, 0.25, h);
        if (starVis > 0.01) {
          vec2 uv1 = dir.xz / (h + 0.18) * 18.0;
          vec2 cell = floor(uv1);
          vec2 f = fract(uv1) - 0.5;
          float rnd = hash(cell);
          if (rnd > 0.945) {
            float d = length(f - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.55);
            float twinkle = 0.62 + 0.38 * sin(uTime * (2.0 + rnd * 4.0) + rnd * 62.0);
            float core = smoothstep(0.09, 0.0, d) * twinkle;
            vec3 starCol = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.9, 0.76), fract(rnd * 13.7));
            col += starCol * core * starVis * 1.35;
          }
          // Finer background stars
          vec2 uv2 = dir.xz / (h + 0.25) * 38.0;
          vec2 c2 = floor(uv2);
          float r2 = hash(c2 + 19.3);
          if (r2 > 0.968) {
            float d2 = length(fract(uv2) - 0.5);
            float tw2 = 0.7 + 0.3 * sin(uTime * 3.0 + r2 * 40.0);
            col += vec3(0.92, 0.95, 1.0) * smoothstep(0.11, 0.0, d2) * tw2 * starVis * 0.72;
          }
        }

        // Soft drifting high-altitude clouds
        if (h > 0.02) {
          vec2 cuv = dir.xz / (h + 0.35) * 2.1 + vec2(uTime * 0.008, uTime * 0.003);
          float cl = noise(cuv) * 0.6 + noise(cuv * 2.3 + 4.1) * 0.4;
          cl = smoothstep(0.52, 0.85, cl) * smoothstep(0.02, 0.22, h) * (1.0 - smoothstep(0.6, 0.95, h));
          vec3 nightCloud = vec3(0.22, 0.25, 0.44);
          vec3 dawnCloud = mix(vec3(1.0, 0.74, 0.62), vec3(1.0, 0.92, 0.80), pow(sunDot, 3.0));
          col = mix(col, mix(nightCloud, dawnCloud, uSunrise), cl * 0.34);
        }

        // Subtle horizon mist blend
        vec3 mistCol = mix(vec3(0.14, 0.16, 0.32), vec3(0.96, 0.76, 0.66), uSunrise);
        col = mix(col, mistCol, smoothstep(0.08, 0.0, dir.y) * 0.65);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.name = 'dynamic-sky-dome';

  // Full luminous moon positioned high in open starry sky cleanly above-left of "Kashish"!
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-8, 44, -86);

  const moonSphere = new THREE.Mesh(
    new THREE.SphereGeometry(5.0, 32, 24),
    new THREE.MeshBasicMaterial({
      map: moonTex,
      color: new THREE.Color('#fffdf5'),
      fog: false,
    }),
  );
  moonGroup.add(moonSphere);

  const moonHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color('#dce8ff'),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(32, 32, 1);
  moonGroup.add(moonHalo);

  return {
    mesh,
    moonGroup,
    update: (time: number, sunrise: number) => {
      uniforms.uTime.value = time;
      uniforms.uSunrise.value = sunrise;
      const moonFade = 1 - THREE.MathUtils.smoothstep(sunrise, 0.14, 0.72);
      moonGroup.visible = moonFade > 0.02;
      moonHaloMat.opacity = 0.72 * moonFade;
      moonGroup.position.y = 44 - sunrise * 12;
      (moonSphere.material as THREE.MeshBasicMaterial).color
        .setHex(0xfffdf5)
        .lerp(new THREE.Color('#f0dce2'), sunrise);
    },
  };
}

export interface PondController {
  group: THREE.Group;
  update: (time: number, sunriseProgress: number) => void;
}

/** Builds the circular moat pond, custom GLSL reflective water, lotus pads, floating lanterns, sailboats & swimming koi */
export function createPond(
  innerR: number,
  outerR: number,
  glowTex: THREE.CanvasTexture,
  lanternPositions: THREE.Vector3[],
): PondController {
  const group = new THREE.Group();
  group.name = 'garden-pond';

  // Dark mossy basin under the water for realistic depth
  const bed = new THREE.Mesh(
    new THREE.RingGeometry(innerR - 0.5, outerR + 0.5, 96),
    new THREE.MeshStandardMaterial({
      color: '#0e1e2b',
      roughness: 0.95,
    }),
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = -0.35;
  group.add(bed);

  // Shimmering custom GLSL water surface
  const waterUniforms = {
    uTime: { value: 0 },
    uSunrise: { value: 0 },
  };
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: waterUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        float w = sin(wp.x * 1.15 + uTime * 1.4) * 0.015 + cos(wp.z * 1.3 - uTime * 1.1) * 0.012;
        wp.y += w;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSunrise;
      varying vec3 vWorldPos;

      float wave(vec2 p) {
        float w1 = sin(p.x * 1.4 + uTime * 1.2) * cos(p.y * 1.1 - uTime * 0.9);
        float w2 = sin(p.x * 3.1 - uTime * 1.7 + p.y * 2.4) * 0.5;
        float w3 = cos(p.y * 4.8 + uTime * 2.1 - p.x * 1.9) * 0.28;
        return (w1 + w2 + w3) * 0.35;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.14;
        float h0 = wave(p);
        float hx = wave(p + vec2(eps, 0.0));
        float hz = wave(p + vec2(0.0, eps));
        vec3 n = normalize(vec3((h0 - hx) * 1.45, 1.0, (h0 - hz) * 1.45));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(max(1.0 - max(dot(viewDir, n), 0.0), 0.0001), 3.4);

        // Deep glassy sapphire pond shifting warm plum-gold at sunrise
        vec3 deepNight = vec3(0.015, 0.038, 0.115);
        vec3 deepDawn  = vec3(0.14, 0.15, 0.28);
        vec3 baseCol = mix(deepNight, deepDawn, uSunrise);

        // Reflected sky tint
        vec3 skyNight = vec3(0.055, 0.105, 0.265);
        vec3 skyDawn  = vec3(0.76, 0.45, 0.46);
        vec3 reflectCol = mix(skyNight, skyDawn, uSunrise);
        vec3 col = mix(baseCol, reflectCol, fresnel * 0.65 + 0.08);

        // Delicate underwater caustics shimmer
        float caustic = pow(max(0.0001, sin(p.x * 2.6 + h0 * 3.0 + uTime * 0.8) * cos(p.y * 2.9 - uTime * 0.7)), 4.0);
        col += mix(vec3(0.12, 0.28, 0.48), vec3(0.78, 0.56, 0.42), uSunrise) * caustic * 0.22;

        // Moonlight / sunrise specular glitter on ripples
        vec3 lightDir = normalize(vec3(-0.18, 0.36, -0.9));
        vec3 halfV = normalize(lightDir + viewDir);
        float spec = pow(max(dot(n, halfV), 0.0001), 112.0);
        float glitter = pow(max(dot(n, normalize(vec3(-0.1, 0.55, -0.8) + viewDir)), 0.0001), 40.0) * 0.24;
        vec3 specCol = mix(vec3(0.88, 0.94, 1.0), vec3(1.0, 0.78, 0.56), uSunrise);
        col += specCol * (spec * 1.45 + glitter);

        // Soft warm golden light reflections from surrounding garden lamps & fairy lights
        float lampGlow = 0.0;
        for (int i = 0; i < 8; i++) {
          float a = float(i) * 0.785398;
          vec2 lp = vec2(sin(a), cos(a)) * 12.6;
          float d = length(p - lp);
          lampGlow += exp(-d * 0.24) * (0.7 + 0.3 * sin(d * 3.6 - uTime * 2.5 + h0 * 5.0));
        }
        col += vec3(1.0, 0.72, 0.36) * lampGlow * 0.36 * (1.0 - uSunrise * 0.4);

        // Subtle bank edge darkening/foam hint
        float r = length(p);
        float edgeDist = min(abs(r - ${innerR.toFixed(1)}), abs(r - ${outerR.toFixed(1)}));
        float edgeRing = smoothstep(0.65, 0.0, edgeDist);
        col += vec3(0.45, 0.58, 0.72) * edgeRing * 0.14;

        gl_FragColor = vec4(col, 0.88);
      }
    `,
  });

  const water = new THREE.Mesh(new THREE.RingGeometry(innerR - 0.15, outerR + 0.15, 112, 6), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.08;
  water.receiveShadow = true;
  group.add(water);

  // Floating lotus lily pads & pink water-lily blossoms
  const padGeo = new THREE.CircleGeometry(0.42, 16, 0.18, Math.PI * 1.88);
  const padMat = new THREE.MeshStandardMaterial({
    color: '#2c5f34',
    roughness: 0.48,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const lotusPetalGeo = new THREE.ConeGeometry(0.065, 0.18, 5);
  lotusPetalGeo.translate(0, 0.09, 0);
  const lotusMat = new THREE.MeshStandardMaterial({
    color: '#f7a4be',
    emissive: '#591e33',
    emissiveIntensity: 0.2,
    roughness: 0.45,
  });
  const padCount = 28;
  const pads: THREE.Mesh[] = [];
  for (let i = 0; i < padCount; i++) {
    const a = (i / padCount) * Math.PI * 2 + 0.19;
    // Skip right on the entrance south path corridor
    const deg = (((a * 180) / Math.PI) % 360 + 360) % 360;
    if (deg < 19 || deg > 341 || Math.abs(deg - 90) < 12 || Math.abs(deg - 270) < 12) continue;
    const r = innerR + 1.0 + ((i * 73) % 100) / 100 * (outerR - innerR - 2.0);
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.rotation.z = i * 1.7;
    const s = 0.62 + (i % 4) * 0.18;
    pad.scale.setScalar(s);
    pad.position.set(Math.sin(a) * r, -0.055, Math.cos(a) * r);
    group.add(pad);
    pads.push(pad);

    if (i % 3 === 0) {
      const lotus = new THREE.Group();
      for (let p = 0; p < 7; p++) {
        const pt = new THREE.Mesh(lotusPetalGeo, lotusMat);
        pt.rotation.y = (p / 7) * Math.PI * 2;
        pt.rotation.x = 0.85;
        lotus.add(pt);
      }
      lotus.position.set(Math.sin(a) * r + 0.08, -0.04, Math.cos(a) * r + 0.04);
      group.add(lotus);
    }
  }

  // Floating glowing paper water lanterns
  const lanternBodyGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.24, 6);
  const lanternBodyMat = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffb85c',
    emissiveIntensity: 1.9,
    roughness: 0.4,
  });
  const lanternBaseGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.04, 8);
  const lanternBaseMat = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.8 });

  const floatingLanterns: Array<{ g: THREE.Group; baseA: number; r: number; speed: number; phase: number }> = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.08;
    const deg = (((a * 180) / Math.PI) % 360 + 360) % 360;
    if (deg < 16 || deg > 344) continue;
    const r = innerR + 0.85 + ((i * 53) % 100) / 100 * (outerR - innerR - 1.7);
    const lg = new THREE.Group();
    const base = new THREE.Mesh(lanternBaseGeo, lanternBaseMat);
    const body = new THREE.Mesh(lanternBodyGeo, lanternBodyMat);
    body.position.y = 0.14;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#ffcc78',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.scale.set(1.2, 1.2, 1);
    glow.position.y = 0.18;
    lg.add(base, body, glow);
    lg.position.set(Math.sin(a) * r, -0.04, Math.cos(a) * r);
    group.add(lg);
    lanternPositions.push(lg.position);
    floatingLanterns.push({ g: lg, baseA: a, r, speed: 0.008 + (i % 3) * 0.004, phase: i * 1.1 });
  }

  // Cute miniature wooden sailboats with little pink heart sails!
  const boats: Array<{ g: THREE.Group; baseA: number; r: number; phase: number; speed: number }> = [];
  const sailHeartTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff9f2';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#e85a82';
    ctx.beginPath();
    ctx.moveTo(42, 92);
    ctx.bezierCurveTo(22, 76, 22, 58, 34, 58);
    ctx.bezierCurveTo(40, 58, 42, 65, 42, 65);
    ctx.bezierCurveTo(42, 65, 44, 58, 50, 58);
    ctx.bezierCurveTo(62, 58, 62, 76, 42, 92);
    ctx.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const boatConfigs = [
    { a: 1.05, r: 9.8, col: '#7b543c', speed: 0.025 },
    { a: 2.55, r: 10.6, col: '#9e684e', speed: 0.018 },
    { a: 4.35, r: 9.6, col: '#694635', speed: 0.022 },
  ];
  for (let i = 0; i < boatConfigs.length; i++) {
    const cfg = boatConfigs[i];
    const bg = new THREE.Group();
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-0.55, 0);
    hullShape.quadraticCurveTo(-0.4, -0.22, 0.0, -0.22);
    hullShape.quadraticCurveTo(0.4, -0.22, 0.58, 0);
    hullShape.lineTo(-0.55, 0);
    const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    hullGeo.translate(0, 0, -0.17);
    const hull = new THREE.Mesh(
      hullGeo,
      new THREE.MeshStandardMaterial({ color: cfg.col, roughness: 0.62 }),
    );
    hull.position.y = 0.22;
    bg.add(hull);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.026, 1.05, 6),
      new THREE.MeshStandardMaterial({ color: '#5c4030', roughness: 0.8 }),
    );
    mast.position.y = 0.56;
    bg.add(mast);

    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0.55, 0);
    sailShape.lineTo(0, 0.9);
    sailShape.closePath();
    const sailGeo = new THREE.ShapeGeometry(sailShape);
    const sail = new THREE.Mesh(
      sailGeo,
      new THREE.MeshStandardMaterial({ map: sailHeartTex, side: THREE.DoubleSide, roughness: 0.7 }),
    );
    sail.position.set(0.02, 0.14, 0);
    bg.add(sail);

    // Warm fairy bow light
    const bLight = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#ffe0a0',
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    bLight.scale.set(0.55, 0.55, 1);
    bLight.position.set(-0.5, 0.25, 0);
    bg.add(bLight);

    group.add(bg);
    boats.push({ g: bg, baseA: cfg.a, r: cfg.r, phase: i * 2.1, speed: cfg.speed });
  }

  // Shimmering Koi fish swimming peacefully beneath the ripples
  const koiGeo = new THREE.ConeGeometry(0.07, 0.42, 6);
  koiGeo.rotateX(Math.PI / 2);
  const koiMats = [
    new THREE.MeshStandardMaterial({ color: '#f56a38', emissive: '#6e2408', emissiveIntensity: 0.25, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#5c4b32', emissiveIntensity: 0.22, roughness: 0.35 }),
    new THREE.MeshStandardMaterial({ color: '#f7b239', emissive: '#6e4506', emissiveIntensity: 0.22, roughness: 0.35 }),
  ];
  const kois: Array<{ m: THREE.Mesh; a: number; r: number; speed: number; phase: number }> = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(koiGeo, koiMats[i % koiMats.length]);
    m.scale.set(1, 0.55, 1);
    group.add(m);
    kois.push({
      m,
      a: (i / 12) * Math.PI * 2,
      r: innerR + 1.1 + (i % 5) * 0.75,
      speed: 0.065 + (i % 4) * 0.02,
      phase: i * 1.4,
    });
  }

  return {
    group,
    update: (time: number, sunrise: number) => {
      waterUniforms.uTime.value = time;
      waterUniforms.uSunrise.value = sunrise;

      for (const fl of floatingLanterns) {
        const ang = fl.baseA + Math.sin(time * 0.08 + fl.phase) * 0.05;
        fl.g.position.set(
          Math.sin(ang) * fl.r,
          -0.04 + Math.sin(time * 1.4 + fl.phase) * 0.022,
          Math.cos(ang) * fl.r,
        );
        fl.g.rotation.y = time * 0.15 + fl.phase;
      }

      for (const b of boats) {
        const ang = b.baseA + Math.sin(time * b.speed + b.phase) * 0.24;
        const rr = b.r + Math.cos(time * b.speed * 1.6 + b.phase) * 0.35;
        b.g.position.set(
          Math.sin(ang) * rr,
          -0.02 + Math.sin(time * 1.6 + b.phase) * 0.025,
          Math.cos(ang) * rr,
        );
        b.g.rotation.y = ang + Math.PI * 0.5;
        b.g.rotation.z = Math.sin(time * 1.3 + b.phase) * 0.045;
      }

      for (const k of kois) {
        const ang = k.a + time * k.speed;
        const rr = k.r + Math.sin(time * 0.7 + k.phase) * 0.45;
        k.m.position.set(Math.sin(ang) * rr, -0.18, Math.cos(ang) * rr);
        k.m.rotation.y = ang + Math.PI * 0.5 + Math.sin(time * 6.5 + k.phase) * 0.14;
      }

      for (let i = 0; i < pads.length; i++) {
        pads[i].position.y = -0.055 + Math.sin(time * 1.1 + i) * 0.01;
      }
    },
  };
}
