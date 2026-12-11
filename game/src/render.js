// CRUMB & CROWN — rendering: the whole table in 2D top-down. Warm bakery
// palette, cream playfield on a dark crust ground. Lit states step in three
// levels — off (dim) / armed (warm glow) / locked (bright gold) — with the
// jackpot in a class of its own. Every number on screen comes from the live
// game state, so staged shots and live play can never disagree.
import {
  CANVAS_W, CANVAS_H, PLAY_LEFT, PLAY_RIGHT, PLAY_TOP, PLAY_BOTTOM,
  HUD_TOP_H, HUD_BOTTOM_Y, OVEN_WINDOW_LOW, OVEN_WINDOW_HIGH,
  RIVAL_SCORE, fmt, INGREDIENTS, DISHES,
} from './constants.js';
import { decisionLine, rivalStrip, specStrip, controlsLine, proofData } from './hud.js';
import { orderLiveValue, orderTimeLeft, riseProgress } from './orders.js';
import { collapseInMs, isFullyRisen } from './proof.js';
import { ballSaveActive, ballSaveSecondsLeft } from './ballsave.js';
import { rushSecondsLeft } from './modes.js';
import { INGREDIENT_LANES, INGREDIENT_LANE_Y, DROP_TARGETS, DROP_TARGET_Y, ROLLOVERS, ROLLOVER_Y, RAMPS, ORBITS, LOCK_ROLLOVER, SPECIAL_LANE, SWAP_TARGET, DRAIN_X1, DRAIN_X2, DRAIN_Y } from './table.js';

const GOLD = '#ffb703';
const CREAM = '#f7e8c8';
const CRUST = '#8a5a2b';
const DARK = '#2a1a0e';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold', font = 'Arial') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function render(ctx, G) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground(ctx);
  drawPlayfield(ctx, G);
  drawTableFurniture(ctx, G);
  drawDecisionCard(ctx, G);
  drawBanners(ctx, G);
  drawBalls(ctx, G);
  drawFlippers(ctx, G);
  drawPopups(ctx, G);
  drawHudTop(ctx, G);
  drawHudBottom(ctx, G);
  if (G.mode === 'report' || G.mode === 'gameover') drawProofPanel(ctx, G);
  if (G.mode === 'attract') drawAttract(ctx, G);
}

function drawBackground(ctx) {
  ctx.fillStyle = '#241407';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Warm bokeh dots: the bakery glow behind the table.
  ctx.fillStyle = 'rgba(255,183,3,0.05)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 379) % 1600, y = (i * 211) % 1000, r = 12 + (i % 5) * 9;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayfield(ctx, G) {
  // Table apron: golden crust with a cream face.
  ctx.fillStyle = '#5a3a1a';
  roundRect(ctx, PLAY_LEFT - 14, PLAY_TOP - 14, PLAY_RIGHT - PLAY_LEFT + 28, PLAY_BOTTOM - PLAY_TOP + 28, 46);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, PLAY_TOP, 0, PLAY_BOTTOM);
  grad.addColorStop(0, '#fbeecb');
  grad.addColorStop(1, '#f3d9a0');
  ctx.fillStyle = grad;
  roundRect(ctx, PLAY_LEFT, PLAY_TOP, PLAY_RIGHT - PLAY_LEFT, PLAY_BOTTOM - PLAY_TOP, 38);
  ctx.fill();
  // Plunger lane.
  ctx.fillStyle = '#e8c98a';
  ctx.fillRect(1446, PLAY_TOP, 84, PLAY_BOTTOM - PLAY_TOP);
  ctx.fillStyle = '#7a4d1f';
  text(ctx, 'PLUNGER', 1488, 200, 15, '#7a4d1f', 'center');
  text(ctx, 'FIRST RISE', 1488, 226, 15, '#7a4d1f', 'center');
  text(ctx, '25,000', 1488, 250, 15, '#7a4d1f', 'center');
  // Drain.
  ctx.fillStyle = '#1d0f04';
  roundRect(ctx, DRAIN_X1 - 8, DRAIN_Y - 14, DRAIN_X2 - DRAIN_X1 + 16, 40, 10);
  ctx.fill();
  text(ctx, 'DRAIN — SPOILS THE BATCH', 800, 938 - 40 + 8, 13, '#e8c98a', 'center');
}

