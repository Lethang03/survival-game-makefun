// Emberwild's world: the island, its resources, the day-night rhythm, the
// gloomwolves, and every rule that turns gathering into surviving.
import {
  BERRY_HUNGER, CRAFTS, DAY_LEN, HUNGER_DAY, HUNGER_NIGHT, MEAL_HEAL, MEAL_HUNGER,
  NIGHTS_TO_WIN, NIGHT_LEN, PLAYER, RESOURCE, SCORE, SHELTER_HEAL, STARVE_DPS,
  WOLF, WORLD_H, WORLD_W,
} from './config.js';
import { randomInt } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_PICKUP = 4;
export const EVENT_CRAFT = 8;
export const EVENT_KILL = 16;
export const EVENT_DAWN = 32;
export const EVENT_NIGHT = 64;
export const EVENT_EAT = 128;

const COUNTS = { tree: 26, rock: 14, bush: 12, mushroom: 6 };

function scatter(random, kind, count, avoid) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 20; tries += 1) {
      x = 90 + random() * (WORLD_W - 180);
      y = 90 + random() * (WORLD_H - 180);
      const dx = x - avoid.x;
      const dy = y - avoid.y;
      if (dx * dx + dy * dy > 220 * 220) break;
    }
    out.push({ kind, x, y, hp: RESOURCE[kind].hp, maxHp: RESOURCE[kind].hp, wobble: random() * Math.PI * 2 });
  }
  return out;
}

