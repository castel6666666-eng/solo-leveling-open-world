export class SaveLoadSystem {
  constructor(repository) {
    this.repository = repository;
    this.version = 2;
  }

  saveGame({ levelSystem, inventory, quests, player, actionBar, actionAuto, dungeons }) {
    const data = {
      saveVersion: this.version,
      savedAt: Date.now(),
      levelSystem: levelSystem.toSave ? levelSystem.toSave() : levelSystem,
      inventory: inventory.toSave ? inventory.toSave() : inventory,
      quest: quests.toSave ? quests.toSave() : quests,
      player: player
        ? {
            x: player.position.x,
            y: player.position.y,
            z: player.position.z,
            yaw: player.yaw ?? 0,
            city: player.city,
            // Ne jamais sauvegarder un personnage mort : la sauvegarde doit toujours
            // pouvoir être reprise (handleDeath() sauvegarde juste après le décès).
            hp: levelSystem.points.hp > 0 ? levelSystem.points.hp : levelSystem.maxHp(),
            mp: levelSystem.points.mp,
          }
        : null,
      actionBar: Array.isArray(actionBar) ? actionBar : undefined,
      actionAuto: Array.isArray(actionAuto) ? actionAuto : undefined,
      dungeons: dungeons || undefined,
      shadowStock: arguments[0]?.shadowStock || undefined,
    };
    return this.repository.save(data);
  }

  loadGame() {
    const data = this.repository.load();
    if (!data) return null;
    return data;
  }

  hasSave() {
    return !!this.repository.load();
  }
}
