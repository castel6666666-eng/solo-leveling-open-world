// Raretés : chaque objet a une rareté (couleur + puissance) et un niveau d'objet.
export const RARITIES = {
  common: { key: 'common', name: 'Commun', color: '#9ca3af', rank: 0 },
  uncommon: { key: 'uncommon', name: 'Peu commun', color: '#22c55e', rank: 1 },
  rare: { key: 'rare', name: 'Rare', color: '#3b82f6', rank: 2 },
  epic: { key: 'epic', name: 'Épique', color: '#a855f7', rank: 3 },
  legendary: { key: 'legendary', name: 'Légendaire', color: '#f59e0b', rank: 4 },
};

export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

// `lvl` = niveau de base de l'objet, `value` = prix de vente au marchand (pièces d'or)
export const ITEMS = {
  // Armes
  sword_basic: { id: 'sword_basic', name: 'Épée de chasseur', type: 'weapon', rarity: 'common', lvl: 1, atk: 12, value: 25, weight: 2, desc: 'Arme de départ' },
  sword_iron: { id: 'sword_iron', name: 'Épée de fer', type: 'weapon', rarity: 'common', lvl: 2, atk: 17, value: 70, weight: 3, desc: '+17 ATK' },
  sword_shadow: { id: 'sword_shadow', name: "Lame de l'ombre", type: 'weapon', rarity: 'rare', lvl: 4, atk: 26, crit: 2, value: 200, weight: 3, desc: 'Forgée dans un portail' },
  sword_steel: { id: 'sword_steel', name: "Épée d'acier", type: 'weapon', rarity: 'rare', lvl: 5, atk: 32, value: 280, weight: 4, desc: '+32 ATK' },
  sword_void: { id: 'sword_void', name: 'Épée du vide', type: 'weapon', rarity: 'epic', lvl: 7, atk: 42, crit: 4, critPower: 8, value: 520, weight: 4, desc: 'Lame née du vide' },
  sword_boss: { id: 'sword_boss', name: 'Épée du monarque', type: 'weapon', rarity: 'legendary', lvl: 6, atk: 48, crit: 6, critPower: 12, value: 800, weight: 5, desc: 'Butin du boss' },
  // Casques
  helmet_leather: { id: 'helmet_leather', name: 'Casque de cuir', type: 'helmet', rarity: 'common', lvl: 1, def: 2, value: 25, weight: 1, desc: '+2 DEF' },
  helmet_iron: { id: 'helmet_iron', name: 'Casque de fer', type: 'helmet', rarity: 'common', lvl: 2, def: 4, value: 60, weight: 2, desc: '+4 DEF' },
  helmet_guard: { id: 'helmet_guard', name: 'Casque de garde', type: 'helmet', rarity: 'uncommon', lvl: 3, def: 5, value: 95, weight: 2, desc: '+5 DEF' },
  helmet_shadow: { id: 'helmet_shadow', name: "Casque d'ombre", type: 'helmet', rarity: 'rare', lvl: 4, def: 7, value: 150, weight: 2, desc: '+7 DEF' },
  helmet_monarch: { id: 'helmet_monarch', name: 'Casque du monarque', type: 'helmet', rarity: 'legendary', lvl: 6, def: 12, value: 480, weight: 3, desc: 'Butin du boss' },
  // Plastrons (armures)
  armor_light: { id: 'armor_light', name: 'Plastron léger', type: 'chest', rarity: 'common', lvl: 1, def: 4, value: 40, weight: 2, desc: 'Souple et rapide' },
  armor_iron: { id: 'armor_iron', name: 'Plastron de fer', type: 'chest', rarity: 'common', lvl: 2, def: 6, value: 90, weight: 4, desc: '+6 DEF' },
  armor_heavy: { id: 'armor_heavy', name: 'Plastron lourd', type: 'chest', rarity: 'uncommon', lvl: 3, def: 9, value: 160, weight: 6, desc: 'Résiste aux coups' },
  armor_steel: { id: 'armor_steel', name: "Plastron d'acier", type: 'chest', rarity: 'rare', lvl: 5, def: 13, value: 300, weight: 7, desc: '+13 DEF' },
  armor_titan: { id: 'armor_titan', name: 'Plastron du titan', type: 'chest', rarity: 'epic', lvl: 7, def: 17, value: 520, weight: 8, desc: 'Armure des profondeurs' },
  armor_monarch: { id: 'armor_monarch', name: 'Plastron du monarque', type: 'chest', rarity: 'legendary', lvl: 6, def: 20, value: 750, weight: 8, desc: 'Butin du boss' },
  // Gants
  gloves_leather: { id: 'gloves_leather', name: 'Gants de cuir', type: 'gloves', rarity: 'common', lvl: 1, atk: 2, def: 1, value: 25, weight: 1, desc: '+2 ATK, +1 DEF' },
  gloves_iron: { id: 'gloves_iron', name: 'Gants de fer', type: 'gloves', rarity: 'common', lvl: 2, atk: 4, def: 2, value: 65, weight: 1, desc: '+4 ATK, +2 DEF' },
  gloves_shadow: { id: 'gloves_shadow', name: "Gants d'ombre", type: 'gloves', rarity: 'rare', lvl: 4, atk: 7, def: 3, value: 170, weight: 2, desc: '+7 ATK, +3 DEF' },
  gloves_void: { id: 'gloves_void', name: 'Gants du vide', type: 'gloves', rarity: 'epic', lvl: 7, atk: 10, def: 5, crit: 3, value: 380, weight: 2, desc: '+10 ATK, +5 DEF' },
  // Jambières
  legs_leather: { id: 'legs_leather', name: 'Jambières de cuir', type: 'legs', rarity: 'common', lvl: 1, def: 2, value: 25, weight: 1, desc: '+2 DEF' },
  legs_iron: { id: 'legs_iron', name: 'Jambières de fer', type: 'legs', rarity: 'common', lvl: 2, def: 4, value: 65, weight: 2, desc: '+4 DEF' },
  legs_shadow: { id: 'legs_shadow', name: "Jambières d'ombre", type: 'legs', rarity: 'rare', lvl: 4, def: 7, value: 160, weight: 2, desc: '+7 DEF' },
  legs_titan: { id: 'legs_titan', name: 'Jambières du titan', type: 'legs', rarity: 'epic', lvl: 7, def: 11, value: 360, weight: 3, desc: '+11 DEF' },
  // Bottes
  boots_leather: { id: 'boots_leather', name: 'Bottes de cuir', type: 'boots', rarity: 'common', lvl: 1, def: 1, value: 20, weight: 1, desc: '+1 DEF' },
  boots_ranger: { id: 'boots_ranger', name: 'Bottes de rôdeur', type: 'boots', rarity: 'uncommon', lvl: 2, def: 2, atk: 2, value: 60, weight: 1, desc: '+2 ATK, +2 DEF' },
  boots_shadow: { id: 'boots_shadow', name: "Bottes d'ombre", type: 'boots', rarity: 'rare', lvl: 4, def: 4, atk: 3, value: 150, weight: 2, desc: '+3 ATK, +4 DEF' },
  boots_storm: { id: 'boots_storm', name: 'Bottes de tempête', type: 'boots', rarity: 'epic', lvl: 7, def: 6, atk: 5, eva: 3, value: 340, weight: 2, desc: '+5 ATK, +6 DEF' },
  // Anneaux (2 emplacements)
  ring_atk: { id: 'ring_atk', name: 'Anneau de force', type: 'ring', rarity: 'uncommon', lvl: 2, atk: 5, value: 130, weight: 1, desc: '+5 ATK' },
  ring_def: { id: 'ring_def', name: 'Anneau de garde', type: 'ring', rarity: 'uncommon', lvl: 2, def: 4, value: 120, weight: 1, desc: '+4 DEF' },
  ring_shadow: { id: 'ring_shadow', name: "Anneau d'ombre", type: 'ring', rarity: 'rare', lvl: 4, atk: 7, def: 3, crit: 2, value: 230, weight: 1, desc: '+7 ATK, +3 DEF' },
  ring_monarch: { id: 'ring_monarch', name: 'Anneau du monarque', type: 'ring', rarity: 'legendary', lvl: 7, atk: 10, def: 6, crit: 4, critPower: 10, value: 500, weight: 1, desc: '+10 ATK, +6 DEF' },
  // Colliers
  amulet_atk: { id: 'amulet_atk', name: 'Collier de puissance', type: 'amulet', rarity: 'uncommon', lvl: 2, atk: 4, value: 130, weight: 1, desc: '+4 ATK' },
  amulet_def: { id: 'amulet_def', name: 'Collier de protection', type: 'amulet', rarity: 'uncommon', lvl: 2, def: 4, value: 120, weight: 1, desc: '+4 DEF' },
  amulet_void: { id: 'amulet_void', name: 'Collier du vide', type: 'amulet', rarity: 'epic', lvl: 6, atk: 8, def: 6, critPower: 8, value: 380, weight: 1, desc: '+8 ATK, +6 DEF' },
  amulet_monarch: { id: 'amulet_monarch', name: 'Collier du monarque', type: 'amulet', rarity: 'legendary', lvl: 6, atk: 9, def: 7, value: 560, weight: 1, desc: '+9 ATK, +7 DEF' },
  // Boucliers (Rappelz-like)
  shield_wood: { id: 'shield_wood', name: 'Bouclier en bois', type: 'shield', rarity: 'common', lvl: 1, def: 3, pDef: 3, mDef: 1, block: 2, value: 30, weight: 2, desc: '+3 P.Def' },
  shield_iron: { id: 'shield_iron', name: 'Bouclier de fer', type: 'shield', rarity: 'uncommon', lvl: 3, def: 7, pDef: 7, mDef: 3, block: 4, value: 120, weight: 4, desc: '+7 P.Def' },
  shield_knight: { id: 'shield_knight', name: 'Bouclier de chevalier', type: 'shield', rarity: 'rare', lvl: 5, def: 12, pDef: 12, mDef: 6, block: 6, value: 260, weight: 5, desc: '+12 P.Def' },
  // Ceintures
  belt_leather: { id: 'belt_leather', name: 'Ceinture de cuir', type: 'belt', rarity: 'common', lvl: 1, def: 1, pDef: 1, maxHp: 20, value: 25, weight: 1, desc: '+20 Max HP' },
  belt_war: { id: 'belt_war', name: 'Ceinture de guerre', type: 'belt', rarity: 'rare', lvl: 4, def: 3, pDef: 3, maxHp: 60, str: 2, value: 180, weight: 1, desc: '+60 Max HP, +2 STR' },
  // Boucles d'oreille
  earring_copper: { id: 'earring_copper', name: "Boucle d'oreille en cuivre", type: 'earring', rarity: 'common', lvl: 1, mDef: 2, value: 20, weight: 0, desc: '+2 M.Def' },
  earring_silver: { id: 'earring_silver', name: "Boucle d'oreille d'argent", type: 'earring', rarity: 'uncommon', lvl: 3, mDef: 5, int: 1, value: 110, weight: 0, desc: '+5 M.Def, +1 INT' },
  earring_shadow: { id: 'earring_shadow', name: "Boucle d'ombre", type: 'earring', rarity: 'rare', lvl: 5, mDef: 8, int: 2, maxMp: 30, value: 220, weight: 0, desc: '+8 M.Def, +2 INT' },
  // Capes
  cloak_cloth: { id: 'cloak_cloth', name: 'Cape en tissu', type: 'cloak', rarity: 'common', lvl: 1, pDef: 1, mDef: 2, eva: 1, value: 30, weight: 1, desc: '+2 M.Def' },
  cloak_shadow: { id: 'cloak_shadow', name: "Cape d'ombre", type: 'cloak', rarity: 'rare', lvl: 5, pDef: 4, mDef: 6, eva: 4, value: 220, weight: 1, desc: '+6 M.Def, +4 Eva' },
  cloak_monarch: { id: 'cloak_monarch', name: 'Cape du monarque', type: 'cloak', rarity: 'legendary', lvl: 8, pDef: 8, mDef: 10, eva: 8, crit: 3, value: 600, weight: 1, desc: 'Cape légendaire' },
  // Pierres / cubes (Rappelz-like simple)
  stone_str: { id: 'stone_str', name: 'Pierre de Force', type: 'stone', rarity: 'uncommon', lvl: 1, value: 80, weight: 0, desc: 'Socket: +2 STR', bonus: { str: 2 } },
  stone_vit: { id: 'stone_vit', name: 'Pierre de Vitalité', type: 'stone', rarity: 'uncommon', lvl: 1, value: 80, weight: 0, desc: 'Socket: +2 VIT', bonus: { vit: 2 } },
  stone_agi: { id: 'stone_agi', name: "Pierre d'Agilité", type: 'stone', rarity: 'uncommon', lvl: 1, value: 80, weight: 0, desc: 'Socket: +2 AGI', bonus: { agi: 2 } },
  stone_int: { id: 'stone_int', name: "Pierre d'Intelligence", type: 'stone', rarity: 'uncommon', lvl: 1, value: 80, weight: 0, desc: 'Socket: +2 INT', bonus: { int: 2 } },
  stone_luk: { id: 'stone_luk', name: 'Pierre de Chance', type: 'stone', rarity: 'uncommon', lvl: 1, value: 80, weight: 0, desc: 'Socket: +2 LUK', bonus: { luk: 2 } },
  cube_enchant: { id: 'cube_enchant', name: "Cube d'enchantement", type: 'material', rarity: 'rare', lvl: 1, value: 120, weight: 0, desc: "Utilisé pour enchanter l'équipement (+N)" },
  // Consommables et divers
  potion_hp: { id: 'potion_hp', name: 'Potion de soin', type: 'consumable', rarity: 'common', lvl: 1, heal: 40, value: 15, weight: 1, desc: 'Restaure 40 PV' },
  potion_mp: { id: 'potion_mp', name: 'Potion de mana', type: 'consumable', rarity: 'common', lvl: 1, mp: 25, value: 20, weight: 1, desc: 'Restaure 25 PM' },
  gold_coin: { id: 'gold_coin', name: "Pièce d'or", type: 'misc', rarity: 'common', lvl: 1, value: 1, weight: 0, desc: 'Monnaie' },
};

