class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxVol = 0.85;
  private musicVol = 0.55;
  private ambientTimer: number | null = null;
  private mood: 'calm' | 'tense' | 'underground' = 'calm';
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private envKind: 'shore' | 'forest' | 'rain' | 'storm' | 'underground' = 'shore';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureEnvLoop(ctx: AudioContext) {
    if (this.noiseSource) return;
    try {
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        // Soft pink-ish ocean/wind noise
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 2.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 380;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.noiseSource = src;
      this.noiseFilter = filter;
      this.noiseGain = gain;
    } catch {
      // Ignore WebAudio restrictions cleanly
    }
  }

  private updateEnvAudio() {
    if (!this.ctx || !this.noiseGain || !this.noiseFilter) return;
    const now = this.ctx.currentTime;
    const baseVol = Math.max(this.musicVol, this.sfxVol * 0.45);
    if (baseVol <= 0.02 || this.ctx.state !== 'running') {
      this.noiseGain.gain.setTargetAtTime(0.0001, now, 0.2);
      return;
    }
    let freq = 340;
    let level = 0.012 * baseVol;
    if (this.envKind === 'rain') {
      freq = 1350;
      level = 0.022 * baseVol;
    } else if (this.envKind === 'storm') {
      freq = 920;
      level = 0.03 * baseVol;
    } else if (this.envKind === 'underground') {
      freq = 160;
      level = 0.016 * baseVol;
    } else if (this.envKind === 'forest') {
      freq = 440;
      level = 0.01 * baseVol;
    } else {
      freq = 320;
      level = 0.014 * baseVol;
    }
    this.noiseFilter.frequency.setTargetAtTime(freq, now, 0.4);
    this.noiseGain.gain.setTargetAtTime(level, now, 0.4);
  }

  public setVolumes(music: number, sfx: number) {
    this.musicVol = Math.max(0, Math.min(1, music / 100));
    this.sfxVol = Math.max(0, Math.min(1, sfx / 100));
    this.updateEnvAudio();
  }

  public setAmbientMood(mood: 'calm' | 'tense' | 'underground') {
    this.mood = mood;
  }

  public setEnvironmentLoop(kind: 'shore' | 'forest' | 'rain' | 'storm' | 'underground') {
    if (this.envKind !== kind) {
      this.envKind = kind;
      this.updateEnvAudio();
    }
  }

  public unlockAndStartAmbient() {
    const ctx = this.ensureContext();
    if (ctx) {
      this.ensureEnvLoop(ctx);
      this.updateEnvAudio();
    }
    if (this.ambientTimer !== null || typeof window === 'undefined') return;
    const calmNotes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const tenseNotes = [110.0, 116.54, 130.81, 146.83, 164.81];
    const undergroundNotes = [98.0, 130.81, 155.56, 196.0];

    this.ambientTimer = window.setInterval(() => {
      this.updateEnvAudio();
      if (this.musicVol <= 0.02) return;
      const c = this.ctx;
      if (!c || c.state !== 'running') return;

      const palette =
        this.mood === 'underground'
          ? undergroundNotes
          : this.mood === 'tense'
          ? tenseNotes
          : calmNotes;
      const freq = palette[Math.floor(Math.random() * palette.length)];
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = this.mood === 'calm' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (this.mood !== 'calm') {
        osc.frequency.exponentialRampToValueAtTime(freq * 0.96, c.currentTime + 2.1);
      }
      const peak = (this.mood === 'calm' ? 0.024 : 0.032) * this.musicVol;
      const dur = this.mood === 'calm' ? 1.45 : 2.3;
      gain.gain.setValueAtTime(0.0001, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(peak, c.currentTime + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur - 0.05);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    }, 3100);
  }

  public playFootstep(surface: 'sand' | 'grass' | 'water' | 'stone') {
    if (this.sfxVol <= 0.02) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const v = 0.042 * this.sfxVol;

    if (surface === 'water') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
      gain.gain.setValueAtTime(v * 1.15, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (surface === 'stone') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 + Math.random() * 50, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.05);
      gain.gain.setValueAtTime(v * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.065);
    } else if (surface === 'sand') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135 + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.06);
      gain.gain.setValueAtTime(v * 0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.075);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160 + Math.random() * 35, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.055);
      gain.gain.setValueAtTime(v * 0.72, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }

  public play(
    kind:
      | 'tap'
      | 'chop'
      | 'mine'
      | 'pickup'
      | 'craft'
      | 'build'
      | 'slash'
      | 'hit'
      | 'eat'
      | 'drink'
      | 'milestone'
      | 'heartbeat'
      | 'thunder'
      | 'howl'
      | 'horn'
      | 'whisper'
      | 'dodge'
      | 'splash'
      | 'fish'
      | 'waystone'
      | 'achievement'
      | 'bow'
  ) {
    if (this.sfxVol <= 0.02) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const v = 0.12 * this.sfxVol;

    switch (kind) {
      case 'tap':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
        gain.gain.setValueAtTime(v * 0.6, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.08);
        break;
      case 'chop':
        osc.type = 'square';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.1);
        gain.gain.setValueAtTime(v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      case 'mine':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(820, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
        gain.gain.setValueAtTime(v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      case 'pickup':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(v * 0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
        break;
      case 'craft':
      case 'build':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(440, now + 0.08);
        osc.frequency.setValueAtTime(660, now + 0.16);
        gain.gain.setValueAtTime(v, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      case 'slash':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.1);
        gain.gain.setValueAtTime(v * 0.85, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
        break;
      case 'hit':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.16);
        gain.gain.setValueAtTime(v * 1.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
        break;
      case 'eat':
      case 'drink':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(390, now);
        osc.frequency.exponentialRampToValueAtTime(590, now + 0.14);
        gain.gain.setValueAtTime(v * 0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
        break;
      case 'dodge':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.13);
        gain.gain.setValueAtTime(v * 0.75, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.16);
        break;
      case 'splash':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.18);
        gain.gain.setValueAtTime(v * 0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.21);
        break;
      case 'fish':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.setValueAtTime(640, now + 0.1);
        osc.frequency.setValueAtTime(860, now + 0.2);
        gain.gain.setValueAtTime(v * 0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.start(now);
        osc.stop(now + 0.36);
        break;
      case 'waystone':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(392, now);
        osc.frequency.setValueAtTime(523.25, now + 0.12);
        osc.frequency.setValueAtTime(783.99, now + 0.24);
        gain.gain.setValueAtTime(v * 1.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
        osc.start(now);
        osc.stop(now + 0.58);
        break;
      case 'milestone':
      case 'achievement':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.1);
        osc.frequency.setValueAtTime(659.25, now + 0.2);
        osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(v * 1.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.58);
        break;
      case 'heartbeat':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(64, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
        gain.gain.setValueAtTime(v * 1.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.18);
        break;
      case 'thunder':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(92, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.85);
        gain.gain.setValueAtTime(v * 1.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.start(now);
        osc.stop(now + 0.92);
        break;
      case 'howl':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(370, now + 0.28);
        osc.frequency.exponentialRampToValueAtTime(195, now + 0.85);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(v * 0.85, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.start(now);
        osc.stop(now + 0.92);
        break;
      case 'horn':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(182, now + 0.14);
        osc.frequency.setValueAtTime(175, now + 0.35);
        gain.gain.setValueAtTime(v * 0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.58);
        break;
      case 'whisper':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.65);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(v * 0.45, now + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
        osc.start(now);
        osc.stop(now + 0.7);
        break;
      case 'bow':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
        gain.gain.setValueAtTime(v * 0.95, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
