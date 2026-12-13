class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private lastGeigerTime: number = 0;

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext})
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + duration
      );
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playJump(isDouble = false) {
    if (isDouble) {
      this.playTone(220, 420, 0.14, 'triangle', 0.12);
    } else {
      this.playTone(150, 310, 0.12, 'sine', 0.14);
    }
  }

  public playLand() {
    this.playTone(110, 55, 0.07, 'triangle', 0.08);
  }

  public playAttack() {
    this.playTone(320, 95, 0.11, 'sawtooth', 0.11);
  }

  public playHitEnemy() {
    this.playTone(190, 70, 0.14, 'square', 0.15);
  }

  public playHurt() {
    this.playTone(160, 52, 0.22, 'sawtooth', 0.18);
  }

  public playPickup(isMed = false) {
    if (isMed) {
      this.playTone(520, 780, 0.12, 'sine', 0.11);
      setTimeout(() => this.playTone(780, 1040, 0.14, 'sine', 0.09), 70);
    } else {
      this.playTone(440, 660, 0.11, 'triangle', 0.1);
    }
  }

  public playSurvivorFound() {
    this.playTone(392, 523, 0.14, 'triangle', 0.14);
    setTimeout(() => this.playTone(523, 659, 0.18, 'triangle', 0.14), 100);
  }

  public playBunkerDoor() {
    this.playTone(95, 60, 0.35, 'sawtooth', 0.14);
    setTimeout(() => this.playTone(260, 390, 0.2, 'sine', 0.1), 150);
  }

  public tickGeiger(radIntensity: number, nowMs: number) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    if (radIntensity <= 0.05) return;
    const minInterval = Math.max(45, 420 - radIntensity * 360);
    if (nowMs - this.lastGeigerTime > minInterval) {
      if (Math.random() < 0.45 + radIntensity * 0.5) {
        this.lastGeigerTime = nowMs;
        this.playTone(1800 + Math.random() * 900, 900, 0.015, 'square', 0.045);
      }
    }
  }
}

export const sound = new SoundEngine();