const EQUIP_TYPES = ['weapon', 'shield', 'helmet', 'chest', 'gloves', 'legs', 'boots', 'belt', 'ring', 'earring', 'amulet', 'cloak'];

// Regroupe les objets d'équipement par rareté (pour le butin aléatoire).
const POOLS = {};
for (const it of Object.values(ITEMS)) {
  if (!EQUIP_TYPES.includes(it.type)) continue;
  if (!POOLS[it.rarity]) POOLS[it.rarity] = [];
  POOLS[it.rarity].push(it.id);
}

export function isEquipType(type) {
  return EQUIP_TYPES.includes(type);
}

export function getTier(lvl = 1) {
  const n = Math.max(1, Math.floor(lvl));
  if (n <= 10) return { name: 'Débutant', min: 1, max: 10 };
  if (n <= 20) return { name: 'Novice', min: 11, max: 20 };
  if (n <= 30) return { name: 'Intermédiaire', min: 21, max: 30 };
  if (n <= 40) return { name: 'Avancé', min: 31, max: 40 };
  if (n <= 50) return { name: 'Expert', min: 41, max: 50 };
  if (n <= 60) return { name: 'Maître', min: 51, max: 60 };
  return { name: 'Légendaire', min: 61, max: 999 };
}

const _cache = new Map();

