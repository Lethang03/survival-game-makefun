// Every pixel of Emberwild: the island, its creatures, the firelight, the HUD
// and the title / win / game-over screens — all vector art drawn in code.
import { CRAFTS, DAY_LEN, NIGHT_LEN, PLAYER, RESOURCE, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

/** Craft-button rectangles in screen space, in CRAFTS order (shared with clicks). */
export function craftRects() {
  const w = 218;
  const h = 32;
  const gap = 8;
  const total = CRAFTS.length * w + (CRAFTS.length - 1) * gap;
  const x0 = (VIEW_W - total) / 2;
  return CRAFTS.map((c, i) => ({ id: c.id, x: x0 + i * (w + gap), y: VIEW_H - 40, w, h }));
}

export function titleStartRect() {
  return { x: VIEW_W / 2 - 110, y: 428, w: 220, h: 54 };
}

export function endRestartRect() {
  return { x: VIEW_W / 2 - 110, y: 452, w: 220, h: 54 };
}

function hash(ix, iy) {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Mix a hex colour toward night blue by f (0 = full colour, 1 = night). */
function shade(hex, f) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const nr = Math.round(r + (16 - r) * f);
  const ng = Math.round(g + (22 - g) * f);
  const nb = Math.round(b + (48 - b) * f);
  return `rgb(${nr},${ng},${nb})`;
}

/** 0 = deep night, 1 = full day. */
export function daylight(state) {
  if (state.phase === 'day') {
    const t = state.phaseT / DAY_LEN;
    if (t < 0.65) return 1;
    return 1 - 0.5 * ((t - 0.65) / 0.35);
  }
  const t = state.phaseT / NIGHT_LEN;
  if (t > 0.88) return 0.25 + 0.75 * ((t - 0.88) / 0.12);
  return 0.25;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#2b2b33';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(6, w * frac), h, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(VIEW_W * dpr);
    canvas.height = Math.round(VIEW_H * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawTree(ctx2, r, t, night) {
    const sway = Math.sin(t * 0.9 + r.wobble) * 0.03;
    ctx2.save();
    ctx2.translate(r.x, r.y);
    ctx2.rotate(sway);
    ctx2.fillStyle = shade('#6b4a2b', night);
    ctx2.fillRect(-4, -6, 8, 14);
    ctx2.fillStyle = shade('#2f6b33', night);
    for (let i = 0; i < 3; i += 1) {
      const w = 30 - i * 8;
      const y = -8 - i * 14;
      ctx2.beginPath();
      ctx2.moveTo(0, y - 16);
      ctx2.lineTo(-w / 2, y + 8);
      ctx2.lineTo(w / 2, y + 8);
      ctx2.closePath();
      ctx2.fill();
    }
    if (r.hp < r.maxHp) {
      ctx2.fillStyle = 'rgba(0,0,0,0.5)';
      ctx2.fillRect(-14, -62, 28, 5);
      ctx2.fillStyle = '#fbbf24';
      ctx2.fillRect(-14, -62, 28 * (r.hp / r.maxHp), 5);
    }
    ctx2.restore();
  }

  function drawRock(ctx2, r, night) {
    ctx2.save();
    ctx2.translate(r.x, r.y);
    ctx2.fillStyle = shade('#8a8f98', night);
    ctx2.beginPath();
    ctx2.moveTo(-16, 6);
    ctx2.lineTo(-10, -12);
    ctx2.lineTo(6, -14);
    ctx2.lineTo(16, 2);
    ctx2.lineTo(10, 8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = shade('#aab0ba', night);
    ctx2.beginPath();
    ctx2.moveTo(-10, -12);
    ctx2.lineTo(6, -14);
    ctx2.lineTo(10, -4);
    ctx2.lineTo(-4, -2);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
  }

  function drawBush(ctx2, r, night) {
    ctx2.save();
    ctx2.translate(r.x, r.y);
    ctx2.fillStyle = shade('#3f7d3a', night);
    ctx2.beginPath();
    ctx2.arc(-8, 0, 11, 0, Math.PI * 2);
    ctx2.arc(6, -4, 12, 0, Math.PI * 2);
    ctx2.arc(8, 4, 10, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = shade('#ff5d73', night);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + r.wobble;
      ctx2.beginPath();
      ctx2.arc(Math.cos(a) * 8, Math.sin(a) * 5 - 2, 2.6, 0, Math.PI * 2);
      ctx2.fill();
    }
    ctx2.restore();
  }

  function drawMushroom(ctx2, r, t, night) {
    const glow = 0.5 + 0.5 * Math.sin(t * 2 + r.wobble);
    ctx2.save();
    ctx2.translate(r.x, r.y);
    ctx2.fillStyle = shade('#e8e0c8', night);
    ctx2.fillRect(-3, -6, 6, 10);
    ctx2.fillStyle = shade('#8b5cf6', night);
    ctx2.beginPath();
    ctx2.arc(0, -6, 11, Math.PI, 0);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = `rgba(196,181,253,${0.35 + 0.4 * glow})`;
    ctx2.beginPath();
    ctx2.arc(-4, -10, 2, 0, Math.PI * 2);
    ctx2.arc(4, -12, 2, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
  }

  function drawFire(ctx2, b, t, night) {
    ctx2.save();
    ctx2.translate(b.x, b.y);
    const glowR = 150;
    const g = ctx2.createRadialGradient(0, -6, 8, 0, -6, glowR);
    g.addColorStop(0, 'rgba(255,176,66,0.5)');
    g.addColorStop(1, 'rgba(255,176,66,0)');
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.arc(0, -6, glowR, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = shade('#7a7f88', night);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx2.beginPath();
      ctx2.arc(Math.cos(a) * 14, Math.sin(a) * 7, 4.5, 0, Math.PI * 2);
      ctx2.fill();
    }
    ctx2.strokeStyle = shade('#6b4a2b', night);
    ctx2.lineWidth = 4;
    ctx2.beginPath();
    ctx2.moveTo(-12, 2);
    ctx2.lineTo(12, -4);
    ctx2.moveTo(12, 2);
    ctx2.lineTo(-12, -4);
    ctx2.stroke();
    for (let i = 0; i < 3; i += 1) {
      const fl = Math.sin(t * 9 + i * 2.1) * 3;
      const h = 26 - i * 6;
      ctx2.fillStyle = i === 0 ? '#f97316' : i === 1 ? '#fbbf24' : '#fde68a';
      ctx2.beginPath();
      ctx2.moveTo(-8 + i * 3, 0);
      ctx2.quadraticCurveTo(-10 + fl, -h, 0, -h - 8 + fl);
      ctx2.quadraticCurveTo(10 - fl, -h, 8 - i * 3, 0);
      ctx2.closePath();
      ctx2.fill();
    }
    ctx2.restore();
  }

  function drawShelter(ctx2, b, night) {
    ctx2.save();
    ctx2.translate(b.x, b.y);
    ctx2.fillStyle = shade('#8a6b45', night);
    ctx2.beginPath();
    ctx2.moveTo(-30, 8);
    ctx2.lineTo(0, -26);
    ctx2.lineTo(30, 8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = shade('#a8835a', night);
    ctx2.beginPath();
    ctx2.moveTo(-30, 8);
    ctx2.lineTo(0, -26);
    ctx2.lineTo(0, 8);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = shade('#5d4023', night);
    ctx2.fillRect(-32, 6, 64, 5);
    ctx2.restore();
  }

  function drawWolf(ctx2, c, t, night) {
    ctx2.save();
    ctx2.translate(c.x, c.y);
    const bob = Math.sin(t * 8 + c.phase) * 2;
    ctx2.fillStyle = 'rgba(0,0,0,0.35)';
    ctx2.beginPath();
    ctx2.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2);
    ctx2.fill();
    const flash = c.hurtT > 0;
    ctx2.fillStyle = flash ? '#e9d5ff' : shade('#241d33', night * 0.5);
    ctx2.beginPath();
    ctx2.ellipse(0, bob - 2, 20, 11, 0, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(16, bob - 8, 9, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.moveTo(10, bob - 14);
    ctx2.lineTo(13, bob - 22);
    ctx2.lineTo(17, bob - 14);
    ctx2.closePath();
    ctx2.fill();
    ctx2.strokeStyle = flash ? '#e9d5ff' : shade('#241d33', night * 0.5);
    ctx2.lineWidth = 4;
    ctx2.beginPath();
    ctx2.moveTo(-18, bob);
    ctx2.quadraticCurveTo(-28, bob - 6, -26, bob - 12);
    ctx2.stroke();
    // Glowing eyes — the thing you see first in the dark.
    ctx2.fillStyle = '#c4b5fd';
    ctx2.beginPath();
    ctx2.arc(18, bob - 10, 2.2, 0, Math.PI * 2);
    ctx2.arc(13, bob - 11, 2.2, 0, Math.PI * 2);
    ctx2.fill();
    if (c.hp < 40) {
      ctx2.fillStyle = 'rgba(0,0,0,0.55)';
      ctx2.fillRect(-16, -28, 32, 4);
      ctx2.fillStyle = '#a78bfa';
      ctx2.fillRect(-16, -28, 32 * (c.hp / 40), 4);
    }
    ctx2.restore();
  }

  function drawPlayer(ctx2, p, t, hasAxe, night) {
    ctx2.save();
    ctx2.translate(p.x, p.y);
    ctx2.fillStyle = 'rgba(0,0,0,0.35)';
    ctx2.beginPath();
    ctx2.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
    ctx2.fill();
    const bob = p.moving ? Math.sin(t * 12) * 2 : Math.sin(t * 2) * 1;
    const flash = p.hurtT > 0 && Math.floor(t * 14) % 2 === 0;
    // Teal cloak, orange scarf — the survivor reads at a glance.
    ctx2.fillStyle = flash ? '#ffffff' : shade('#0d9488', night);
    ctx2.beginPath();
    ctx2.moveTo(0, -18 + bob);
    ctx2.quadraticCurveTo(13, -8 + bob, 12, 10 + bob);
    ctx2.lineTo(-12, 10 + bob);
    ctx2.quadraticCurveTo(-13, -8 + bob, 0, -18 + bob);
    ctx2.fill();
    ctx2.fillStyle = flash ? '#ffffff' : shade('#f97316', night);
    ctx2.fillRect(-8, -12 + bob, 16, 4);
    // Hood and shadowed face, looking the way the player faces.
    ctx2.fillStyle = flash ? '#ffffff' : shade('#0f766e', night);
    ctx2.beginPath();
    ctx2.arc(p.facing * 2, -18 + bob, 9, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = shade('#fcd9a8', night);
    ctx2.beginPath();
    ctx2.arc(p.facing * 4, -17 + bob, 4.5, 0, Math.PI * 2);
    ctx2.fill();
    // Swinging axe (or stick) while gathering or attacking.
    if (p.swingT > 0) {
      const ang = -0.6 + (0.25 - p.swingT) * 6 * p.facing;
      ctx2.save();
      ctx2.translate(p.facing * 8, -6 + bob);
      ctx2.rotate(ang);
      ctx2.strokeStyle = shade('#8a6b45', night);
      ctx2.lineWidth = 3;
      ctx2.beginPath();
      ctx2.moveTo(0, 0);
      ctx2.lineTo(0, -20);
      ctx2.stroke();
      ctx2.fillStyle = hasAxe ? shade('#cbd5e1', night) : shade('#a8a29e', night);
      ctx2.beginPath();
      ctx2.moveTo(0, -20);
      ctx2.lineTo(12, -14);
      ctx2.lineTo(0, -10);
      ctx2.closePath();
      ctx2.fill();
      ctx2.restore();
    }
    ctx2.restore();
  }

  function drawWorld(state, t) {
    const p = state.player;
    const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2));
    const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2));
    const night = 1 - daylight(state);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(-camX, -camY);

    // Ground.
    ctx.fillStyle = shade('#5d8a4a', night * 0.85);
    ctx.fillRect(camX - 4, camY - 4, VIEW_W + 8, VIEW_H + 8);
    // Grass tufts and flowers, hashed from tile coordinates so they never move.
    const tx0 = Math.floor(camX / 80);
    const ty0 = Math.floor(camY / 80);
    for (let ix = tx0; ix <= tx0 + VIEW_W / 80 + 1; ix += 1) {
      for (let iy = ty0; iy <= ty0 + VIEW_H / 80 + 1; iy += 1) {
        const h = hash(ix, iy);
        if (h < 0.55) {
          const gx = ix * 80 + h * 70;
          const gy = iy * 80 + ((h * 977) % 1) * 70;
          ctx.strokeStyle = shade(h < 0.3 ? '#4c7a3e' : '#6b9a55', night * 0.85);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx - 3, gy - 7);
          ctx.moveTo(gx + 3, gy);
          ctx.lineTo(gx + 5, gy - 8);
          ctx.stroke();
        }
        if (h > 0.92) {
          ctx.fillStyle = shade('#fbbf24', night);
          ctx.beginPath();
          ctx.arc(ix * 80 + 40, iy * 80 + 40, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Worn dirt around the spawn clearing.
    ctx.fillStyle = shade('#8a7a55', night * 0.85);
    ctx.beginPath();
    ctx.ellipse(WORLD_W / 2, WORLD_H / 2, 150, 100, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clouds drift over the world.
    for (const c of state.clouds) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 - night * 0.15})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.size, c.size * 0.32, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.size * 0.5, c.y + 8, c.size * 0.6, c.size * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Everything standing on the island, drawn back to front.
    const drawables = [];
    for (const r of state.resources) drawables.push({ y: r.y, draw: () => {
      if (r.kind === 'tree') drawTree(ctx, r, t, night);
      else if (r.kind === 'rock') drawRock(ctx, r, night);
      else if (r.kind === 'bush') drawBush(ctx, r, night);
      else drawMushroom(ctx, r, t, night);
    } });
    for (const b of state.buildings) drawables.push({ y: b.y, draw: () => {
      if (b.kind === 'fire') drawFire(ctx, b, t, night);
      else drawShelter(ctx, b, night);
    } });
    for (const pk of state.pickups) drawables.push({ y: pk.y, draw: () => {
      const bobY = Math.sin(t * 4 + pk.t * 3) * 3;
      ctx.fillStyle = shade('#ff5d73', night);
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + bobY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shade('#3f7d3a', night);
      ctx.fillRect(pk.x - 1, pk.y + bobY - 9, 2, 4);
    } });
    for (const c of state.creatures) drawables.push({ y: c.y, draw: () => drawWolf(ctx, c, t, night) });
    drawables.push({ y: p.y, draw: () => drawPlayer(ctx, p, t, state.hasAxe, night) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Gathering progress ring over the resource being worked.
    const g = state.gather;
    if (g.target && g.progress > 0) {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(g.target.x, g.target.y - 34, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(g.target.x, g.target.y - 34, 12, -Math.PI / 2, -Math.PI / 2 + g.progress * Math.PI * 2);
      ctx.stroke();
    }

    // Particles and floating text.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // Night falls: a dark wash, then warm light pools around fires and the player.
    if (night > 0.05) {
      ctx.fillStyle = `rgba(8,12,40,${(night * 0.55).toFixed(3)})`;
      ctx.fillRect(camX - 4, camY - 4, VIEW_W + 8, VIEW_H + 8);
      ctx.globalCompositeOperation = 'lighter';
      for (const b of state.buildings) {
        if (b.kind !== 'fire') continue;
        const g2 = ctx.createRadialGradient(b.x, b.y - 6, 10, b.x, b.y - 6, 190);
        g2.addColorStop(0, 'rgba(255,170,60,0.34)');
        g2.addColorStop(1, 'rgba(255,170,60,0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(b.x, b.y - 6, 190, 0, Math.PI * 2);
        ctx.fill();
      }
      const pg = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 110);
      pg.addColorStop(0, 'rgba(255,220,150,0.16)');
      pg.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 110, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    // Fireflies after dark, rain whenever the sky says so.
    if (state.phase === 'night') {
      for (let i = 0; i < 14; i += 1) {
        const fx = camX + ((i * 173 + Math.sin(t * 0.7 + i) * 40 + 960) % VIEW_W);
        const fy = camY + ((i * 269 + Math.cos(t * 0.5 + i * 2) * 30 + 600) % VIEW_H);
        ctx.fillStyle = `rgba(190,242,100,${0.4 + 0.4 * Math.sin(t * 3 + i * 1.7)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (state.raining) {
      ctx.strokeStyle = 'rgba(174,194,224,0.5)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 40; i += 1) {
        const rx = camX + ((i * 211 + t * 420) % (VIEW_W + 40)) - 20;
        const ry = camY + ((i * 137 + t * 640) % (VIEW_H + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 14);
        ctx.stroke();
      }
    }
    ctx.restore();
    return { camX, camY };
  }

  function drawHud(state, mouse) {
    const p = state.player;
    ctx.save();
    ctx.scale(dpr, dpr);
    // Top bar.
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    roundRect(ctx, 8, 8, VIEW_W - 16, 52, 10);
    ctx.fill();
    bar(ctx, 20, 16, 210, 16, p.hp / PLAYER.maxHp, '#ef4444', `HP ${Math.ceil(p.hp)}`);
    bar(ctx, 20, 38, 210, 12, p.hunger / PLAYER.maxHunger, '#f59e0b', `FOOD ${Math.ceil(p.hunger)}`);
    // Day / night dial: label above, dial below, never overlapping.
    const cx = VIEW_W / 2;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.phase === 'day' ? `DAY ${state.day}` : `NIGHT ${state.day}`, cx, 16);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, 40, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, 40, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (state.phaseT / (state.phase === 'day' ? DAY_LEN : NIGHT_LEN)));
    ctx.stroke();
    ctx.fillStyle = state.phase === 'day' ? '#fbbf24' : '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx, 40, 5, 0, Math.PI * 2);
    ctx.fill();
    // Score, right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`SCORE ${state.score}`, VIEW_W - 20, 24);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    const wolves = state.creatures.length;
    ctx.fillText(wolves > 0 ? `${wolves} gloomwol${wolves === 1 ? 'f' : 'ves'} near` : state.phase === 'night' ? 'The night is quiet… for now' : 'No wolves in daylight', VIEW_W - 20, 42);
    ctx.textAlign = 'left';

    // Objective banner.
    if (state.messageT > 0 && state.message) {
      ctx.fillStyle = 'rgba(10,14,24,0.66)';
      ctx.font = '13px sans-serif';
      const w = ctx.measureText(state.message).width + 28;
      roundRect(ctx, (VIEW_W - w) / 2, 66, w, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW_W / 2, 80);
      ctx.textAlign = 'left';
    }

    // Bottom bar: inventory chips, then craft buttons.
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    roundRect(ctx, 8, VIEW_H - 76, VIEW_W - 16, 68, 10);
    ctx.fill();
    const chips = [
      { label: 'Wood', value: state.inv.wood, color: '#a16207' },
      { label: 'Stone', value: state.inv.stone, color: '#94a3b8' },
      { label: 'Berries', value: state.inv.berry, color: '#fb7185' },
      { label: 'Meals', value: state.inv.meal, color: '#fbbf24' },
    ];
    chips.forEach((chip, i) => {
      const x = 20 + i * 108;
      const y = VIEW_H - 68;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(ctx, x, y, 98, 22, 6);
      ctx.fill();
      ctx.fillStyle = chip.color;
      ctx.beginPath();
      ctx.arc(x + 12, y + 11, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${chip.label} ${chip.value}`, x + 22, y + 12);
    });
    // Eat hint chip, beside the inventory.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 452, VIEW_H - 68, 150, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(464, VIEW_H - 57, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Eat: Q berry · F meal', 474, VIEW_H - 57);
    // Craft buttons.
    const rects = craftRects();
    rects.forEach((r, i) => {
      const def = CRAFTS[i];
      const afford = state.inv.wood >= (def.cost.wood ?? 0) && state.inv.stone >= (def.cost.stone ?? 0) && state.inv.berry >= (def.cost.berry ?? 0);
      const hover = mouse.inside && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
      ctx.fillStyle = afford ? (hover ? '#b45309' : '#92400e') : 'rgba(255,255,255,0.10)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.fill();
      ctx.strokeStyle = afford ? '#fbbf24' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.stroke();
      ctx.fillStyle = afford ? '#fff' : '#94a3b8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const cost = Object.entries(def.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
      ctx.fillText(`[${def.key}] ${def.name} — ${cost}`, r.x + 10, r.y + r.h / 2 + 0.5);
    });
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = 'rgba(6,10,20,0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERWILD', VIEW_W / 2, 150);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Survive the Hollow Night', VIEW_W / 2, 186);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '15px sans-serif';
    const lines = [
      'Gather wood, stone and berries. Craft an axe, a campfire and a lean-to.',
      'When night falls the gloomwolves come — only firelight holds them back.',
      'Eat to stay alive. Survive 3 nights and see the dawn of day 4.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 236 + i * 24));
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px sans-serif';
    ctx.fillText('WASD / arrows move · E gather · Space attack · Q eat berry · 1-4 craft · click to walk & gather', VIEW_W / 2, 330);
    ctx.fillText('P pause · M mute', VIEW_W / 2, 352);
    const r = titleStartRect();
    ctx.fillStyle = '#b45309';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('START THE RUN', VIEW_W / 2, r.y + r.h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    if (best > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`Best score: ${best}`, VIEW_W / 2, 516);
    }
    ctx.restore();
  }

  function drawEnd(state, won, best) {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = won ? 'rgba(20,40,16,0.78)' : 'rgba(30,8,12,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#fde68a' : '#fca5a5';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(won ? 'DAWN OF DAY 4' : 'THE HOLLOW CLAIMS YOU', VIEW_W / 2, 150);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(won ? 'You survived the Hollow Night!' : state.cause, VIEW_W / 2, 192);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px sans-serif';
    const rows = [
      `Score: ${state.score}`,
      `Days survived: ${state.day - (won ? 1 : 0)} of 3 nights`,
      `Gathered: ${state.gathered}  ·  Crafted: ${state.crafted}  ·  Wolves driven off: ${state.kills}`,
      `Wood ${state.inv.wood} · Stone ${state.inv.stone} · Berries ${state.inv.berry} · Meals ${state.inv.meal}`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, VIEW_W / 2, 246 + i * 30));
    if (state.score >= best && state.score > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('New best score!', VIEW_W / 2, 380);
    }
    const r = endRestartRect();
    ctx.fillStyle = '#b45309';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('PLAY AGAIN  (R)', VIEW_W / 2, r.y + r.h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = 'rgba(6,10,20,0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, 280);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Press P or click to keep surviving', VIEW_W / 2, 316);
    ctx.restore();
  }

  return {
    draw(state, screen, best, mouse) {
      // A wall-clock for animation (sway, flames, fireflies) so the title
      // screen's island is alive even before the run's clock starts.
      const t = performance.now() / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0d1420';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const cam = drawWorld(state, t);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, mouse ?? { x: -1, y: -1, inside: false });
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_WIN) drawEnd(state, true, best);
      else if (screen === SCREEN_OVER) drawEnd(state, false, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      return cam;
    },
  };
}
