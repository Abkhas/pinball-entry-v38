// CRUMB & CROWN — ingredient lanes and stock. Six lanes, each with a printed
// value; a hit adds one unit. A recipe needs exact counts; a full set of the
// six lights the OVEN ramp. SAFFRON is rare: it only arrives by SWAP or by
// the DAILY SPECIAL.
import { INGREDIENTS, SAFFRON_VALUE } from './constants.js';
import { INGREDIENT_LANES, INGREDIENT_LANE_Y, INGREDIENT_LANE_HALF_W } from './table.js';

export function makeStock() {
  const stock = {};
  for (const ing of INGREDIENTS) stock[ing.key] = 0;
  stock.SAFFRON = 0;
  return stock;
}

export function makeLaneState() {
  return INGREDIENT_LANES.map((l) => ({ ...l, lit: false, cooldown: 0 }));
}

// A ball crossing a lane gate downward collects the ingredient.
export function checkIngredientLanes(ball, G, dt) {
  const events = [];
  for (const lane of G.ingredientLanes) {
    if (lane.cooldown > 0) { lane.cooldown -= dt; continue; }
    if (Math.abs(ball.x - lane.x) < INGREDIENT_LANE_HALF_W
      && Math.abs(ball.y - INGREDIENT_LANE_Y) < 18 && ball.vy > 60) {
      lane.cooldown = 1.0;
      lane.lit = true;
      const ing = INGREDIENTS.find((i) => i.key === lane.key);
      G.stock[lane.key]++;
      G.stats.lanes++;
      events.push({ value: ing.value, kind: 'ingredient', x: lane.x, y: INGREDIENT_LANE_Y, label: `+${ing.value.toLocaleString('en-US')} ${ing.label}` });
      if (G.ingredientLanes.every((l) => l.lit)) {
        G.ramps.oven.lit = true;
        events.push({ value: 0, kind: 'setComplete', x: 800, y: 480, label: 'FULL SET — OVEN RAMP LIT' });
        for (const l of G.ingredientLanes) l.lit = false;
      }
      checkRecipeComplete(G, events);
    }
  }
  return events;
}

// When the stock covers a live order's recipe, that order's dough is mixed
// and proof starts. Mixing is the moment the headline decision is born.
export function checkRecipeComplete(G, events) {
  for (const order of G.orders) {
    if (order.state !== 'open') continue;
    if (recipeCovered(G.stock, order.recipe)) {
      order.state = 'mixed';
      order.riseStart = G.now;
      events.push({ value: 0, kind: 'mixed', x: 800, y: 430, label: `${order.dish} MIXED — PROOF STARTED` });
    }
  }
}

export function recipeCovered(stock, recipe) {
  return Object.entries(recipe).every(([k, n]) => (stock[k] || 0) >= n);
}

export function consumeRecipe(stock, recipe) {
  for (const [k, n] of Object.entries(recipe)) stock[k] -= n;
}

// SWAP: trade any 2 common ingredients for 1 SAFFRON (worth 50,000).
export function trySwap(G) {
  const commons = INGREDIENTS.map((i) => i.key).filter((k) => (G.stock[k] || 0) > 0);
  if (commons.length < 2) return { ok: false, reason: 'NEED 2 COMMON INGREDIENTS' };
  let taken = 0;
  for (const k of commons) {
    while ((G.stock[k] || 0) > 0 && taken < 2) { G.stock[k]--; taken++; }
    if (taken >= 2) break;
  }
  G.stock.SAFFRON++;
  G.stats.swaps++;
  return { ok: true, value: SAFFRON_VALUE, label: `SWAP: 2 COMMONS → 1 SAFFRON (+${SAFFRON_VALUE.toLocaleString('en-US')})` };
}
