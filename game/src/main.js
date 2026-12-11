// CRUMB & CROWN — boot, game loop and wiring only. The loop ticks the
// physics, the ticket clocks, the proof clocks and RUSH HOUR, routes every
// scoring event through the scorer, and serves the next ball. Live play stays
// live; staged screenshot states (see stage.js) freeze the loop.
import {
  CANVAS_W, CANVAS_H, BALLS_PER_GAME,
} from './constants.js';
import { PLUNGER_X, PLUNGER_TOP_Y, PLUNGER_REST_Y, releasePlunger, stepPlunger } from './plunger.js';
import { makeBall, stepBall, collideSegment, collideCircle } from './ball.js';
import { makeFlippers, stepFlippers } from './flippers.js';
import { buildWalls, buildSlingshots, DROP_TARGETS, DROP_TARGET_Y, LOCK_ROLLOVER, SPECIAL_LANE, SWAP_TARGET, DRAIN_Y } from './table.js';
import { makeBumpers, bumperHit, stepBumpers } from './bumpers.js';
import { makeRampState, checkRamps, checkOrbits, makeRolloverState, checkRollovers } from './ramps.js';
import { makeStock, makeLaneState, checkIngredientLanes, trySwap } from './ingredients.js';
import { stepHeat } from './oven.js';
import { makeOrders, stepOrders, serveOrder } from './orders.js';
import { stepProof, accelerateRise } from './proof.js';
import { award, resetChain, stepPopups, addPopup } from './scoring.js';
import { makeModes, checkGrandFeast, stepRushHour, rollSpecial } from './modes.js';
import { makeMultiball, addLock, tryJackpot, endOvenRush } from './multiball.js';
import { makeBallSave, armBallSave, onDrain, nudge, stepTilt, spoilBatch } from './ballsave.js';
import { makeBonus, computeBonus, rankOf, insertHighScore } from './bonus.js';
import { makeInput, bindInput } from './input.js';
import { render } from './render.js';
import { applyStage } from './stage.js';
import { mulberry32 } from './random.js';
import { playVoice, playArpeggio, ensureAudio } from './audio.js';

export function createGame() {
  const G = {
    mode: 'attract',
    now: 0,
    score: 0,
    ball: 1,
    chainHits: 0,
    chain: 1,
    popups: [],
    heat: 50,
    orders: makeOrders(),
    ordersServed: 0,
    ordersCancelled: 0,
    dishesServed: new Set(),
    stock: makeStock(),
    ingredientLanes: makeLaneState(),
    dropTargets: DROP_TARGETS.map((t) => ({ ...t, down: false, cooldown: 0 })),
    rollovers: makeRolloverState(),
    bumpers: makeBumpers(),
    ramps: makeRampState(),
    slingshots: buildSlingshots(),
    walls: buildWalls(),
    flippers: makeFlippers(),
    plunger: { charging: false, power: 0, dir: 1 },
    balls: [],
    multiball: makeMultiball(),
    rushHour: { active: false, endsAt: 0, nextAt: 45000, cooldownEndsAt: 0 },
    grandFeast: false,
    grandFeastBall: 0,
    ballSaveUntil: 0,
    saveRearms: 0,
    nudges: 0,
    nudgeCooldownUntil: 0,
    tiltWarnings: 0,
    tilted: false,
    tiltEndsAt: 0,
    lastNudgeAt: -99999,
    ballsSaved: 0,
    stats: { bumpers: 0, ramps: 0, orbits: 0, lanes: 0, locks: 0, jackpots: 0, specials: 0, swaps: 0, rollovers: 0, ordersServed: 0, ordersCancelled: 0, longestBall: 0 },
    orbitCooldown: { left: 0, right: 0 },
    rng: mulberry32((Date.now() % 2147483647) || 1),
    frozen: false,
    staged: null,
    highScores: makeBonus().highScores,
    bonusLines: [],
    bonusTotal: 0,
    proofRank: 4,
    announce: null,
    shake: 0,
    ballStartTime: 0,
    currentBallTime: 0,
    swapCooldown: 0,
    gameOverInserted: false,
  };
  for (const o of G.orders) o.bornAt = 0;
  return G;
}

