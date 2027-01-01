import * as THREE from 'three';

/**
 * Charming Pixar-inspired 3D Couple holding hands!
 * - Him: tailored royal blue blazer, crisp white shirt & bow tie, dark trousers,
 *   leather boots, sculpted wavy dark hair, warm skin, glossy blinking eyes.
 * - Her (Kashish): crimson pleated dress with cream lace neckline & waist sash,
 *   back ribbon bow, dark leggings, ankle boots, lush layered flowing brown hair
 *   with pearl hairpin, rosy cheeks, glossy blinking eyes.
 *
 * Supports: Idle, Walk, Run, Jump, Sit & Cuddle on bench, and all 8 Emotes:
 * 1 Hug · 2 Kiss · 3 Propose (with glowing diamond ring box!) · 4 Dance ·
 * 5 Spin · 6 High five · 7 Wave · 8 Crackers
 */

export type CoupleEmote =
  | 'none'
  | 'hug'
  | 'kiss'
  | 'propose'
  | 'dance'
  | 'spin'
  | 'highfive'
  | 'wave'
  | 'crackers';

interface PersonRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  forearmL: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shinL?: THREE.Group;
  shinR?: THREE.Group;
  bootL?: THREE.Mesh;
  bootR?: THREE.Mesh;
  eyeOpenL: THREE.Group;
  eyeOpenR: THREE.Group;
  eyeHappyL: THREE.Mesh;
  eyeHappyR: THREE.Mesh;
  smile: THREE.Mesh;
  kissMouth: THREE.Group;
  hairBack?: THREE.Group;
  ringBox?: THREE.Group;
}

function makeRoundedFaceEyes(parentHead: THREE.Group): {
  eyeOpenL: THREE.Group;
  eyeOpenR: THREE.Group;
  eyeHappyL: THREE.Mesh;
  eyeHappyR: THREE.Mesh;
  smile: THREE.Mesh;
  kissMouth: THREE.Group;
} {
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#2b1b15', roughness: 0.08 });
  const gleamMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshStandardMaterial({ color: '#2e1d17', roughness: 0.85 });

  const makeEye = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.115, 0.03, 0.255);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), whiteMat);
    sclera.scale.set(0.95, 1.08, 0.55);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), irisMat);
    pupil.position.set(0, -0.004, 0.022);
    pupil.scale.set(1, 1.05, 0.55);
    const gleam = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), gleamMat);
    gleam.position.set(0.012, 0.014, 0.038);
    g.add(sclera, pupil, gleam);

    // Subtle arched eyebrow
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.068, 4, 6), browMat);
    brow.rotation.z = Math.PI / 2 - side * 0.12;
    brow.position.set(side * 0.115, 0.118, 0.262);
    parentHead.add(brow);
    parentHead.add(g);
    return g;
  };

  const makeHappyArc = (side: -1 | 1) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.012, 6, 12, Math.PI),
      browMat,
    );
    arc.position.set(side * 0.115, 0.025, 0.275);
    arc.visible = false;
    parentHead.add(arc);
    return arc;
  };

  // Rosy cheeks
  const cheekMat = new THREE.MeshBasicMaterial({
    color: '#ff96a8',
    transparent: true,
    opacity: 0.34,
  });
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.CircleGeometry(0.056, 12), cheekMat);
    ch.position.set(s * 0.185, -0.045, 0.238);
    ch.rotation.y = s * 0.52;
    parentHead.add(ch);
  }

  // Cute button nose & warm smile
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.023, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#c48664', roughness: 0.65 }),
  );
  nose.scale.set(1, 0.82, 0.65);
  nose.position.set(0, -0.015, 0.284);
  parentHead.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.011, 6, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#8f4448', roughness: 0.6 }),
  );
  smile.position.set(0, -0.072, 0.258);
  smile.rotation.z = Math.PI;
  parentHead.add(smile);

  // Sculpted 3D puckered kiss lips (shown clearly during the Kiss emote!)
  const kissMouth = new THREE.Group();
  const lipMat = new THREE.MeshStandardMaterial({
    color: '#c94c62',
    roughness: 0.34,
    metalness: 0.05,
    emissive: '#3d1018',
    emissiveIntensity: 0.18,
  });
  const upperLip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), lipMat);
  upperLip.scale.set(1.25, 0.58, 0.92);
  upperLip.position.set(0, 0.014, 0);
  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), lipMat);
  lowerLip.scale.set(1.18, 0.62, 0.96);
  lowerLip.position.set(0, -0.014, 0.002);
  kissMouth.add(upperLip, lowerLip);
  kissMouth.position.set(0, -0.072, 0.282);
  kissMouth.visible = false;
  parentHead.add(kissMouth);

  return {
    eyeOpenL: makeEye(-1),
    eyeOpenR: makeEye(1),
    eyeHappyL: makeHappyArc(-1),
    eyeHappyR: makeHappyArc(1),
    smile,
    kissMouth,
  };
}

