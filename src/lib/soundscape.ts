// Procedural Web Audio soundscape for AI Chronicles.
// Every sound is synthesised at runtime — no audio files ship with the site.
// A shared master bus + a generated-impulse reverb give the chimes and the
// closing music box a sense of space, like a small room late at night.

type Ambient = {
  master: GainNode;
  sources: (OscillatorNode | AudioBufferSourceNode)[];
  lfo: OscillatorNode;
};

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private bus: GainNode | null = null;
  private wet: GainNode | null = null;
  private ambient: Ambient | null = null;
  private tension: { osc: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null = null;
  private listeners = new Set<(on: boolean) => void>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const bus = this.ctx.createGain();
      bus.gain.value = 0.9;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3;
      bus.connect(comp);
      comp.connect(this.ctx.destination);

      // Generated stereo impulse response: a soft, dark 2.6s tail
      const len = Math.floor(this.ctx.sampleRate * 2.6);
      const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
        }
      }
      const conv = this.ctx.createConvolver();
      conv.buffer = ir;
      const tone = this.ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 3600;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.34;
      wet.connect(conv);
      conv.connect(tone);
      tone.connect(bus);

      this.bus = bus;
      this.wet = wet;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** route a node to the dry bus and (optionally) the reverb send */
  private out(node: AudioNode, send = 0) {
    if (!this.bus) return;
    node.connect(this.bus);
    if (send > 0 && this.wet && this.ctx) {
      const s = this.ctx.createGain();
      s.gain.value = send;
      node.connect(s);
      s.connect(this.wet);
    }
  }

  private noiseBuffer(ctx: AudioContext, seconds: number, shape?: (t: number) => number) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (shape ? shape(i / len) : 1);
    }
    return buf;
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
    if (!ctx) return;
    this.enabled = true;
    this.startAmbient(ctx);
    this.emit();
  }

  public disable(): void {
    this.enabled = false;
    this.stopAmbient();
    this.emit();
  }

  // ───────────────────────── ambient: rain on wet asphalt + twilight pad
  private startAmbient(ctx: AudioContext): void {
    if (this.ambient) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.05, now + 3);
    this.out(master, 0.15);

    // brown-ish noise → distant rain bed
    const bed = ctx.createBufferSource();
    const len = ctx.sampleRate * 6;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.035 * w) / 1.035;
        // sparse droplets on top of the bed
        const drop = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : 0;
        d[i] = last * 2.6 + drop;
      }
    }
    bed.buffer = buf;
    bed.loop = true;
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = 'lowpass';
    bedFilter.frequency.value = 900;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.42;
    bed.connect(bedFilter);
    bedFilter.connect(bedGain);
    bedGain.connect(master);
    bed.start(now);

    // pad: D3 · A3 · E4 · F#4 slowly breathing through a moving lowpass
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 520;
    padFilter.Q.value = 0.7;
    padFilter.connect(master);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.045;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start(now);

    const sources: (OscillatorNode | AudioBufferSourceNode)[] = [bed];
    const voices: [number, number, OscillatorType, number][] = [
      [146.83, 0.22, 'sine', 0],
      [220.0, 0.14, 'sine', 3],
      [329.63, 0.07, 'triangle', -4],
      [369.99, 0.045, 'sine', 5],
    ];
    voices.forEach(([f, g, type, detune]) => {
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = detune;
      gn.gain.value = g;
      o.connect(gn);
      gn.connect(padFilter);
      o.start(now);
      sources.push(o);
    });

    this.ambient = { master, sources, lfo };
  }

  private stopAmbient(): void {
    if (!this.ambient || !this.ctx) return;
    const { master, sources, lfo } = this.ambient;
    const now = this.ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    window.setTimeout(() => {
      try {
        sources.forEach((s) => s.stop());
        lfo.stop();
        master.disconnect();
      } catch {
        /* already stopped */
      }
    }, 900);
    this.ambient = null;
  }

  // ───────────────────────── Leica cloth-shutter release
  public playShutter(force = false): void {
    if (!this.enabled && !force) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const click = this.noiseBuffer(ctx, 0.05, (t) => Math.exp(-t * 18));

    const fire = (at: number, freq: number, gain: number) => {
      const src = ctx.createBufferSource();
      src.buffer = click;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, at);
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
      src.connect(bp);
      bp.connect(g);
      this.out(g, 0.12);
      src.start(at);
    };
    fire(now, 3100, 0.32);
    fire(now + 0.072, 2100, 0.2);

    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(180, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.05);
    tg.gain.setValueAtTime(0.2, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    thump.connect(tg);
    this.out(tg);
    thump.start(now);
    thump.stop(now + 0.07);
  }

  // ───────────────────────── aperture ring detent
  public playApertureTick(step = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 1350 + (Math.abs(step) % 12) * 55;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.45, now + 0.016);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);
    osc.connect(g);
    this.out(g, 0.08);
    osc.start(now);
    osc.stop(now + 0.022);
  }

  // ───────────────────────── film advance lever: three short ratchet teeth
  public playFilmAdvance(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tooth = this.noiseBuffer(ctx, 0.018, (t) => Math.exp(-t * 9));
    [0, 0.034, 0.066].forEach((dt, i) => {
      const src = ctx.createBufferSource();
      src.buffer = tooth;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2400 - i * 260;
      bp.Q.value = 2.2;
      const g = ctx.createGain();
      g.gain.value = 0.11 - i * 0.02;
      src.connect(bp);
      bp.connect(g);
      this.out(g, 0.05);
      src.start(now + dt);
    });
  }

  // ───────────────────────── crystalline chime (constellation)
  public playStarChime(index = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98];
    const f = scale[Math.abs(index) % scale.length];
    [1, 2.01, 3.98].forEach((mult, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * mult;
      const peak = [0.035, 0.01, 0.004][i];
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0002, now + 1.1 - i * 0.3);
      o.connect(g);
      this.out(g, 0.55);
      o.start(now);
      o.stop(now + 1.2);
    });
  }

  // ───────────────────────── iris: a dry mechanical sweep
  public playIris(opening = true): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, 1.1, (t) => Math.sin(Math.PI * t) * 0.8);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3;
    bp.frequency.setValueAtTime(opening ? 500 : 2600, now);
    bp.frequency.exponentialRampToValueAtTime(opening ? 2600 : 420, now + 1.0);
    const g = ctx.createGain();
    g.gain.value = 0.07;
    src.connect(bp);
    bp.connect(g);
    this.out(g, 0.3);
    src.start(now);
    for (let i = 0; i < 7; i++) {
      window.setTimeout(() => this.playApertureTick(opening ? i : 7 - i), 70 + i * 110);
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
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.25);
    osc.connect(gain);
    osc2.connect(gain);
    this.out(gain, 0.4);
    osc.start(now);
    osc2.start(now);
    this.tension = { osc, osc2, gain };
  }

  public updateHold(progress: number): void {
    if (!this.tension || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.tension.osc.frequency.setTargetAtTime(146.83 * (1 + progress), t, 0.05);
    this.tension.osc2.frequency.setTargetAtTime(220 * (1 + progress * 1.0), t, 0.05);
    this.tension.gain.gain.setTargetAtTime(0.05 + progress * 0.05, t, 0.05);
  }

  public stopHold(): void {
    if (!this.tension || !this.ctx) return;
    const { osc, osc2, gain } = this.tension;
    const t = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0.0001, t, 0.08);
    osc.stop(t + 0.5);
    osc2.stop(t + 0.5);
    this.tension = null;
  }

  // ───────────────────────── wax crack + paper unfold + chord bloom
  public playLetterUnseal(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // crack: a cluster of tiny dry snaps
    for (let i = 0; i < 9; i++) {
      const at = now + Math.random() * 0.12;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx, 0.02, (t) => Math.exp(-t * 14));
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800 + Math.random() * 2400;
      const g = ctx.createGain();
      g.gain.value = 0.12 + Math.random() * 0.12;
      src.connect(hp);
      hp.connect(g);
      this.out(g, 0.15);
      src.start(at);
    }

    // paper rustle
    const paper = ctx.createBufferSource();
    paper.buffer = this.noiseBuffer(ctx, 0.6, (t) => Math.sin(t * Math.PI) * Math.exp(-t * 1.2));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1500;
    bp.Q.value = 0.9;
    const pg = ctx.createGain();
    pg.gain.value = 0.08;
    paper.connect(bp);
    bp.connect(pg);
    this.out(pg, 0.2);
    paper.start(now + 0.18);

    // D major add9 bloom
    [293.66, 440.0, 554.37, 659.25].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      const s = now + 0.25 + idx * 0.11;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.04, s + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0004, s + 2.6);
      o.connect(g);
      this.out(g, 0.6);
      o.start(s);
      o.stop(s + 2.7);
    });
  }

  // ───────────────────────── closing music box ("晚安")
  public playMusicBox(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.05;
    // A slow descending lullaby phrase in D major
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
      [1, 3.01, 5.2].forEach((mult, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * mult;
        const peak = [0.05, 0.012, 0.004][i];
        g.gain.setValueAtTime(0.0001, s);
        g.gain.linearRampToValueAtTime(peak, s + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0002, s + 1.8 - i * 0.5);
        o.connect(g);
        this.out(g, 0.7);
        o.start(s);
        o.stop(s + 1.9);
      });
    });
  }
}

export const soundscape = new SoundscapeEngine();
