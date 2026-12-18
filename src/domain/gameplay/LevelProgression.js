import { skillBonus } from '../definitions/skills.js';

export class LevelProgression {
  constructor() {
    this.reset();
  }

  reset() {
    this.level = 1;
    this.xp = 0;
    this.xpToNext = 100;
    this.baseXp = 100;
    this.growth = 1.35;
    // Stats de base (inspiré Rappelz)
    this.stats = { str: 10, vit: 10, agi: 10, int: 10, wis: 10, luk: 10 };
    this.statPoints = 0;
    // Points dérivés (compatibilité avec le code existant)
    this.points = { hp: 160, maxHp: 160, mp: 80, maxMp: 80, atk: 18, def: 8 };
    this.extraDef = 0;
    this.skillPoints = 1; // JP / points compétence
    this.skills = { dash: 1 };
    this.recalcDerived(true);
  }

  // Recalcule les stats dérivées depuis les stats Rappelz-like
  recalcDerived(fill = false) {
    const s = this.stats || { str: 10, vit: 10, agi: 10, int: 10, wis: 10, luk: 10 };
    const lvl = this.level || 1;
    const derivedMaxHp = 120 + s.vit * 12 + lvl * 10;
    const derivedMaxMp = 60 + s.wis * 8 + s.int * 4 + lvl * 6;
    const derivedAtk = 10 + s.str * 2 + Math.floor(s.agi * 0.5) + lvl * 2;
    const derivedDef = 4 + Math.floor(s.vit * 1.2) + Math.floor(s.str * 0.3) + lvl;
    const oldMaxHp = this.points.maxHp || derivedMaxHp;
    const oldMaxMp = this.points.maxMp || derivedMaxMp;
    const sk = this.skills || {};
    this.points.maxHp = derivedMaxHp + skillBonus(sk, 'vigor', 'bonusHp');
    this.points.maxMp = derivedMaxMp + skillBonus(sk, 'mana', 'bonusMp');
    this.points.atk = derivedAtk + skillBonus(sk, 'shadow', 'bonusAtk');
    this.points.def = derivedDef;
    if (fill) {
      this.points.hp = this.points.maxHp;
      this.points.mp = this.points.maxMp;
    } else {
      // conserver le ratio
      const hpRatio = oldMaxHp > 0 ? (this.points.hp / oldMaxHp) : 1;
      const mpRatio = oldMaxMp > 0 ? (this.points.mp / oldMaxMp) : 1;
      this.points.hp = Math.min(this.points.maxHp, Math.max(1, Math.round(this.points.maxHp * hpRatio)));
      this.points.mp = Math.min(this.points.maxMp, Math.max(0, Math.round(this.points.maxMp * mpRatio)));
    }
  }

  loseXp(percent = 0.08) {
    const loss = Math.max(0, Math.floor(this.xp * percent));
    this.xp = Math.max(0, this.xp - loss);
    return loss;
  }

  gainXp(amount) {
    this.xp += amount;
    const leveled = [];
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = Math.round(this.baseXp * Math.pow(this.growth, this.level - 1));
      // Rappelz-like : points de stats + points de compétence à chaque niveau
      this.statPoints = (this.statPoints || 0) + 3;
      this.skillPoints += 1;
      this.recalcDerived(false);
      // heal complet au level up (confort)
      this.points.hp = this.maxHp();
      this.points.mp = this.points.maxMp;
      leveled.push(this.level);
    }
    return leveled;
  }

  maxHp() {
    return (this.points.maxHp || 100) + ((this.skills && this.skills.vigor) || 0) * 0; // déjà inclus dans recalcDerived
  }

  // Dérivées style Rappelz (pour affichage / calculs)
  getPAtk() { return (this.points.atk || 0) + Math.floor((this.stats?.str || 0) * 0.5); }
  getMAtk() { return Math.floor((this.stats?.int || 0) * 2.2 + (this.level || 1) * 1.5); }
  getPDef() { return (this.points.def || 0) + (this.extraDef || 0); }
  getMDef() { return Math.floor((this.stats?.wis || 0) * 1.4 + (this.stats?.int || 0) * 0.4 + (this.level || 1) * 0.8); }
  getAccuracy() { return 60 + (this.stats?.agi || 0) * 2 + (this.level || 1) * 2; }
  getEvasion() { return 20 + (this.stats?.agi || 0) * 1.5 + Math.floor((this.stats?.luk || 0) * 0.5); }
  getCritRate() { return Math.min(50, 5 + (this.stats?.luk || 0) * 0.8 + (this.stats?.agi || 0) * 0.2); }

  addStat(stat, amount = 1) {
    if (!this.stats || !(stat in this.stats)) return false;
    const n = Math.max(1, Math.floor(amount));
    if ((this.statPoints || 0) < n) return false;
    this.stats[stat] += n;
    this.statPoints -= n;
    this.recalcDerived(false);
    return true;
  }

  heal(amount) {
    this.points.hp = Math.min(this.maxHp(), this.points.hp + amount);
  }

  damage(amount) {
    // La défense réduit les dégâts, mais jamais de plus de 70 % :
    // les ennemis restent dangereux même quand la défense devient élevée.
    const dmg = Math.max(Math.ceil(amount * 0.3), amount - this.getPDef());
    this.points.hp = Math.max(0, this.points.hp - dmg);
    return dmg;
  }

  spendMp(amount) {
    if (this.points.mp < amount) return false;
    this.points.mp -= amount;
    return true;
  }

  regen(dt) {
    this.points.mp = Math.min(this.points.maxMp, this.points.mp + (4 + (this.stats?.wis || 0) * 0.2) * dt);
  }

  isDead() {
    return this.points.hp <= 0;
  }

  toSave() {
    return {
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      points: { ...this.points },
      stats: { ...(this.stats || {}) },
      statPoints: this.statPoints || 0,
      extraDef: this.extraDef,
      skillPoints: this.skillPoints,
      skills: { ...(this.skills || {}) },
    };
  }

  fromSave(s) {
    if (!s) return;
    this.level = s.level ?? this.level;
    this.xp = s.xp ?? this.xp;
    this.xpToNext = s.xpToNext ?? this.xpToNext;
    this.points = s.points ? { ...this.points, ...s.points } : this.points;
    this.stats = s.stats ? { ...this.stats, ...s.stats } : this.stats;
    this.statPoints = s.statPoints || 0;
    this.extraDef = s.extraDef || 0;
    this.skillPoints = s.skillPoints || 0;
    this.skills = (s.skills && typeof s.skills === 'object') ? { ...s.skills } : {};
    // Ancienne sauvegarde sans compétence : donner la compétence de départ pour pouvoir jouer
    if (Object.keys(this.skills).length === 0) this.skills = { dash: 1 };
    // Recalcule pour cohérence (mais garde HP/MP actuels si présents)
    const hp = this.points.hp; const mp = this.points.mp;
    this.recalcDerived(false);
    if (typeof hp === 'number') this.points.hp = Math.min(this.maxHp(), hp);
    if (typeof mp === 'number') this.points.mp = Math.min(this.points.maxMp, mp);
  }
}
