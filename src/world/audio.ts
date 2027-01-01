/**
 * Lush Procedural Romantic Web Audio Soundtrack & FX Engine.
 * Composes a warm felt-piano + celesta/music-box progression in F Major with
 * ethereal string pads, memory discovery chimes, countdown midnight bells,
 * and soft distant firework blooms — zero external MP3s, zero network issues!
 */

const CHORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [146.83, 174.61, 220.0, 261.63], // Dm7
  [233.08, 293.66, 349.23, 440.0], // Bbmaj7
  [130.81, 196.0, 261.63, 329.63], // Cmaj7
];

const MELODY_NOTES: Array<number | null> = [
  523.25, 659.25, 698.46, 880.0, 783.99, 659.25, null, 587.33,
  587.33, 698.46, 659.25, 523.25, 440.0, 523.25, null, 440.0,
  466.16, 587.33, 698.46, 880.0, 783.99, 698.46, 659.25, 587.33,
  523.25, 587.33, 659.25, 783.99, 659.25, null, 523.25, null,
];

export class RomanticAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private enabled = false;
  private playing = false;
  private timer: number | null = null;
  private step = 0;

  isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.48;
    this.musicGain.connect(this.masterGain);
    return this.ctx;
  }

  start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.enabled = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(0.72, now + 1.4);

    if (!this.playing) {
      this.playing = true;
      this.scheduleLoop();
    }
  }

  toggle(): boolean {
    if (!this.ctx) {
      this.start();
      return true;
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(this.enabled ? 0.72 : 0.0, now + 0.45);
    }
    if (this.enabled && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.enabled && !this.playing) {
      this.playing = true;
      this.scheduleLoop();
    }
    return this.enabled;
  }

  private playPadChord(freqs: number[], dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    }
  }

  private playCelestaNote(freq: number, vol = 0.085, dur = 2.4): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    harm.type = 'sine';
    harm.frequency.value = freq * 2;
    const hg = this.ctx.createGain();
    hg.gain.value = 0.18;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    harm.start(now);
    osc.stop(now + dur + 0.08);
    harm.stop(now + dur + 0.08);
  }

  private scheduleLoop(): void {
    const tick = () => {
      if (!this.playing) return;
      if (this.enabled && this.ctx && this.ctx.state === 'running') {
        const beat = this.step % 32;
        if (beat % 8 === 0) {
          this.playPadChord(CHORDS[Math.floor(beat / 8)], 5.6);
        }
        const m = MELODY_NOTES[beat];
        if (m) {
          this.playCelestaNote(m, beat % 4 === 0 ? 0.075 : 0.052, 2.5);
        }
        this.step++;
      }
      this.timer = window.setTimeout(tick, 680);
    };
    tick();
  }

  /** Soft harp sparkle chime when discovering a monthly memory */
  playChime(pitchBoost = 0): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const mult = Math.pow(1.06, pitchBoost % 6);
    notes.forEach((f, idx) => {
      window.setTimeout(() => this.playCelestaNote(f * mult, 0.07, 1.6), idx * 75);
    });
  }

  /** Warm resonant bell for countdown 3..2..1 and midnight */
  playBell(isMidnight = false): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const base = isMidnight ? 523.25 : 440;
    const now = this.ctx.currentTime;
    const partials = isMidnight ? [1, 2, 2.5, 3, 4] : [1, 2, 3];
    partials.forEach((p, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = base * p;
      const v = (isMidnight ? 0.14 : 0.085) / (idx + 1);
      const dur = isMidnight ? 4.2 : 1.8;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(v, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0004, now + dur);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  /** Gentle filtered boom & sparkle crackle for fireworks */
  playFireworkBurst(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const len = this.ctx.sampleRate * 0.65;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.3);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.62);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.64);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  dispose(): void {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
