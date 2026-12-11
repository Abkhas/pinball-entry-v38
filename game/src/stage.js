// CRUMB & CROWN — staged screenshot states. The four shots are real renders
// of the game's own code with the state frozen: the same numbers the HUD
// prints are the numbers the game holds, and the story progresses
// consistently (score 128,400 -> 308,000 -> 512,000 -> 812,900;
// ball 1 -> 2 -> 2 -> 3). Live play is never staged; only ?stage= shots are.
import {
  RISE_MS, RISE_COLLAPSE_MS, BALL_SAVE_MS,
} from './constants.js';
import { makeBall } from './ball.js';

function base(G, score, ball, chainHits) {
  G.mode = 'play';
  G.frozen = true;
  G.score = score;
  G.ball = ball;
  G.chainHits = chainHits;
  G.chain = 1 + Math.floor(chainHits / 5);
  G.now = 120000; // a fixed game clock so every countdown is exact
  G.balls = [];
  G.popups = [];
  G.announce = null;
  G.tilted = false;
  G.tiltWarnings = 0;
}

function order(G, i, dish, state, bornAgoMs, opts = {}) {
  const o = G.orders[i];
  o.dish = dish;
  o.state = state;
  o.bornAt = G.now - bornAgoMs;
  o.riseStart = opts.riseStart ?? null;
  o.servedValue = opts.servedValue ?? 0;
  if (opts.value) o.value = opts.value;
  if (opts.recipe) o.recipe = opts.recipe;
  return o;
}

function ballAt(G, x, y, vx, vy, trail) {
  const b = makeBall(x, y);
  b.vx = vx; b.vy = vy;
  b.trail = trail.map(([tx, ty], i) => ({ x: tx, y: ty, t: i * 0.06 }));
  G.balls.push(b);
  return b;
}