function litColor(level) {
  // level 0 off / 1 armed / 2 locked.
  if (level === 2) return { fill: '#ffd94d', glow: 'rgba(255,183,3,0.85)', stroke: '#b97e0a' };
  if (level === 1) return { fill: '#ffb703', glow: 'rgba(255,183,3,0.45)', stroke: '#8a5a2b' };
  return { fill: '#cbb98f', glow: 'rgba(0,0,0,0)', stroke: '#8a6a42' };
}

function drawTableFurniture(ctx, G) {
  // Top rollovers.
  for (const r of G.rollovers) {
    const c = litColor(r.lit ? 2 : 0);
    ctx.fillStyle = c.fill;
    ctx.beginPath(); ctx.arc(r.x, ROLLOVER_Y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, r.letter, r.x, ROLLOVER_Y, 18, '#5a3a1a', 'center');
  }
  text(ctx, 'TOP ROLLOVERS — SET PAYS 25,000', 800, 132, 13, '#8a5a2b', 'center');
  // Bumpers (OVEN VENTS).
  for (const b of G.bumpers) {
    const lit = b.flash > 0;
    if (lit) {
      ctx.fillStyle = 'rgba(255,120,0,0.45)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 16, 0, Math.PI * 2); ctx.fill();
    }
    const grad = ctx.createRadialGradient(b.x - 10, b.y - 12, 4, b.x, b.y, b.r);
    grad.addColorStop(0, lit ? '#fff3b0' : '#ffe9a8');
    grad.addColorStop(1, lit ? '#ff7a00' : '#d98a1f');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4d1f'; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, 'VENT', b.x, b.y - 8, 13, '#5a2d05', 'center');
    text(ctx, '2,500', b.x, b.y + 10, 13, '#5a2d05', 'center');
  }
  // Drop-target bank C-R-U-M-B-★-★.
  for (const t of G.dropTargets) {
    const c = litColor(t.down ? 2 : 0);
    ctx.fillStyle = t.down ? '#3a2a12' : c.fill;
    roundRect(ctx, t.x - 20, DROP_TARGET_Y - 26, 40, 52, 6);
    ctx.fill();
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, t.letter, t.x, DROP_TARGET_Y, 20, t.down ? '#ffd94d' : '#5a3a1a', 'center');
  }
  text(ctx, 'DROP TARGETS C-R-U-M-B — BANK PAYS 50,000', 568, DROP_TARGET_Y + 46, 13, '#8a5a2b', 'center');
  // Ramps with lit lane arrows.
  drawRamp(ctx, 180, 190, 300, 120, 'OVEN RAMP', '15,000', G.ramps.oven, G.multiball.jackpotLit);
  drawRamp(ctx, 1080, 190, 300, 120, 'CRUST-FLOW RAMP', '15,000', G.ramps.crust, false);
  // Orbit markers.
  text(ctx, '◀ LEFT ORBIT 10,000 — DAILY SPECIAL', 205, 142, 13, '#8a5a2b', 'center');
  text(ctx, 'RIGHT ORBIT 10,000 — LOCK ▶', 1325, 142, 13, '#8a5a2b', 'center');
  // Lock rollover + special lane + swap target.
  drawCircleTarget(ctx, LOCK_ROLLOVER.x, LOCK_ROLLOVER.y, LOCK_ROLLOVER.r, `LOCK ${G.multiball.locks}/3`, G.multiball.locks >= 3 ? 2 : G.multiball.locks > 0 ? 1 : 0);
  drawCircleTarget(ctx, SPECIAL_LANE.x, SPECIAL_LANE.y, SPECIAL_LANE.r, 'DAILY SPECIAL', 1);
  drawCircleTarget(ctx, SWAP_TARGET.x, SWAP_TARGET.y, SWAP_TARGET.r, 'SWAP 2→1 SAFFRON', 1);
  // Ingredient lanes.
  for (const lane of G.ingredientLanes) {
    const ing = INGREDIENTS.find((i) => i.key === lane.key);
    const c = litColor(lane.lit ? 2 : 0);
    ctx.fillStyle = c.fill;
    roundRect(ctx, lane.x - 30, INGREDIENT_LANE_Y - 34, 60, 68, 8);
    ctx.fill();
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, ing.label, lane.x, INGREDIENT_LANE_Y - 12, 14, '#5a3a1a', 'center');
    text(ctx, fmt(ing.value), lane.x, INGREDIENT_LANE_Y + 10, 14, '#5a3a1a', 'center');
    text(ctx, `x${G.stock[lane.key] || 0}`, lane.x, INGREDIENT_LANE_Y + 34, 12, '#8a5a2b', 'center');
    if (lane.lit) {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(lane.x, INGREDIENT_LANE_Y - 52);
      ctx.lineTo(lane.x - 10, INGREDIENT_LANE_Y - 68);
      ctx.lineTo(lane.x + 10, INGREDIENT_LANE_Y - 68);
      ctx.closePath(); ctx.fill();
    }
  }
  // Slingshots.
  for (const s of G.slingshots) {
    ctx.fillStyle = s.flash > 0 ? '#ff7a00' : '#c98a3a';
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2);
    ctx.lineTo(s.x2 + (s.side === 'left' ? 40 : -40), s.y2 + 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4d1f'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, 'SLING 1,000', (s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2 + 16, 11, '#5a2d05', 'center');
  }
  // Serve ramp label under the oven ramp.
  if (G.orders.some((o) => o.state === 'mixed')) {
    text(ctx, 'OVEN RAMP = SERVE THE BATCH', 430, 344, 14, '#a35a00', 'center');
  }
  // Heat gauge on the table (left rail) — the oven window, printed.
  drawHeatGauge(ctx, 120, 470, G.heat);
}

