import { ITEMS, getItem, sellPrice, RARITIES, getTier } from '../definitions/items.js';

const BAG_SIZE_BASE = 24;
const BAG_SIZE_PER_LEVEL = 2;
const BAG_SIZE_MAX = 72;
const MAX_WEIGHT_BASE = 50;
const MAX_STACK = 99;
const STACKABLE_TYPES = ['consumable'];

export function bagSizeForLevel(level = 1) {
  return Math.min(BAG_SIZE_MAX, BAG_SIZE_BASE + Math.max(0, Math.floor(level - 1)) * BAG_SIZE_PER_LEVEL);
}

// Cases du mannequin d'équipement (dans l'ordre d'affichage) - style Rappelz
export const EQUIP_SLOTS = ['weapon', 'shield', 'helmet', 'chest', 'gloves', 'legs', 'boots', 'belt', 'ring1', 'ring2', 'earring1', 'earring2', 'amulet', 'cloak'];

export const EQUIP_LABELS = {
  weapon: 'Arme',
  shield: 'Bouclier',
  helmet: 'Casque',
  chest: 'Armure',
  gloves: 'Gantelets',
  legs: 'Pantalon',
  boots: 'Bottes',
  belt: 'Ceinture',
  ring1: 'Anneau 1',
  ring2: 'Anneau 2',
  earring1: 'Boucle 1',
  earring2: 'Boucle 2',
  amulet: 'Collier',
  cloak: 'Cape',
};

export const TYPE_LABELS = {
  weapon: 'Arme',
  helmet: 'Casque',
  chest: 'Plastron',
  gloves: 'Gants',
  legs: 'Jambières',
  boots: 'Bottes',
  ring: 'Anneau',
  amulet: 'Collier',
  consumable: 'Consommable',
  misc: 'Divers',
};

// Type d'objet -> cases d'équipement possibles.
// 'armor' et 'accessory' sont les anciens noms (sauvegardes existantes).
export const TYPE_TO_SLOTS = {
  weapon: ['weapon'],
  shield: ['shield'],
  helmet: ['helmet'],
  chest: ['chest'],
  armor: ['chest'],
  gloves: ['gloves'],
  legs: ['legs'],
  boots: ['boots'],
  belt: ['belt'],
  ring: ['ring1', 'ring2'],
  earring: ['earring1', 'earring2'],
  accessory: ['ring1', 'ring2'],
  amulet: ['amulet'],
  cloak: ['cloak'],
};

export function isEquipment(it) {
  return !!(it && TYPE_TO_SLOTS[it.type]);
}

function emptyEquipped() {
  const eq = {};
  for (const k of EQUIP_SLOTS) eq[k] = null;
  return eq;
}

// Transforme une référence d'objet (id texte ou {id, lvl}) en entrée d'inventaire normalisée.
function normalizeEntry(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const base = ITEMS[raw];
    if (!base) return null;
    return base.type === 'consumable' ? { id: raw, count: 1 } : { id: raw, count: 1, lvl: base.lvl || 1 };
  }
  if (typeof raw === 'object' && raw.id && ITEMS[raw.id]) {
    const count = Math.max(1, Math.floor(raw.count || 1));
    const base = ITEMS[raw.id];
    if (base.type === 'consumable') return { id: raw.id, count };
    const lvl = Math.max(1, Math.floor(raw.lvl || base.lvl || 1));
    const out = { id: raw.id, count, lvl };
    if (raw.bonus && typeof raw.bonus === 'object') out.bonus = { ...raw.bonus };
    return out;
  }
  return null;
}

export class Inventory {
  constructor(level = 1) {
    this.capacity = bagSizeForLevel(level);
    this.slots = new Array(this.capacity).fill(null);
    this.equipped = emptyEquipped();
    this.gold = 0;
    this.maxWeight = MAX_WEIGHT_BASE;
    // starter items
    this.add('sword_basic');
    this.add('potion_hp', 2);
  }

  expandForLevel(level = 1) {
    const next = bagSizeForLevel(level);
    if (next <= this.capacity) return false;
    while (this.slots.length < next) this.slots.push(null);
    this.capacity = next;
    return true;
  }

  isStackable(id) {
    return !!(ITEMS[id] && STACKABLE_TYPES.includes(ITEMS[id].type));
  }

