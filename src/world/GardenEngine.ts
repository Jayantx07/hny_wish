import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SITE_CONFIG, type MonthMemory } from '../config';
import {
  createGlowTexture,
  createHeartTexture,
  createLeafTexture,
  createMoonTexture,
  createPetalTexture,
} from './textures';
import { createFloralNameSign, createMorphingYearSign } from './floralText';
import { createDynamicSky, createPond } from './waterAndSky';
import { buildGarden, GARDEN_METRICS, isOnBridge, isOnDock, type MemoryFrameInfo } from './garden';
import { createCouple, type CoupleEmote } from './characters';
import { createParticleFX } from './particles';
import { RomanticAudio } from './audio';
import type { SharedWindUniform } from './flowerSystem';

export type EngineMode =
  | 'opening'
  | 'exploring'
  | 'sitting'
  | 'countdown'
  | 'finale'
  | 'sunrise-exploring';

export interface ActivePrompt {
  kind: 'memory' | 'bench' | 'stand' | 'start-new-year' | 'read-letter';
  title?: string;
  subtitle?: string;
  cta: string;
  memoryIndex?: number;
}

export interface EngineSnapshot {
  mode: EngineMode;
  discoveredCount: number;
  totalMemories: number;
  allDiscovered: boolean;
  prompt: ActivePrompt | null;
  topToast: string | null;
  countdownValue: number | null;
  sunriseProgress: number;
  musicEnabled: boolean;
  activeEmote: CoupleEmote;
  showHint: boolean;
}

export interface OpenMemoryPayload {
  month: MonthMemory;
  photoUrl: string;
  isCustomPhoto: boolean;
  index: number;
  total: number;
}

