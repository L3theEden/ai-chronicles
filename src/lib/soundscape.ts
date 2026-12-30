// Pure Web Audio API procedural soundscape for AI Chronicles
// Synthesizes Leica-inspired mechanical clicks, aperture ticks, crystalline chimes,
// wax-seal paper unfold, and an optional misty nocturnal drone.

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private ambientNodes: {
    master: GainNode;
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    osc3: OscillatorNode;
    noise: AudioBufferSourceNode;
  } | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }

  public enable(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.enabled = true;
    this.startAmbient(ctx);
  }

  public disable(): void {
    this.enabled = false;
    this.stopAmbient();
  }

  private startAmbient(ctx: AudioContext): void {
    if (this.ambientNodes) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.045, now + 2.2);
    master.connect(ctx.destination);

    // Filtered soft misty wind noise
    const bufLen = ctx.sampleRate * 4;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(340, now);
    noiseFilter.Q.setValueAtTime(0.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);

    // Warm translucent twilight pad (D3 + A3 + F#4/E4 open fifth atmosphere)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(520, now);
    padFilter.connect(master);

    const makeOsc = (freq: number, gainVal: number, type: OscillatorType) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(gainVal, now);
      osc.connect(g);
      g.connect(padFilter);
      osc.start(now);
      return osc;
    };

    const osc1 = makeOsc(146.83, 0.24, 'sine'); // D3
    const osc2 = makeOsc(220.0, 0.16, 'sine'); // A3
    const osc3 = makeOsc(329.63, 0.09, 'triangle'); // E4

    this.ambientNodes = { master, osc1, osc2, osc3, noise };
  }

  private stopAmbient(): void {
    if (!this.ambientNodes || !this.ctx) return;
    const { master, osc1, osc2, osc3, noise } = this.ambientNodes;
    const now = this.ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      window.setTimeout(() => {
        try {
          osc1.stop();
          osc2.stop();
          osc3.stop();
          noise.stop();
          master.disconnect();
        } catch {
          // ignore cleanup errors
        }
      }, 650);
    } catch {
      // ignore
    }
    this.ambientNodes = null;
  }

  // Mechanical Leica M3 cloth-shutter release sound
  public playShutter(force = false): void {
    if (!this.enabled && !force) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crisp metallic click burst
    const burstLen = Math.floor(ctx.sampleRate * 0.045);
    const buf = ctx.createBuffer(1, burstLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < burstLen; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.008));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2900, now);
    hp.Q.setValueAtTime(1.4, now);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.28, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    src.connect(hp);
    hp.connect(g1);
    g1.connect(ctx.destination);
    src.start(now);

    // 2. Subtle camera body thump
    const thump = ctx.createOscillator();
    const g2 = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(190, now);
    thump.frequency.exponentialRampToValueAtTime(58, now + 0.04);
    g2.gain.setValueAtTime(0.18, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    thump.connect(g2);
    g2.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.055);

    // 3. Second curtain settle (68ms later)
    const src2 = ctx.createBufferSource();
    src2.buffer = buf;
    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(2100, now + 0.068);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.16, now + 0.068);
    g3.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src2.connect(bp2);
    bp2.connect(g3);
    g3.connect(ctx.destination);
    src2.start(now + 0.068);
  }

  // Delicate aperture ring detent click
  public playApertureTick(step = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 1350 + (step % 12) * 55;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.016);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  // Crystalline harmonic chime for constellation stars
  public playStarChime(index = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51];
    const freq = scale[Math.abs(index) % scale.length];

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.04, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.65);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  // Warm wax-seal unfold + harmonic bloom for the 2026 Letter
  public playLetterUnseal(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Soft paper rustle
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(t * Math.PI) * Math.exp(-t * 1.4);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.Q.setValueAtTime(1.1, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.09, now);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);

    // Gentle three-note chord bloom (D4 - A4 - E5)
    const notes = [293.66, 440.0, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.045, start + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0005, start + 1.8);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.9);
    });
  }
}

export const soundscape = new SoundscapeEngine();