function buildBoy(): PersonRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#c98e6b', roughness: 0.58 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: '#2b70cc', roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#f8f6f2', roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#26344d', roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#6b3e24', roughness: 0.52 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#261a16', roughness: 0.68 });
  const goldBtnMat = new THREE.MeshStandardMaterial({ color: '#d8b46c', metalness: 0.65, roughness: 0.35 });

  // Torso (tailored blazer)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.58, 16), jacketMat);
  torso.position.y = 0.02;
  torso.scale.set(1.0, 1.0, 0.78);
  torso.castShadow = true;
  body.add(torso);

  // Crisp white shirt V-front & bowtie
  const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.08), shirtMat);
  shirtV.position.set(0, 0.12, 0.165);
  body.add(shirtV);

  const bow = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.048, 0.04),
    new THREE.MeshStandardMaterial({ color: '#d8b679', roughness: 0.55 }),
  );
  bow.position.set(0, 0.26, 0.195);
  body.add(bow);

  // Jacket buttons
  for (const by of [0.06, -0.08]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), goldBtnMat);
    b.position.set(0.04, by, 0.196);
    body.add(b);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 18), skinMat);
  skull.scale.set(0.98, 1.02, 0.94);
  skull.castShadow = true;
  head.add(skull);

  // Ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), skinMat);
    ear.position.set(s * 0.285, -0.01, 0);
    ear.scale.set(0.55, 1, 0.72);
    head.add(ear);
  }

  // Sculpted wavy hair volume tilted BACK so forehead & glossy eyes shine clearly!
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.308, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.46),
    hairMat,
  );
  hairCap.position.set(0, 0.055, -0.025);
  hairCap.rotation.x = -0.32;
  hairCap.scale.set(1.01, 1.0, 1.02);
  hairCap.castShadow = false;
  head.add(hairCap);

  // Back of head hair shell so back view looks full & lush
  const hairBackBoy = new THREE.Mesh(
    new THREE.SphereGeometry(0.306, 20, 14, Math.PI * 0.5, Math.PI, Math.PI * 0.12, Math.PI * 0.62),
    hairMat,
  );
  hairBackBoy.rotation.y = Math.PI * 0.5;
  hairBackBoy.position.set(0, 0.02, -0.02);
  head.add(hairBackBoy);

  const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), hairMat);
  quiff.position.set(-0.04, 0.28, 0.1);
  quiff.scale.set(1.38, 0.55, 0.9);
  quiff.rotation.z = -0.18;
  head.add(quiff);

  const eyes = makeRoundedFaceEyes(head);
  body.add(head);

  // Articulated arms: Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand (for real hugs & ring hold!)
  const makeArm = (side: -1 | 1) => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.25, 0.22, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), jacketMat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.17, 6, 10), jacketMat);
    upper.position.y = -0.11;
    upper.castShadow = true;

    const elbow = new THREE.Group();
    elbow.position.y = -0.22;
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), jacketMat);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.063, 0.14, 6, 10), jacketMat);
    fore.position.y = -0.095;
    fore.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 10), shirtMat);
    cuff.position.y = -0.19;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
    hand.position.y = -0.25;
    elbow.add(elbowJoint, fore, cuff, hand);

    ag.add(shoulder, upper, elbow);
    body.add(ag);
    return { ag, elbow };
  };
  const aL = makeArm(-1);
  const aR = makeArm(1);
  const armL = aL.ag;
  const armR = aR.ag;
  const forearmL = aL.elbow;
  const forearmR = aR.elbow;

  // Articulated legs: Hip -> Thigh -> Knee -> Shin -> Boot (so kneeling bends cleanly at 90 deg!)
  const makeLeg = (side: -1 | 1) => {
    const lg = new THREE.Group();
    lg.position.set(side * 0.11, -0.25, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.15, 6, 10), pantsMat);
    thigh.position.y = -0.14;
    thigh.castShadow = true;

    const kneeGroup = new THREE.Group();
    kneeGroup.position.y = -0.28;
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), pantsMat);
    const shinMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.15, 6, 10), pantsMat);
    shinMesh.position.y = -0.14;
    shinMesh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.24), bootMat);
    boot.position.set(0, -0.29, 0.045);
    boot.castShadow = true;
    kneeGroup.add(kneeCap, shinMesh, boot);

    lg.add(thigh, kneeGroup);
    body.add(lg);
    return { lg, kneeGroup, boot };
  };
  const lL = makeLeg(-1);
  const lR = makeLeg(1);
  const legL = lL.lg;
  const legR = lR.lg;
  const shinL = lL.kneeGroup;
  const shinR = lR.kneeGroup;
  const bootL = lL.boot;
  const bootR = lR.boot;

  // Velvet diamond ring box attached to right forearm hand!
  const ringBox = new THREE.Group();
  const boxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.095, 0.115),
    new THREE.MeshStandardMaterial({ color: '#8f1938', roughness: 0.6 }),
  );
  const ringBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.009, 6, 14),
    new THREE.MeshStandardMaterial({ color: '#f5d472', metalness: 0.9, roughness: 0.16 }),
  );
  ringBand.position.y = 0.068;
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.028, 0),
    new THREE.MeshStandardMaterial({
      color: '#eef9ff',
      emissive: '#cceeff',
      emissiveIntensity: 2.2,
      metalness: 0.25,
      roughness: 0.04,
    }),
  );
  diamond.position.y = 0.105;
  ringBox.add(boxMesh, ringBand, diamond);
  ringBox.position.set(0, -0.27, 0.085);
  ringBox.visible = false;
  forearmR.add(ringBox);

  return {
    root, body, head, armL, armR, forearmL, forearmR,
    legL, legR, shinL, shinR, bootL, bootR, ...eyes, ringBox,
  };
}

