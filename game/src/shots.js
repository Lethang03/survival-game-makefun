// The screenshot scenes behind ?shot=start|gather|build|night|end. Each one
// sets the real world's state directly — same island, same rules, same render
// as a played run — and returns the screen to draw over it, so every shot is
// a real render of the game's own code, staged at a moment worth showing.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

function nearestOfKind(state, kind, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const r of state.resources) {
    if (r.kind !== kind) continue;
    const d = (r.x - x) ** 2 + (r.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

function buildCamp(state) {
  const p = state.player;
  state.buildings.push({ kind: 'fire', x: p.x + 70, y: p.y + 34, lit: true });
  state.buildings.push({ kind: 'shelter', x: p.x - 90, y: p.y + 44, lit: false });
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  const p = state.player;

  if (name === 'gather') {
    // Mid-morning, day 1: axe in hand, mid-chop on a pine, pockets filling.
    state.inv = { wood: 4, stone: 2, berry: 3, meal: 0 };
    state.hasAxe = true;
    state.phaseT = 22;
    state.gathered = 5;
    state.score = 40;
    const tree = nearestOfKind(state, 'tree', p.x, p.y);
    if (tree) {
      p.x = tree.x - 46;
      p.y = tree.y + 10;
      p.facing = 1;
      state.gather.target = tree;
      state.gather.progress = 0.55;
      tree.hp = 2;
    }
    state.message = 'Chop pines for wood — a campfire needs 5 wood and 3 stone.';
    state.messageT = 99;
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'build') {
    // Golden late afternoon: campfire lit, lean-to up, a full pack.
    state.inv = { wood: 9, stone: 6, berry: 4, meal: 1 };
    state.hasAxe = true;
    state.phaseT = 44;
    state.gathered = 12;
    state.crafted = 3;
    state.score = 120;
    buildCamp(state);
    state.message = 'Camp built. Night is coming — keep the fire between you and the dark.';
    state.messageT = 99;
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'night') {
    // Night 2, deep dark: three gloomwolves closing in, held off by firelight.
    state.day = 2;
    state.phase = 'night';
    state.phaseT = 12;
    state.inv = { wood: 4, stone: 2, berry: 3, meal: 0 };
    state.hasAxe = true;
    p.hp = 76;
    p.hunger = 58;
    buildCamp(state);
    const spots = [
      { x: p.x + 210, y: p.y - 90 },
      { x: p.x - 240, y: p.y - 40 },
      { x: p.x + 120, y: p.y + 190 },
    ];
    for (const s of spots) {
      state.creatures.push({ kind: 'wolf', x: s.x, y: s.y, hp: 40, attackCd: 0, hurtT: 0, phase: Math.random() * Math.PI * 2 });
    }
    state.gathered = 18;
    state.crafted = 3;
    state.kills = 2;
    state.score = 245;
    state.message = 'Night 2: the gloomwolves are coming — stay in the firelight!';
    state.messageT = 99;
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'end') {
    // Dawn of day 4: three nights survived, the run is won.
    state.day = 4;
    state.phase = 'day';
    state.phaseT = 2;
    state.inv = { wood: 12, stone: 8, berry: 6, meal: 2 };
    state.hasAxe = true;
    p.hp = 64;
    p.hunger = 71;
    buildCamp(state);
    state.gathered = 41;
    state.crafted = 6;
    state.kills = 7;
    state.score = 512;
    state.over = 'win';
    state.cause = 'Survived 3 nights in the Hollow';
    return { screen: SCREEN_WIN, best: 0 };
  }

  // start: the title over a fresh morning island.
  state.phaseT = 6;
  return { screen: SCREEN_TITLE, best: 0 };
}
