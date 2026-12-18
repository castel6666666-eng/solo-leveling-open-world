// Effets sonores procéduraux (Web Audio), sans fichier audio externe.
// Aucun son de fond permanent : seuls les effets ponctuels sont joués.
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.7; // 0 à 1
    this.master = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this._gain();
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  }

  _gain() {
    return this.muted ? 0 : this.volume * 0.5;
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = this._gain(); }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this._gain();
  }

  tone(freq, dur = 0.12, type = 'square', vol = 0.25) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.master);
    o.start(); o.stop(this.ctx.currentTime + dur);
  }

  play(name) {
    this.ensure();
    switch (name) {
      case 'attack': this.tone(220, 0.08, 'sawtooth', 0.18); break;
      case 'hit': this.tone(140, 0.1, 'square', 0.2); break;
      case 'hitEnemy': this.tone(180, 0.07, 'square', 0.16); break;
      case 'enemyDie': this.tone(80, 0.25, 'triangle', 0.22); break;
      case 'shadow':
        this.tone(110, 0.35, 'sine', 0.22);
        setTimeout(() => this.tone(164.8, 0.3, 'sine', 0.16), 90);
        break;
      case 'pickup':
        this.tone(660, 0.08, 'sine', 0.18);
        setTimeout(() => this.tone(880, 0.1, 'sine', 0.16), 70);
        break;
      case 'quest':
        this.tone(392, 0.14, 'sine', 0.22);
        setTimeout(() => this.tone(523, 0.14, 'sine', 0.22), 110);
        setTimeout(() => this.tone(659, 0.2, 'sine', 0.22), 220);
        break;
      case 'levelup': this.tone(523, 0.15, 'sine', 0.25); setTimeout(() => this.tone(659, 0.15, 'sine', 0.25), 120); setTimeout(() => this.tone(784, 0.2, 'sine', 0.25), 240); break;
      case 'portal': this.tone(300, 0.3, 'sine', 0.2); break;
      case 'dodge': this.tone(440, 0.06, 'triangle', 0.15); break;
      default: break;
    }
  }
}
