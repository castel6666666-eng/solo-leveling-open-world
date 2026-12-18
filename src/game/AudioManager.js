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

  _gain() { return this.muted ? 0 : this.volume * 0.6; }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = this._gain(); }
  setVolume(v) { this.volume = Math.max(0, Math.min(1, v)); if (this.master) this.master.gain.value = this._gain(); }

  _now() { return this.ctx ? this.ctx.currentTime : 0; }

  tone({ freq = 220, dur = 0.12, type = 'sine', vol = 0.2, attack = 0.005, release = 0.08, sweep = 0, when = 0, detune = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this._now() + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (sweep) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), t0 + dur);
    if (detune) o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + release);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + release + 0.02);
  }

  noise({ dur = 0.12, vol = 0.15, when = 0, hp = 800, lp = 6000 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this._now() + when;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = src;
    if (hp) { const h = this.ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; node.connect(h); node = h; }
    if (lp) { const l = this.ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; node.connect(l); node = l; }
    node.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  play(name) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'attack':
        this.noise({ dur: 0.06, vol: 0.12, hp: 1200, lp: 5000 });
        this.tone({ freq: 180, dur: 0.06, type: 'sawtooth', vol: 0.12, sweep: -80 });
        break;
      case 'hit':
      case 'hitEnemy':
        this.noise({ dur: 0.08, vol: 0.18, hp: 600, lp: 4500 });
        this.tone({ freq: 140, dur: 0.07, type: 'square', vol: 0.12, sweep: -60 });
        break;
      case 'enemyDie':
        this.noise({ dur: 0.18, vol: 0.1, hp: 200, lp: 2500 });
        this.tone({ freq: 120, dur: 0.18, type: 'triangle', vol: 0.16, sweep: -70 });
        this.tone({ freq: 70, dur: 0.25, type: 'sine', vol: 0.12, sweep: -20, when: 0.03 });
        break;
      case 'shadow':
        this.tone({ freq: 90, dur: 0.28, type: 'sine', vol: 0.2, sweep: 40 });
        this.tone({ freq: 180, dur: 0.22, type: 'triangle', vol: 0.1, sweep: -30, when: 0.05 });
        this.noise({ dur: 0.25, vol: 0.05, hp: 400, lp: 1800, when: 0.02 });
        break;
      case 'pickup':
        this.tone({ freq: 660, dur: 0.07, type: 'sine', vol: 0.16 });
        this.tone({ freq: 990, dur: 0.1, type: 'sine', vol: 0.14, when: 0.06 });
        break;
      case 'quest':
        this.tone({ freq: 392, dur: 0.12, type: 'sine', vol: 0.18 });
        this.tone({ freq: 523, dur: 0.12, type: 'sine', vol: 0.18, when: 0.1 });
        this.tone({ freq: 659, dur: 0.18, type: 'sine', vol: 0.18, when: 0.2 });
        break;
      case 'levelup':
        this.tone({ freq: 523, dur: 0.12, type: 'triangle', vol: 0.2 });
        this.tone({ freq: 659, dur: 0.12, type: 'triangle', vol: 0.2, when: 0.1 });
        this.tone({ freq: 784, dur: 0.16, type: 'triangle', vol: 0.22, when: 0.2 });
        this.tone({ freq: 1046, dur: 0.22, type: 'sine', vol: 0.16, when: 0.32 });
        break;
      case 'portal':
        this.tone({ freq: 220, dur: 0.25, type: 'sine', vol: 0.16, sweep: 220 });
        this.tone({ freq: 440, dur: 0.2, type: 'triangle', vol: 0.08, sweep: -120, when: 0.05 });
        break;
      case 'dodge':
        this.noise({ dur: 0.05, vol: 0.08, hp: 1500, lp: 7000 });
        this.tone({ freq: 520, dur: 0.05, type: 'triangle', vol: 0.1, sweep: -180 });
        break;
      case 'ui':
      case 'click':
        this.tone({ freq: 520, dur: 0.04, type: 'sine', vol: 0.08 });
        break;
      case 'error':
        this.tone({ freq: 160, dur: 0.1, type: 'square', vol: 0.1, sweep: -40 });
        break;
      case 'boss':
      case 'roar':
        this.noise({ dur: 0.35, vol: 0.18, hp: 80, lp: 900 });
        this.tone({ freq: 90, dur: 0.35, type: 'sawtooth', vol: 0.18, sweep: -30 });
        this.tone({ freq: 55, dur: 0.45, type: 'sine', vol: 0.16, sweep: 10, when: 0.05 });
        break;
      case 'chest':
        this.tone({ freq: 440, dur: 0.08, type: 'triangle', vol: 0.14 });
        this.tone({ freq: 660, dur: 0.12, type: 'sine', vol: 0.12, when: 0.06 });
        this.noise({ dur: 0.05, vol: 0.05, hp: 1200, lp: 5000, when: 0.02 });
        break;
      default:
        this.tone({ freq: 300, dur: 0.06, type: 'sine', vol: 0.08 });
        break;
    }
  }
}