  // Ajoute `amount` objets. `lvl` = niveau d'objet (pour l'équipement).
  add(id, amount = 1, lvl = null, bonus = null) {
    const base = ITEMS[id];
    if (!base || amount <= 0) return false;
    if (this.isStackable(id)) {
      let remaining = amount;
      const itemLvl = Math.max(1, Math.floor(lvl || base.lvl || 1));
      const bonusKey = bonus ? JSON.stringify(bonus) : '';
      // 1) remplir les piles existantes (même id + même niveau/bonus pour l'équipement)
      for (let i = 0; i < this.slots.length && remaining > 0; i++) {
        const s = this.slots[i];
        if (!s || s.id !== id || s.count >= MAX_STACK) continue;
        if (isEquipment(base)) {
          const sLvl = s.lvl || base.lvl || 1;
          const sBonus = s.bonus ? JSON.stringify(s.bonus) : '';
          if (sLvl !== itemLvl || sBonus !== bonusKey) continue;
        }
        const n = Math.min(MAX_STACK - s.count, remaining);
        s.count += n;
        remaining -= n;
      }
      // 2) ouvrir de nouvelles piles
      while (remaining > 0) {
        const idx = this.slots.indexOf(null);
        if (idx === -1) return remaining < amount;
        const n = Math.min(MAX_STACK, remaining);
        const entry = { id, count: n };
        if (isEquipment(base)) { entry.lvl = itemLvl; if (bonus && Object.keys(bonus).length) entry.bonus = bonus; }
        this.slots[idx] = entry;
        remaining -= n;
      }
      return true;
    }
    // Objets non empilables : une case par objet
    const itemLvl = Math.max(1, Math.floor(lvl || base.lvl || 1));
    let remaining = amount;
    while (remaining > 0) {
      const idx = this.slots.indexOf(null);
      if (idx === -1) return remaining < amount;
      const entry = { id, count: 1, lvl: itemLvl };
      if (bonus && typeof bonus === 'object' && Object.keys(bonus).length) entry.bonus = bonus;
      this.slots[idx] = entry;
      remaining--;
    }
    return true;
  }

  // Ajoute une entrée de butin { id, lvl, count? }
  addEntry(entry) {
    if (!entry || !entry.id) return false;
    return this.add(entry.id, entry.count || 1, entry.lvl || null);
  }

  removeSlot(slot) {
    if (slot < 0 || slot >= this.slots.length) return null;
    const s = this.slots[slot];
    this.slots[slot] = null;
    return s ? s.id : null;
  }

  move(from, to) {
    if (from < 0 || to < 0 || from >= this.slots.length || to >= this.slots.length) return false;
    const a = this.slots[from];
    const b = this.slots[to];
    if (!a) return false;
    // Fusion de deux piles du même consommable
    if (b && b.id === a.id && this.isStackable(a.id)) {
      const space = MAX_STACK - b.count;
      if (space > 0) {
        const n = Math.min(space, a.count);
        b.count += n;
        a.count -= n;
        if (a.count <= 0) this.slots[from] = null;
      }
      return true;
    }
    this.slots[from] = b;
    this.slots[to] = a;
    return true;
  }

  // Équipe l'objet de la case `slot`. `targetKey` permet de viser une case précise (ex: ring2).
  equip(slot, targetKey = null) {
    if (slot < 0 || slot >= this.slots.length) return false;
    const s = this.slots[slot];
    if (!s || !ITEMS[s.id]) return false;
    const it = ITEMS[s.id];
    const keys = TYPE_TO_SLOTS[it.type];
    if (!keys) return false;
    let key;
    if (targetKey && keys.includes(targetKey)) key = targetKey;
    else key = keys.find((k) => !this.equipped[k]) || keys[0];
    const prev = this.equipped[key];
    const lvl = Math.max(1, Math.floor(s.lvl || it.lvl || 1));
    const bonus = s.bonus || null;
    const sockets = s.sockets || null;
    this.equipped[key] = { id: s.id, lvl, bonus, sockets, durability: s.durability ?? it.maxDurability ?? 100 };
    // retirer 1 de la pile source
    s.count = (s.count || 1) - 1;
    if (s.count <= 0) this.slots[slot] = null;
    // remettre l'ancien équipé dans le sac (stack si possible)
    if (prev) {
      const prevEntry = { id: prev.id, lvl: prev.lvl || ITEMS[prev.id]?.lvl || 1, count: 1, bonus: prev.bonus || null, sockets: prev.sockets || null, durability: prev.durability };
      if (this.slots[slot] === null) {
        this.slots[slot] = prevEntry;
      } else {
        const placed = this.addEntry(prevEntry);
        if (!placed) {
          // rollback
          this.slots[slot] = this.slots[slot] ?? { id: s.id, lvl, count: 1, bonus, sockets, durability: this.equipped[key]?.durability };
          this.equipped[key] = prev;
          return false;
        }
      }
    }
    return true;
  }

