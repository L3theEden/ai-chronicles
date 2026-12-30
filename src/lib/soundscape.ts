// Procedural Web Audio soundscape for AI Chronicles.
// Zero external audio files, zero per-voice GainNode leaks, smooth anti-click
// envelopes, pre-delayed late-night room reverb, seamless rain loop with
// indoor/outdoor EQ modulation, and true AudioContext.suspend() when muted.

type RoomSend = 'dry' | 'subtle' | 'room' | 'lush';
export type PetMood = 'greet' | 'happy' | 'curious' | 'shy';

type Ambient = {
  master: GainNode;
  rainFilter: BiquadFilterNode;
  sources: (OscillatorNode | AudioBufferSourceNode)[];
  lfo: OscillatorNode;
};

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private indoor = false;
  private dryBus: GainNode | null = null;
  private sendSubtle: GainNode | null = null;
  private sendRoom: GainNode | null = null;
  private sendLush: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private whitePool: AudioBuffer | null = null;
  private rainPool: AudioBuffer | null = null;
  private ambient: Ambient | null = null;
  private tension: { osc: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null = null;
  private suspendTimer = 0;
  private ambientTimer = 0;
  private lastPlayed = new Map<string, number>();
  private listeners = new Set<(on: boolean) => void>();

  private canPlay(key: string, cooldownMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayed.get(key) ?? -Infinity;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Master chain: mixBus -> DC blocker -> warm high-shelf -> masterGain -> compressor -> destination
      const mixBus = ctx.createGain();
      mixBus.gain.value = 1;

      const dcBlock = ctx.createBiquadFilter();
      dcBlock.type = 'highpass';
      dcBlock.frequency.value = 30;

      const airTame = ctx.createBiquadFilter();
      airTame.type = 'highshelf';
      airTame.frequency.value = 6200;
      airTame.gain.value = -2.5;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 3;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;

      mixBus.connect(dcBlock);
      dcBlock.connect(airTame);
      airTame.connect(masterGain);
      masterGain.connect(comp);
      comp.connect(ctx.destination);

      // Shared zero-leak dry & 3 room sends
      const dryBus = ctx.createGain();
      dryBus.gain.value = 1;
      dryBus.connect(mixBus);

      const wetIn = ctx.createGain();
      wetIn.gain.value = 1;

      const sendSubtle = ctx.createGain();
      sendSubtle.gain.value = 0.1;
      sendSubtle.connect(wetIn);

      const sendRoom = ctx.createGain();
      sendRoom.gain.value = 0.32;
      sendRoom.connect(wetIn);

      const sendLush = ctx.createGain();
      sendLush.gain.value = 0.56;
      sendLush.connect(wetIn);

      // 1.7s darkroom wooden reverb with 16ms pre-delay & fast exponential decay (no Math.pow stall)
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 1.7);
      const preDelay = Math.floor(sr * 0.016);
      const fadeIn = Math.floor(sr * 0.014);
      const ir = ctx.createBuffer(2, len, sr);
      const decay = Math.exp(-5.4 / Math.max(1, len - preDelay));
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let env = 1;
        let lp = 0;
        for (let i = preDelay; i < len; i++) {
          const t = (i - preDelay) / (len - preDelay);
          const alpha = 0.36 * (1 - 0.76 * t);
          lp += alpha * (Math.random() * 2 - 1 - lp);
          const attack = i - preDelay < fadeIn ? (i - preDelay) / fadeIn : 1;
          d[i] = lp * env * attack;
          env *= decay;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = ir;

      const wetHP = ctx.createBiquadFilter();
      wetHP.type = 'highpass';
      wetHP.frequency.value = 190;

      const wetLP = ctx.createBiquadFilter();
      wetLP.type = 'lowpass';
      wetLP.frequency.value = 2600;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.28;

      wetIn.connect(conv);
      conv.connect(wetHP);
      wetHP.connect(wetLP);
      wetLP.connect(wetGain);
      wetGain.connect(mixBus);

      // Shared 2s white noise pool (eliminates per-click AudioBuffer allocations)
      const wLen = Math.floor(sr * 2.0);
      const wBuf = ctx.createBuffer(1, wLen, sr);
      const wCh = wBuf.getChannelData(0);
      for (let i = 0; i < wLen; i++) wCh[i] = Math.random() * 2 - 1;

      this.dryBus = dryBus;
      this.sendSubtle = sendSubtle;
      this.sendRoom = sendRoom;
      this.sendLush = sendLush;
      this.masterGain = masterGain;
      this.whitePool = wBuf;
    }
    return this.ctx;
  }

  private getRainBuffer(ctx: AudioContext): AudioBuffer {
    if (this.rainPool) return this.rainPool;
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 3.6);
    const xf = Math.floor(sr * 0.42);
    const buf = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const raw = new Float32Array(len + xf);
      let last = 0;
      for (let i = 0; i < raw.length; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.036 * w) / 1.036;
        raw[i] = last * 2.4;
      }
      // Bake soft Hann-windowed rain droplets (no 1-sample Dirac clicks)
      const dropCount = 16;
      for (let k = 0; k < dropCount; k++) {
        const pos = Math.floor(Math.random() * (len - 256));
        const dLen = Math.floor(sr * (0.003 + Math.random() * 0.0025));
        const amp = 0.14 + Math.random() * 0.14;
        for (let j = 0; j < dLen && pos + j < len; j++) {
          const win = Math.sin((Math.PI * j) / dLen);
          raw[pos + j] += (Math.random() * 2 - 1) * win * amp;
        }
      }
      // Equal-power crossfade tail into head for seamless loop wrap
      const ch = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        if (i < xf) {
          const p = i / xf;
          const a = Math.sin(p * Math.PI * 0.5);
          const b = Math.cos(p * Math.PI * 0.5);
          ch[i] = raw[i] * a + raw[len + i] * b;
        } else {
          ch[i] = raw[i];
        }
      }
    }
    this.rainPool = buf;
    return buf;
  }

  private out(node: AudioNode, room: RoomSend = 'dry') {
    if (!this.dryBus) return;
    node.connect(this.dryBus);
    if (room === 'subtle' && this.sendSubtle) node.connect(this.sendSubtle);
    else if (room === 'room' && this.sendRoom) node.connect(this.sendRoom);
    else if (room === 'lush' && this.sendLush) node.connect(this.sendLush);
  }

  private env(g: GainNode, at: number, peak: number, attack: number, decay: number) {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    g.gain.linearRampToValueAtTime(0, at + attack + decay + 0.008);
  }

  private noiseSlice(ctx: AudioContext, at: number, dur: number): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.whitePool;
    const maxOffset = Math.max(0, (this.whitePool?.duration ?? 1) - dur - 0.02);
    src.start(at, Math.random() * maxOffset, dur + 0.015);
    return src;
  }

  public subscribe(fn: (on: boolean) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    if (this.enabled) this.disable();
    else this.enable();
    return this.enabled;
  }

  public enable(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (this.suspendTimer) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = 0;
    }
    if (ctx.state === 'suspended') void ctx.resume();
    this.enabled = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.setTargetAtTime(0.9, now, 0.055);
    // Defer rain-buffer generation slightly so shutter frame 0 never stalls
    if (!this.ambient && !this.ambientTimer) {
      this.ambientTimer = window.setTimeout(() => {
        this.ambientTimer = 0;
        if (this.enabled && this.ctx) this.startAmbient(this.ctx);
      }, 90);
    }
    this.emit();
  }

  public disable(): void {
    this.enabled = false;
    this.stopHold();
    if (this.ambientTimer) {
      window.clearTimeout(this.ambientTimer);
      this.ambientTimer = 0;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    }
    this.stopAmbient();
    if (this.suspendTimer) window.clearTimeout(this.suspendTimer);
    this.suspendTimer = window.setTimeout(() => {
      this.suspendTimer = 0;
      if (!this.enabled && this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend();
      }
    }, 450);
    this.emit();
  }

  /** Modulate highway rain into warm indoor study rain when reading #letter */
  public setIndoor(indoor: boolean): void {
    if (this.indoor === indoor) return;
    this.indoor = indoor;
    if (!this.ambient || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freq = indoor ? 420 : 880;
    this.ambient.rainFilter.frequency.cancelScheduledValues(now);
    this.ambient.rainFilter.frequency.setTargetAtTime(freq, now, 0.45);
  }

  // ───────────────────────── ambient: seamless rain + stereo twilight pad
  private startAmbient(ctx: AudioContext): void {
    if (this.ambient) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.048, now + 2.4);
    this.out(master, 'subtle');

    const bed = ctx.createBufferSource();
    bed.buffer = this.getRainBuffer(ctx);
    bed.loop = true;

    const rainHP = ctx.createBiquadFilter();
    rainHP.type = 'highpass';
    rainHP.frequency.value = 110;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = this.indoor ? 420 : 880;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.4;

    bed.connect(rainHP);
    rainHP.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    bed.start(now);

    // Stereo breathing Dadd9 pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 460;
    padFilter.Q.value = 0.65;
    padFilter.connect(master);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.042;
    lfoGain.gain.value = 200;
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start(now);

    const sources: (OscillatorNode | AudioBufferSourceNode)[] = [bed];
    const voices: [number, number, OscillatorType, number, number][] = [
      [146.83, 0.21, 'sine', 0, -0.28],
      [220.0, 0.14, 'sine', 3, 0.28],
      [329.63, 0.068, 'triangle', -4, -0.16],
      [369.99, 0.042, 'sine', 5, 0.16],
    ];
    voices.forEach(([f, g, type, detune, pan]) => {
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = detune;
      gn.gain.value = g;
      o.connect(gn);
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        gn.connect(p);
        p.connect(padFilter);
      } else {
        gn.connect(padFilter);
      }
      o.start(now);
      sources.push(o);
    });

    this.ambient = { master, rainFilter, sources, lfo };
  }

  private stopAmbient(): void {
    if (!this.ambient || !this.ctx) return;
    const { master, sources, lfo } = this.ambient;
    const now = this.ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    window.setTimeout(() => {
      try {
        sources.forEach((s) => s.stop());
        lfo.stop();
        master.disconnect();
      } catch {
        /* already stopped */
      }
    }, 320);
    this.ambient = null;
  }

  // ───────────────────────── Leica cloth-shutter release
  public playShutter(force = false): void {
    if (!this.enabled && !force) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime + 0.003;
    const dest = this.enabled ? null : ctx.destination;

    const fire = (at: number, freq: number, gain: number) => {
      const src = this.noiseSlice(ctx, at, 0.048);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 1.5;
      const g = ctx.createGain();
      this.env(g, at, gain, 0.0018, 0.042);
      src.connect(bp);
      bp.connect(g);
      if (dest) g.connect(dest);
      else this.out(g, 'subtle');
    };
    fire(now, 3000, 0.28);
    fire(now + 0.068, 2050, 0.18);

    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(175, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.048);
    this.env(tg, now, 0.18, 0.003, 0.05);
    thump.connect(tg);
    if (dest) tg.connect(dest);
    else this.out(tg, 'dry');
    thump.start(now);
    thump.stop(now + 0.07);
  }

  // ───────────────────────── aperture ring detent (throttled)
  public playApertureTick(step = 0): void {
    if (!this.enabled || !this.canPlay('tick', 42)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 1320 + (Math.abs(step) % 12) * 52;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.46, now + 0.017);
    this.env(g, now, 0.032, 0.0025, 0.016);
    osc.connect(g);
    this.out(g, 'subtle');
    osc.start(now);
    osc.stop(now + 0.03);
  }

  // ───────────────────────── film advance lever: 3 crisp sprocket teeth
  public playFilmAdvance(): void {
    if (!this.enabled || !this.canPlay('advance', 95)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [2300, 2050, 1820];
    freqs.forEach((f, i) => {
      const at = now + i * 0.032;
      const src = this.noiseSlice(ctx, at, 0.022);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = 2.0;
      const g = ctx.createGain();
      this.env(g, at, 0.085 - i * 0.015, 0.002, 0.016);
      src.connect(bp);
      bp.connect(g);
      this.out(g, 'subtle');
    });
  }

  // ───────────────────────── light 35mm sprocket tick during drag/scrub
  public playFilmDragTick(step = 0, speed = 0.5): void {
    if (!this.enabled || !this.canPlay('filmDrag', 55)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clamped = Math.min(1, Math.max(0, speed));
    const src = this.noiseSlice(ctx, now, 0.02);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600 + (Math.abs(step) % 6) * 85;
    bp.Q.value = 2.3;
    const g = ctx.createGain();
    this.env(g, now, 0.032 + clamped * 0.018, 0.002, 0.013);
    src.connect(bp);
    bp.connect(g);
    this.out(g, 'subtle');

    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(380, now);
    thud.frequency.exponentialRampToValueAtTime(200, now + 0.016);
    this.env(tg, now, 0.014, 0.002, 0.015);
    thud.connect(tg);
    this.out(tg, 'dry');
    thud.start(now);
    thud.stop(now + 0.028);
  }

  // ───────────────────────── film frame click-to-center select
  public playFilmSelect(index = 0): void {
    if (!this.enabled || !this.canPlay('filmSel', 90)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = this.noiseSlice(ctx, now, 0.026);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 980;
    bp.Q.value = 1.6;
    const ng = ctx.createGain();
    this.env(ng, now, 0.044, 0.002, 0.02);
    src.connect(bp);
    bp.connect(ng);
    this.out(ng, 'subtle');

    const pent = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = pent[Math.abs(index) % pent.length];
    this.env(g, now, 0.02, 0.004, 0.12);
    o.connect(g);
    this.out(g, 'room');
    o.start(now);
    o.stop(now + 0.15);
  }

  // ───────────────────────── rangefinder coincidence focus lock
  public playFocusLock(): void {
    if (!this.enabled || !this.canPlay('focusLock', 650)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const src = this.noiseSlice(ctx, now, 0.015);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2750;
    bp.Q.value = 2.0;
    const ng = ctx.createGain();
    this.env(ng, now, 0.018, 0.0015, 0.009);
    src.connect(bp);
    bp.connect(ng);
    this.out(ng, 'subtle');

    [
      [440.0, 0.019],
      [659.25, 0.011],
    ].forEach(([f, peak]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      this.env(g, now + 0.018, peak, 0.014, 0.34);
      o.connect(g);
      this.out(g, 'room');
      o.start(now + 0.018);
      o.stop(now + 0.42);
    });
  }

  // ───────────────────────── crystalline celesta chime (constellation, throttled)
  public playStarChime(index = 0): void {
    if (!this.enabled || !this.canPlay('chime', 85)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98];
    const f = scale[Math.abs(index) % scale.length];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4200;
    this.out(lp, 'room');

    const partials: [number, number, number][] = [
      [1, 0.028, 0.95],
      [2.0, 0.0075, 0.65],
      [2.998, 0.0026, 0.4],
    ];
    partials.forEach(([mult, peak, dec]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * mult;
      this.env(g, now, peak, 0.011, dec);
      o.connect(g);
      g.connect(lp);
      o.start(now);
      o.stop(now + dec + 0.05);
    });
  }

  // ───────────────────────── gentle pet chirp for GPT 小龙娘
  public playPetChirp(mood: PetMood = 'greet'): void {
    if (!this.enabled || !this.canPlay('pet', 180)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = mood === 'shy' ? 2100 : 3000;
    this.out(lp, 'room');

    const phrases: Record<PetMood, { notes: number[]; step: number; peak: number; dec: number }> = {
      greet: { notes: [587.33, 880.0], step: 0.078, peak: 0.024, dec: 0.22 },
      happy: { notes: [739.99, 880.0, 1174.66], step: 0.054, peak: 0.021, dec: 0.24 },
      curious: { notes: [659.25, 739.99], step: 0.07, peak: 0.018, dec: 0.19 },
      shy: { notes: [659.25, 587.33], step: 0.09, peak: 0.016, dec: 0.26 },
    };
    const p = phrases[mood];
    p.notes.forEach((f, idx) => {
      const at = now + idx * p.step;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      o1.type = 'sine';
      o2.type = 'triangle';
      o1.frequency.value = f;
      o2.frequency.value = f * 2;
      this.env(g1, at, p.peak, 0.01, p.dec);
      this.env(g2, at, p.peak * 0.16, 0.01, p.dec * 0.7);
      o1.connect(g1);
      o2.connect(g2);
      g1.connect(lp);
      g2.connect(lp);
      o1.start(at);
      o2.start(at);
      o1.stop(at + p.dec + 0.04);
      o2.stop(at + p.dec + 0.04);
    });
  }

  // ───────────────────────── sample-accurate iris sweep (no setTimeout jitter)
  public playIris(opening = true): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const src = this.noiseSlice(ctx, now, 1.05);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.85;
    bp.frequency.setValueAtTime(opening ? 480 : 2500, now);
    bp.frequency.exponentialRampToValueAtTime(opening ? 2500 : 420, now + 0.98);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.06);
    g.gain.setValueAtTime(0.055, now + 0.84);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.02);
    src.connect(bp);
    bp.connect(g);
    this.out(g, 'room');

    for (let i = 0; i < 7; i++) {
      const at = now + 0.07 + i * 0.11;
      const step = opening ? i : 7 - i;
      const osc = ctx.createOscillator();
      const tg = ctx.createGain();
      const base = 1320 + step * 55;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, at);
      osc.frequency.exponentialRampToValueAtTime(base * 0.48, at + 0.016);
      this.env(tg, at, 0.028, 0.002, 0.016);
      osc.connect(tg);
      this.out(tg, 'subtle');
      osc.start(at);
      osc.stop(at + 0.028);
    }
  }

  // ───────────────────────── wax seal: rising tension while holding
  public startHold(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || this.tension) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'sine';
    osc.frequency.value = 146.83;
    osc2.frequency.value = 220;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.25);
    osc.connect(gain);
    osc2.connect(gain);
    this.out(gain, 'room');
    osc.start(now);
    osc2.start(now);
    this.tension = { osc, osc2, gain };
  }

  public updateHold(progress: number): void {
    if (!this.tension || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.tension.osc.frequency.setTargetAtTime(146.83 * (1 + progress), t, 0.05);
    this.tension.osc2.frequency.setTargetAtTime(220 * (1 + progress), t, 0.05);
    this.tension.gain.gain.setTargetAtTime(0.045 + progress * 0.045, t, 0.05);
  }

  public stopHold(): void {
    if (!this.tension || !this.ctx) return;
    const { osc, osc2, gain } = this.tension;
    const t = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0.0001, t, 0.06);
    osc.stop(t + 0.35);
    osc2.stop(t + 0.35);
    this.tension = null;
  }

  // ───────────────────────── wax crack + paper unfold + Dadd9 bloom
  public playLetterUnseal(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 9; i++) {
      const at = now + Math.random() * 0.12;
      const src = this.noiseSlice(ctx, at, 0.022);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800 + Math.random() * 2200;
      const g = ctx.createGain();
      this.env(g, at, 0.1 + Math.random() * 0.1, 0.0015, 0.016);
      src.connect(hp);
      hp.connect(g);
      this.out(g, 'subtle');
    }

    const paper = this.noiseSlice(ctx, now + 0.18, 0.56);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1350;
    bp.Q.value = 0.85;
    const pg = ctx.createGain();
    this.env(pg, now + 0.18, 0.072, 0.12, 0.42);
    paper.connect(bp);
    bp.connect(pg);
    this.out(pg, 'room');

    [293.66, 440.0, 554.37, 659.25].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      const s = now + 0.25 + idx * 0.11;
      o.frequency.value = f;
      this.env(g, s, 0.036, 0.06, 2.4);
      o.connect(g);
      this.out(g, 'lush');
      o.start(s);
      o.stop(s + 2.55);
    });
  }

  // ───────────────────────── archival rubber stamp press on letter postmark
  public playStampPress(): void {
    if (!this.enabled || !this.canPlay('stamp', 600)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(118, now);
    o.frequency.exponentialRampToValueAtTime(46, now + 0.055);
    this.env(g, now, 0.09, 0.004, 0.065);
    o.connect(g);
    this.out(g, 'subtle');
    o.start(now);
    o.stop(now + 0.09);
  }

  // ───────────────────────── closing warm wooden music box ("晚安")
  public playMusicBox(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.05;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4600;
    this.out(lp, 'lush');

    const phrase: [number, number][] = [
      [1174.66, 0],
      [987.77, 0.42],
      [880.0, 0.84],
      [739.99, 1.26],
      [880.0, 1.9],
      [659.25, 2.32],
      [587.33, 3.0],
    ];
    phrase.forEach(([f, dt]) => {
      const s = now + dt;
      // Soft tine pluck
      const pluck = this.noiseSlice(ctx, s, 0.014);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3400;
      bp.Q.value = 2.4;
      const pg = ctx.createGain();
      this.env(pg, s, 0.01, 0.0015, 0.008);
      pluck.connect(bp);
      bp.connect(pg);
      pg.connect(lp);

      // Warm wooden body undertone + softened music-box partials
      const partials: [number, number, number][] = [
        [0.5, 0.009, 1.1],
        [1, 0.044, 1.75],
        [2.995, 0.009, 1.15],
        [4.98, 0.003, 0.7],
      ];
      partials.forEach(([mult, peak, dec]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * mult;
        this.env(g, s, peak, 0.006, dec);
        o.connect(g);
        g.connect(lp);
        o.start(s);
        o.stop(s + dec + 0.05);
      });
    });
  }
}

export const soundscape = new SoundscapeEngine();
