// Keyboard and mouse for Emberwild. Keys are read as a held set each frame;
// single presses (attack, eat, craft, pause) are queued as actions the loop
// takes once. Mouse clicks arrive in canvas-logical coordinates.
import { VIEW_H, VIEW_W } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_ATTACK = 4;
export const ACTION_EAT_BERRY = 8;
export const ACTION_EAT_MEAL = 16;
export const ACTION_MUTE = 32;
export const ACTION_RESTART = 64;

const CRAFT_CODES = { Digit1: 'axe', Digit2: 'fire', Digit3: 'shelter', Digit4: 'meal' };

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let craftQueued = null;
  let click = null;
  let mouse = { x: VIEW_W / 2, y: VIEW_H / 2, inside: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) {
      held.add(event.code);
      return;
    }
    held.add(event.code);
    if (event.code === 'Space') {
      actions |= ACTION_ATTACK;
      event.preventDefault();
    } else if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyQ') actions |= ACTION_EAT_BERRY;
    else if (event.code === 'KeyF') actions |= ACTION_EAT_MEAL;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (CRAFT_CODES[event.code]) craftQueued = CRAFT_CODES[event.code];
    else if (event.code === 'KeyE') held.add('Gather');
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
    if (event.code === 'KeyE') held.delete('Gather');
  }

  function onMouseDown(event) {
    const p = toLogical(event);
    click = p;
    actions |= ACTION_CONFIRM;
  }

  function onMouseMove(event) {
    mouse = { ...toLogical(event), inside: true };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });

  return {
    /** Held movement as a -1..1 vector from WASD or arrows. */
    direction() {
      let x = 0;
      let y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      return { x, y };
    },
    gatherHeld() {
      return held.has('KeyE') || held.has('Gather');
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeCraft() {
      const taken = craftQueued;
      craftQueued = null;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    mouse() {
      return mouse;
    },
  };
}