function serveBall(G) {
  const ball = makeBall(PLUNGER_X, PLUNGER_REST_Y);
  ball.inLane = true;
  G.balls = [ball];
  G.ballStartTime = G.now;
  G.saveRearms = 0;
  armBallSave(G);
  G.plunger.charging = false;
  G.plunger.power = 0;
}

// A saved ball is re-served WITHOUT a fresh save window: the re-arm
// decision already happened in onDrain, and saveRearms must not reset.
function serveSavedBall(G) {
  const ball = makeBall(PLUNGER_X, PLUNGER_REST_Y);
  ball.inLane = true;
  G.balls = [ball];
  G.ballStartTime = G.now;
  G.plunger.charging = false;
  G.plunger.power = 0;
}

function serveExtraBall(G) {
  const ball = makeBall(PLUNGER_X, PLUNGER_REST_Y);
  ball.inLane = true;
  G.balls.push(ball);
  armBallSave(G);
}

function handleEvent(G, ev) {
  if (!ev) return;
  if (ev.kind === 'ovenRamp') {
    // The ramp itself pays 15,000; then the jackpot, then the serve.
    award(G, ev);
    const jp = tryJackpot(G, ev.x, ev.y);
    if (jp) {
      award(G, jp);
      G.announce = { text: jp.label, until: G.now + 2500 };
      playVoice('jackpot');
      return;
    }
    const served = serveOrder(G, ev.x, ev.y);
    if (served) {
      const final = award(G, served);
      G.announce = { text: `${served.label} → ${Math.round(final).toLocaleString('en-US')}`, until: G.now + 2500 };
      playVoice(served.quality === 'burned' ? 'burn' : 'serve');
      const feast = checkGrandFeast(G);
      if (feast) { G.announce = { text: feast.label, until: G.now + 3000 }; playArpeggio([523, 659, 784, 1046]); }
      return;
    }
    return; // ramp already paid by checkRamps
  }
  if (ev.kind === 'lock') {
    const lockEv = addLock(G);
    if (lockEv) {
      G.announce = { text: lockEv.label, until: G.now + 2500 };
      playVoice(lockEv.kind === 'rush' ? 'jackpot' : 'lock');
      if (lockEv.kind === 'rush') serveExtraBall(G);
    }
    return;
  }
  if (ev.kind === 'special') {
    const sp = rollSpecial(G);
    const final = award(G, sp);
    G.announce = { text: `${sp.label} → ${Math.round(final).toLocaleString('en-US')}`, until: G.now + 2500 };
    playVoice('special');
    return;
  }
  if (ev.kind === 'mixed' || ev.kind === 'setComplete' || ev.kind === 'feast') {
    G.announce = { text: ev.label, until: G.now + 2500 };
    if (ev.kind === 'feast') playArpeggio([523, 659, 784, 1046]);
    return;
  }
  if (ev.kind === 'expired' || ev.kind === 'collapsed' || ev.kind === 'burned' || ev.kind === 'spoiled') {
    award(G, ev);
    G.announce = { text: ev.label, until: G.now + 2500 };
    playVoice('burn');
    return;
  }
  if (ev.kind === 'rushStart' || ev.kind === 'rushEnd') {
    G.announce = { text: ev.label, until: G.now + 2500 };
    return;
  }
  // Plain scored events (bumper, ramp, orbit, lane, rollover, drop, sling).
  const final = award(G, ev);
  void final;
  if (ev.kind === 'bumper') playVoice('bumper');
  else if (ev.kind === 'ramp') playVoice('ramp');
  else if (ev.kind === 'ingredient') {
    playVoice('lane');
    const lane = G.ingredientLanes.find((l) => l.key === ev.label.split(' ').pop());
    void lane;
  }
}