function drawRamp(ctx, x, y, w, h, label, value, state, jackpot) {
  const c = litColor(jackpot ? 2 : state.lit ? 2 : state.arrow > 0 ? 1 : 0);
  if (jackpot) {
    ctx.fillStyle = 'rgba(255,183,3,0.5)';
    roundRect(ctx, x - 10, y - 10, w + 20, h + 20, 16); ctx.fill();
    text(ctx, '★ JACKPOT 5x — 250,000 ★', x + w / 2, y - 24, 18, '#a35a00', 'center');
  } else if (state.arrow > 0 || state.lit) {
    ctx.fillStyle = c.glow;
    roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 14); ctx.fill();
  }
  ctx.fillStyle = c.fill;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = c.stroke; ctx.lineWidth = 4; ctx.stroke();
  // Lane arrow (small, above the label and value).
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 48, y + 62 + 16);
  ctx.lineTo(x + w / 2 + 48, y + 62 + 16);
  ctx.lineTo(x + w / 2 + 48, y + 62 - 4);
  ctx.lineTo(x + w / 2 + 68, y + 62 + 16);
  ctx.lineTo(x + w / 2 + 48, y + 62 + 36);
  ctx.lineTo(x + w / 2 - 48, y + 62 + 36);
  ctx.closePath(); ctx.fill();
  text(ctx, label, x + w / 2, y + 24, 17, '#5a3a1a', 'center');
  text(ctx, value, x + w / 2, y + 104, 15, '#5a3a1a', 'center');
}

function drawCircleTarget(ctx, x, y, r, label, level) {
  const c = litColor(level);
  if (level > 0) {
    ctx.fillStyle = c.glow;
    ctx.beginPath(); ctx.arc(x, y, r + 10, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = c.fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c.stroke; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, label, x, y + r + 16, 12, '#5a3a1a', 'center');
}

function drawHeatGauge(ctx, x, y, heat) {
  text(ctx, 'OVEN HEAT', x + 40, y - 18, 15, '#5a3a1a', 'center');
  const w = 130, h = 16;
  ctx.fillStyle = '#d9c49a';
  roundRect(ctx, x - 25, y, w, h, 8); ctx.fill();
  // The 60–85 window.
  ctx.fillStyle = '#7fc97f';
  const wx = x - 25 + (w * OVEN_WINDOW_LOW) / 100;
  ctx.fillRect(wx, y, (w * (OVEN_WINDOW_HIGH - OVEN_WINDOW_LOW)) / 100, h);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 25 + (w * heat) / 100 - 3, y - 4, 6, h + 8);
  text(ctx, `${Math.round(heat)}°`, x + 40, y + 32, 15, heat > OVEN_WINDOW_HIGH ? '#c0392b' : '#2e7d32', 'center');
  text(ctx, heat > OVEN_WINDOW_HIGH ? 'TOO HOT — BURNS' : heat < OVEN_WINDOW_LOW ? 'TOO COOL — RAW' : 'IN WINDOW 60–85', x + 40, y + 52, 12, '#8a5a2b', 'center');
}