// Retourne l'objet avec ses statistiques effectives.
// `ref` peut être un id (texte) ou une entrée d'inventaire { id, lvl }.
// Un niveau d'objet plus élevé augmente ATK/DEF et la valeur (+12 % par niveau au-dessus du niveau de base).
export function getItem(ref) {
  if (!ref) return null;
  const id = typeof ref === 'string' ? ref : ref.id;
  const base = ITEMS[id];
  if (!base) return null;
  const lvl = Math.max(1, Math.floor((typeof ref === 'object' && ref.lvl) ? ref.lvl : (base.lvl || 1)));
  const bonus = (typeof ref === 'object' && ref.bonus && typeof ref.bonus === 'object') ? ref.bonus : null;
  const key = id + '@' + lvl + (bonus ? '@' + JSON.stringify(bonus) : '');
  let it = _cache.get(key);
  if (it) return it;
  const step = Math.max(0, lvl - (base.lvl || 1));
  const scale = 1 + step * 0.12;
  const out = { ...base, lvl };
  if (EQUIP_TYPES.includes(base.type)) {
    if (base.atk) out.atk = Math.round(base.atk * scale);
    if (base.def) out.def = Math.round(base.def * scale);
    // Stats (style Rappelz) : seulement si présentes sur l'objet / base
    out.pAtk = out.atk || 0;
    out.mAtk = Math.round((base.mAtk || 0) * scale);
    out.pDef = out.def || 0;
    out.mDef = Math.round((base.mDef || 0) * scale);
    out.acc = Math.round((base.acc || 0) * (1 + step * 0.05));
    out.eva = Math.round((base.eva || 0) * (1 + step * 0.05));
    // Critique : rare (seulement sur certains stuffs). Pas automatique.
    out.crit = Math.round((base.crit || 0) * (1 + step * 0.05));
    out.critPower = Math.round((base.critPower || 0) * (1 + step * 0.05));
    out.maxHp = Math.round((base.maxHp || 0) * scale);
    out.maxMp = Math.round((base.maxMp || 0) * scale);
  } else {
    out.pAtk = base.atk || 0; out.pDef = base.def || 0;
  }
  // bonus aléatoires (loot)
  if (bonus) {
    for (const [k,v] of Object.entries(bonus)) { if (typeof v === 'number') out[k] = (out[k] || 0) + v; }
    out.bonus = bonus;
  }
  out.value = Math.round((base.value || 10) * (1 + step * 0.08) * (bonus ? 1.25 : 1));
  out.rarityInfo = RARITIES[base.rarity] || RARITIES.common;
  out.rarityName = out.rarityInfo.name;
  out.rarityColor = out.rarityInfo.color;
  out.rarityRank = out.rarityInfo.rank;
  out.enhance = step;
  out.baseName = base.name;
  // Tier par niveau (style Rappelz)
  const tier = getTier(lvl);
  out.tierName = tier.name;
  out.tierMaxLvl = tier.max;
  out.tierMinLvl = tier.min;
  out.name = (step > 0 ? ('+' + step + ' ') : '') + base.name + ' [' + tier.name + ']';
  out.displayName = out.name;
  out.durability = typeof ref === 'object' && ref.durability != null ? ref.durability : (base.durability || 100);
  out.maxDurability = base.maxDurability || 100;
  out.sockets = (typeof ref === 'object' && Array.isArray(ref.sockets)) ? ref.sockets : (base.sockets ? [...base.sockets] : []);
  _cache.set(key, out);
  return out;
}