export function applyStage(G, name) {
  G.staged = name;
  if (name === 'cover') {
    base(G, 128400, 1, 5);
    G.heat = 72;
    order(G, 0, 'SOURDOUGH', 'open', 8000);
    order(G, 1, 'CROISSANT', 'open', 4000);
    // SAFFRON CAKE just mixed: serve now 480,000, one more rise x3 = 1,440,000.
    order(G, 2, 'SAFFRON CAKE', 'mixed', 2000, { riseStart: G.now });
    G.stock = { FLOUR: 1, BUTTER: 1, SUGAR: 0, EGGS: 2, YEAST: 0, SALT: 0, SAFFRON: 2 };
    G.rushHour.active = true;
    G.rushHour.endsAt = G.now + 22000;
    G.ballSaveUntil = G.now + 2500;
    G.multiball.locks = 1;
    G.multiball.jackpotLit = true;
    G.ramps.oven.lit = true;
    G.ramps.oven.arrow = 0.8;
    G.bumpers[1].flash = 0.3;
    G.dropTargets[0].down = true;
    G.dropTargets[1].down = true;
    G.rollovers[0].lit = true;
    G.ingredientLanes.find((l) => l.key === 'YEAST').lit = true;
    ballAt(G, 560, 240, -260, -420, [[640, 320], [610, 280], [585, 258]]);
    G.popups.push({ x: 420, y: 520, text: '+5,000 FLOUR', age: 0.4, life: 1.6, good: true });
    G.stats = { bumpers: 9, ramps: 2, orbits: 1, lanes: 4, locks: 1, jackpots: 0, specials: 0, swaps: 0, rollovers: 1, ordersServed: 0, ordersCancelled: 0, longestBall: 21 };
    G.ballsSaved = 0;
  } else if (name === 'aim') {
    base(G, 308000, 2, 10);
    G.heat = 70;
    order(G, 0, 'BRIOCHE', 'open', 3000, { value: 300000 });
    order(G, 1, 'CROISSANT', 'open', 25000);
    // SAFFRON CAKE half-risen: the rise meter reads part-full.
    order(G, 2, 'SAFFRON CAKE', 'mixed', 12000, { riseStart: G.now - 11000 });
    G.ordersServed = 1;
    G.dishesServed = new Set(['SOURDOUGH']);
    G.stock = { FLOUR: 2, BUTTER: 2, SUGAR: 1, EGGS: 1, YEAST: 1, SALT: 0, SAFFRON: 1 };
    G.ballSaveUntil = G.now + 3200;
    G.multiball.locks = 2;
    G.ramps.oven.arrow = 0.8;
    G.ingredientLanes.find((l) => l.key === 'SUGAR').lit = true;
    G.ingredientLanes.find((l) => l.key === 'BUTTER').lit = true;
    G.bumpers[0].flash = 0.2;
    G.dropTargets[0].down = true;
    G.dropTargets[1].down = true;
    G.dropTargets[2].down = true;
    // Left flipper caught mid-snap; the ball just left it toward the lit
    // EGGS lane arrow.
    G.flippers.left.angle = 0.05;
    G.flippers.left.angularVel = 20;
    ballAt(G, 700, 780, -60, -750, [[730, 860], [715, 830], [705, 805]]);
    G.ingredientLanes.find((l) => l.key === 'EGGS').lit = true;
    G.popups.push({ x: 560, y: 500, text: '+8,000', age: 0.4, life: 1.6, good: true });
    G.stats = { bumpers: 24, ramps: 6, orbits: 3, lanes: 9, locks: 2, jackpots: 0, specials: 1, swaps: 1, rollovers: 2, ordersServed: 1, ordersCancelled: 0, longestBall: 48 };
    G.ballsSaved = 1;
  } else if (name === 'proof') {
    base(G, 512000, 2, 10);
    G.mode = 'report';
    G.heat = 68;
    order(G, 0, 'SOURDOUGH', 'served', 60000, { servedValue: 180000 });
    order(G, 1, 'CROISSANT', 'served', 55000, { servedValue: 240000 });
    order(G, 2, 'SAFFRON CAKE', 'open', 10000);
    G.ordersServed = 2;
    G.dishesServed = new Set(['SOURDOUGH', 'CROISSANT']);
    G.stock = { FLOUR: 4, BUTTER: 2, SUGAR: 1, EGGS: 1, YEAST: 1, SALT: 1, SAFFRON: 1 };
    G.multiball.locks = 2;
    G.proofRank = 4;
    G.stats = { bumpers: 38, ramps: 11, orbits: 5, lanes: 14, locks: 2, jackpots: 0, specials: 1, swaps: 1, rollovers: 3, ordersServed: 2, ordersCancelled: 0, longestBall: 74 };
    G.ballsSaved = 1;
    G.balls = [];
  } else if (name === 'rush') {
    base(G, 812900, 3, 15);
    G.heat = 78;
    order(G, 0, 'SOURDOUGH', 'served', 90000, { servedValue: 180000 });
    order(G, 1, 'CROISSANT', 'served', 85000, { servedValue: 240000 });
    // SAFFRON CAKE at full rise: collapse in 8 s.
    order(G, 2, 'SAFFRON CAKE', 'mixed', 40000, { riseStart: G.now - RISE_MS });
    G.ordersServed = 2;
    G.dishesServed = new Set(['SOURDOUGH', 'CROISSANT']);
    G.stock = { FLOUR: 2, BUTTER: 1, SUGAR: 1, EGGS: 1, YEAST: 1, SALT: 0, SAFFRON: 1 };
    G.multiball.locks = 3;
    G.multiball.rush = true;
    G.multiball.jackpotLit = true;
    G.rushHour.active = true;
    G.rushHour.endsAt = G.now + 18000;
    G.ballSaveUntil = G.now + 4200;
    G.ramps.oven.lit = true;
    G.ramps.oven.arrow = 0.8;
    G.bumpers[0].flash = 0.3;
    G.bumpers[2].flash = 0.25;
    G.dropTargets.forEach((t, i) => { t.down = i < 5; });
    G.rollovers.forEach((r) => { r.lit = true; });
    G.flippers.left.angle = G.flippers.left.activeAngle;
    G.flippers.left.angularVel = 0;
    // Two balls, two independent trails: one high on the table, one at the
    // drain being saved by the left flipper.
    ballAt(G, 430, 430, -120, -420, [[510, 520], [470, 480], [445, 450]]);
    ballAt(G, 745, 812, 40, -120, [[760, 870], [752, 845], [748, 828]]);
    G.popups.push({ x: 520, y: 240, text: '+15,000', age: 0.3, life: 1.6, good: true });
    G.stats = { bumpers: 61, ramps: 18, orbits: 8, lanes: 22, locks: 3, jackpots: 0, specials: 2, swaps: 1, rollovers: 5, ordersServed: 2, ordersCancelled: 0, longestBall: 96 };
    G.ballsSaved = 2;
    void RISE_COLLAPSE_MS; void BALL_SAVE_MS;
  } else {
    throw new Error(`unknown stage: ${name}`);
  }
}