function drawDecisionCard(ctx, G) {
  const d = decisionLine(G);
  if (!d || G.multiball.rush) return;
  const x = 280, y = 600, w = 1040, h = 132;
  ctx.fillStyle = 'rgba(42,26,14,0.94)';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, d.headline, 800, y + 26, 21, '#ffd94d', 'center');
  for (let i = 0; i < 3; i++) {
    text(ctx, `${d.options[i].n}  ${d.options[i].text}`, 800, y + 54 + i * 19, 15, i === 1 ? '#ffd94d' : '#f7e8c8', 'center');
  }
  // Rise meter.
  const mx = x + 60, mw = w - 120, my = y + h - 12;
  ctx.fillStyle = '#5a3a1a';
  roundRect(ctx, mx, my - 5, mw, 8, 4); ctx.fill();
  ctx.fillStyle = d.fullyRisen ? '#c0392b' : GOLD;
  roundRect(ctx, mx, my - 5, mw * d.progress, 8, 4); ctx.fill();
  const riseText = d.fullyRisen
    ? `FULLY RISEN — COLLAPSE IN ${Math.ceil((d.collapseIn || 0) / 1000)}s — SERVE NOW OR LOSE IT`
    : `DOUGH RISING ${Math.round(d.progress * 100)}% — FULL RISE IN ${Math.max(0, Math.ceil(20 - (20 * d.progress)))}s`;
  text(ctx, riseText, 800, y + 108, 13, '#ffd94d', 'center');
}

function drawBanners(ctx, G) {
  let banner = null;
  if (G.multiball.rush) banner = '★ OVEN RUSH — MULTIBALL ★';
  else if (G.rushHour.active) banner = `RUSH HOUR — ALL ORDERS x2 — ${Math.ceil(rushSecondsLeft(G))}s LEFT`;
  else if (G.grandFeast) banner = '★ GRAND FEAST — EVERY SHOT x5 ★';
  if (banner) {
    ctx.fillStyle = 'rgba(42,26,14,0.92)';
    roundRect(ctx, 480, 436, 640, 52, 12); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, banner, 800, 462, 22, '#ffd94d', 'center');
    const order = G.orders.find((o) => o.state === 'mixed');
    if (order) {
      if (isFullyRisen(G, order)) {
        const ci = collapseInMs(G, order);
        text(ctx, `${order.dish} AT FULL RISE — COLLAPSE IN ${Math.ceil((ci || 0) / 1000)}s`, 800, 516, 15, '#ffd94d', 'center');
      } else {
        const p = riseProgress(G, order);
        text(ctx, `${order.dish} RISING ${Math.round(p * 100)}% — FULL RISE IN ${Math.max(0, Math.ceil(20 - 20 * p))}s`, 800, 516, 15, '#ffd94d', 'center');
      }
    }
  }
  if (G.tilted) {
    ctx.fillStyle = 'rgba(120,20,20,0.9)';
    roundRect(ctx, 560, 436, 480, 52, 12); ctx.fill();
    text(ctx, 'TILT — DROPPED TRAY', 800, 462, 22, '#ffffff', 'center');
  }
  // Announce line: the priced reason for the last score event.
  if (G.announce && G.now < G.announce.until) {
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(42,26,14,0.92)';
    const w = ctx.measureText(G.announce.text).width + 36;
    roundRect(ctx, 800 - w / 2, 500, w, 34, 10); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(G.announce.text, 800, 517);
  }
}

