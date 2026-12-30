import { IllustrationKey } from '../types/game';

class MedievalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private bgPaused = false;
  private idleSuspendTimer: number | null = null;
  private stingerTimers: number[] = [];

  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.bgPaused || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);

      // Pre-build 1.5s pink-ish noise buffer for parchment, steel, drums & wind
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.scheduleIdleSuspend();
    return this.ctx;
  }

  private scheduleIdleSuspend() {
    if (typeof window === 'undefined') return;
    if (this.idleSuspendTimer !== null) {
      window.clearTimeout(this.idleSuspendTimer);
    }
    this.idleSuspendTimer = window.setTimeout(() => {
      this.idleSuspendTimer = null;
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }, 3500);
  }

  private clearStingerTimers() {
    if (typeof window === 'undefined') return;
    for (const id of this.stingerTimers) {
      window.clearTimeout(id);
    }
    this.stingerTimers = [];
  }

  private scheduleStingerTimer(fn: () => void, ms: number) {
    if (typeof window === 'undefined') return;
    const id = window.setTimeout(() => {
      this.stingerTimers = this.stingerTimers.filter((t) => t !== id);
      if (!this.muted && !this.bgPaused) fn();
    }, ms);
    this.stingerTimers.push(id);
  }

  public unlock() {
    this.ensureContext();
  }

  public setBackgroundPaused(paused: boolean) {
    if (this.bgPaused === paused) return;
    this.bgPaused = paused;
    if (paused) {
      this.clearStingerTimers();
      this.stopIntroSounds();
      if (this.idleSuspendTimer !== null) {
        window.clearTimeout(this.idleSuspendTimer);
        this.idleSuspendTimer = null;
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (!this.muted) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
        this.scheduleIdleSuspend();
      }
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    }
    if (muted) {
      this.clearStingerTimers();
      this.stopIntroSounds();
      if (this.idleSuspendTimer !== null) {
        window.clearTimeout(this.idleSuspendTimer);
        this.idleSuspendTimer = null;
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (!this.bgPaused) {
      this.ensureContext();
    }
  }

  private playFrameDrum(startTime: number, level = 0.18) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, startTime);
    osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.16);

    gain.gain.setValueAtTime(level, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.24);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + 0.26);
  }

  private playNoiseBurst(filterFreq: number, q: number, dur: number, level: number, startTime?: number) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = startTime ?? ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // ==================== UI & TACTICAL SOUND EFFECTS ====================

  public playParchmentTap() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    // Soft crisp vellum brush + gentle wood click
    this.playNoiseBurst(1850, 1.4, 0.065, 0.22, now);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.05);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playSealStamp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    this.playFrameDrum(now, 0.22);
    this.playNoiseBurst(750, 1.2, 0.08, 0.18, now);
  }

  public playGoldChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [1318.5, 1760, 2093].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.075, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.26);
    });
  }

  public playHornFanfare() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    this.playFrameDrum(now, 0.25);
    [220, 293.66, 329.63, 440].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now + idx * 0.11);
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.linearRampToValueAtTime(0.085, now + idx * 0.11 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.45);
    });
  }

  public playSwordClash() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    this.playNoiseBurst(3400, 3.2, 0.19, 0.32, now);
    [1120, 1680, 2240].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.16);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  }

  public playMarchStep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    this.playFrameDrum(now, 0.2);
    this.playFrameDrum(now + 0.15, 0.15);
    this.playNoiseBurst(520, 1.0, 0.1, 0.16, now + 0.03);
  }

  public playBellChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.07, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.7);
    });
  }

  private introTimers: number[] = [];

  public stopIntroSounds() {
    for (const t of this.introTimers) {
      window.clearTimeout(t);
    }
    this.introTimers = [];
  }

  public isAudioUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  private scheduleIntroTimer(fn: () => void, ms: number) {
    const id = window.setTimeout(() => {
      this.introTimers = this.introTimers.filter((t) => t !== id);
      fn();
    }, ms);
    this.introTimers.push(id);
  }

  // Synchronized dramatic SFX cues for the animated war & map-expansion intro (no looping music!)
  public playIntroChapterCue(chapterIdx: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (chapterIdx === 0) {
      // 452 AD: Deep war drum roll & distant Roman bronze horn call
      this.playFrameDrum(now, 0.34);
      this.playFrameDrum(now + 0.18, 0.22);
      this.playNoiseBurst(420, 0.7, 0.55, 0.12, now + 0.05);
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(146.83, now + 0.08);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now + 0.08);
      gain.gain.setValueAtTime(0.001, now + 0.08);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + 0.08);
      osc.stop(now + 1.1);
      return;
    }

    if (chapterIdx >= 4) {
      // 1453 AD Finale: Grand coronation horn chord + cathedral bell resonance
      this.playFrameDrum(now, 0.36);
      this.playHornFanfare();
      this.scheduleIntroTimer(() => this.playBellChime(), 190);
      return;
    }

    // Era transition: parchment sweep + double war drum + brief rising brass fifth
    this.playNoiseBurst(1250, 1.1, 0.24, 0.14, now);
    this.playFrameDrum(now, 0.28);
    this.playFrameDrum(now + 0.22, 0.2);
    const rootFreq = chapterIdx === 1 ? 164.81 : chapterIdx === 2 ? 196.0 : 220.0;
    [rootFreq, rootFreq * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(760, now + i * 0.12);
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.001, now + i * 0.12);
      gain.gain.linearRampToValueAtTime(0.065, now + i * 0.12 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.72);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.76);
    });
  }

  public playIntroExpansionPulse() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    // Soft sweeping banner wind + subtle low drum pulse as borders spread
    this.playNoiseBurst(680, 0.9, 0.34, 0.11, now);
    this.playFrameDrum(now + 0.04, 0.15);
  }

  public playIntroBattleClash(intensity = 1) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const scale = Math.max(0.55, Math.min(1.25, intensity));
    // Heavy shield thud + steel ring + follow-up blade clash
    this.playFrameDrum(now, 0.24 * scale);
    this.playNoiseBurst(3200, 2.8, 0.22, 0.26 * scale, now);
    [980, 1520, 2080].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.68, now + 0.19);
      gain.gain.setValueAtTime(0.04 * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.24);
    });
    this.scheduleIntroTimer(() => {
      this.playNoiseBurst(2600, 2.6, 0.12, 0.15 * scale);
    }, 115);
  }

  // ==================== DEDICATED EVENT STINGERS ====================

  public playEventStinger(illustration: IllustrationKey) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (illustration === 'battle' || illustration === 'tourney') {
      this.playHornFanfare();
      this.scheduleStingerTimer(() => this.playSwordClash(), 160);
      return;
    }

    if (illustration === 'birth' || illustration === 'coronation') {
      this.playBellChime();
      if (illustration === 'coronation') {
        this.scheduleStingerTimer(() => this.playHornFanfare(), 210);
      }
      return;
    }

    if (illustration === 'plague') {
      // Solemn tolling funeral bell + muted wind sigh
      this.playNoiseBurst(520, 1.0, 0.65, 0.15, now);
      [130.81, 155.56, 196.0].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.2);
        gain.gain.setValueAtTime(0.09, now + idx * 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.2 + 1.15);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + idx * 0.2);
        osc.stop(now + idx * 0.2 + 1.2);
      });
      return;
    }

    if (illustration === 'crusade') {
      // War horn fifth + solemn bell strike
      this.playFrameDrum(now, 0.26);
      [220, 329.63, 440].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(980, now + i * 0.1);
        osc.frequency.setValueAtTime(f, now + i * 0.1);
        gain.gain.setValueAtTime(0.001, now + i * 0.1);
        gain.gain.linearRampToValueAtTime(0.08, now + i * 0.1 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.58);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.62);
      });
      this.scheduleStingerTimer(() => this.playBellChime(), 280);
      return;
    }

    if (illustration === 'trade') {
      this.playGoldChime();
      this.scheduleStingerTimer(() => this.playParchmentTap(), 120);
      return;
    }

    if (illustration === 'omen') {
      // Ethereal celestial shimmer chord
      this.playNoiseBurst(2100, 3.0, 0.45, 0.1, now);
      [329.63, 493.88, 659.25, 987.77].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        gain.gain.setValueAtTime(0.055, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 1.05);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 1.1);
      });
      return;
    }

    if (illustration === 'intrigue') {
      // Dark whispered minor chord + metallic hush
      this.playNoiseBurst(1200, 2.2, 0.35, 0.16, now);
      [146.83, 174.61, 207.65].forEach((f) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.9);
      });
      return;
    }

    if (illustration === 'feast') {
      // Joyful lute & flute triad
      [293.66, 369.99, 440, 587.33].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        gain.gain.setValueAtTime(0.08, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.45);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.5);
      });
      return;
    }

    if (illustration === 'hunt') {
      // Hunting horn fifths
      [293.66, 440].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(850, now);
        osc.frequency.setValueAtTime(f, now + i * 0.14);
        gain.gain.setValueAtTime(0.001, now + i * 0.14);
        gain.gain.linearRampToValueAtTime(0.08, now + i * 0.14 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.45);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.48);
      });
      return;
    }

    if (illustration === 'dragon_fire') {
      // Deep brass growl & ember crackle
      this.playFrameDrum(now, 0.3);
      this.playNoiseBurst(900, 0.7, 0.14, 0.55, now + 0.05);
      [110, 146.83, 164.81, 220].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(640, now);
        osc.frequency.setValueAtTime(f, now + i * 0.06);
        gain.gain.setValueAtTime(0.001, now + i * 0.06);
        gain.gain.linearRampToValueAtTime(0.075, now + i * 0.06 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.78);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.82);
      });
      return;
    }

    if (illustration === 'winter_wall') {
      // Frosty northern wind shimmer & stark low chime
      this.playNoiseBurst(1600, 1.8, 0.07, 0.75, now);
      [196, 293.66, 392].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.14);
        gain.gain.setValueAtTime(0.055, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.85);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.9);
      });
      return;
    }

    if (illustration === 'dungeon_trial') {
      // Heavy iron toll & tense minor interval
      this.playFrameDrum(now, 0.28);
      [146.83, 174.61].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.18);
        gain.gain.setValueAtTime(0.08, now + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.7);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.18);
        osc.stop(now + i * 0.18 + 0.74);
      });
      return;
    }

    if (illustration === 'storm_fleet') {
      // Rolling thunder & sea spray swell
      this.playNoiseBurst(380, 0.6, 0.16, 0.68, now);
      this.playFrameDrum(now + 0.08, 0.26);
      this.playNoiseBurst(2100, 1.4, 0.06, 0.52, now + 0.18);
      return;
    }

    if (illustration === 'war_council') {
      // Tactical war drums & stern fifth
      this.playFrameDrum(now, 0.22);
      this.playFrameDrum(now + 0.16, 0.18);
      [164.81, 246.94].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + 0.06 + i * 0.1);
        gain.gain.setValueAtTime(0.07, now + 0.06 + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06 + i * 0.1 + 0.5);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + 0.06 + i * 0.1);
        osc.stop(now + 0.06 + i * 0.1 + 0.54);
      });
      return;
    }

    // Default 'throne' / 'iron_throne' royal court chime
    [illustration === 'iron_throne' ? 146.83 : 220, illustration === 'iron_throne' ? 220 : 293.66, illustration === 'iron_throne' ? 329.63 : 440].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.08, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.5);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.52);
    });
  }
}

export const gameAudio = new MedievalAudioEngine();
