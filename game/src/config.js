// Tuning for Emberwild: Survive the Hollow Night — every number that shapes
// how a run feels lives here, so balancing is one file, not a hunt.
export const VIEW_W = 960;
export const VIEW_H = 600;
export const WORLD_W = 1920;
export const WORLD_H = 1280;
export const STEP = 1 / 60;

// A full day, then a full night, in real seconds. Three nights survived wins.
export const DAY_LEN = 50;
export const NIGHT_LEN = 40;
export const NIGHTS_TO_WIN = 3;

export const PLAYER = {
  radius: 16,
  speed: 170,
  maxHp: 100,
  maxHunger: 100,
  attackDamage: 25,
  attackRange: 64,
  attackArc: 1.9,
  attackCooldown: 0.45,
  gatherRange: 78,
};

// Hunger drains slowly by day and faster by night; an empty belly eats health.
export const HUNGER_DAY = 0.5;
export const HUNGER_NIGHT = 0.8;
export const STARVE_DPS = 2;
export const SHELTER_HEAL = 3;

// What each resource gives and how long one swing of gathering takes.
export const RESOURCE = {
  tree: { yield: { wood: 2 }, hp: 3, gatherTime: 0.85, name: 'Pine' },
  rock: { yield: { stone: 2 }, hp: 3, gatherTime: 0.7, name: 'Stone' },
  bush: { yield: { berry: 3 }, hp: 2, gatherTime: 0.45, name: 'Berry bush' },
  mushroom: { yield: { berry: 2 }, hp: 1, gatherTime: 0.4, name: 'Glowcap' },
};

// Crafting: key, what it costs, what it does. Costs are the game's real choices:
// wood spent on a fire is wood not spent on a shelter.
export const CRAFTS = [
  { key: '1', id: 'axe', name: 'Woodaxe', cost: { wood: 2 }, desc: 'Gather 2x faster' },
  { key: '2', id: 'fire', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Light repels gloomwolves' },
  { key: '3', id: 'shelter', name: 'Lean-to', cost: { wood: 8 }, desc: 'Rest near it to heal' },
  { key: '4', id: 'meal', name: 'Cooked meal', cost: { berry: 3 }, desc: 'Eat: +45 hunger, +10 HP' },
];
export const BERRY_HUNGER = 18;
export const MEAL_HUNGER = 45;
export const MEAL_HEAL = 10;

export const WOLF = {
  radius: 15,
  speed: 104,
  hp: 40,
  damage: 6,
  attackCooldown: 1.1,
  // Wolves keep this far from a lit campfire and burn inside its glow.
  fireKeepAway: 170,
  fireBurnDps: 12,
  nightSpawnBase: 2,
};

// Points: surviving is worth the most, but gathering, crafting and fighting count.
export const SCORE = { perDay: 100, perGather: 5, perCraft: 15, perKill: 25, hpBonus: 1 };

export const BEST_KEY = 'emberwild-best-score';
export const TITLE = 'EMBERWILD';
export const SUBTITLE = 'Survive the Hollow Night';
