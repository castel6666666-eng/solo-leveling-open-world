// Statistiques de base des monstres (niveau 1). Source de vérité utilisée par Enemy.
export const ENEMY_DEFS = {
  goblin:  { kind: 'goblin',  hp: 25,  atk: 5,  speed: 4.2, aggroRange: 18, attackRange: 1.9, attackCooldown: 1.0, windupTime: 0.42, xpReward: 15,  scale: 1.0, goldReward: 5,   model: 'goblin' },
  goblin2: { kind: 'goblin2', hp: 35,  atk: 7,  speed: 4.6, aggroRange: 20, attackRange: 2.0, attackCooldown: 0.9, windupTime: 0.38, xpReward: 22,  scale: 1.0, goldReward: 8,   model: 'goblin2' },
  boss:    { kind: 'boss',    hp: 420, atk: 22, speed: 2.4, aggroRange: 24, attackRange: 3.4, attackCooldown: 1.9, windupTime: 0.8,  xpReward: 300, scale: 1.0, goldReward: 100, model: 'boss', isBoss: true },
  ghost:   { kind: 'ghost',   hp: 30,  atk: 6,  speed: 3.6, aggroRange: 20, attackRange: 2.1, attackCooldown: 1.1, windupTime: 0.5,  xpReward: 20,  scale: 1.0, goldReward: 6,   model: 'ghost' },
  wolf:    { kind: 'wolf',    hp: 40,  atk: 8,  speed: 5.5, aggroRange: 26, attackRange: 1.8, attackCooldown: 0.85, windupTime: 0.32, xpReward: 25, scale: 0.9, goldReward: 7,   model: 'shadow' },
  mage:    { kind: 'mage',    hp: 35,  atk: 18, speed: 2.8, aggroRange: 32, attackRange: 14,  attackCooldown: 1.6, windupTime: 0.45, xpReward: 30,  scale: 1.0, goldReward: 9,   model: 'ghost' },
  shadow:  { kind: 'shadow',  hp: 45,  atk: 9,  speed: 3.0, aggroRange: 24, attackRange: 2.3, attackCooldown: 1.3, windupTime: 0.48, xpReward: 28,  scale: 1.0, goldReward: 8,   model: 'shadow' },
  pirate:   { kind: 'pirate',   hp: 38,  atk: 7,  speed: 4.0, aggroRange: 22, attackRange: 2.0, attackCooldown: 1.0, windupTime: 0.4,  xpReward: 20,  scale: 1.0, goldReward: 7,   model: 'pirate' },
  astronaut:{ kind: 'astronaut',hp: 32,  atk: 6,  speed: 3.8, aggroRange: 20, attackRange: 2.0, attackCooldown: 1.1, windupTime: 0.45, xpReward: 18,  scale: 1.0, goldReward: 6,   model: 'astronaut' },
  robot:    { kind: 'robot',    hp: 50,  atk: 10, speed: 3.2, aggroRange: 24, attackRange: 2.2, attackCooldown: 1.2, windupTime: 0.5,  xpReward: 32,  scale: 1.0, goldReward: 10,  model: 'robot' },
  zombie:   { kind: 'zombie',   hp: 42,  atk: 8,  speed: 3.0, aggroRange: 18, attackRange: 1.9, attackCooldown: 1.3, windupTime: 0.55, xpReward: 22,  scale: 1.0, goldReward: 7,   model: 'zombie' },
  princess: { kind: 'princess', hp: 30,  atk: 14, speed: 4.5, aggroRange: 26, attackRange: 10,  attackCooldown: 1.8, windupTime: 0.5,  xpReward: 35,  scale: 1.0, goldReward: 12,  model: 'astronaut' },
};

export const ENEMY_TEMPLATES = {
  goblin: ['goblin', 'goblin2'],
  goblin2: ['goblin2', 'goblin'],
  boss: ['boss'],
  ghost: ['ghost'],
  wolf: ['shadow'],
  mage: ['ghost'],
  shadow: ['shadow'],
  pirate: ['pirate', 'shadow'],
  astronaut: ['astronaut', 'shadow'],
  robot: ['robot', 'shadow'],
  zombie: ['zombie', 'shadow'],
  princess: ['astronaut', 'shadow'],
};

export const SPAWN_KINDS = ['shadow', 'shadow', 'goblin', 'shadow', 'goblin', 'wolf', 'ghost', 'mage', 'goblin2', 'pirate', 'robot', 'zombie'];
export const WANDER_KINDS = ['shadow', 'goblin', 'shadow', 'wolf', 'ghost', 'pirate', 'zombie'];