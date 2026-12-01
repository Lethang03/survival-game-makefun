// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between five screens: title, play, paused, win and game over.
//
// ?seed=N fixes the island. ?shot=start|gather|build|night|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?debug=1 runs the clock 8x fast, for
// playtesting a whole run in under a minute.
import { BEST_KEY, STEP, VIEW_H, VIEW_W } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_CRAFT, EVENT_DAWN, EVENT_EAT, EVENT_HIT, EVENT_KILL, EVENT_NIGHT,
  EVENT_OVER, EVENT_PICKUP, createWorld,
} from './world.js';
import {
  ACTION_ATTACK, ACTION_CONFIRM, ACTION_EAT_BERRY, ACTION_EAT_MEAL, ACTION_MUTE,
  ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, craftRects,
  createRenderer, endRestartRect, titleStartRect,
} from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const debug = params.get('debug') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { x: -1, y: -1, inside: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastCam = { camX: 0, camY: 0 };
  if (debug) world.state.timeScale = 8;

  // What the playtest driver steers by: the live state and the screen.
  window.__game = {
    state: world.state,
    get screen() { return screen; },
    get best() { return best; },
  };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    if (debug) world.state.timeScale = 8;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Gather wood, stone and berries — build a campfire before nightfall!');
  }

  function endGame() {
    screen = world.state.over === 'win' ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.over === 'win') audio.win();
    else audio.lose();
    announce(world.state.over === 'win'
      ? `You survived! Score ${world.state.score}. Best ${best}.`
      : `Game over — ${world.state.cause}. Score ${world.state.score}. Best ${best}.`);
  }

  function inRect(p, r) {
    return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  function playSounds(events) {
    if (events & EVENT_OVER) return; // endGame plays win/lose itself.
    if (events & EVENT_NIGHT) audio.wolf();
    if (events & EVENT_DAWN) audio.dawn();
    if (events & EVENT_CRAFT) audio.craft();
    if (events & EVENT_EAT) audio.eat();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_KILL) audio.wolf();
    else if (events & EVENT_HIT) audio.hurt();
  }

  function handleActions(actions, click) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_WIN || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_WIN || screen === SCREEN_OVER) {
      if (click && inRect(click, endRestartRect())) startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if ((actions & (ACTION_PAUSE | ACTION_CONFIRM)) || click) screen = SCREEN_PLAY;
      return;
    }
    // SCREEN_PLAY.
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  }

  function stepOnce(oneShot) {
    const dir = input.direction();
    const ctl = {
      moveX: dir.x,
      moveY: dir.y,
      gather: input.gatherHeld(),
      attack: oneShot.attack,
      eatBerry: oneShot.eatBerry,
      eatMeal: oneShot.eatMeal,
      craft: oneShot.craft,
      click: oneShot.click,
    };
    const events = world.step(STEP, ctl);
    playSounds(events);
    if (events & EVENT_OVER) endGame();
    return events;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // One-shot inputs are taken once per frame and shared: handleActions gets
    // them for screen changes, the first world step gets them for play.
    const actions = input.takeActions();
    const rawClick = input.takeClick();
    const craft = input.takeCraft();
    handleActions(actions, rawClick);

    if (screen === SCREEN_PLAY) {
      let click = null;
      if (rawClick) {
        const rects = craftRects();
        const hitCraft = rects.find((r) => inRect(rawClick, r));
        if (hitCraft) {
          if (world.craft(hitCraft.id)) playSounds(EVENT_CRAFT);
        } else if (rawClick.y > 66 && rawClick.y < VIEW_H - 76) {
          // A click on the world itself: walk there (and gather what is there).
          click = { x: rawClick.x + lastCam.camX, y: rawClick.y + lastCam.camY };
        }
      }
      const oneShot = {
        attack: Boolean(actions & ACTION_ATTACK),
        eatBerry: Boolean(actions & ACTION_EAT_BERRY),
        eatMeal: Boolean(actions & ACTION_EAT_MEAL),
        craft,
        click,
      };
      let first = true;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        stepOnce(first ? oneShot : { attack: false, eatBerry: false, eatMeal: false, craft: null, click: null });
        first = false;
        accumulator -= STEP;
      }
      if (screen !== SCREEN_PLAY) accumulator = 0;
    } else {
      accumulator = 0;
    }
    lastCam = renderer.draw(world.state, screen, best, input.mouse()) ?? lastCam;
    window.__game.cam = lastCam;
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberwild. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