export class GardenEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private audio = new RomanticAudio();

  private wind: SharedWindUniform = { uTime: { value: 0 } };
  private sky!: ReturnType<typeof createDynamicSky>;
  private pond!: ReturnType<typeof createPond>;
  private garden!: ReturnType<typeof buildGarden>;
  private yearSign!: ReturnType<typeof createMorphingYearSign>;
  private nameSign!: THREE.Group;
  private couple!: ReturnType<typeof createCouple>;
  private particles!: ReturnType<typeof createParticleFX>;

  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;

  private mode: EngineMode = 'opening';
  private rafId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;

  // Player & camera state
  private playerPos = new THREE.Vector3(0, 0, 15.8);
  private playerYaw = 0; // 0 faces +Z (towards camera in opening shot!)
  private camYaw = 0; // orbits behind couple along -Z when exploring
  private camPitch = 0.24;
  private camYawTarget = 0;
  private camPitchTarget = 0.24;
  private camDist = 6.2;
  private targetCamPos = new THREE.Vector3();
  private targetLookAt = new THREE.Vector3();
  private jumpY = 0;
  private jumpVel = 0;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private joyWasMoving = false;
  private joyRefYaw = 0;
  private autoFollowCamera = false;
  private pointerLocked = false;
  private hasHoverPos = false;
  private lastHoverX = 0;
  private lastHoverY = 0;
  private dragging = false;
  private dragPointerType = '';
  private lastPtrX = 0;
  private lastPtrY = 0;
  private activePtrId: number | null = null;
  private modalOpen = false;

  // Finale sequence timers
  private countdownTimer = 0;
  private lastCountdownShown: number | null = null;
  private finaleTimer = 0;
  private sunrise = 0;
  private targetSunrise = 0;
  private yearMorph = 0;
  private targetYearMorph = 0;
  private fireworkTicker = 0;
  private allDiscoveredBannerShown = false;
  private hintFadeTimer = 11;
  private stepPetalTimer = 0;

  // React sync callback
  private onSnapshot: (s: EngineSnapshot) => void;
  private onOpenMemory: (p: OpenMemoryPayload) => void;
  private onOpenLetter: () => void;
  private lastEmit = 0;
  private currentPrompt: ActivePrompt | null = null;
  private isDisposed = false;

  constructor(
    container: HTMLElement,
    onSnapshot: (s: EngineSnapshot) => void,
    onOpenMemory: (p: OpenMemoryPayload) => void,
    onOpenLetter: () => void,
    onProgress?: (pct: number) => void,
  ) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.onOpenMemory = onOpenMemory;
    this.onOpenLetter = onOpenLetter;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const isMobile = window.matchMedia('(max-width: 768px)').matches || 'ontouchstart' in window;

    // Renderer with ACES filmic tone mapping & soft shadows
    this.renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#0d1532', 0.0095);

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.15, 220);
    this.camera.position.set(0, 2.35, 24.4);
    this.camera.lookAt(0, 2.45, 9.5);

    // Subtle cinematic bloom post-processing
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.32,
      0.52,
      0.86,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    onProgress?.(20);
    this.buildLighting();

    const petalTex = createPetalTexture();
    const leafTex = createLeafTexture();
    const glowTex = createGlowTexture();
    const heartTex = createHeartTexture();
    const moonTex = createMoonTexture();
    onProgress?.(42);

    this.sky = createDynamicSky(moonTex, glowTex);
    this.scene.add(this.sky.mesh, this.sky.moonGroup);

    this.garden = buildGarden(petalTex, leafTex, glowTex, this.wind);
    this.scene.add(this.garden.group);
    onProgress?.(68);

    const lanternPts: THREE.Vector3[] = [];
    this.pond = createPond(GARDEN_METRICS.pondInnerR, GARDEN_METRICS.pondOuterR, glowTex, lanternPts);
    this.scene.add(this.pond.group);

    // Floating floral "Kashish" overhead at the grand floral arch!
    this.nameSign = createFloralNameSign(SITE_CONFIG.recipientName, petalTex, leafTex, this.wind);
    this.nameSign.position.set(0, 5.15, GARDEN_METRICS.archZ);
    this.updateResponsiveSignScale();
    this.scene.add(this.nameSign);

    // Morphing floating floral "2026" -> "2027" over the central mound!
    this.yearSign = createMorphingYearSign(
      SITE_CONFIG.fromYear,
      SITE_CONFIG.toYear,
      petalTex,
      leafTex,
      this.wind,
      3.18,
    );
    this.scene.add(this.yearSign.group);
    onProgress?.(85);

    this.couple = createCouple();
    this.couple.group.position.copy(this.playerPos);
    this.couple.group.rotation.y = this.playerYaw;
    this.scene.add(this.couple.group);

    this.particles = createParticleFX(petalTex, glowTex, heartTex, () => {
      this.audio.playFireworkBurst();
    });
    this.scene.add(this.particles.group);

    this.bindEvents();
    onProgress?.(100);
    this.emitSnapshot(true);

    this.clock.start();
    this.animate();
  }

  private buildLighting(): void {
    // Rich moonlit hemisphere bounce
    this.hemiLight = new THREE.HemisphereLight('#7894d8', '#223322', 0.68);
    this.scene.add(this.hemiLight);

    // Soft cool moon / warm sunrise directional key light casting gentle shadows
    this.keyLight = new THREE.DirectionalLight('#d0e0ff', 1.25);
    this.keyLight.position.set(8, 22, -16);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 70;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    // Soft warm front fill/rim so the couple's faces & hero arch blossoms glow crisply!
    this.rimLight = new THREE.DirectionalLight('#ffe4c4', 1.05);
    this.rimLight.position.set(-6, 8, 24);
    this.scene.add(this.rimLight);

    // Warm hero glow illuminating the central floral mound & 2026/2027 sculpture
    const centerGlow = new THREE.PointLight('#ffd2a6', 11.5, 18, 1.3);
    centerGlow.position.set(0, 3.0, 2.2);
    this.scene.add(centerGlow);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    el.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    el.addEventListener('wheel', this.handleWheel, { passive: false });
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  private updateResponsiveSignScale(): void {
    const aspect = this.camera.aspect;
    const s = aspect < 0.85 ? 0.62 : aspect < 1.15 ? 0.8 : 1.0;
    if (this.nameSign) this.nameSign.scale.setScalar(s);
  }

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.updateResponsiveSignScale();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (this.modalOpen) return;

    this.keys.add(code);

    if (code === 'Space' && this.mode !== 'opening' && this.mode !== 'countdown' && this.mode !== 'sitting') {
      if (this.jumpY <= 0.005) {
        this.jumpVel = 5.4;
      }
    } else if (code === 'KeyE') {
      this.interact();
    } else if (code === 'KeyQ') {
      if (this.mode === 'exploring' || this.mode === 'sitting') {
        this.startNewYearSequence();
      } else if (this.mode === 'sunrise-exploring') {
        this.returnToFinaleView();
      }
    } else if (code === 'KeyM') {
      this.toggleMusic();
    } else if (code.startsWith('Digit')) {
      const n = parseInt(code.replace('Digit', ''), 10);
      const map: CoupleEmote[] = [
        'none', 'hug', 'kiss', 'propose', 'dance', 'spin', 'highfive', 'wave', 'crackers',
      ];
      if (n >= 1 && n <= 8 && this.mode !== 'opening' && this.mode !== 'countdown') {
        this.triggerEmote(map[n]);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.hasHoverPos = false;
    if (this.pointerLocked) {
      this.dragging = false;
      this.activePtrId = null;
    }
  };

  private handlePointerLeave = (): void => {
    this.hasHoverPos = false;
  };

  private isLookModeActive(): boolean {
    return (
      !this.modalOpen &&
      (this.mode === 'exploring' ||
        this.mode === 'sitting' ||
        this.mode === 'sunrise-exploring')
    );
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.isLookModeActive()) return;

    // Desktop click on 3D canvas: offer seamless Pointer Lock for infinite 360° look (Esc exits!)
    if (e.pointerType === 'mouse' && e.button === 0 && e.target === this.renderer.domElement) {
      if (!this.pointerLocked && typeof this.renderer.domElement.requestPointerLock === 'function') {
        try {
          const maybePromise = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Graceful fallback: unlocked mouse-hover look still works everywhere!
        }
      }
      return;
    }

    // Touch / pen free-look orbit drag (disables auto-follow until joystick moves again!)
    if (this.activePtrId !== null) return;
    this.activePtrId = e.pointerId;
    this.dragging = true;
    this.dragPointerType = e.pointerType;
    this.autoFollowCamera = false;
    this.lastPtrX = e.clientX;
    this.lastPtrY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isLookModeActive()) {
      this.hasHoverPos = false;
      return;
    }

    // 1. Desktop Pointer-Locked infinite 360° look (high, silky responsiveness)
    if (this.pointerLocked && e.pointerType === 'mouse') {
      const dx = e.movementX;
      const dy = e.movementY;
      if (Math.abs(dx) < 320 && Math.abs(dy) < 320) {
        this.camYawTarget -= dx * 0.0052;
        this.camPitchTarget = THREE.MathUtils.clamp(this.camPitchTarget + dy * 0.0038, 0.04, 0.78);
      }
      return;
    }

    // 2. Desktop zero-click cursor hover look — full 720° (2 × 360°) sweep edge-to-edge!
    if (e.pointerType === 'mouse') {
      // Pause camera rotation when hovering over UI buttons / emote rail so clicking stays steady
      if (e.target !== this.renderer.domElement) {
        this.hasHoverPos = false;
        return;
      }
      if (!this.hasHoverPos) {
        this.hasHoverPos = true;
        this.lastHoverX = e.clientX;
        this.lastHoverY = e.clientY;
        return;
      }
      const dx = e.clientX - this.lastHoverX;
      const dy = e.clientY - this.lastHoverY;
      this.lastHoverX = e.clientX;
      this.lastHoverY = e.clientY;
      // Ignore abrupt jumps when cursor re-enters window from edges or UI, allow fast flicks!
      if (Math.abs(dx) < 320 && Math.abs(dy) < 260) {
        const vw = Math.max(400, this.container.clientWidth);
        const vh = Math.max(300, this.container.clientHeight);
        // Sliding across the full viewport width rotates 2 full 360° turns (4π radians)!
        const yawRadPerPx = (Math.PI * 4) / vw;
        const pitchRadPerPx = 1.15 / vh;
        this.camYawTarget -= dx * yawRadPerPx;
        this.camPitchTarget = THREE.MathUtils.clamp(
          this.camPitchTarget + dy * pitchRadPerPx,
          0.04,
          0.78,
        );
      }
      return;
    }

    // 3. Touch / pen drag-to-look (anywhere freely!)
    if (!this.dragging || e.pointerId !== this.activePtrId) return;
    const dx = e.clientX - this.lastPtrX;
    const dy = e.clientY - this.lastPtrY;
    this.lastPtrX = e.clientX;
    this.lastPtrY = e.clientY;

    this.autoFollowCamera = false;
    const sensX = this.dragPointerType === 'touch' ? 0.0068 : 0.0054;
    const sensY = this.dragPointerType === 'touch' ? 0.005 : 0.0042;
    this.camYawTarget -= dx * sensX;
    this.camPitchTarget = THREE.MathUtils.clamp(this.camPitchTarget + dy * sensY, 0.05, 0.74);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.activePtrId) {
      this.dragging = false;
      this.activePtrId = null;
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.modalOpen || this.mode === 'opening') return;
    e.preventDefault();
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.005, 3.6, 10.5);
  };

  // ---- Public API called from React UI ----

  setModalOpen(open: boolean): void {
    this.modalOpen = open;
    this.hasHoverPos = false;
    if (open) {
      this.keys.clear();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
  }

  setJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  triggerJump(): void {
    if (this.mode !== 'opening' && this.mode !== 'countdown' && this.mode !== 'sitting') {
      if (this.jumpY <= 0.005) this.jumpVel = 5.4;
    }
  }

  openGate(): void {
    this.audio.start();
    this.audio.playChime(0);
    this.mode = 'exploring';
    // Turn couple smoothly into the garden facing the glowing central 2026!
    this.playerYaw = Math.PI;
    this.camYaw = 0; // camera orbits behind them along +Z looking towards -Z
    this.camYawTarget = 0;
    this.camPitch = 0.24;
    this.camPitchTarget = 0.24;
    this.camDist = 6.2;
    this.hasHoverPos = false;
    this.autoFollowCamera = false;
    this.hintFadeTimer = 11.5;
    this.emitSnapshot(true);
  }

  toggleMusic(): boolean {
    const on = this.audio.toggle();
    this.emitSnapshot(true);
    return on;
  }

  triggerEmote(emote: CoupleEmote): void {
    if (this.mode === 'sitting') {
      this.mode = this.sunrise > 0.5 ? 'sunrise-exploring' : 'exploring';
      this.couple.setSitting(false);
    }
    this.couple.triggerEmote(emote, emote === 'propose' ? 4.8 : 3.6);
    if (emote === 'crackers') {
      const origin = this.playerPos.clone().add(new THREE.Vector3(0, 7.5, -5.0));
      this.particles.spawnFirework(origin, Math.random() > 0.45);
    }
    this.emitSnapshot(true);
  }

  openMemoryByIndex(idx: number): void {
    const f = this.garden.frames[idx];
    if (!f) return;
    if (!f.discovered) {
      f.discovered = true;
      this.audio.playChime(idx);
      const discovered = this.garden.frames.filter((fr) => fr.discovered).length;
      if (discovered === this.garden.frames.length && !this.allDiscoveredBannerShown) {
        this.allDiscoveredBannerShown = true;
      }
    }
    this.onOpenMemory({
      month: f.month,
      photoUrl: f.photoUrl,
      isCustomPhoto: f.isCustomPhoto,
      index: idx,
      total: this.garden.frames.length,
    });
    this.emitSnapshot(true);
  }

  interact(): void {
    if (this.mode === 'opening') {
      this.openGate();
      return;
    }
    if (this.mode === 'sitting') {
      this.mode = this.sunrise > 0.5 ? 'sunrise-exploring' : 'exploring';
      this.couple.setSitting(false);
      // Step slightly onto outer dock edge
      const a = GARDEN_METRICS.benchAngle;
      this.playerPos.set(Math.sin(a) * 11.7, 0.14, Math.cos(a) * 11.7);
      this.emitSnapshot(true);
      return;
    }
    const p = this.currentPrompt;
    if (!p) return;
    if (p.kind === 'memory' && p.memoryIndex !== undefined) {
      this.openMemoryByIndex(p.memoryIndex);
    } else if (p.kind === 'bench') {
      this.mode = 'sitting';
      this.couple.setSitting(true);
      this.playerPos.copy(this.garden.benchSpot);
      this.playerYaw = this.garden.benchFacingAngle;
      this.camYaw = this.garden.benchFacingAngle;
      this.camYawTarget = this.garden.benchFacingAngle;
      this.camPitchTarget = 0.22;
      this.autoFollowCamera = false;
      this.audio.playChime(2);
      this.emitSnapshot(true);
    } else if (p.kind === 'start-new-year') {
      this.startNewYearSequence();
    } else if (p.kind === 'read-letter') {
      this.onOpenLetter();
    }
  }

  startNewYearSequence(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.start();
    this.mode = 'countdown';
    this.countdownTimer = 0;
    this.lastCountdownShown = null;
    this.finaleTimer = 0;
    this.couple.setSitting(false);
    this.couple.triggerEmote('none', 0);
    // Position couple heroically on south side of central plaza gazing at 2026!
    this.playerPos.set(0, 0, 5.15);
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camYawTarget = 0;
    this.autoFollowCamera = false;
    this.emitSnapshot(true);
  }

  returnToFinaleView(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.mode = 'finale';
    this.finaleTimer = 6.0;
    this.targetSunrise = 1;
    this.targetYearMorph = 1;
    this.playerPos.set(0, 0, 5.15);
    this.playerYaw = 0;
    this.camYaw = 0;
    this.camYawTarget = 0;
    this.autoFollowCamera = false;
    this.particles.setCelebrationLevel(0.9);
    this.emitSnapshot(true);
  }

  keepWalking(): void {
    this.mode = 'sunrise-exploring';
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camYawTarget = 0;
    this.camPitch = 0.24;
    this.camPitchTarget = 0.24;
    this.camDist = 6.2;
    this.hasHoverPos = false;
    this.autoFollowCamera = false;
    this.emitSnapshot(true);
  }

  walkAgain(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.mode = 'opening';
    this.sunrise = 0;
    this.targetSunrise = 0;
    this.yearMorph = 0;
    this.targetYearMorph = 0;
    this.yearSign.setMorph(0, this.elapsed);
    this.particles.setCelebrationLevel(0.18);
    this.couple.setSitting(false);
    this.couple.triggerEmote('none', 0);
    this.playerPos.set(0, 0, 15.8);
    this.playerYaw = 0;
    this.camYaw = 0;
    this.camYawTarget = 0;
    this.camPitch = 0.24;
    this.camPitchTarget = 0.24;
    this.autoFollowCamera = false;
    this.garden.frames.forEach((f) => (f.discovered = false));
    this.allDiscoveredBannerShown = false;
    this.emitSnapshot(true);
  }

  // ---- Walkable Garden Constraints ----

  private clampToWalkable(nx: number, nz: number): [number, number] {
    const r = Math.hypot(nx, nz);

    // Stay outside central flower mound
    const minMound = GARDEN_METRICS.moundRadius + 0.48;
    if (r < minMound && r > 0.001) {
      return [(nx / r) * minMound, (nz / r) * minMound];
    }

    // Outer world boundary (generous along north & south paths!)
    const onLongPath = Math.abs(nx) < 2.25 && (nz > 13 || nz < -13);
    if (!onLongPath && r > 22.8) {
      return [(nx / r) * 22.8, (nz / r) * 22.8];
    }
    if (onLongPath) {
      nz = THREE.MathUtils.clamp(nz, -34, 28);
    }

    // Pond moat protection (unless on a stone bridge or the wooden dock!)
    if (r > GARDEN_METRICS.pondInnerR - 0.15 && r < GARDEN_METRICS.pondOuterR + 0.15) {
      if (!isOnBridge(nx, nz) && !isOnDock(nx, nz)) {
        // Snap smoothly to nearer bank edge so movement slides cleanly around the pond!
        const targetR = r < (GARDEN_METRICS.pondInnerR + GARDEN_METRICS.pondOuterR) * 0.5
          ? GARDEN_METRICS.pondInnerR - 0.22
          : GARDEN_METRICS.pondOuterR + 0.22;
        return [(nx / r) * targetR, (nz / r) * targetR];
      }
    }

    return [nx, nz];
  }

  private evaluatePrompt(): ActivePrompt | null {
    if (this.mode === 'opening' || this.mode === 'countdown' || this.mode === 'finale') {
      return null;
    }
    if (this.mode === 'sitting') {
      return { kind: 'stand', cta: 'Stand up (E)' };
    }

    // Check closest monthly memory frame
    let bestFrame: MemoryFrameInfo | null = null;
    let bestIdx = -1;
    let bestDist = 3.6;
    for (let i = 0; i < this.garden.frames.length; i++) {
      const f = this.garden.frames[i];
      const d = Math.hypot(this.playerPos.x - f.standSpot.x, this.playerPos.z - f.standSpot.z);
      if (d < bestDist) {
        bestDist = d;
        bestFrame = f;
        bestIdx = i;
      }
    }
    if (bestFrame) {
      return {
        kind: 'memory',
        title: bestFrame.month.label,
        subtitle: bestFrame.month.caption,
        cta: 'Look closer (E)',
        memoryIndex: bestIdx,
      };
    }

    // Check wooden lakeside bench
    const bd = Math.hypot(
      this.playerPos.x - this.garden.benchSpot.x,
      this.playerPos.z - this.garden.benchSpot.z,
    );
    if (bd < 2.8) {
      return { kind: 'bench', cta: 'Sit down (E)' };
    }

    // Check central plaza!
    const cr = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (cr < GARDEN_METRICS.plazaOuterR - 0.2) {
      if (this.mode === 'sunrise-exploring') {
        return { kind: 'read-letter', cta: 'Read my letter (E)' };
      }
      return { kind: 'start-new-year', cta: 'Start the New Year (E)' };
    }

    return null;
  }

  private emitSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastEmit < 120) return;
    this.lastEmit = now;

    const discoveredCount = this.garden.frames.filter((f) => f.discovered).length;
    const total = this.garden.frames.length;
    const allDiscovered = discoveredCount === total;
    const cr = Math.hypot(this.playerPos.x, this.playerPos.z);

    let topToast: string | null = null;
    if (this.mode === 'exploring') {
      if (allDiscovered) {
        topToast = 'Every month led me back here. Now go to the middle ✨';
      } else if (cr < GARDEN_METRICS.plazaOuterR - 0.2) {
        topToast = `${discoveredCount} of ${total} photos found. Start the New Year now, or see the rest first`;
      }
    } else if (this.mode === 'sunrise-exploring') {
      topToast = 'It is morning now. Walk anywhere you like';
    }

    this.onSnapshot({
      mode: this.mode,
      discoveredCount,
      totalMemories: total,
      allDiscovered,
      prompt: this.currentPrompt,
      topToast,
      countdownValue: this.mode === 'countdown' ? this.lastCountdownShown : null,
      sunriseProgress: this.sunrise,
      musicEnabled: this.audio.isEnabled(),
      activeEmote: this.couple.getEmote(),
      showHint: this.mode === 'exploring' && this.hintFadeTimer > 0 && !topToast,
    });
  }

  // ---- Main Render Loop ----

  private animate = (): void => {
    if (this.isDisposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    this.wind.uTime.value = this.elapsed;

    if (this.hintFadeTimer > 0 && this.mode === 'exploring') {
      this.hintFadeTimer = Math.max(0, this.hintFadeTimer - dt);
    }

    // ---- 1. Movement & Physics ----
    let moveSpeed = 0;
    let isRunning = false;

    if ((this.mode === 'exploring' || this.mode === 'sunrise-exploring') && !this.modalOpen) {
      let ix = 0;
      let iz = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

      const joyMag = Math.hypot(this.joyX, this.joyY);
      const joyMoving = joyMag > 0.1;

      if (joyMoving) {
        ix += this.joyX;
        iz += this.joyY;
        // Re-engage smooth auto-follow behind the couple the instant the joystick moves again!
        if (!this.dragging) {
          if (!this.joyWasMoving) {
            this.joyRefYaw = this.camYaw;
            this.autoFollowCamera = true;
          }
          // Once camera has aligned behind heading, track smoothly for effortless curved steering
          let refDiff = this.camYaw - this.joyRefYaw;
          while (refDiff > Math.PI) refDiff -= Math.PI * 2;
          while (refDiff < -Math.PI) refDiff += Math.PI * 2;
          this.joyRefYaw += refDiff * (1 - Math.exp(-dt * 2.2));
        }
      }
      this.joyWasMoving = joyMoving;

      const mag = Math.hypot(ix, iz);
      if (mag > 0.05) {
        const nx = ix / Math.max(1, mag);
        const nz = iz / Math.max(1, mag);
        isRunning =
          this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || mag > 0.85;
        const speed = isRunning ? 6.6 : 4.2;

        // Use latched joystick reference yaw during auto-recenter (prevents steering spiral!),
        // and live camYaw on desktop keyboard movement.
        const steerYaw = joyMoving && this.autoFollowCamera ? this.joyRefYaw : this.camYaw;
        const sinC = Math.sin(steerYaw);
        const cosC = Math.cos(steerYaw);
        const wx = nx * cosC + nz * sinC;
        const wz = -nx * sinC + nz * cosC;

        const candX = this.playerPos.x + wx * speed * dt;
        const candZ = this.playerPos.z + wz * speed * dt;
        const [clampedX, clampedZ] = this.clampToWalkable(candX, candZ);
        moveSpeed = Math.hypot(clampedX - this.playerPos.x, clampedZ - this.playerPos.z) / Math.max(0.001, dt);
        this.playerPos.x = clampedX;
        this.playerPos.z = clampedZ;
        this.playerPos.y = isOnDock(clampedX, clampedZ) ? 0.14 : 0;

        // Smoothly rotate couple toward movement heading
        const desiredYaw = Math.atan2(wx, wz);
        let diff = desiredYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 11);

        // Smart Mobile Auto-Follow: settle camera gracefully behind couple & cruising pitch!
        if (joyMoving && this.autoFollowCamera && !this.dragging) {
          const behindYaw = this.playerYaw + Math.PI;
          let camDiff = behindYaw - this.camYawTarget;
          while (camDiff > Math.PI) camDiff -= Math.PI * 2;
          while (camDiff < -Math.PI) camDiff += Math.PI * 2;
          this.camYawTarget += camDiff * (1 - Math.exp(-dt * 4.0));
          this.camPitchTarget += (0.24 - this.camPitchTarget) * (1 - Math.exp(-dt * 3.0));
        }

        // Cancel emote gently if walking away
        if (this.couple.getEmote() !== 'none') {
          this.couple.triggerEmote('none', 0);
        }

        // Cute petal puffs underfoot when running!
        if (isRunning && moveSpeed > 1.5) {
          this.stepPetalTimer -= dt;
          if (this.stepPetalTimer <= 0) {
            this.particles.spawnStepPetal(this.playerPos);
            this.stepPetalTimer = 0.16;
          }
        }
      }
    }

    // Silky exponential camera orbit damping (responsive 720° hover, pointer lock, touch drag & auto-follow!)
    const camSmooth = 1 - Math.exp(-dt * (this.pointerLocked ? 24 : 16));
    this.camYaw += (this.camYawTarget - this.camYaw) * camSmooth;
    this.camPitch += (this.camPitchTarget - this.camPitch) * camSmooth;

    // Jump arc physics
    if (this.jumpY > 0 || this.jumpVel !== 0) {
      this.jumpVel -= 14.5 * dt;
      this.jumpY += this.jumpVel * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVel = 0;
      }
    }

    this.couple.group.position.copy(this.playerPos);
    this.couple.group.rotation.y = this.playerYaw;

    const { emitHeart, emitCrackers, worldCenter } = this.couple.update(
      dt,
      this.elapsed,
      moveSpeed,
      isRunning,
      this.jumpY,
    );
    if (emitHeart) this.particles.spawnHeart(worldCenter);
    if (emitCrackers) {
      this.particles.spawnFirework(
        new THREE.Vector3(
          this.playerPos.x + (Math.random() - 0.5) * 10,
          8 + Math.random() * 6,
          this.playerPos.z - 8 - Math.random() * 6,
        ),
        Math.random() > 0.5,
      );
    }

    // ---- 2. Midnight Countdown & Finale Orchestration ----
    if (this.mode === 'countdown') {
      this.countdownTimer += dt;
      const num = this.countdownTimer < 1.0 ? 3 : this.countdownTimer < 2.0 ? 2 : this.countdownTimer < 3.0 ? 1 : 0;
      if (num > 0 && num !== this.lastCountdownShown) {
        this.lastCountdownShown = num;
        this.audio.playBell(false);
        this.emitSnapshot(true);
      } else if (num === 0) {
        // MIDNIGHT!!
        this.mode = 'finale';
        this.finaleTimer = 0;
        this.targetYearMorph = 1;
        this.targetSunrise = 1;
        this.particles.setCelebrationLevel(1.0);
        this.audio.playBell(true);
        this.particles.spawnFountainBurst();
        this.particles.spawnFirework(new THREE.Vector3(-4.5, 11.5, -14), false);
        this.particles.spawnFirework(new THREE.Vector3(4.5, 12.2, -16), true);
        this.couple.triggerEmote('kiss', 4.6);
        this.emitSnapshot(true);
      }
    } else if (this.mode === 'finale') {
      this.finaleTimer += dt;
      if (this.finaleTimer < 3.2) {
        if (Math.random() < dt * 7.5) this.particles.spawnFountainBurst();
      }
      // Continuous romantic sky fireworks burst cycle
      this.fireworkTicker -= dt;
      if (this.fireworkTicker <= 0 && this.finaleTimer < 14) {
        this.particles.spawnFirework(undefined, Math.random() > 0.65);
        this.fireworkTicker = 0.72 + Math.random() * 0.65;
      }
      // After initial kiss, turn gently to face the viewer smiling warmly holding hands!
      if (this.finaleTimer > 3.6 && this.finaleTimer < 4.5) {
        this.playerYaw = THREE.MathUtils.lerp(this.playerYaw, 0, dt * 4.5);
      }
    }

    // Smoothly interpolate Year Morph (2026 -> 2027) and Sunrise Transition!
    this.yearMorph += (this.targetYearMorph - this.yearMorph) * Math.min(1, dt * 1.15);
    this.yearSign.setMorph(this.yearMorph, this.elapsed);

    this.sunrise += (this.targetSunrise - this.sunrise) * Math.min(1, dt * 0.28);

    // Subtle floating breath on "Kashish" floral sign above arch
    this.nameSign.position.y = (this.camera.aspect < 0.85 ? 4.68 : 4.78) + Math.sin(this.elapsed * 0.75) * 0.06;

    // ---- 3. Lighting & Fog Mood Transition (Deep Midnight -> Velvet Golden-Rose Sunrise) ----
    const s = this.sunrise;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(0x0d1532).lerp(new THREE.Color('#7a4e60'), s);
    fog.density = 0.0095 - s * 0.002;

    this.hemiLight.color.setHex(0x7894d8).lerp(new THREE.Color('#f5c0a8'), s);
    this.hemiLight.groundColor.setHex(0x223322).lerp(new THREE.Color('#5a423b'), s);
    this.hemiLight.intensity = 0.68 + s * 0.42;

    this.keyLight.color.setHex(0xd0e0ff).lerp(new THREE.Color('#ffaa74'), s);
    this.keyLight.intensity = 1.25 + s * 0.55;
    this.keyLight.position.set(8, 22 - s * 11, -16 - s * 6);

    this.rimLight.color.setHex(0xffe4c4).lerp(new THREE.Color('#ffc4cc'), s);
    this.rimLight.intensity = 1.05 + s * 0.1;

    this.bloomPass.strength = 0.34 - s * 0.1;

    // ---- 4. Update Subsystems ----
    this.sky.update(this.elapsed, s);
    this.pond.update(this.elapsed, s);
    this.garden.update(this.elapsed, s);
    this.particles.update(dt, this.elapsed, s, this.camera.position);

    // ---- 5. Smooth Cinematic Camera Choreography ----
    if (this.mode === 'opening') {
      const portrait = this.camera.aspect < 0.85;
      const sway = Math.sin(this.elapsed * 0.28) * (portrait ? 0.16 : 0.28);
      this.targetCamPos.set(sway, portrait ? 2.55 : 2.38 + Math.sin(this.elapsed * 0.4) * 0.05, portrait ? 26.8 : 24.4);
      this.targetLookAt.set(0, portrait ? 2.45 : 2.52, 8.2);
    } else if (this.mode === 'sitting') {
      const a = this.garden.benchFacingAngle;
      const fx = Math.sin(a);
      const fz = Math.cos(a);
      const dist = 4.6;
      const sideYaw = this.camYaw;
      this.targetCamPos.set(
        this.playerPos.x + Math.sin(sideYaw) * dist,
        1.75 + this.camPitch * 2.2,
        this.playerPos.z + Math.cos(sideYaw) * dist,
      );
      this.targetLookAt.set(this.playerPos.x - fx * 0.4, 1.35, this.playerPos.z - fz * 0.4);
    } else if (this.mode === 'countdown') {
      const dolly = Math.min(1, this.countdownTimer / 3.0) * 1.1;
      this.targetCamPos.set(0, 2.35, 12.6 - dolly);
      this.targetLookAt.set(0, 2.35, 0);
    } else if (this.mode === 'finale') {
      const portrait = this.camera.aspect < 0.85;
      this.targetCamPos.set(Math.sin(this.elapsed * 0.22) * 0.35, portrait ? 2.25 : 2.18, portrait ? 13.8 : 11.9);
      // Aim slightly lower so "2027" crowns the sky AND couple stands cleanly above headline!
      this.targetLookAt.set(0, portrait ? 1.85 : 1.72, 0);
    } else {
      // Smooth third-person exploring camera
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const vert = Math.sin(this.camPitch) * this.camDist;
      this.targetCamPos.set(
        this.playerPos.x + Math.sin(this.camYaw) * horiz,
        Math.max(0.85, this.playerPos.y + 1.35 + vert),
        this.playerPos.z + Math.cos(this.camYaw) * horiz,
      );
      this.targetLookAt.set(
        this.playerPos.x,
        this.playerPos.y + 1.48,
        this.playerPos.z,
      );
    }

    const lerpRate = this.mode === 'opening' ? 0.08 : 0.1;
    this.camera.position.lerp(this.targetCamPos, 1 - Math.pow(1 - lerpRate, dt * 60));
    this.camera.lookAt(this.targetLookAt);

    // Evaluate proximity prompt & emit snapshot to React
    this.currentPrompt = this.evaluatePrompt();
    this.emitSnapshot(false);

    this.composer.render();
  };

  dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
