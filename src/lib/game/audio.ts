// Áudio 100% sintetizado (Web Audio): efeitos de jutsu e trilha ambiente com koto pentatônico,
// vento e grilos à noite. Só inicia após um gesto do usuário.
import type { SfxName } from "./engine";

type Wave = OscillatorType;

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private delay: DelayNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private cricketGain: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  muted = false;
  volume = (() => {
    try {
      const v = Number(window.localStorage.getItem("nwn-volume"));
      return Number.isFinite(v) && v > 0 && v <= 1 ? v : 0.8;
    } catch {
      return 0.8;
    }
  })();

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(ctx.destination);
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 0.5;
    this.sfxGain.connect(this.master);
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.32;
    this.musicGain.connect(this.master);
    // eco do koto
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = 0.38;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2200;
    this.delay.connect(lp);
    lp.connect(fb);
    fb.connect(this.delay);
    lp.connect(this.musicGain);
    // ruído
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    this.startAmbient();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.05);
  }
  setVolume(v: number) {
    this.volume = Math.max(0.02, Math.min(1, v));
    try {
      window.localStorage.setItem("nwn-volume", String(this.volume));
    } catch {
      /* sem armazenamento */
    }
    if (this.master && this.ctx && !this.muted) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
  }
  setNight(n: number) {
    if (this.cricketGain && this.ctx) this.cricketGain.gain.setTargetAtTime(n > 0.5 ? (n - 0.5) * 0.05 : 0, this.ctx.currentTime, 1);
  }

  private tone(freq: number, dur: number, type: Wave, vol: number, slideTo?: number, delay = 0, dest?: AudioNode) {
    const c = this.ctx;
    if (!c || !this.sfxGain) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest ?? this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = "lowpass", slideTo?: number, delay = 0) {
    const c = this.ctx;
    if (!c || !this.noiseBuf || !this.sfxGain) return;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  sfx(name: SfxName) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case "hit": this.noise(0.12, 0.5, 900, 1, "lowpass", 200); this.tone(140, 0.12, "square", 0.18, 60); break;
      case "kunai": this.noise(0.14, 0.22, 3000, 2, "bandpass", 6000); this.tone(900, 0.1, "triangle", 0.08, 1500); break;
      case "fire": this.noise(0.6, 0.45, 1400, 0.8, "lowpass", 300); this.tone(220, 0.5, "sawtooth", 0.1, 90); break;
      case "water": this.noise(0.5, 0.3, 700, 4, "bandpass", 1800); this.tone(520, 0.4, "sine", 0.14, 880); break;
      case "wind": this.noise(0.7, 0.4, 600, 3, "bandpass", 2600); break;
      case "earth": this.tone(70, 0.5, "square", 0.3, 38); this.noise(0.45, 0.4, 500, 1, "lowpass", 120); break;
      case "lightning": this.noise(0.3, 0.5, 5000, 1, "highpass"); this.tone(1800, 0.25, "sawtooth", 0.14, 120); this.tone(90, 0.35, "square", 0.2, 40, 0.05); break;
      case "fusion": this.tone(180, 0.9, "sawtooth", 0.16, 720); this.tone(360, 0.9, "triangle", 0.12, 1080); this.noise(0.9, 0.3, 400, 2, "bandpass", 3200); break;
      case "kawarimi": this.noise(0.35, 0.4, 2400, 1, "highpass"); this.tone(300, 0.2, "triangle", 0.1, 90); break;
      case "pickup": this.tone(880, 0.1, "square", 0.1); this.tone(1320, 0.14, "square", 0.1, undefined, 0.08); break;
      case "levelup": [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.18, undefined, i * 0.09)); break;
      case "rank": [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.45, "triangle", 0.2, undefined, i * 0.12)); break;
      case "quest": this.tone(660, 0.14, "triangle", 0.16); this.tone(880, 0.14, "triangle", 0.16, undefined, 0.12); this.tone(1175, 0.3, "triangle", 0.16, undefined, 0.24); break;
      case "hurt": this.noise(0.16, 0.4, 500, 1, "lowpass", 120); this.tone(110, 0.18, "sawtooth", 0.16, 50); break;
      case "die": this.tone(260, 0.9, "sawtooth", 0.2, 50); break;
      case "potion": this.tone(500, 0.1, "sine", 0.18, 900); this.tone(750, 0.12, "sine", 0.16, 1200, 0.1); break;
      case "click": this.tone(1200, 0.04, "square", 0.05); break;
      case "travel": this.noise(0.5, 0.35, 3000, 1, "highpass"); this.tone(200, 0.5, "triangle", 0.12, 800); break;
    }
  }

  private pluck(freq: number, delay = 0) {
    const c = this.ctx;
    if (!c || !this.musicGain || !this.delay) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const o2 = c.createOscillator();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    o.type = "triangle";
    o2.type = "sine";
    o.frequency.value = freq;
    o2.frequency.value = freq * 2.003;
    f.type = "lowpass";
    f.frequency.setValueAtTime(3600, t);
    f.frequency.exponentialRampToValueAtTime(500, t + 1.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    o.connect(f);
    o2.connect(f);
    f.connect(g);
    g.connect(this.musicGain);
    g.connect(this.delay);
    o.start(t);
    o2.start(t);
    o.stop(t + 2.5);
    o2.stop(t + 2.5);
  }

  private startAmbient() {
    const c = this.ctx;
    if (!c || !this.noiseBuf || !this.musicGain) return;
    // vento
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 420;
    bp.Q.value = 0.7;
    const wg = c.createGain();
    wg.gain.value = 0.05;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.08;
    const lg = c.createGain();
    lg.gain.value = 0.03;
    lfo.connect(lg);
    lg.connect(wg.gain);
    src.connect(bp);
    bp.connect(wg);
    wg.connect(this.musicGain);
    src.start();
    lfo.start();
    // grilos
    const cr = c.createOscillator();
    cr.type = "sine";
    cr.frequency.value = 4300;
    const am = c.createOscillator();
    am.frequency.value = 22;
    const amg = c.createGain();
    amg.gain.value = 0.5;
    const cg = c.createGain();
    cg.gain.value = 0;
    this.cricketGain = cg;
    const mod = c.createGain();
    mod.gain.value = 0.5;
    am.connect(amg);
    amg.connect(mod.gain);
    cr.connect(mod);
    mod.connect(cg);
    cg.connect(this.musicGain);
    cr.start();
    am.start();
    // koto: escala Hirajoshi em Ré
    const base = 293.66;
    const scale = [0, 2, 3, 7, 8, 12, 14, 15, 19];
    const melody = () => {
      if (!this.ctx || this.muted) return;
      if (Math.random() < 0.55) return;
      const n = 1 + ((Math.random() * 3) | 0);
      let idx = (Math.random() * 6) | 0;
      for (let i = 0; i < n; i++) {
        idx = Math.max(0, Math.min(scale.length - 1, idx + ((Math.random() * 5) | 0) - 2));
        this.pluck(base * Math.pow(2, scale[idx] / 12), i * (0.28 + Math.random() * 0.22));
      }
      if (Math.random() < 0.25) this.pluck(base * 0.5, 0);
    };
    this.timer = setInterval(melody, 2600);
    melody();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.cricketGain = null;
  }
}

export const gameAudio = new GameAudio();
