/**
 * Enhanced Web Audio API sound engine for QAREKEN.
 */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freqStart, freqEnd, duration, type = "triangle", volume = 0.11, delay = 0) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playCountdown(go = false) {
    this.playTone(go ? 880 : 440, go ? 920 : 440, go ? 0.24 : 0.12, "sine", 0.13);
  }

  playStep() {
    this.playTone(130, 80, 0.04, "triangle", 0.03);
  }

  playShoot(triple = false) {
    this.playTone(triple ? 740 : 580, 145, 0.095, triple ? "sawtooth" : "triangle", 0.1);
  }

  playDash() {
    this.playTone(210, 690, 0.12, "sine", 0.1);
  }

  playHit() {
    this.playTone(260, 60, 0.1, "square", 0.095);
  }

  playShield() {
    this.playTone(540, 960, 0.13, "sine", 0.11);
  }

  playCrateBreak() {
    this.playTone(190, 45, 0.16, "sawtooth", 0.13);
  }

  playExplode() {
    this.playTone(170, 34, 0.26, "sawtooth", 0.16);
    this.playTone(110, 26, 0.28, "square", 0.1, 0.03);
  }

  playPowerup() {
    [523.25, 659.25, 783.99].forEach((f, i) => {
      this.playTone(f, f * 1.05, 0.12, "triangle", 0.1, i * 0.05);
    });
  }

  playRoundWin(isMatchWin = false) {
    const notes = isMatchWin ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((f, i) => {
      this.playTone(f, f, 0.26, "triangle", 0.13, i * 0.09);
    });
  }

  playByName(name) {
    const map = {
      shoot: () => this.playShoot(false),
      triple: () => this.playShoot(true),
      dash: () => this.playDash(),
      hit: () => this.playHit(),
      shield: () => this.playShield(),
      crate: () => this.playCrateBreak(),
      explode: () => this.playExplode(),
      powerup: () => this.playPowerup(),
      roundWin: () => this.playRoundWin(false),
      matchWin: () => this.playRoundWin(true),
    };
    if (map[name]) map[name]();
  }
}

window.soundFX = new SoundFX();