  equipFromId(id) {
    const slot = this.slots.findIndex((s) => s && s.id === id);
    if (slot === -1) return false;
    return this.equip(slot);
  }

  unequip(slotKey) {
    if (!EQUIP_SLOTS.includes(slotKey) || !this.equipped[slotKey]) return false;
    const prev = this.equipped[slotKey];
    const entry = { id: prev.id, lvl: prev.lvl || ITEMS[prev.id]?.lvl || 1, count: 1, bonus: prev.bonus || null, sockets: prev.sockets || null, durability: prev.durability };
    if (!this.addEntry(entry)) return false;
    this.equipped[slotKey] = null;
    return true;
  }

  use(slot, levelSystem) {
    if (slot < 0 || slot >= this.slots.length) return false;
    const s = this.slots[slot];
    if (!s || !ITEMS[s.id]) return false;
    const it = ITEMS[s.id];
    if (it.type !== 'consumable') return false;
    if (it.heal) levelSystem.heal(it.heal);
    if (it.mp) levelSystem.points.mp = Math.min(levelSystem.points.maxMp, levelSystem.points.mp + it.mp);
    s.count -= 1;
    if (s.count <= 0) this.slots[slot] = null;
    return true;
  }

  destroy(slot) {
    if (slot < 0 || slot >= this.slots.length) return false;
    this.slots[slot] = null;
    return true;
  }

  // Coût d'amélioration d'une pièce d'équipement (or). null si non améliorable.
  // Rappelz-like: dans un palier = or seulement. Pour passer au palier suivant (niv 10->11, 20->21...)
  // il faut aussi sacrifier le même stuff au même niveau.
  upgradeCost(entry) {
    const it = getItem(entry);
    if (!it || !isEquipment(it)) return null;
    const lvl = entry.lvl || it.lvl || 1;
    const tier = getTier ? getTier(lvl) : { max: 999, min: 1 };
    const rank = RARITIES[it.rarity] ? RARITIES[it.rarity].rank : 0;
    const gold = Math.round((35 + lvl * 28) * (1 + rank * 0.35));
    const needsSameItem = lvl >= tier.max; // palier max atteint -> besoin même item pour passer au palier suivant
    const absoluteMax = 60;
    if (lvl >= absoluteMax) return null;
    return { gold, needsSameItem, materialId: it.id, materialLvl: lvl, nextLvl: lvl + 1, tierMax: tier.max };
  }

  countSameItem(id, lvl, excludeSlot = -1) {
    let n = 0;
    for (let i = 0; i < this.slots.length; i++) {
      if (i === excludeSlot) continue;
      const s = this.slots[i];
      if (s && s.id === id && (s.lvl || ITEMS[id]?.lvl || 1) === lvl) n += (s.count || 1);
    }
    return n;
  }

  consumeSameItem(id, lvl, excludeSlot = -1) {
    for (let i = 0; i < this.slots.length; i++) {
      if (i === excludeSlot) continue;
      const s = this.slots[i];
      if (s && s.id === id && (s.lvl || ITEMS[id]?.lvl || 1) === lvl) {
        s.count = (s.count || 1) - 1;
        if (s.count <= 0) this.slots[i] = null;
        return true;
      }
    }
    return false;
  }

  // Améliore l'objet du sac (niveau +1) en dépensant de l'or.
  upgrade(slot) {
    if (slot < 0 || slot >= this.slots.length) return { ok: false, reason: 'Slot invalide' };
    const s = this.slots[slot];
    if (!s || !ITEMS[s.id]) return { ok: false, reason: 'Aucun objet' };
    const it = ITEMS[s.id];
    if (!isEquipment(it)) return { ok: false, reason: "Seul l'équipement peut être amélioré" };
    const cost = this.upgradeCost(s);
    if (!cost) return { ok: false, reason: 'Niveau max atteint' };
    if (this.gold < cost.gold) return { ok: false, reason: `Or insuffisant (${cost.gold} requis)` };
    if (cost.needsSameItem) {
      if (this.countSameItem(cost.materialId, cost.materialLvl, slot) < 1) {
        return { ok: false, reason: `Palier max (${cost.tierMax}). Il faut sacrifier le même stuff (même nom, niv. ${cost.materialLvl}) pour passer au niv. ${cost.nextLvl}` };
      }
      this.consumeSameItem(cost.materialId, cost.materialLvl, slot);
    }
    this.gold -= cost.gold;
    s.lvl = (s.lvl || it.lvl || 1) + 1;
    return { ok: true, cost: cost.gold, lvl: s.lvl, name: getItem(s).name, brokeThrough: !!cost.needsSameItem };
  }