// Prix de vente au marchand (40 % de la valeur)
export function sellPrice(ref) {
  const it = getItem(ref);
  if (!it || it.type === 'misc') return 0;
  return Math.max(1, Math.floor(it.value * 0.4));
}

export function statText(it) {
  if (!it) return '';
  const base = ITEMS[it.id] || {};
  const parts = [];
  if (it.atk) parts.push('ATK +' + it.atk);
  if (it.def) parts.push('DEF +' + it.def);
  // seulement les stats explicites (pas les dérivées auto)
  if (base.maxHp) parts.push('HP +' + it.maxHp);
  if (base.maxMp) parts.push('MP +' + it.maxMp);
  if (base.crit) parts.push('Crit +' + it.crit + '%');
  if (base.critPower) parts.push('Force Crit +' + it.critPower);
  if (base.eva) parts.push('Eva +' + it.eva);
  if (base.acc) parts.push('Acc +' + it.acc);
  if (base.mAtk) parts.push('M.Atk +' + it.mAtk);
  if (base.mDef) parts.push('M.Def +' + it.mDef);
  if (base.str) parts.push('STR +' + it.str);
  if (base.vit) parts.push('VIT +' + it.vit);
  if (base.agi) parts.push('AGI +' + it.agi);
  if (base.int) parts.push('INT +' + it.int);
  if (base.wis) parts.push('WIS +' + it.wis);
  if (base.luk) parts.push('LUK +' + it.luk);
  if (it.heal) parts.push('+' + it.heal + ' PV');
  if (it.mp) parts.push('+' + it.mp + ' PM');
  // bonus loot (affichés clairement)
  if (it.bonus) {
    for (const [k,v] of Object.entries(it.bonus)) {
      if (!v) continue;
      const label = {atk:'ATK',def:'DEF',maxHp:'HP',maxMp:'MP',crit:'Crit%',critPower:'Force Crit',eva:'Eva',acc:'Acc',str:'STR',vit:'VIT',agi:'AGI',int:'INT',wis:'WIS',luk:'LUK',pDef:'P.Def',mDef:'M.Def'}[k] || k;
      parts.push(label + ' +' + v);
    }
  }
  return parts.join(' · ');
}

