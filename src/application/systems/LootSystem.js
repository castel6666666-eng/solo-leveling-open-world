import { getItem } from '../../domain/definitions/items.js';

export class LootSystem {
  constructor({ inventory }) {
    this.inventory = inventory;
  }

  // `drop` utilise la forme créée par Game.spawnDrop() :
  //   { type: 'gold', amount }  ou  { type: <id>, item: { id, count, lvl } }
  pickupDrop(drop) {
    if (!drop) return null;
    if (drop.type === 'gold') {
      const amount = Math.max(0, Math.floor(drop.amount || 0));
      this.inventory.gold += amount;
      return `+${amount} or`;
    }
    const entry = drop.item || (typeof drop.type === 'string' ? { id: drop.type, count: 1 } : null);
    if (!entry || !entry.id) return null;
    const it = getItem(entry);
    if (!this.inventory.addEntry(entry)) return null;
    return `Butin : ${it ? it.name : entry.id}${it ? ' (' + it.rarityName + ')' : ''}`;
  }
}