  // Améliore une pièce équipée.
  upgradeEquipped(key) {
    if (!EQUIP_SLOTS.includes(key)) return { ok: false, reason: 'Slot invalide' };
    const e = this.equipped[key];
    if (!e || !ITEMS[e.id]) return { ok: false, reason: 'Aucun équipement' };
    const it = ITEMS[e.id];
    const cost = this.upgradeCost(e);
    if (!cost) return { ok: false, reason: 'Niveau max atteint' };
    if (this.gold < cost.gold) return { ok: false, reason: `Or insuffisant (${cost.gold} requis)` };
    if (cost.needsSameItem) {
      if (this.countSameItem(cost.materialId, cost.materialLvl, -1) < 1) {
        return { ok: false, reason: `Palier max (${cost.tierMax}). Il faut sacrifier le même stuff (même nom, niv. ${cost.materialLvl}) pour passer au niv. ${cost.nextLvl}` };
      }
      this.consumeSameItem(cost.materialId, cost.materialLvl, -1);
    }
    this.gold -= cost.gold;
    e.lvl = (e.lvl || it.lvl || 1) + 1;
    return { ok: true, cost: cost.gold, lvl: e.lvl, name: getItem(e).name, brokeThrough: !!cost.needsSameItem };
  }

  // Vend un objet du sac au marchand. Retourne { id, name, price } ou null.
  sell(slot) {
    if (slot < 0 || slot >= this.slots.length) return null;
    const s = this.slots[slot];
    if (!s || !ITEMS[s.id]) return null;
    const price = sellPrice(s);
    if (price <= 0) return null;
    const name = getItem(s).name;
    s.count -= 1;
    if (s.count <= 0) this.slots[slot] = null;
    this.gold += price;
    return { id: s.id, name, price };
  }

