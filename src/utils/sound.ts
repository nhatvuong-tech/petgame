class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('mlc_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('mlc_muted', this.muted ? '1' : '0');
    } catch {
      // ignore storage failure
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', delay = 0, gainVal = 0.08): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public playTap(): void {
    this.playTone(580, 0.11, 'sine', 0, 0.07);
    this.playTone(760, 0.14, 'triangle', 0.06, 0.06);
  }

  public playEat(): void {
    this.playTone(340, 0.08, 'triangle', 0, 0.08);
    this.playTone(420, 0.08, 'triangle', 0.1, 0.08);
    this.playTone(520, 0.14, 'sine', 0.2, 0.07);
  }

  public playClean(): void {
    this.playTone(520, 0.1, 'sine', 0, 0.06);
    this.playTone(680, 0.1, 'sine', 0.08, 0.06);
    this.playTone(880, 0.16, 'sine', 0.16, 0.06);
  }

  public playSleep(): void {
    this.playTone(440, 0.22, 'sine', 0, 0.05);
    this.playTone(349.23, 0.28, 'sine', 0.16, 0.05);
  }

  public playCoin(): void {
    this.playTone(880, 0.09, 'triangle', 0, 0.07);
    this.playTone(1174.66, 0.18, 'triangle', 0.07, 0.07);
  }

  public playHappy(): void {
    this.playTone(523.25, 0.1, 'triangle', 0, 0.07);
    this.playTone(659.25, 0.1, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 0.18, 'triangle', 0.16, 0.07);
  }

  public playAlert(): void {
    this.playTone(280, 0.14, 'sawtooth', 0, 0.04);
  }

  public playBirthSceneSound(scene: number): void {
    if (scene === 1) {
      // Twinkling night lullaby notes
      this.playTone(392.0, 0.35, 'sine', 0, 0.05);
      this.playTone(493.88, 0.35, 'sine', 0.25, 0.05);
      this.playTone(587.33, 0.45, 'sine', 0.5, 0.05);
    } else if (scene === 2) {
      // Egg cracking anticipation
      this.playTone(440, 0.12, 'triangle', 0, 0.06);
      this.playTone(523.25, 0.12, 'triangle', 0.28, 0.06);
      this.playTone(659.25, 0.25, 'sine', 0.55, 0.07);
    } else if (scene === 3) {
      // Joyful birth fanfare chime
      this.playTone(523.25, 0.16, 'triangle', 0, 0.07);
      this.playTone(659.25, 0.16, 'triangle', 0.14, 0.07);
      this.playTone(783.99, 0.18, 'triangle', 0.28, 0.07);
      this.playTone(1046.5, 0.45, 'sine', 0.44, 0.08);
    } else if (scene === 4) {
      // Warm growth journey arpeggio
      this.playTone(440, 0.18, 'sine', 0, 0.05);
      this.playTone(554.37, 0.18, 'sine', 0.16, 0.05);
      this.playTone(659.25, 0.22, 'sine', 0.32, 0.05);
      this.playTone(880, 0.38, 'sine', 0.48, 0.06);
    } else if (scene === 5) {
      // Homecoming cadence
      this.playTone(587.33, 0.18, 'triangle', 0, 0.06);
      this.playTone(739.99, 0.18, 'triangle', 0.15, 0.06);
      this.playTone(880, 0.42, 'sine', 0.32, 0.07);
    }
  }
}

export const soundFX = new SoundEngine();
