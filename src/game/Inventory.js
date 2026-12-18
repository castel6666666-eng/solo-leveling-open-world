// Point d'entrée historique : ré-exporte l'inventaire refactoré (domain).
export {
  Inventory,
  EQUIP_SLOTS,
  EQUIP_LABELS,
  TYPE_LABELS,
  TYPE_TO_SLOTS,
  isEquipment,
} from '../domain/gameplay/Inventory.js';
export {
  ITEMS,
  LOOT_TABLES,
  RARITIES,
  RARITY_ORDER,
  getItem,
  sellPrice,
  statText,
  rollLoot,
} from '../domain/definitions/items.js';