function drawBalls(ctx, G) {
  for (const ball of G.balls) {
    // Trail: fading dough ghosts.
    for (let i = 0; i < ball.trail.length; i++) {
      const p = ball.trail[i];
      const a = 0.22 * (1 - p.t / 1.2);
      if (a <= 0) continue;
      ctx.fillStyle = `rgba(255,217,77,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, ball.r * (0.5 + 0.5 * (i / ball.trail.length)), 0, Math.PI * 2); ctx.fill();
    }
    // Drop shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(ball.x + 5, ball.y + 7, ball.r, ball.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    // The ball: a golden dough ball.
    const grad = ctx.createRadialGradient(ball.x - 5, ball.y - 6, 2, ball.x, ball.y, ball.r);
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.6, '#ffb703');
    grad.addColorStop(1, '#b97e0a');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4d1f'; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawFlippers(ctx, G) {
  drawFlipper(ctx, G.flippers.left, '#e8b04b');
  drawFlipper(ctx, G.flippers.right, '#e8b04b');
  drawFlipper(ctx, G.flippers.upper, '#d98a1f');
  // Motion arc while a flipper snaps (the C3 feel read).
  for (const f of [G.flippers.left, G.flippers.right]) {
    if (Math.abs(f.angularVel) > 2) {
      const tip = f.tip();
      ctx.strokeStyle = 'rgba(255,183,3,0.6)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.pivotX, f.pivotY, f.length, Math.min(f.restAngle, f.angle), Math.max(f.restAngle, f.angle));
      ctx.stroke();
      void tip;
    }
  }
}

function drawFlipper(ctx, f, color) {
  const tip = f.tip();
  ctx.strokeStyle = '#7a4d1f';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(f.pivotX, f.pivotY); ctx.lineTo(tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(f.pivotX, f.pivotY); ctx.lineTo(tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath(); ctx.arc(f.pivotX, f.pivotY, 10, 0, Math.PI * 2); ctx.fill();
}

function drawPopups(ctx, G) {
  for (const p of G.popups) {
    const a = 1 - p.age / p.life;
    const y = p.y - p.age * 46;
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(42,26,14,${(a * 0.9).toFixed(3)})`;
    ctx.fillText(p.text, p.x + 2, y + 2);
    ctx.fillStyle = p.good ? `rgba(255,217,77,${a.toFixed(3)})` : `rgba(255,90,60,${a.toFixed(3)})`;
    ctx.fillText(p.text, p.x, y);
  }
}

function drawHudTop(ctx, G) {
  ctx.fillStyle = '#241407';
  ctx.fillRect(0, 0, CANVAS_W, HUD_TOP_H);
  // Title + score.
  text(ctx, 'CRUMB & CROWN', 24, 26, 22, GOLD);
  text(ctx, 'THE BAKERY TABLE', 24, 50, 13, '#e8c98a');
  ctx.font = 'bold 44px Arial';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(fmt(G.score), 24, 82);
  text(ctx, `BALL ${Math.min(G.ball, 3)}/3`, 300, 82, 22, '#ffd94d');
  // Taste chain ladder.
  text(ctx, `TASTE CHAIN x${G.chain}`, 420, 30, 18, '#ffd94d');
  for (let i = 2; i <= 5; i++) {
    ctx.fillStyle = G.chain >= i ? GOLD : '#5a4a30';
    ctx.beginPath(); ctx.arc(430 + (i - 2) * 30, 56, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `x${i}`, 430 + (i - 2) * 30, 56, 10, '#241407', 'center');
  }
  text(ctx, 'DRAIN RESETS TO x1', 420, 82, 12, '#e8c98a');
  // Order tickets.
  let tx = 640;
  for (const order of G.orders.slice(0, 3)) {
    const live = order.state === 'served' || order.state === 'cancelled' ? 0 : orderLiveValue(order, G.now);
    const left = orderTimeLeft(order, G.now);
    const mixed = order.state === 'mixed';
    ctx.fillStyle = mixed ? '#4a2f08' : '#3a2a12';
    roundRect(ctx, tx, 10, 200, 88, 10); ctx.fill();
    ctx.strokeStyle = mixed ? GOLD : '#7a5a30'; ctx.lineWidth = mixed ? 3 : 2; ctx.stroke();
    text(ctx, order.dish, tx + 12, 28, 15, mixed ? '#ffd94d' : '#f7e8c8');
    text(ctx, (order.state === 'open' || mixed) ? fmt(live) : order.state.toUpperCase(), tx + 12, 52, 17, '#ffffff');
    if (order.state === 'open' || mixed) {
      text(ctx, `−2,000 / 5 s · ${Math.ceil(left / 1000)}s LEFT`, tx + 12, 74, 12, '#e8c98a');
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(tx + 12, 84, 176, 5);
      ctx.fillStyle = mixed ? GOLD : '#7fc97f';
      ctx.fillRect(tx + 12, 84, 176 * (left / 60000), 5);
      if (mixed) text(ctx, `RISE ${Math.round(riseProgress(G, order) * 100)}%`, tx + 150, 52, 12, '#ffd94d', 'right');
    } else {
      text(ctx, '—', tx + 12, 74, 12, '#e8c98a');
    }
    tx += 212;
  }
  // Heat gauge (HUD) + ball save + rush hour.
  const hx = 1290;
  text(ctx, `OVEN ${Math.round(G.heat)}°`, hx, 26, 17, G.heat > OVEN_WINDOW_HIGH ? '#ff6b5e' : '#7fc97f');
  ctx.fillStyle = '#3a2a12';
  roundRect(ctx, hx, 40, 200, 12, 6); ctx.fill();
  ctx.fillStyle = '#7fc97f';
  ctx.fillRect(hx + (200 * OVEN_WINDOW_LOW) / 100, 40, (200 * (OVEN_WINDOW_HIGH - OVEN_WINDOW_LOW)) / 100, 12);
  ctx.fillStyle = '#ff6b5e';
  ctx.fillRect(hx + (200 * G.heat) / 100 - 2, 36, 4, 20);
  text(ctx, G.heat > OVEN_WINDOW_HIGH ? 'BURNS THE BATCH' : G.heat < OVEN_WINDOW_LOW ? 'RAW — HALF VALUE' : 'IN WINDOW 60–85', hx, 68, 12, '#e8c98a');
  if (ballSaveActive(G) || G.rushHour.active) {
    const parts = [];
    if (ballSaveActive(G)) parts.push(`FRESH TRAY ${ballSaveSecondsLeft(G).toFixed(1)}s`);
    if (G.rushHour.active) parts.push(`RUSH HOUR x2 ${Math.ceil(rushSecondsLeft(G))}s`);
    text(ctx, parts.join(' · '), hx, 90, 13, '#7fc97f');
  } else {
    text(ctx, `LOCK ${G.multiball.locks}/3 · JACKPOT ${G.multiball.jackpotLit ? 'LIT 5x' : '—'}`, hx, 90, 13, '#e8c98a');
  }
}

function drawHudBottom(ctx, G) {
  ctx.fillStyle = '#241407';
  ctx.fillRect(0, HUD_BOTTOM_Y, CANVAS_W, CANVAS_H - HUD_BOTTOM_Y);
  const r = rivalStrip();
  text(ctx, r.rival, 24, 930, 17, '#ffd94d');
  text(ctx, r.career, 24, 956, 15, '#e8c98a');
  text(ctx, specStrip(), 800, 930, 12, '#cbb98f', 'center');
  text(ctx, controlsLine(), 800, 956, 13, '#8a7a5a', 'center');
  text(ctx, `SWAP 2→1 SAFFRON ${fmt(50000)} · STOCK: ${G.stock.SAFFRON || 0}`, 1576, 930, 13, '#e8c98a', 'right');
  text(ctx, `DISHES ${G.dishesServed.size}/5 — GRAND FEAST ${G.grandFeast ? 'LIT' : 'LOCKED'}`, 1576, 956, 13, '#e8c98a', 'right');
  if (G.tiltWarnings > 0 && !G.tilted) {
    text(ctx, `TILT WARNING ${G.tiltWarnings}/4`, 800, 984, 13, '#ff6b5e', 'center');
  }
}

function drawProofPanel(ctx, G) {
  const d = proofData(G);
  ctx.fillStyle = 'rgba(20,10,2,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#f7e8c8';
  roundRect(ctx, 180, 90, 1240, 820, 20); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'BAKERY REPORT — BALL ' + Math.min(G.ball, 3) + ' OF 3', 800, 140, 26, '#5a3a1a', 'center');
  // Big numbers.
  text(ctx, 'SCORE', 300, 210, 18, '#8a5a2b');
  ctx.font = 'bold 64px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5a3a1a'; ctx.fillText(fmt(d.score), 300, 260);
  text(ctx, 'HIGH SCORE — YOU ARE ' + d.rank + 'th, CHASING ' + (d.rank - 1) + 'rd', 900, 210, 18, '#8a5a2b');
  ctx.font = 'bold 40px Arial'; ctx.fillStyle = '#a35a00';
  ctx.fillText(`${fmt(d.chasing.score)} — ${d.chasing.name}`, 900, 260);
  text(ctx, `TO BEAT: MARLOWE ${fmt(RIVAL_SCORE)}`, 900, 300, 16, '#8a5a2b');
  // Arithmetic.
  let y = 350;
  text(ctx, 'THE ARITHMETIC', 300, y, 18, '#8a5a2b'); y += 30;
  for (const o of d.ordersServed) {
    text(ctx, `${o.dish} SERVED`, 300, y, 18, '#5a3a1a');
    text(ctx, fmt(o.servedValue || o.value), 900, y, 18, '#5a3a1a', 'right'); y += 28;
  }
  if (d.ordersServed.length === 0) { text(ctx, 'NO ORDERS SERVED YET', 300, y, 18, '#5a3a1a'); y += 28; }
  text(ctx, 'ORDERS TOTAL', 300, y, 18, '#5a3a1a');
  text(ctx, fmt(d.orderSum), 900, y, 18, '#5a3a1a', 'right'); y += 28;
  text(ctx, 'HEAT BONUS (IN-WINDOW BAKES)', 300, y, 18, '#5a3a1a');
  text(ctx, fmt(d.heatBonus), 900, y, 18, '#5a3a1a', 'right'); y += 28;
  text(ctx, 'LANES / BUMPERS / CHAIN', 300, y, 18, '#5a3a1a');
  text(ctx, fmt(d.chainBonus), 900, y, 18, '#5a3a1a', 'right'); y += 28;
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(900, y); ctx.stroke(); y += 24;
  text(ctx, 'TOTAL', 300, y, 20, '#5a3a1a');
  text(ctx, fmt(d.total), 900, y, 20, '#5a3a1a', 'right');
  // Chain ladder + orders served + stock.
  const cx = 980;
  text(ctx, 'TASTE CHAIN LADDER', cx, 350, 18, '#8a5a2b');
  for (let i = 2; i <= 5; i++) {
    const on = d.chain >= i;
    ctx.fillStyle = on ? GOLD : '#d9c49a';
    ctx.beginPath(); ctx.arc(cx + 20 + (i - 2) * 44, 388, 16, 0, Math.PI * 2); ctx.fill();
    text(ctx, `x${i}`, cx + 20 + (i - 2) * 44, 388, 14, on ? '#241407' : '#8a5a2b', 'center');
  }
  text(ctx, `CURRENT x${d.chain}`, cx, 420, 16, '#5a3a1a');
  text(ctx, `ORDERS SERVED ${d.ordersServed.length}/3`, cx, 470, 18, '#8a5a2b');
  let oy = 500;
  for (const dish of DISHES) {
    const done = G.dishesServed.has(dish);
    text(ctx, `${done ? '✓' : '○'} ${dish}`, cx, oy, 16, done ? '#2e7d32' : '#8a5a2b');
    oy += 26;
  }
  text(ctx, 'INGREDIENT STOCK', cx, oy + 10, 18, '#8a5a2b');
  const stockBits = INGREDIENTS.map((ing) => `${ing.label} ${G.stock[ing.key] || 0}`);
  stockBits.push(`SAFFRON ${G.stock.SAFFRON || 0}`);
  text(ctx, stockBits.slice(0, 4).join(' · '), cx, oy + 38, 14, '#5a3a1a');
  text(ctx, stockBits.slice(4).join(' · '), cx, oy + 62, 14, '#5a3a1a');
  // Bottom stats line.
  text(ctx, `RAMPS ${d.stats.ramps} · BUMPERS ${d.stats.bumpers} · LANES ${d.stats.lanes} · LOCKS ${d.stats.locks} · LONGEST BALL ${Math.round(d.longestBall)}s · BALLS SAVED ${d.ballsSaved}`, 800, 730, 17, '#5a3a1a', 'center');
  text(ctx, 'PRESS SPACE FOR THE NEXT BALL', 800, 770, 18, '#a35a00', 'center');
  // High-score table strip (with YOU inserted at your rank).
  text(ctx, 'HIGH SCORES', 300, 812, 16, '#8a5a2b');
  let sx = 500;
  d.displayScores.forEach((e, i) => {
    text(ctx, `${i + 1}. ${e.name} ${fmt(e.score)}`, sx, 812, 13, e.you ? '#c0392b' : '#5a3a1a');
    sx += 175;
  });
}

function drawAttract(ctx, G) {
  ctx.fillStyle = 'rgba(20,10,2,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, 'CRUMB & CROWN', 800, 380, 64, '#ffd94d', 'center');
  text(ctx, 'THE BAKERY TABLE — BAKE ORDERS BEFORE THEY SPOIL', 800, 440, 22, '#f7e8c8', 'center');
  text(ctx, 'PRESS SPACE TO PLAY', 800, 500, 26, '#ffffff', 'center');
  text(ctx, 'SERVE NOW OR WAIT FOR ONE MORE RISE — A DRAIN SPOILS THE BATCH', 800, 550, 18, '#ffd94d', 'center');
  void G;
}
