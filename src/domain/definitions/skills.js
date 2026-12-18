// Arbre de compétences : 3 branches (colonnes), 4 rangées.
// type: 'active' = à lancer (coût PM, à placer sur la barre d'action)
// type: 'passive' = bonus permanent (aucun coût, appliqué dès qu'appris)
// prereq: { idCompétence: niveau requis } — vérifié pour apprendre et pour lancer.
// bonusXxx : gain par niveau, lu par skillBonus() dans les calculs.
export const SKILL_BRANCHES = [
  { name: 'Lame', color: '#f87171' },
  { name: 'Ombre', color: '#a855f7' },
  { name: 'Survie', color: '#4ade80' },
];

export const SKILLS = {
  // --- Branche Lame ---
  dash: {
    name: "Coup d'élan", type: 'active', branch: 0, row: 0,
    desc: "Foncez vers l'avant et frappez les ennemis autour de vous.",
    maxLevel: 3, mpCost: 15, dmgFactor: 2.2, prereq: null,
    levelText: (l) => `${Math.round((0.6 + l * 0.2) * 100)} % ATQ`,
  },
  crit: {
    name: 'Œil du chasseur', type: 'passive', branch: 0, row: 1,
    desc: 'Augmente vos chances de coup critique.',
    maxLevel: 5, mpCost: 0, bonusCrit: 0.02, prereq: { dash: 2 },
    levelText: (l) => `+${l * 2} % de critique`,
  },
  fury: {
    name: 'Cœur du monarque', type: 'passive', branch: 0, row: 2,
    desc: 'Augmente tous les dégâts que vous infligez (coups et compétences).',
    maxLevel: 3, mpCost: 0, bonusDmg: 0.04, prereq: { crit: 2 },
    levelText: (l) => `+${l * 4} % de dégâts`,
  },

  // --- Branche Ombre ---
  shadow: {
    name: "Aura de l'ombre", type: 'passive', branch: 1, row: 0,
    desc: 'Augmente votre attaque physique.',
    maxLevel: 5, mpCost: 0, bonusAtk: 2, prereq: null,
    levelText: (l) => `+${l * 2} ATQ`,
  },
  mana: {
    name: "Souffle d'ombre", type: 'passive', branch: 1, row: 1,
    desc: 'Augmente vos points de mana maximum.',
    maxLevel: 5, mpCost: 0, bonusMp: 8, prereq: { shadow: 1 },
    levelText: (l) => `+${l * 8} PM max`,
  },
  aoe: {
    name: "Onde d'ombre", type: 'active', branch: 1, row: 2,
    desc: 'Dégâts de zone autour de vous.',
    maxLevel: 3, mpCost: 25, radius: 9, dmgFactor: 1.4, prereq: { dash: 2 },
    levelText: (l) => `${Math.round((0.6 + l * 0.2) * 140)} % ATQ · rayon 9 m`,
  },
  ultimate: {
    name: "Tempête d'ombres", type: 'active', branch: 1, row: 3,
    desc: 'Grande zone de dégâts et soin.',
    maxLevel: 2, mpCost: 40, radius: 12, dmgFactor: 2.0, heal: 60,
    prereq: { aoe: 2, heal: 2 },
    levelText: (l) => `${Math.round((0.5 + l * 0.25) * 200)} % ATQ · +${l * 60} PV`,
  },

  // --- Branche Survie ---
  vigor: {
    name: 'Vigueur', type: 'passive', branch: 2, row: 0,
    desc: 'Augmente vos points de vie maximum.',
    maxLevel: 5, mpCost: 0, bonusHp: 8, prereq: null,
    levelText: (l) => `+${l * 8} PV max`,
  },
  heal: {
    name: 'Régénération', type: 'active', branch: 2, row: 1,
    desc: 'Restaure immédiatement des PV.',
    maxLevel: 3, mpCost: 20, baseHeal: 35, healPerLevel: 15, prereq: { shadow: 2 },
    levelText: (l) => `+${35 + l * 15} PV`,
  },
  haste: {
    name: 'Réflexes', type: 'passive', branch: 2, row: 2,
    desc: 'Augmente votre vitesse de déplacement.',
    maxLevel: 3, mpCost: 0, bonusSpeed: 0.04, prereq: { vigor: 2 },
    levelText: (l) => `+${l * 4} % de vitesse`,
  },
};

// Bonus total d'un passif : niveau appris × gain par niveau (0 si non appris).
export function skillBonus(learned, id, key) {
  const sk = SKILLS[id];
  if (!sk || !learned) return 0;
  return (learned[id] || 0) * (sk[key] || 0);
}
