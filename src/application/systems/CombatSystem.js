import { skillBonus } from '../../domain/definitions/skills.js';

export class CombatSystem {
  constructor({ eventBus, questSystem, inventory, audio }) {
    this.eventBus = eventBus;
    this.questSystem = questSystem;
    this.inventory = inventory;
    this.audio = audio;
  }

  // L'inventaire peut être remplacé au démarrage d'une nouvelle partie :
  // garder la référence du système de combat synchronisée.
  setInventory(inventory) {
    this.inventory = inventory;
  }

  playerAttackDamage(levelSystem) {
    // L'aura d'ombre est déjà incluse dans points.atk (recalcDerived).
    // Le passif Cœur du monarque multiplie tous les dégâts (coups et compétences).
    const fury = 1 + skillBonus(levelSystem.skills, 'fury', 'bonusDmg');
    return Math.round((levelSystem.points.atk + this.inventory.atkBonus()) * fury);
  }

  applyEnemyKilled(enemy, levelSystem, onMessage) {
    const levels = levelSystem.gainXp(enemy.xpReward);
    if (onMessage) onMessage(`+${enemy.xpReward} XP`, 1.2);
    if (this.audio) this.audio.play('enemyDie');

    const ready = this.questSystem.onKill(!!enemy.isBoss) || [];
    for (const q of ready) {
      if (onMessage) onMessage(`Quête prête : ${q.title} — retournez voir votre donneur de quête`, 2.5);
    }

    const lvlReady = this.questSystem.updateProgress(levelSystem.level, this.inventory.equippedCount()) || [];
    for (const q of lvlReady) {
      if (onMessage) onMessage(`Quête prête : ${q.title} — retournez voir votre donneur de quête`, 2.5);
    }

    if (levels.length) {
      if (onMessage) onMessage(`NIVEAU ${levels[levels.length - 1]} !`, 2.5);
      if (this.audio) this.audio.play('levelup');
      return { leveledUp: true, levels };
    }
    return { leveledUp: false, levels: [] };
  }
}