function endBall(G, reason) {
  const ballTime = (G.now - G.ballStartTime) / 1000;
  G.stats.longestBall = Math.max(G.stats.longestBall, ballTime);
  G.currentBallTime = 0;
  resetChain(G);
  if (G.multiball.rush) endOvenRush(G);
  if (G.grandFeast && G.grandFeastBall === G.ball) G.grandFeast = false;
  const bonus = computeBonus(G);
  G.bonusLines = bonus.lines;
  G.bonusTotal = bonus.total;
  G.score += bonus.total;
  G.proofRank = rankOf(G, G.score);
  G.balls = [];
  G.ball++;
  G.mode = 'report';
  void reason;
}

function stepGame(G, dt) {
  if (G.mode !== 'play') return;
  G.now += dt * 1000;
  stepHeat(G, dt);
  stepFlippers(G.flippers, dt);
  stepPlunger(G.plunger, dt);
  stepBumpers(G.bumpers, dt);
  if (G.ramps.oven.arrow > 0) G.ramps.oven.arrow -= dt;
  if (G.ramps.crust.arrow > 0) G.ramps.crust.arrow -= dt;
  stepPopups(G, dt);
  stepTilt(G);
  for (const s of G.slingshots) if (s.flash > 0) s.flash -= dt;
  if (G.swapCooldown > 0) G.swapCooldown -= dt;
  if (G.announce && G.now > G.announce.until) G.announce = null;
  if (G.shake > 0) G.shake--;

  for (const ev of stepOrders(G, dt)) handleEvent(G, ev);
  for (const ev of stepProof(G)) handleEvent(G, ev);
  const rh = stepRushHour(G);
  if (rh) handleEvent(G, rh);

  const ballsToRemove = [];
  for (const ball of G.balls) {
    if (ball.inLane) {
      // Plunger lane: vertical only, no gravity sideways.
      ball.vy += 1500 * dt * 0.4;
      ball.y += ball.vy * dt;
      if (ball.y < PLUNGER_TOP_Y + 30) {
        ball.inLane = false;
        ball.vx = -380;
        ball.vy = -140;
      }
      if (ball.y > PLUNGER_REST_Y) { ball.y = PLUNGER_REST_Y; ball.vy = 0; }
      continue;
    }
    const nudge = { x: 0, y: 0 };
    stepBall(ball, dt, G.walls, [G.flippers.left, G.flippers.right, G.flippers.upper], [], nudge);
    // Bumper scoring + kick.
    for (const b of G.bumpers) {
      const d = Math.hypot(ball.x - b.x, ball.y - b.y);
      if (d < b.r + ball.r + 2) {
        const ev = bumperHit(b, G);
        if (ev) {
          const nx = (ball.x - b.x) / (d || 1), ny = (ball.y - b.y) / (d || 1);
          ball.vx = nx * 720; ball.vy = ny * 720;
          handleEvent(G, ev);
        }
      }
    }
    // Slingshots.
    for (const s of G.slingshots) {
      if (s.flash > 0) continue;
      if (collideSegment(ball, s.x1, s.y1, s.x2, s.y2, 0.2, s.kickX, s.kickY)) {
        s.flash = 0.3;
        handleEvent(G, { value: 1000, kind: 'sling', x: ball.x, y: ball.y, label: '+1,000 SLING' });
      }
    }
    // Trigger zones.
    for (const ev of checkRamps(ball, G, dt)) handleEvent(G, ev);
    for (const ev of checkOrbits(ball, G, dt)) handleEvent(G, ev);
    for (const ev of checkRollovers(ball, G, dt)) handleEvent(G, ev);
    for (const ev of checkIngredientLanes(ball, G, dt)) {
      handleEvent(G, ev);
      if (ev.kind === 'ingredient' && ev.label.includes('YEAST')) {
        const order = G.orders.find((o) => o.state === 'mixed');
        if (order) accelerateRise(G, order);
      }
    }
    // Drop targets.
    for (const t of G.dropTargets) {
      if (t.cooldown > 0) { t.cooldown -= dt; continue; }
      if (!t.down && Math.abs(ball.x - t.x) < 26 && Math.abs(ball.y - DROP_TARGET_Y) < 34) {
        t.down = true;
        t.cooldown = 1.0;
        handleEvent(G, { value: 5000, kind: 'drop', x: t.x, y: DROP_TARGET_Y, label: `+5,000 ${t.letter}` });
        if (G.dropTargets.every((q) => q.down)) {
          handleEvent(G, { value: 50000, kind: 'dropBank', x: 568, y: DROP_TARGET_Y, label: 'C-R-U-M-B BANK +50,000' });
          for (const q of G.dropTargets) q.down = false;
        }
      }
    }
    // Lock / special / swap targets.
    if (Math.hypot(ball.x - LOCK_ROLLOVER.x, ball.y - LOCK_ROLLOVER.y) < LOCK_ROLLOVER.r + ball.r) {
      handleEvent(G, { kind: 'lock', x: ball.x, y: ball.y });
    }
    if (Math.hypot(ball.x - SPECIAL_LANE.x, ball.y - SPECIAL_LANE.y) < SPECIAL_LANE.r + ball.r) {
      handleEvent(G, { kind: 'special', x: ball.x, y: ball.y });
    }
    if (G.swapCooldown <= 0 && Math.hypot(ball.x - SWAP_TARGET.x, ball.y - SWAP_TARGET.y) < SWAP_TARGET.r + ball.r) {
      const res = trySwap(G);
      G.swapCooldown = 1.5;
      if (res.ok) {
        const final = award(G, { value: res.value, kind: 'swap', x: ball.x, y: ball.y, label: res.label });
        G.announce = { text: `${res.label} → ${Math.round(final).toLocaleString('en-US')}`, until: G.now + 2500 };
        playVoice('special');
      } else {
        G.announce = { text: `SWAP: ${res.reason}`, until: G.now + 1500 };
      }
    }
    // Drain: between the flippers, or fallen into the plunger lane from play.
    if (ball.y > DRAIN_Y + 6 || (ball.y > 860 && ball.x > 1440)) ballsToRemove.push(ball);
  }
  if (ballsToRemove.length) {
    for (const ball of ballsToRemove) {
      const idx = G.balls.indexOf(ball);
      if (idx >= 0) G.balls.splice(idx, 1);
    }
    if (G.balls.length === 0) {
      const outcome = onDrain(G);
      if (outcome === 'saved') {
        addPopup(G, 800, 700, 'FRESH TRAY — BALL SAVED', true);
        playVoice('save');
        serveSavedBall(G);
      } else {
        if (outcome === 'tilted') {
          const spoiled = spoilBatch(G);
          if (spoiled) award(G, spoiled);
          playVoice('tilt');
        }
        endBall(G, outcome);
      }
    } else if (G.multiball.rush && G.balls.length === 1) {
      // One ball left in multiball: the rush carries on with a single ball.
    }
  }
}