function buildGirl(): PersonRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.87;
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d49674', roughness: 0.56 });
  const dressMat = new THREE.MeshStandardMaterial({ color: '#cc1f42', roughness: 0.62 });
  const laceMat = new THREE.MeshStandardMaterial({ color: '#fff7ee', roughness: 0.72 });
  const leggingMat = new THREE.MeshStandardMaterial({ color: '#2b3248', roughness: 0.82 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#5c3825', roughness: 0.56 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#47281b', roughness: 0.58 });

  // Fitted upper bodice
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.17, 0.34, 16), dressMat);
  bodice.position.y = 0.14;
  bodice.scale.set(1, 1, 0.82);
  bodice.castShadow = true;
  body.add(bodice);

  // Flared pleated A-line skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.41, 0.52, 22), dressMat);
  skirt.position.y = -0.24;
  skirt.castShadow = true;
  body.add(skirt);

  // Cream lace trim hem & waistband sash
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.022, 8, 28), laceMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = -0.49;
  body.add(hem);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.18, 0.055, 18), laceMat);
  belt.position.y = 0.01;
  belt.scale.set(1.02, 1, 0.84);
  body.add(belt);

  // Cute ribbon bow tied on the back of the dress!
  const bowL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), laceMat);
  bowL.position.set(-0.075, 0.0, -0.17);
  bowL.scale.set(1.3, 0.65, 0.5);
  const bowR = bowL.clone();
  bowR.position.x = 0.075;
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.19, 0.018), laceMat);
  tailL.position.set(-0.042, -0.11, -0.18);
  tailL.rotation.z = 0.24;
  const tailR = tailL.clone();
  tailR.position.x = 0.042;
  tailR.rotation.z = -0.24;
  body.add(bowL, bowR, tailL, tailR);

  // Pearl neckline lace collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 20), laceMat);
  collar.rotation.x = Math.PI / 2 + 0.2;
  collar.position.set(0, 0.295, 0.02);
  body.add(collar);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.57, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.295, 22, 18), skinMat);
  skull.scale.set(0.98, 1.0, 0.94);
  skull.castShadow = true;
  head.add(skull);

  // Hair cap tilted neatly back above eyebrows so her sweet face shines brightly!
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairMat,
  );
  hairTop.position.set(0, 0.06, -0.025);
  hairTop.rotation.x = -0.34;
  hairTop.scale.set(1.02, 1.0, 1.04);
  hairTop.castShadow = false;
  head.add(hairTop);

  // Soft parted framing side-bangs
  for (const s of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), hairMat);
    bang.position.set(s * 0.175, 0.185, 0.195);
    bang.scale.set(1.18, 0.56, 0.72);
    bang.rotation.z = s * -0.45;
    head.add(bang);
  }

  const hairBack = new THREE.Group();
  hairBack.position.set(0, 0.08, -0.1);
  // Seamless overlapping dome + flowing layered mane (zero horizontal seam!)
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), hairMat);
  crown.position.set(0, -0.02, -0.02);
  crown.scale.set(1.04, 0.92, 0.75);
  const mane = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.35, 0.68, 20), hairMat);
  mane.position.set(0, -0.31, -0.03);
  mane.scale.set(1.03, 1, 0.64);
  mane.castShadow = false;
  hairBack.add(crown, mane);
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.42, 6, 10), hairMat);
    lock.position.set(s * 0.23, -0.22, 0.08);
    lock.rotation.z = s * -0.09;
    hairBack.add(lock);
  }
  head.add(hairBack);

  // Delicate pearl hairpin
  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#fff8ee', metalness: 0.3, roughness: 0.2 }),
  );
  pearl.position.set(0.24, 0.16, 0.18);
  head.add(pearl);

  const eyes = makeRoundedFaceEyes(head);
  body.add(head);

  // Articulated arms with elbows for warm hugging & kiss gestures
  const makeArm = (side: -1 | 1) => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.22, 0.22, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), dressMat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.16, 6, 10), dressMat);
    upper.position.y = -0.105;
    upper.castShadow = true;

    const elbow = new THREE.Group();
    elbow.position.y = -0.21;
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), dressMat);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.13, 6, 10), dressMat);
    fore.position.y = -0.09;
    fore.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.036, 10), laceMat);
    cuff.position.y = -0.18;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skinMat);
    hand.position.y = -0.24;
    elbow.add(elbowJoint, fore, cuff, hand);

    ag.add(shoulder, upper, elbow);
    body.add(ag);
    return { ag, elbow };
  };
  const aL = makeArm(-1);
  const aR = makeArm(1);
  const armL = aL.ag;
  const armR = aR.ag;
  const forearmL = aL.elbow;
  const forearmR = aR.elbow;

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const lg = new THREE.Group();
    lg.position.set(side * 0.095, -0.35, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.32, 6, 10), leggingMat);
    leg.position.y = -0.18;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.13, 0.22), bootMat);
    boot.position.set(0, -0.42, 0.04);
    boot.castShadow = true;
    lg.add(leg, boot);
    body.add(lg);
    return lg;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  return { root, body, head, armL, armR, forearmL, forearmR, legL, legR, ...eyes, hairBack };
}

