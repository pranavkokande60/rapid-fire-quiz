const MUTE_KEY = 'rapid_fire_muted';

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(MUTE_KEY) === 'true';
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, String(this.muted));
    return this.muted;
  }

  _tone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  tick() {
    this._tone(880, 0.045, 'triangle', 0.04);
  }

  correct() {
    this._tone(523.25, 0.11, 'sine', 0.08, 0);
    this._tone(659.25, 0.16, 'sine', 0.09, 0.07);
  }

  wrong() {
    this._tone(210, 0.14, 'sawtooth', 0.05, 0);
    this._tone(165, 0.18, 'sawtooth', 0.05, 0.09);
  }

  finish() {
    this._tone(440, 0.12, 'sine', 0.07, 0);
    this._tone(554.37, 0.12, 'sine', 0.07, 0.08);
    this._tone(659.25, 0.24, 'sine', 0.08, 0.16);
  }
}

export const soundFX = new SoundFX();