// Rareté maximale de base selon le type de monstre
const MAX_RANK_BY_KIND = { goblin: 1, goblin2: 1, wolf: 1, shadow: 2, ghost: 2, mage: 3, boss: 4 };
const BASE_WEIGHTS = [60, 26, 10, 3.5, 0.5];

function pickRarityRank(kind, level) {
  const m = Math.max(0, level - 1);
  let maxRank = Math.min(4, (MAX_RANK_BY_KIND[kind] ?? 1) + Math.floor(m / 3));
  let minRank = 0;
  if (kind === 'boss') {
    maxRank = 4;
    minRank = Math.min(4, 1 + Math.floor((level + 1) / 2));
    if (minRank > maxRank) minRank = maxRank;
  }
  const boost = 1 + m * 0.22;
  const weights = [];
  let total = 0;
  for (let r = 0; r <= maxRank; r++) {
    let w = r === 0 ? BASE_WEIGHTS[0] : BASE_WEIGHTS[r] * Math.pow(boost, r);
    if (r < minRank) w = 0;
    weights.push(w);
    total += w;
  }
  let roll = Math.random() * total;
  for (let r = 0; r <= maxRank; r++) {
    roll -= weights[r];
    if (roll <= 0) return r;
  }
  return minRank;
}

// Choisit un butin selon le type de monstre et le niveau du donjon.
// Retourne { id, lvl } ou null.
export function rollLoot(kind, level = 1) {
  const lvl = Math.max(1, Math.floor(level));
  const rank = pickRarityRank(kind, lvl);
  let pool = null;
  for (let r = rank; r >= 0 && !pool; r--) pool = POOLS[RARITY_ORDER[r]];
  if (!pool || !pool.length) return null;
  // Plus strict par palier : proche du niveau du donjon/joueur
  const candidates = pool.filter(id => {
    const it = ITEMS[id]; if (!it) return false;
    const il = it.lvl || 1;
    return il <= lvl + 3 && il >= Math.max(1, lvl - 4);
  });
  const loose = candidates.length ? candidates : pool.filter(id => { const it = ITEMS[id]; return it && (it.lvl||1) <= lvl + 5; });
  const pickFrom = loose.length ? loose : pool;
  const id = pickFrom[Math.floor(Math.random() * pickFrom.length)];
  const ilvl = Math.max(ITEMS[id].lvl || 1, Math.min(lvl + (kind === 'boss' ? 2 : 0), (ITEMS[id].lvl||1) + 4));
  // Bonus aléatoire rare (style Rappelz) - pas de casse
  let bonus = null;
  if (Math.random() < (kind === 'boss' ? 0.25 : 0.06)) {
    const keys = ['atk','def','maxHp','crit','critPower'];
    const k = keys[Math.floor(Math.random() * keys.length)];
    const val = k === 'maxHp' ? (10 + lvl * 5) : (k === 'critPower' ? 2 + Math.floor(lvl/3) : 1 + Math.floor(lvl/4));
    bonus = { [k]: val };
  }
  return { id, lvl: ilvl, bonus };
}

// Compatibilité : tables de butin lisibles (par catégorie d'ennemi)
export const LOOT_TABLES = {
  goblin: POOLS.common,
  goblin2: POOLS.common,
  shadow: POOLS.uncommon,
  wolf: POOLS.common,
  ghost: POOLS.uncommon,
  mage: POOLS.rare,
  boss: POOLS.legendary,
};