  // Vend tous les objets vendables du sac. Retourne { count, total }.
  sellAll() {
    let count = 0;
    let total = 0;
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s || !ITEMS[s.id]) continue;
      if (ITEMS[s.id].type === 'misc') continue;
      const price = sellPrice(s);
      if (price <= 0) continue;
      const itemTotal = price * (s.count || 1);
      total += itemTotal;
      count += s.count || 1;
      this.gold += itemTotal;
      this.slots[i] = null;
    }
    return { count, total };
  }

  // Liste des objets vendables du sac (hors monnaie)
  sellableEntries() {
    const list = [];
    this.slots.forEach((s, idx) => {
      if (!s || !ITEMS[s.id]) return;
      if (ITEMS[s.id].type === 'misc') return;
      const price = sellPrice(s);
      if (price > 0) list.push({ slot: idx, entry: s, item: getItem(s), price });
    });
    return list;
  }

  sort() {
    const items = this.slots.filter((x) => x !== null);
    const typeOrder = { weapon: 0, helmet: 1, chest: 2, gloves: 3, legs: 4, boots: 5, ring: 6, amulet: 7, consumable: 8, misc: 9 };
    items.sort((a, b) => {
      const ia = getItem(a), ib = getItem(b);
      const ta = typeOrder[ia.type] ?? 9;
      const tb = typeOrder[ib.type] ?? 9;
      if (ta !== tb) return ta - tb;
      const ra = RARITIES[ia.rarity] ? RARITIES[ia.rarity].rank : 0;
      const rb = RARITIES[ib.rarity] ? RARITIES[ib.rarity].rank : 0;
      if (ra !== rb) return rb - ra;
      if ((ib.lvl || 1) !== (ia.lvl || 1)) return (ib.lvl || 1) - (ia.lvl || 1);
      return ia.name.localeCompare(ib.name);
    });
    for (let i = 0; i < this.slots.length; i++) {
      this.slots[i] = i < items.length ? items[i] : null;
    }
  }

  weight() {
    let w = 0;
    for (const s of this.slots) {
      if (s && ITEMS[s.id]) w += (ITEMS[s.id].weight || 0) * s.count;
    }
    for (const k of EQUIP_SLOTS) {
      const it = getItem(this.equipped[k]);
      if (it) w += it.weight || 0;
    }
    return w;
  }

  atkBonus() {
    let b = 0;
    for (const k of EQUIP_SLOTS) {
      const it = getItem(this.equipped[k]);
      if (it) b += it.atk || 0;
    }
    return b;
  }

  defBonus() {
    let b = 0;
    for (const k of EQUIP_SLOTS) {
      const it = getItem(this.equipped[k]);
      if (it) b += it.def || 0;
    }
    return b;
  }

  setBonuses() {
    const counts = {};
    for (const k of EQUIP_SLOTS) {
      const e = this.equipped[k]; if (!e) continue;
      const id = e.id || '';
      let set = null;
      if (id.includes('shadow')) set = 'shadow';
      else if (id.includes('monarch') || id.includes('boss')) set = 'monarch';
      else if (id.includes('void')) set = 'void';
      if (set) counts[set] = (counts[set] || 0) + 1;
    }
    let atk=0, def=0, maxHp=0, crit=0, critPower=0;
    const s = counts.shadow || 0;
    if (s >= 2) { atk += 4; def += 2; }
    if (s >= 4) { atk += 8; def += 4; crit += 2; }
    const m = counts.monarch || 0;
    if (m >= 2) { atk += 6; def += 6; maxHp += 40; }
    if (m >= 4) { atk += 12; def += 10; maxHp += 80; critPower += 8; }
    const v = counts.void || 0;
    if (v >= 2) { atk += 5; crit += 2; }
    if (v >= 4) { atk += 10; crit += 3; critPower += 6; }
    return { atk, def, maxHp, crit, critPower, counts };
  }

  maxHpBonus() {
    let b = 0;
    for (const k of EQUIP_SLOTS) { const it = getItem(this.equipped[k]); if (it) b += it.maxHp || 0; }
    const sb = this.setBonuses(); b += sb.maxHp || 0;
    return b;
  }
  maxMpBonus() {
    let b = 0;
    for (const k of EQUIP_SLOTS) { const it = getItem(this.equipped[k]); if (it) b += it.maxMp || 0; }
    return b;
  }

  equippedCount() {
    let n = 0;
    for (const k of EQUIP_SLOTS) if (this.equipped[k]) n++;
    return n;
  }

  toSave() {
    const slots = this.slots.map((s) => {
      if (!s) return null;
      const out = { id: s.id, count: s.count };
      if (s.lvl) out.lvl = s.lvl;
      return out;
    });
    const equipped = {};
    for (const k of EQUIP_SLOTS) {
      const e = this.equipped[k];
      equipped[k] = e ? { id: e.id, lvl: e.lvl } : null;
    }
    return { slots, equipped, gold: this.gold };
  }

  fromSave(s) {
    if (!s) return;
    if (Array.isArray(s.slots)) {
      this.slots = new Array(this.capacity).fill(null);
      s.slots.slice(0, this.capacity).forEach((raw, i) => { this.slots[i] = normalizeEntry(raw); });
    } else if (Array.isArray(s.items)) {
      // migrate old format
      this.slots = new Array(this.capacity).fill(null);
      s.items.slice(0, this.capacity).forEach((id, i) => { this.slots[i] = normalizeEntry(id); });
    }
    // Regrouper les piles de consommables et normaliser
    const flat = this.slots.filter(Boolean);
    this.slots = new Array(this.capacity).fill(null);
    for (const entry of flat) this.add(entry.id, entry.count, entry.lvl);
    if (s.equipped) {
      // Migration des anciennes cases (armor -> chest, accessory -> ring1) et des ids texte -> {id, lvl}
      const eq = emptyEquipped();
      for (const [rawKey, rawVal] of Object.entries(s.equipped)) {
        const entry = normalizeEntry(rawVal);
        if (!entry || !ITEMS[entry.id]) continue;
        const keys = TYPE_TO_SLOTS[ITEMS[entry.id].type] || [];
        if (!keys.length) continue;
        let key = EQUIP_SLOTS.includes(rawKey) ? rawKey : (rawKey === 'armor' ? 'chest' : (rawKey === 'accessory' ? 'ring1' : null));
        if (!key || !keys.includes(key) || eq[key]) key = keys.find((k) => !eq[k]) || null;
        if (key) eq[key] = { id: entry.id, lvl: entry.lvl || ITEMS[entry.id].lvl || 1 };
      }
      this.equipped = eq;
    }
    if (typeof s.gold === 'number') this.gold = s.gold;
  }
}