export function startGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const G = createGame();
  const input = makeInput();

  // Staged screenshot states (?stage=cover|aim|proof|rush) — deterministic
  // renders of the game's own code, frozen for capture.
  const params = new URLSearchParams(location.search);
  const stage = params.get('stage');
  if (stage) applyStage(G, stage);

  const hooks = {
    onFlipper(which, held) {
      if (G.mode === 'attract' && held) return;
      if (which === 'left') G.flippers.left.held = held;
      if (which === 'right') G.flippers.right.held = held;
      if (which === 'upper') G.flippers.upper.held = held;
      if (held) playVoice('flipper');
    },
    onSpace(down) {
      if (!down) {
        if (G.mode === 'play' && G.balls.some((b) => b.inLane) && G.plunger.charging) {
          const ball = G.balls.find((b) => b.inLane);
          const res = releasePlunger(G.plunger, ball);
          if (res.skillShot) {
            const final = award(G, { value: res.value, kind: 'skill', x: ball.x, y: ball.y, label: 'FIRST RISE SKILL SHOT +25,000' });
            G.announce = { text: `FIRST RISE SKILL SHOT +${Math.round(final).toLocaleString('en-US')} — YEAST LANE LIT`, until: G.now + 2500 };
            const yl = G.ingredientLanes.find((l) => l.key === 'YEAST');
            if (yl) yl.lit = true;
            playVoice('skill');
          }
        }
        return;
      }
      ensureAudio();
      if (G.mode === 'attract') {
        G.mode = 'play';
        G.ball = 1;
        serveBall(G);
        return;
      }
      if (G.mode === 'report') {
        if (G.ball > BALLS_PER_GAME) {
          G.mode = 'gameover';
        } else {
          G.mode = 'play';
          serveBall(G);
        }
        return;
      }
      if (G.mode === 'gameover') {
        if (!G.gameOverInserted) {
          insertHighScore(G, 'YOU', G.score);
          G.gameOverInserted = true;
          G.proofRank = rankOf(G, G.score);
        } else {
          const fresh = createGame();
          Object.assign(G, fresh);
          G.mode = 'attract';
        }
        return;
      }
      if (G.mode === 'play') {
        if (G.balls.some((b) => b.inLane)) G.plunger.charging = true;
      }
    },
    onNudge() {
      if (G.mode !== 'play' || G.frozen) return;
      const res = nudge(G, (G.rng() - 0.5) * 2, -1);
      G.lastNudgeAt = G.now;
      if (res.ok && !res.tilted) {
        for (const b of G.balls) { b.vx += res.dx * 160; b.vy += res.dy * 60; }
        G.shake = 5;
        playVoice('bumper');
      } else if (res.tilted) {
        G.announce = { text: 'TILT — DROPPED TRAY — BATCH SPOILED', until: G.now + 2500 };
        endBall(G, 'tilted');
      }
    },
    onSwap() {
      if (G.mode !== 'play' || G.frozen) return;
      const res = trySwap(G);
      if (res.ok) {
        const final = award(G, { value: res.value, kind: 'swap', x: 800, y: 500, label: res.label });
        G.announce = { text: `${res.label} → ${Math.round(final).toLocaleString('en-US')}`, until: G.now + 2500 };
        playVoice('special');
      } else {
        G.announce = { text: `SWAP: ${res.reason}`, until: G.now + 1500 };
      }
    },
    onPlungerDown() { if (G.mode === 'play' && G.balls.some((b) => b.inLane)) G.plunger.charging = true; },
    onPlungerUp() { hooks.onSpace(false); },
    onPlungerDrag(p) { G.plunger.power = p; G.plunger.charging = true; },
  };
  bindInput(input, canvas, hooks);

  window.__crumb = {
    get mode() { return G.mode; },
    get score() { return G.score; },
    get ball() { return G.ball; },
    get chain() { return G.chain; },
    get heat() { return G.heat; },
    get ballsSaved() { return G.ballsSaved; },
    get balls() { return G.balls.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), inLane: b.inLane })); },
    get flippers() { return { left: +G.flippers.left.angle.toFixed(3), right: +G.flippers.right.angle.toFixed(3) }; },
    get orders() { return G.orders.map((o) => ({ dish: o.dish, state: o.state })); },
    get multiball() { return { locks: G.multiball.locks, rush: G.multiball.rush, jackpotLit: G.multiball.jackpotLit }; },
    get frozen() { return G.frozen; },
    get staged() { return G.staged; },
  };

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!G.frozen) stepGame(G, dt);
    render(ctx, G);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

startGame();