export function createWorld(random) {
  const state = {
    day: 1,
    phase: 'day',
    phaseT: 0,
    time: 0,
    timeScale: 1,
    player: { x: WORLD_W / 2, y: WORLD_H / 2, hp: PLAYER.maxHp, hunger: PLAYER.maxHunger, facing: 1, moving: false, swingT: 0, attackCd: 0, hurtT: 0 },
    inv: { wood: 0, stone: 0, berry: 0, meal: 0 },
    hasAxe: false,
    resources: [],
    buildings: [],
    creatures: [],
    pickups: [],
    particles: [],
    floaters: [],
    respawns: [],
    gathered: 0,
    crafted: 0,
    kills: 0,
    score: 0,
    over: null,
    cause: '',
    raining: false,
    rainT: 18,
    clouds: [],
    gather: { target: null, progress: 0 },
    moveTarget: null,
    message: '',
    messageT: 0,
  };

  function reset() {
    state.day = 1;
    state.phase = 'day';
    state.phaseT = 0;
    state.time = 0;
    const p = state.player;
    p.x = WORLD_W / 2;
    p.y = WORLD_H / 2;
    p.hp = PLAYER.maxHp;
    p.hunger = PLAYER.maxHunger;
    p.facing = 1;
    p.moving = false;
    p.swingT = 0;
    p.attackCd = 0;
    p.hurtT = 0;
    state.inv = { wood: 0, stone: 0, berry: 0, meal: 0 };
    state.hasAxe = false;
    state.resources = [
      ...scatter(random, 'tree', COUNTS.tree, p),
      ...scatter(random, 'rock', COUNTS.rock, p),
      ...scatter(random, 'bush', COUNTS.bush, p),
      ...scatter(random, 'mushroom', COUNTS.mushroom, p),
    ];
    state.buildings = [];
    state.creatures = [];
    state.pickups = [];
    state.particles = [];
    state.floaters = [];
    state.respawns = [];
    state.gathered = 0;
    state.crafted = 0;
    state.kills = 0;
    state.score = 0;
    state.over = null;
    state.cause = '';
    state.raining = false;
    state.rainT = 14 + random() * 20;
    state.clouds = [];
    for (let i = 0; i < 5; i += 1) {
      state.clouds.push({ x: random() * WORLD_W, y: 60 + random() * 260, speed: 6 + random() * 10, size: 90 + random() * 130 });
    }
    state.gather = { target: null, progress: 0 };
    state.moveTarget = null;
    state.message = 'Gather wood, stone and berries — build a campfire before nightfall!';
    state.messageT = 6;
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color: color ?? '#fff', t: 0, life: 1.1 });
    if (state.floaters.length > 24) state.floaters.shift();
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = (speed ?? 60) * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + random() * 0.4, color, size: 2 + random() * 3 });
    }
    if (state.particles.length > 300) state.particles.splice(0, state.particles.length - 300);
  }

  function nearestResource(x, y, maxDist) {
    let best = null;
    let bestD = maxDist * maxDist;
    for (const r of state.resources) {
      const dx = r.x - x;
      const dy = r.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best;
  }

  function nearestFire(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const b of state.buildings) {
      if (b.kind !== 'fire') continue;
      const dx = b.x - x;
      const dy = b.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  function nearShelter(x, y) {
    for (const b of state.buildings) {
      if (b.kind === 'shelter') {
        const dx = b.x - x;
        const dy = b.y - y;
        if (dx * dx + dy * dy < 110 * 110) return true;
      }
    }
    return false;
  }

  function canAfford(cost) {
    for (const key of Object.keys(cost)) {
      if ((state.inv[key] ?? 0) < cost[key]) return false;
    }
    return true;
  }

  function craft(id) {
    if (state.over) return false;
    const def = CRAFTS.find((c) => c.id === id);
    if (!def || !canAfford(def.cost)) return false;
    const p = state.player;
    if (id === 'axe') {
      if (state.hasAxe) return false;
      state.hasAxe = true;
    } else if (id === 'meal') {
      state.inv.meal += 1;
    } else {
      // Buildings go down beside the player, never on top of another one.
      const bx = p.x + p.facing * 64;
      const by = p.y + 30;
      for (const b of state.buildings) {
        const dx = b.x - bx;
        const dy = b.y - by;
        if (dx * dx + dy * dy < 80 * 80) return false;
      }
      state.buildings.push({ kind: id, x: bx, y: by, lit: id === 'fire' });
      burst(bx, by, id === 'fire' ? '#ffb347' : '#c9a06a', 14, 70);
    }
    for (const key of Object.keys(def.cost)) state.inv[key] -= def.cost[key];
    state.crafted += 1;
    state.score += SCORE.perCraft;
    addFloater(p.x, p.y - 30, def.id === 'meal' ? 'Cooked a meal!' : `Built: ${def.name}`, '#ffd166');
    return true;
  }

  function eatBerry() {
    if (state.over) return false;
    if (state.inv.berry <= 0 || state.player.hunger >= PLAYER.maxHunger) return false;
    state.inv.berry -= 1;
    state.player.hunger = Math.min(PLAYER.maxHunger, state.player.hunger + BERRY_HUNGER);
    addFloater(state.player.x, state.player.y - 30, `+${BERRY_HUNGER} food`, '#ff8fa3');
    return true;
  }

  function eatMeal() {
    if (state.over) return false;
    if (state.inv.meal <= 0) return false;
    state.inv.meal -= 1;
    state.player.hunger = Math.min(PLAYER.maxHunger, state.player.hunger + MEAL_HUNGER);
    state.player.hp = Math.min(PLAYER.maxHp, state.player.hp + MEAL_HEAL);
    addFloater(state.player.x, state.player.y - 30, `+${MEAL_HUNGER} food  +${MEAL_HEAL} HP`, '#ffd166');
    return true;
  }

  function spawnWolves() {
    const n = WOLF.nightSpawnBase + state.day;
    for (let i = 0; i < n; i += 1) {
      const edge = randomInt(random, 0, 3);
      let x = 0;
      let y = 0;
      if (edge === 0) { x = 80 + random() * (WORLD_W - 160); y = 80; }
      else if (edge === 1) { x = 80 + random() * (WORLD_W - 160); y = WORLD_H - 80; }
      else if (edge === 2) { x = 80; y = 80 + random() * (WORLD_H - 160); }
      else { x = WORLD_W - 80; y = 80 + random() * (WORLD_H - 160); }
      state.creatures.push({ kind: 'wolf', x, y, hp: WOLF.hp, attackCd: 0, hurtT: 0, phase: random() * Math.PI * 2 });
    }
    state.message = `Night ${state.day}: the gloomwolves are coming — stay in the firelight!`;
    state.messageT = 5;
  }

  function endNight() {
    // Dawn burns the wolves away and the island breathes again.
    for (const c of state.creatures) burst(c.x, c.y, '#b8a7ff', 10, 50);
    state.creatures = [];
    state.day += 1;
    state.score += SCORE.perDay;
    state.phase = 'day';
    state.phaseT = 0;
    state.message = `Dawn of day ${state.day} — you lived through the night.`;
    state.messageT = 5;
    if (state.day > NIGHTS_TO_WIN) {
      state.over = 'win';
      state.score += Math.round(state.player.hp * SCORE.hpBonus);
      state.cause = `Survived ${NIGHTS_TO_WIN} nights in the Hollow`;
      return EVENT_DAWN | EVENT_OVER;
    }
    return EVENT_DAWN;
  }

  function startNight() {
    state.phase = 'night';
    state.phaseT = 0;
    spawnWolves();
    return EVENT_NIGHT;
  }

  function die(cause) {
    if (state.over) return EVENT_OVER;
    state.over = 'dead';
    state.cause = cause;
    burst(state.player.x, state.player.y, '#ff5d5d', 24, 90);
    return EVENT_OVER;
  }

  function step(dt, ctl) {
    if (state.over) return 0;
    let events = 0;
    const p = state.player;
    const scaled = dt * state.timeScale;
    state.time += scaled;

    // --- day / night clock ---
    state.phaseT += scaled;
    if (state.phase === 'day' && state.phaseT >= DAY_LEN) events |= startNight();
    else if (state.phase === 'night' && state.phaseT >= NIGHT_LEN) events |= endNight();
    if (state.over) return events;

    // --- weather ---
    state.rainT -= scaled;
    if (state.rainT <= 0) {
      state.raining = !state.raining;
      state.rainT = state.raining ? 8 + random() * 10 : 16 + random() * 22;
    }
    for (const c of state.clouds) {
      c.x += c.speed * scaled;
      if (c.x - c.size > WORLD_W) c.x = -c.size;
    }

    // --- hunger, starvation, shelter rest ---
    const drain = (state.phase === 'night' ? HUNGER_NIGHT : HUNGER_DAY) * scaled;
    p.hunger = Math.max(0, p.hunger - drain);
    if (p.hunger <= 0) {
      p.hp -= STARVE_DPS * scaled;
      if (p.hp <= 0) {
        events |= die('Starved in the Hollow');
        return events;
      }
    } else if (nearShelter(p.x, p.y) && p.hp < PLAYER.maxHp) {
      p.hp = Math.min(PLAYER.maxHp, p.hp + SHELTER_HEAL * scaled);
    }
    if (p.hurtT > 0) p.hurtT -= scaled;
    if (p.attackCd > 0) p.attackCd -= scaled;
    if (p.swingT > 0) p.swingT -= scaled;
    if (state.messageT > 0) state.messageT -= scaled;

    // --- movement: keys, or walking to a clicked resource ---
    let mx = ctl.moveX;
    let my = ctl.moveY;
    if (state.moveTarget) {
      const dx = state.moveTarget.x - p.x;
      const dy = state.moveTarget.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 46) {
        state.moveTarget = null;
      } else {
        mx = dx / d;
        my = dy / d;
      }
    }
    const len = Math.hypot(mx, my);
    p.moving = len > 0.01;
    if (p.moving) {
      const nx = mx / (len || 1);
      const ny = my / (len || 1);
      p.x = Math.max(30, Math.min(WORLD_W - 30, p.x + nx * PLAYER.speed * scaled));
      p.y = Math.max(30, Math.min(WORLD_H - 30, p.y + ny * PLAYER.speed * scaled));
      if (Math.abs(nx) > 0.2) p.facing = nx > 0 ? 1 : -1;
    }

    // --- click a resource: walk to it, then gather on arrival ---
    if (ctl.click) {
      const hit = nearestResource(ctl.click.x, ctl.click.y, 60);
      if (hit) state.moveTarget = { x: hit.x, y: hit.y, resource: hit };
      else state.moveTarget = { x: ctl.click.x, y: ctl.click.y, resource: null };
    }

    // --- gathering: hold E, or stand by a clicked resource ---
    let target = state.gather.target;
    if (target && !state.resources.includes(target)) {
      target = null;
      state.gather.progress = 0;
    }
    if (!target) {
      const byClick = state.moveTarget?.resource ?? null;
      if (byClick && Math.hypot(byClick.x - p.x, byClick.y - p.y) <= PLAYER.gatherRange) target = byClick;
      else if (ctl.gather) target = nearestResource(p.x, p.y, PLAYER.gatherRange);
    }
    if (target) {
      const d = Math.hypot(target.x - p.x, target.y - p.y);
      if (d > PLAYER.gatherRange + 12) {
        state.gather.target = null;
        state.gather.progress = 0;
      } else {
        state.gather.target = target;
        const rate = state.hasAxe ? 2 : 1;
        state.gather.progress += (scaled / RESOURCE[target.kind].gatherTime) * rate;
        p.swingT = 0.18;
        if (state.gather.progress >= 1) {
          state.gather.progress = 0;
          const def = RESOURCE[target.kind];
          for (const key of Object.keys(def.yield)) {
            state.inv[key] = (state.inv[key] ?? 0) + def.yield[key];
            addFloater(target.x, target.y - 26, `+${def.yield[key]} ${key}`, '#a7f3d0');
          }
          state.gathered += 1;
          state.score += SCORE.perGather;
          burst(target.x, target.y, '#d9f99d', 8, 55);
          target.hp -= 1;
          events |= EVENT_PICKUP;
          if (target.hp <= 0) {
            state.resources.splice(state.resources.indexOf(target), 1);
            state.gather.target = null;
            state.respawns.push({ kind: target.kind, t: 12 });
          }
        }
      }
    } else {
      state.gather.progress = 0;
    }

    // --- attack: Space swings at wolves in front of the player ---
    if (ctl.attack && p.attackCd <= 0) {
      p.attackCd = PLAYER.attackCooldown;
      p.swingT = 0.25;
      let hitAny = false;
      for (const c of [...state.creatures]) {
        const dx = c.x - p.x;
        const dy = c.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > PLAYER.attackRange + WOLF.radius) continue;
        const ang = Math.atan2(dy, dx);
        const facingAng = p.facing > 0 ? 0 : Math.PI;
        let diff = Math.abs(ang - facingAng);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff > PLAYER.attackArc) continue;
        c.hp -= PLAYER.attackDamage;
        c.hurtT = 0.25;
        c.x += (dx / (d || 1)) * 26;
        c.y += (dy / (d || 1)) * 26;
        addFloater(c.x, c.y - 24, `-${PLAYER.attackDamage}`, '#fca5a5');
        burst(c.x, c.y, '#e9d5ff', 6, 60);
        hitAny = true;
        if (c.hp <= 0) {
          state.creatures.splice(state.creatures.indexOf(c), 1);
          state.kills += 1;
          state.score += SCORE.perKill;
          burst(c.x, c.y, '#c4b5fd', 18, 80);
          addFloater(c.x, c.y - 30, 'Wolf driven off! +25', '#c4b5fd');
          if (random() < 0.6) state.pickups.push({ kind: 'berry', x: c.x, y: c.y, t: 0 });
          events |= EVENT_KILL;
        }
      }
      if (hitAny) events |= EVENT_HIT;
    }

    // --- eating (Q berry, F meal) ---
    if (ctl.eatBerry && eatBerry()) events |= EVENT_EAT;
    if (ctl.eatMeal && eatMeal()) events |= EVENT_EAT;
    if (ctl.craft && craft(ctl.craft)) events |= EVENT_CRAFT;

    // --- respawns keep the island stocked ---
    for (let i = state.respawns.length - 1; i >= 0; i -= 1) {
      const r = state.respawns[i];
      r.t -= scaled;
      if (r.t <= 0) {
        state.respawns.splice(i, 1);
        state.resources.push(...scatter(random, r.kind, 1, p));
      }
    }

    // --- pickups drift to the player ---
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pk = state.pickups[i];
      pk.t += scaled;
      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      const d = Math.hypot(dx, dy);
      if (d < 90) {
        pk.x += (dx / (d || 1)) * 130 * scaled;
        pk.y += (dy / (d || 1)) * 130 * scaled;
      }
      if (d < 26) {
        state.pickups.splice(i, 1);
        state.inv.berry += 1;
        addFloater(p.x, p.y - 30, '+1 berry', '#ff8fa3');
        events |= EVENT_PICKUP;
      }
    }

    // --- gloomwolves: hunt by night, fear the firelight, burn at dawn ---
    const fire = nearestFire(p.x, p.y);
    for (const c of [...state.creatures]) {
      if (c.hurtT > 0) c.hurtT -= scaled;
      if (c.attackCd > 0) c.attackCd -= scaled;
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      let vx = (dx / d) * WOLF.speed;
      let vy = (dy / d) * WOLF.speed;
      // Firelight holds them back — and burns them if they push through it.
      if (fire) {
        const fdx = c.x - fire.x;
        const fdy = c.y - fire.y;
        const fd = Math.hypot(fdx, fdy) || 1;
        if (fd < WOLF.fireKeepAway) {
          vx = (fdx / fd) * WOLF.speed * 0.7;
          vy = (fdy / fd) * WOLF.speed * 0.7;
          c.hp -= WOLF.fireBurnDps * scaled;
          if (Math.random() < scaled * 6) burst(c.x, c.y, '#ffb347', 2, 40);
          if (c.hp <= 0) {
            state.creatures.splice(state.creatures.indexOf(c), 1);
            state.kills += 1;
            state.score += SCORE.perKill;
            burst(c.x, c.y, '#fbbf24', 16, 80);
            addFloater(c.x, c.y - 30, 'Wolf burned! +25', '#fbbf24');
            events |= EVENT_KILL;
            continue;
          }
        }
      }
      // A wolf that reaches the player bites, then backs off a step.
      if (d < WOLF.radius + PLAYER.radius + 4) {
        if (c.attackCd <= 0) {
          c.attackCd = WOLF.attackCooldown;
          p.hp -= WOLF.damage;
          p.hurtT = 0.4;
          burst(p.x, p.y, '#ff5d5d', 8, 70);
          addFloater(p.x, p.y - 34, `-${WOLF.damage} HP`, '#ff5d5d');
          events |= EVENT_HIT;
          if (p.hp <= 0) {
            p.hp = 0;
            events |= die('Torn apart by gloomwolves');
            return events;
          }
        }
      } else {
        const wob = Math.sin(state.time * 3 + c.phase) * 14;
        const px = -dy / d;
        const py = dx / d;
        c.x = Math.max(30, Math.min(WORLD_W - 30, c.x + (vx + px * wob) * scaled));
        c.y = Math.max(30, Math.min(WORLD_H - 30, c.y + (vy + py * wob) * scaled));
      }
    }

    // --- particles and floating text ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.t += scaled;
      pt.x += pt.vx * scaled;
      pt.y += pt.vy * scaled;
      pt.vy += 30 * scaled;
      if (pt.t >= pt.life) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.t += scaled;
      f.y -= 26 * scaled;
      if (f.t >= f.life) state.floaters.splice(i, 1);
    }
    return events;
  }

  reset();
  return { state, reset, step, craft, eatBerry, eatMeal, canAfford, nearestResource, nearestFire };
}
