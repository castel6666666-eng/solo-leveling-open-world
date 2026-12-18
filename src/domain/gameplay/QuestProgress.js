import { QUEST_DEFS } from '../definitions/quests.js';

// Suivi des quêtes : les quêtes forment une chaîne (dans l'ordre de QUEST_DEFS).
// Quand une quête acceptée atteint son objectif, elle passe en `ready` :
// le joueur doit retourner voir son donneur pour réclamer la récompense.
export class QuestProgress {
  constructor() {
    this.reset();
  }

  reset() {
    this.quests = QUEST_DEFS.map((q) => ({ ...q, accepted: false, done: false, ready: false, progress: 0 }));
    this.kills = 0;
    this.bossKills = 0;
    this.clears = 0;
    this.bestBossLevel = 0;
    this.gateReached = false;
    this._level = 1;
    this._equipped = 0;
  }

  giverName(q) {
    return q && q.giver ? q.giver : '';
  }

  _progressFor(q) {
    switch (q.type) {
      case 'kills': return Math.min(this.kills, q.target);
      case 'boss': return Math.min(this.bossKills, q.target);
      case 'gate': return this.gateReached ? 1 : 0;
      case 'level': return Math.min(this._level, q.target);
      case 'equip': return Math.min(this._equipped, q.target);
      case 'bosslevel': return Math.min(this.bestBossLevel, q.target);
      default: return 0;
    }
  }

  // Recalcule la progression de toutes les quêtes acceptées.
  // Retourne les quêtes qui viennent de devenir `ready`.
  _sync() {
    const completed = [];
    for (const q of this.quests) {
      if (!q.accepted || q.done) continue;
      q.progress = this._progressFor(q);
      if (!q.ready && q.progress >= q.target) {
        q.ready = true;
        completed.push(q);
      }
    }
    return completed;
  }

  syncContext(ctx = {}) {
    if (typeof ctx.level === 'number') this._level = ctx.level;
    if (typeof ctx.equipped === 'number') this._equipped = ctx.equipped;
  }

  updateProgress(level, equipped) {
    this.syncContext({ level, equipped });
    return this._sync();
  }

  // Accepte une quête. Retourne la quête si elle est déjà prête (objectif déjà rempli), sinon null.
  accept(id, ctx = {}) {
    this.syncContext(ctx);
    const q = this.quests.find((x) => x.id === id);
    if (!q || q.accepted || q.done) return null;
    if (!this.isUnlocked(q)) return null;
    q.accepted = true;
    q.progress = this._progressFor(q);
    if (q.progress >= q.target) {
      q.ready = true;
      return q;
    }
    return null;
  }

  // Réclame la récompense d'une quête prête. Retourne la quête ou null.
  claim(id) {
    const q = this.quests.find((x) => x.id === id);
    if (!q || !q.ready || q.done) return null;
    q.done = true;
    q.ready = false;
    q.progress = q.target;
    return q;
  }

  isUnlocked(q) {
    const idx = this.quests.indexOf(q);
    if (idx <= 0) return true;
    for (let i = 0; i < idx; i++) {
      if (!this.quests[i].done) return false;
    }
    return true;
  }

  onKill(isBoss) {
    this.kills++;
    if (isBoss) this.bossKills++;
    return this._sync();
  }

  onGate() {
    this.gateReached = true;
    return this._sync();
  }

  onDungeonClear(dungeonLevel) {
    this.clears++;
    if (dungeonLevel > this.bestBossLevel) this.bestBossLevel = dungeonLevel;
    return this._sync();
  }

  current() {
    return this.quests.find((q) => !q.done) || null;
  }

  // Quête que ce PNJ donne actuellement (la première quête non terminée de la chaîne).
  questForNpc(npcId) {
    const q = this.current();
    if (q && q.giver === npcId) return q;
    return null;
  }

  // Ce PNJ a-t-il encore des quêtes plus tard dans l'histoire ?
  hasFutureQuests(npcId) {
    return this.quests.some((q) => !q.done && q.giver === npcId);
  }

  allDone() {
    return this.quests.every((q) => q.done);
  }

  toSave() {
    return {
      quests: this.quests.map((q) => ({ id: q.id, progress: q.progress, done: q.done, accepted: !!q.accepted, ready: !!q.ready })),
      kills: this.kills,
      bossKills: this.bossKills,
      clears: this.clears,
      bestBossLevel: this.bestBossLevel,
      gateReached: this.gateReached,
    };
  }

  fromSave(s) {
    if (!s) return;
    this.kills = s.kills || 0;
    this.bossKills = s.bossKills || 0;
    this.clears = s.clears || 0;
    this.bestBossLevel = s.bestBossLevel || 0;
    this.gateReached = !!s.gateReached;
    if (Array.isArray(s.quests)) {
      for (const saved of s.quests) {
        const q = this.quests.find((x) => x.id === saved.id);
        if (!q) continue;
        q.progress = saved.progress ?? 0;
        q.done = !!saved.done;
        q.ready = !!saved.ready && !q.done;
        q.accepted = saved.accepted !== undefined ? !!saved.accepted : (q.done || q.ready || q.progress > 0);
        if (q.done) { q.progress = q.target; q.ready = false; }
        else if (q.accepted && !q.ready && q.progress >= q.target) q.ready = true;
      }
    } else {
      // Ancienne sauvegarde partielle sans liste de quêtes
      const qMarker = this.quests[0];
      if (qMarker) {
        qMarker.accepted = true;
        qMarker.progress = Math.min(this.kills, qMarker.target);
        if (this.kills >= qMarker.target) { qMarker.ready = true; }
      }
    }
  }
}