export interface CoupleController {
  group: THREE.Group;
  position: THREE.Vector3;
  yaw: number;
  setSitting: (sit: boolean) => void;
  triggerEmote: (emote: CoupleEmote, duration?: number) => void;
  getEmote: () => CoupleEmote;
  update: (
    dt: number,
    time: number,
    moveSpeed: number,
    isRunning: boolean,
    jumpOffset: number,
  ) => { emitHeart: boolean; emitCrackers: boolean; worldCenter: THREE.Vector3 };
}

export function createCouple(): CoupleController {
  const group = new THREE.Group();
  group.name = 'romantic-couple';

  const boy = buildBoy();
  const girl = buildGirl();

  // Stand snugly side-by-side holding hands! Boy on left (-X), Girl on right (+X)
  boy.root.position.set(-0.37, 0, 0);
  girl.root.position.set(0.37, 0, 0);
  group.add(boy.root, girl.root);

  let sitting = false;
  let activeEmote: CoupleEmote = 'none';
  let emoteTimer = 0;
  let emoteElapsed = 0;
  let walkCycle = 0;
  let nextBlink = 2.6;
  let blinkDur = 0;

  const setHappyEyes = (happy: boolean) => {
    for (const p of [boy, girl]) {
      p.eyeOpenL.visible = !happy;
      p.eyeOpenR.visible = !happy;
      p.eyeHappyL.visible = happy;
      p.eyeHappyR.visible = happy;
    }
  };

  const setKissMouth = (kissing: boolean) => {
    for (const p of [boy, girl]) {
      p.smile.visible = !kissing;
      p.kissMouth.visible = kissing;
    }
  };

  const resetPoses = () => {
    boy.root.position.set(-0.37, 0, 0);
    girl.root.position.set(0.37, 0, 0);
    boy.root.rotation.set(0, 0, 0);
    girl.root.rotation.set(0, 0, 0);
    boy.body.position.y = 0.90;
    girl.body.position.y = 0.87;
    boy.body.rotation.set(0, 0, 0);
    girl.body.rotation.set(0, 0, 0);
    boy.head.rotation.set(0, 0, 0);
    girl.head.rotation.set(0, 0, 0);
    boy.forearmL.rotation.set(0, 0, 0);
    boy.forearmR.rotation.set(0, 0, 0);
    girl.forearmL.rotation.set(0, 0, 0);
    girl.forearmR.rotation.set(0, 0, 0);
    if (boy.shinL) boy.shinL.rotation.set(0, 0, 0);
    if (boy.shinR) boy.shinR.rotation.set(0, 0, 0);
    if (boy.bootL) boy.bootL.rotation.set(0, 0, 0);
    if (boy.bootR) boy.bootR.rotation.set(0, 0, 0);
    if (boy.ringBox) {
      boy.ringBox.visible = false;
      boy.ringBox.rotation.set(0, 0, 0);
    }
    setKissMouth(false);
  };

  let lastHeartEmit = 0;
  let lastCrackerEmit = 0;

  return {
    group,
    position: group.position,
    yaw: 0,
    setSitting: (sit: boolean) => {
      sitting = sit;
      if (sit) activeEmote = 'none';
    },
    triggerEmote: (emote: CoupleEmote, duration = 3.6) => {
      activeEmote = emote;
      emoteTimer = duration;
      emoteElapsed = 0;
      if (emote !== 'none') sitting = false;
      lastHeartEmit = 0;
      lastCrackerEmit = 0;
    },
    getEmote: () => activeEmote,
    update: (dt, time, moveSpeed, isRunning, jumpOffset) => {
      let emitHeart = false;
      let emitCrackers = false;

      if (activeEmote !== 'none') {
        emoteElapsed += dt;
        emoteTimer -= dt;
        if (emoteTimer <= 0) {
          activeEmote = 'none';
          resetPoses();
          setHappyEyes(false);
        }
      }

      // Natural blinking when eyes are open
      nextBlink -= dt;
      let blinking = false;
      if (nextBlink <= 0) {
        blinkDur += dt;
        blinking = blinkDur < 0.14;
        if (blinkDur >= 0.14) {
          blinkDur = 0;
          nextBlink = 2.4 + Math.random() * 3.0;
        }
      }

      // Flowing hair breeze sway for Kashish
      if (girl.hairBack) {
        girl.hairBack.rotation.x = 0.08 + (isRunning ? 0.28 : moveSpeed * 0.04) + Math.sin(time * 2.2) * 0.05;
        girl.hairBack.rotation.z = Math.sin(time * 1.4) * 0.04;
      }

      // ---- 1. Sitting & Cuddling on the Lakeside Bench ----
      if (sitting) {
        resetPoses();
        boy.root.position.set(-0.29, 0, -0.02);
        girl.root.position.set(0.28, 0, -0.02);
        boy.body.position.y = 0.72;
        girl.body.position.y = 0.69;
        // Legs bent forward on bench
        boy.legL.rotation.x = -1.42;
        boy.legR.rotation.x = -1.42;
        girl.legL.rotation.x = -1.42;
        girl.legR.rotation.x = -1.42;
        // Holding hands on lap + Kashish leaning her head affectionately on his shoulder!
        boy.armR.rotation.set(-0.35, 0, 0.34);
        boy.armL.rotation.set(-0.3, 0, -0.18);
        girl.armL.rotation.set(-0.35, 0, -0.34);
        girl.armR.rotation.set(-0.28, 0, 0.16);
        boy.head.rotation.set(0.06, 0.16, 0.1);
        girl.head.rotation.set(0.08, -0.18, 0.34);
        setHappyEyes(true);
        if (Math.sin(time * 2.1) > 0.96) emitHeart = true;
      }
      // ---- 2. Active Emote Animations ----
      else if (activeEmote !== 'none') {
        const e = emoteElapsed;
        resetPoses();

        if (activeEmote === 'hug') {
          // Warm cheek-to-shoulder embrace (offset slightly on Z so heads pass beside each other — clearly a HUG, never a kiss!)
          const inT = Math.min(1, e / 0.45);
          const ease = inT * inT * (3 - 2 * inT);
          const sway = Math.sin(e * 2.6) * 0.055 * ease;

          boy.root.position.set(
            THREE.MathUtils.lerp(-0.36, -0.22, ease),
            0,
            THREE.MathUtils.lerp(0, -0.15, ease),
          );
          girl.root.position.set(
            THREE.MathUtils.lerp(0.36, 0.22, ease),
            0,
            THREE.MathUtils.lerp(0, 0.15, ease),
          );
          boy.root.rotation.y = 1.56 * ease;
          girl.root.rotation.y = -1.56 * ease;

          // Gentle rocking hug sway + slight lean-in
          boy.body.rotation.set(0.06 * ease, 0, sway);
          girl.body.rotation.set(0.08 * ease, 0, sway);

          // Heads tuck warmly past each other onto opposite shoulders!
          boy.head.rotation.set(0.1 * ease, 0.34 * ease, -0.16 * ease);
          girl.head.rotation.set(0.15 * ease, 0.34 * ease, 0.2 * ease);

          // Both arms wrap snugly around each other's backs with real elbow bends!
          boy.armL.rotation.set(-1.18 * ease, 0.25 * ease, -0.52 * ease);
          boy.forearmL.rotation.set(-0.2 * ease, 0.95 * ease, 0);
          boy.armR.rotation.set(-1.18 * ease, -0.25 * ease, 0.52 * ease);
          boy.forearmR.rotation.set(-0.2 * ease, -0.95 * ease, 0);

          girl.armL.rotation.set(-1.26 * ease, 0.25 * ease, -0.48 * ease);
          girl.forearmL.rotation.set(-0.2 * ease, 0.9 * ease, 0);
          girl.armR.rotation.set(-1.26 * ease, -0.25 * ease, 0.48 * ease);
          girl.forearmR.rotation.set(-0.2 * ease, -0.9 * ease, 0);

          boy.legL.rotation.x = 0; boy.legR.rotation.x = 0;
          girl.legL.rotation.x = 0; girl.legR.rotation.x = 0;
          setHappyEyes(true);
          setKissMouth(false);
          if (e - lastHeartEmit > 0.48) { emitHeart = true; lastHeartEmit = e; }
        } else if (activeEmote === 'kiss') {
          // True romantic movie kiss: sculpted 3D rose lips meet cleanly in the open gap with head tilt!
          const inT = Math.min(1, e / 0.55);
          const ease = inT * inT * (3 - 2 * inT);
          const hold = Math.sin(Math.min(Math.PI, e * 0.95));
          const kissAmt = Math.min(1, ease * 0.85 + hold * 0.15);

          // Spaced so puckered lips (not skulls/noses!) touch dead-center at x = 0!
          boy.root.position.set(THREE.MathUtils.lerp(-0.42, -0.37, ease), 0, 0);
          girl.root.position.set(THREE.MathUtils.lerp(0.42, 0.37, ease), 0, 0);
          boy.root.rotation.y = 1.57;
          girl.root.rotation.y = -1.57;

          // Graceful upper-body lean towards each other
          boy.body.rotation.x = 0.13 * kissAmt;
          girl.body.rotation.x = 0.12 * kissAmt;

          // Opposite cinematic head tilts so noses gently pass & kissing lips meet clearly!
          boy.head.rotation.set(0.11 * kissAmt, 0, -0.14 * kissAmt);
          girl.head.rotation.set(-0.15 * kissAmt, 0, 0.14 * kissAmt);

          // Boy hands softly hold her waist; Kashish hands rest tenderly on his shoulders
          boy.armL.rotation.set(-0.82 * ease, 0.25 * ease, -0.28 * ease);
          boy.forearmL.rotation.set(-0.35 * ease, 0.55 * ease, 0);
          boy.armR.rotation.set(-0.82 * ease, -0.25 * ease, 0.28 * ease);
          boy.forearmR.rotation.set(-0.35 * ease, -0.55 * ease, 0);

          girl.armL.rotation.set(-1.32 * ease, 0.22 * ease, -0.22 * ease);
          girl.forearmL.rotation.set(-0.45 * ease, 0.5 * ease, 0);
          girl.armR.rotation.set(-1.32 * ease, -0.22 * ease, 0.22 * ease);
          girl.forearmR.rotation.set(-0.45 * ease, -0.5 * ease, 0);

          boy.legL.rotation.x = 0; boy.legR.rotation.x = 0;
          girl.legL.rotation.x = 0; girl.legR.rotation.x = 0;
          setHappyEyes(true);
          setKissMouth(true);
          if (e - lastHeartEmit > 0.36) { emitHeart = true; lastHeartEmit = e; }
        } else if (activeEmote === 'propose') {
          // Real anatomical one-knee kneel: left front foot flat + right knee bent 90 deg resting on pavers!
          const rawK = Math.min(1, e / 0.58);
          const k = rawK * rawK * (3 - 2 * rawK);

          boy.root.position.set(-0.56, 0, 0);
          girl.root.position.set(0.42, 0, 0);
          boy.root.rotation.y = 1.56;
          girl.root.rotation.y = -1.56;

          // Drop body straight down to y=0.61 so BOTH front boot sole AND kneeling knee kiss y=0.00!
          boy.body.position.y = THREE.MathUtils.lerp(0.90, 0.61, k);
          boy.body.rotation.x = 0.05 * k;

          // Left leg (front planted foot): thigh forward -90 deg, knee bent downward +90 deg!
          boy.legL.rotation.x = -1.56 * k;
          if (boy.shinL) boy.shinL.rotation.x = 1.56 * k;
          if (boy.bootL) boy.bootL.rotation.x = 0;

          // Right leg (kneeling on ground!): thigh straight vertical down, knee bent backward +90 deg!
          boy.legR.rotation.x = 0.02 * k;
          if (boy.shinR) boy.shinR.rotation.x = 1.55 * k;
          if (boy.bootR) boy.bootR.rotation.x = -0.18 * k;

          // Right arm offers glowing open ring box cleanly upward in the open gap between them!
          boy.armR.rotation.set(-1.38 * k, 0, 0.06);
          boy.forearmR.rotation.set(-0.22 * k, 0, 0);
          boy.armL.rotation.set(-0.58 * k, 0, -0.2);
          boy.forearmL.rotation.set(-0.5 * k, 0, 0);
          boy.head.rotation.x = -0.24 * k;
          if (boy.ringBox) {
            boy.ringBox.visible = true;
            // Counter-rotate box so velvet ring box & diamond sit upright facing Kashish!
            boy.ringBox.rotation.x = 1.55 * k;
          }

          // Kashish reacts joyfully with hands tucked happily over her heart/cheeks gazing down at him!
          girl.armL.rotation.set(-1.1 * k, 0.25 * k, -0.18 * k);
          girl.forearmL.rotation.set(-0.95 * k, 0.4 * k, 0);
          girl.armR.rotation.set(-1.1 * k, -0.25 * k, 0.18 * k);
          girl.forearmR.rotation.set(-0.95 * k, -0.4 * k, 0);
          girl.head.rotation.x = 0.2 * k;
          girl.body.position.y = 0.87 + Math.abs(Math.sin(e * 4.2)) * 0.04;
          girl.legL.rotation.x = 0; girl.legR.rotation.x = 0;
          setHappyEyes(true);
          setKissMouth(false);
          if (e - lastHeartEmit > 0.42) { emitHeart = true; lastHeartEmit = e; }
        } else if (activeEmote === 'dance') {
          const spin = e * 2.4;
          const r = 0.32;
          boy.root.position.set(Math.cos(spin) * -r, Math.abs(Math.sin(e * 5)) * 0.04, Math.sin(spin) * -r);
          girl.root.position.set(Math.cos(spin) * r, Math.abs(Math.sin(e * 5)) * 0.04, Math.sin(spin) * r);
          boy.root.rotation.y = -spin + Math.PI * 0.5;
          girl.root.rotation.y = -spin - Math.PI * 0.5;
          boy.armL.rotation.set(-0.9, 0, -0.45);
          boy.armR.rotation.set(-1.05, 0, 0.5);
          girl.armL.rotation.set(-1.05, 0, -0.5);
          girl.armR.rotation.set(-0.9, 0, 0.45);
          boy.legL.rotation.x = Math.sin(e * 5) * 0.28;
          boy.legR.rotation.x = -Math.sin(e * 5) * 0.28;
          girl.legL.rotation.x = -Math.sin(e * 5) * 0.28;
          girl.legR.rotation.x = Math.sin(e * 5) * 0.28;
          setHappyEyes(true);
          if (e - lastHeartEmit > 0.65) { emitHeart = true; lastHeartEmit = e; }
        } else if (activeEmote === 'spin') {
          const s = e * 6.4;
          boy.root.rotation.y = Math.sin(s * 0.3) * 0.3;
          girl.root.rotation.y = s;
          boy.armR.rotation.set(-1.6, 0, 0.35);
          girl.armL.rotation.set(-1.6, 0, -0.35);
          girl.armR.rotation.set(-0.5, 0, 0.72);
          boy.body.position.y = 0.92 + Math.abs(Math.sin(s)) * 0.04;
          girl.body.position.y = 0.87 + Math.abs(Math.sin(s)) * 0.08;
          boy.legL.rotation.x = 0; boy.legR.rotation.x = 0;
          girl.legL.rotation.x = 0.2; girl.legR.rotation.x = -0.2;
          setHappyEyes(true);
        } else if (activeEmote === 'highfive') {
          const slap = Math.abs(Math.sin(e * 4.5));
          boy.armR.rotation.set(-1.9 - slap * 0.4, 0, 0.62 - slap * 0.28);
          girl.armL.rotation.set(-1.9 - slap * 0.4, 0, -0.62 + slap * 0.28);
          boy.armL.rotation.set(0, 0, -0.18);
          girl.armR.rotation.set(0, 0, 0.18);
          boy.body.position.y = 0.92 + slap * 0.09;
          girl.body.position.y = 0.87 + slap * 0.09;
          boy.legL.rotation.x = 0; boy.legR.rotation.x = 0;
          girl.legL.rotation.x = 0; girl.legR.rotation.x = 0;
          setHappyEyes(true);
        } else if (activeEmote === 'wave') {
          const w = Math.sin(e * 9.0) * 0.38;
          boy.armL.rotation.set(0, 0, -2.35 + w);
          girl.armR.rotation.set(0, 0, 2.35 - w);
          boy.armR.rotation.set(0, 0, 0.34);
          girl.armL.rotation.set(0, 0, -0.34);
          boy.legL.rotation.x = 0; boy.legR.rotation.x = 0;
          girl.legL.rotation.x = 0; girl.legR.rotation.x = 0;
          setHappyEyes(true);
        } else if (activeEmote === 'crackers') {
          boy.armL.rotation.set(-0.2, 0, -2.2 + Math.sin(e * 8) * 0.18);
          girl.armR.rotation.set(-0.2, 0, 2.2 - Math.sin(e * 8) * 0.18);
          boy.armR.rotation.set(0, 0, 0.34);
          girl.armL.rotation.set(0, 0, -0.34);
          boy.head.rotation.x = -0.34;
          girl.head.rotation.x = -0.34;
          boy.legL.rotation.x = 0; boy.legR.rotation.x = 0;
          girl.legL.rotation.x = 0; girl.legR.rotation.x = 0;
          setHappyEyes(true);
          if (e - lastCrackerEmit > 0.72 && e < 2.8) {
            emitCrackers = true;
            lastCrackerEmit = e;
          }
        }
      }
      // ---- 3. Idle / Walk / Run / Jump Holding Hands ----
      else {
        resetPoses();
        setHappyEyes(false);
        const moving = moveSpeed > 0.08;
        if (moving) {
          walkCycle += dt * (isRunning ? 13.5 : 8.5);
          const swing = Math.sin(walkCycle) * (isRunning ? 0.72 : 0.44);
          const bounce = Math.abs(Math.cos(walkCycle)) * (isRunning ? 0.1 : 0.048);

          boy.body.position.y = 0.92 + bounce + jumpOffset;
          girl.body.position.y = 0.87 + bounce + jumpOffset;
          boy.body.rotation.x = isRunning ? 0.14 : 0.06;
          girl.body.rotation.x = isRunning ? 0.14 : 0.06;

          boy.legL.rotation.x = swing;
          boy.legR.rotation.x = -swing;
          girl.legL.rotation.x = -swing;
          girl.legR.rotation.x = swing;

          // Outer arms swing naturally, inner arms remain clasped holding hands!
          boy.armL.rotation.set(-swing * 0.7, 0, -0.14);
          girl.armR.rotation.set(swing * 0.7, 0, 0.14);
          boy.armR.rotation.set(-0.08 + swing * 0.12, 0, 0.42);
          girl.armL.rotation.set(-0.08 - swing * 0.12, 0, -0.42);
        } else {
          // Gentle alive breathing & sweet idle sway
          const breath = Math.sin(time * 1.9);
          boy.body.position.y = 0.92 + breath * 0.015 + jumpOffset;
          girl.body.position.y = 0.87 + Math.sin(time * 2.1 + 0.6) * 0.015 + jumpOffset;
          boy.legL.rotation.x = 0; boy.legR.rotation.x = 0;
          girl.legL.rotation.x = 0; girl.legR.rotation.x = 0;
          boy.armL.rotation.set(breath * 0.03, 0, -0.14);
          girl.armR.rotation.set(-breath * 0.03, 0, 0.14);
          // Clasped hands softly swaying
          boy.armR.rotation.set(0.05, 0, 0.42);
          girl.armL.rotation.set(0.05, 0, -0.42);
          boy.head.rotation.z = Math.sin(time * 0.8) * 0.035;
          girl.head.rotation.z = Math.sin(time * 0.9 + 1.0) * 0.04;
        }

        // Apply blink squish to open eyes
        const sy = blinking ? 0.12 : 1;
        boy.eyeOpenL.scale.y = sy;
        boy.eyeOpenR.scale.y = sy;
        girl.eyeOpenL.scale.y = sy;
        girl.eyeOpenR.scale.y = sy;
      }

      const worldCenter = new THREE.Vector3();
      group.getWorldPosition(worldCenter);
      worldCenter.y += 1.45;
      return { emitHeart, emitCrackers, worldCenter };
    },
  };
}
