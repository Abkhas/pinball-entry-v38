// CRUMB & CROWN — order tickets. Three live orders, each with a countdown
// and a value that DECAYS as the timer runs (−2,000 every 5 s). An expired
// order is CANCELLED for a −50,000 penalty. Serving pays the live value,
// multiplied by the rise, the taste chain and RUSH HOUR — or half of it, or
// nothing, if the oven is wrong.
import {
  ORDER_DECAY_PER_5S, ORDER_EXPIRE_PENALTY, ORDER_TIME_MS,
  RISE_MAX_MULT, RISE_MS,
} from './constants.js';
import { bakeQuality } from './oven.js';
import { consumeRecipe } from './ingredients.js';

export const ORDER_DEFS = [
  { dish: 'SOURDOUGH', value: 180000, recipe: { FLOUR: 2, YEAST: 1, SALT: 1 } },
  { dish: 'CROISSANT', value: 240000, recipe: { FLOUR: 1, BUTTER: 2, EGGS: 1, SUGAR: 1 } },
  { dish: 'SAFFRON CAKE', value: 480000, recipe: { FLOUR: 1, BUTTER: 1, EGGS: 2, SAFFRON: 2 } },
  { dish: 'BRIOCHE', value: 300000, recipe: { FLOUR: 1, BUTTER: 1, EGGS: 1, YEAST: 1 } },
  { dish: 'MIDNIGHT LOAF', value: 360000, recipe: { FLOUR: 2, SUGAR: 1, YEAST: 1, SALT: 1 } },
];

export function makeOrders() {
  return ORDER_DEFS.slice(0, 3).map((d) => ({
    ...d, recipe: { ...d.recipe },
    state: 'open', // open | mixed | served | cancelled | collapsed | burned
    bornAt: 0, riseStart: null, servedValue: 0,
  }));
}

export function orderLiveValue(order, now) {
  const elapsed = now - order.bornAt;
  const steps = Math.floor(elapsed / 5000);
  return Math.max(20000, order.value - steps * ORDER_DECAY_PER_5S);
}

export function orderTimeLeft(order, now) {
  return Math.max(0, ORDER_TIME_MS - (now - order.bornAt));
}

// Tick the ticket clocks. Returns score events (expiry penalties).
export function stepOrders(G, dt) {
  const events = [];
  for (const order of G.orders) {
    if (order.state === 'open' && orderTimeLeft(order, G.now) <= 0) {
      order.state = 'cancelled';
      G.stats.ordersCancelled++;
      events.push({ value: -ORDER_EXPIRE_PENALTY, kind: 'expired', x: 800, y: 300, label: `${order.dish} EXPIRED −${ORDER_EXPIRE_PENALTY.toLocaleString('en-US')}` });
      dealNextOrder(G, order);
    }
  }
  return events;
}

function dealNextOrder(G, slot) {
  const idx = G.ordersServed + G.ordersCancelled + 3;
  if (idx < ORDER_DEFS.length) {
    const d = ORDER_DEFS[idx];
    const fresh = { ...d, recipe: { ...d.recipe }, state: 'open', bornAt: G.now, riseStart: null, servedValue: 0 };
    const i = G.orders.indexOf(slot);
    if (i >= 0) G.orders[i] = fresh;
  }
}

// Serve the oldest mixed order via the OVEN ramp. Returns the serve event.
export function serveOrder(G, x, y) {
  const order = G.orders.find((o) => o.state === 'mixed');
  if (!order) return null;
  const quality = bakeQuality(G.heat);
  const riseMult = riseMultiplier(G, order);
  const base = orderLiveValue(order, G.now);
  consumeRecipe(G.stock, order.recipe);
  let value, label, kind;
  if (quality === 'burned') {
    order.state = 'burned';
    value = -base;
    kind = 'burned';
    label = `${order.dish} BURNED −${base.toLocaleString('en-US')} — OVEN OVER 85`;
  } else {
    order.state = 'served';
    const heatMult = quality === 'raw' ? 0.5 : 1;
    value = Math.round(base * riseMult * heatMult);
    kind = quality === 'raw' ? 'servedRaw' : 'served';
    label = quality === 'raw'
      ? `${order.dish} SERVED RAW +${value.toLocaleString('en-US')} (HALF — OVEN UNDER 60)`
      : `${order.dish} SERVED +${value.toLocaleString('en-US')}`;
    G.ordersServed++;
    G.dishesServed.add(order.dish);
    order.servedValue = value;
    dealNextOrder(G, order);
  }
  G.stats.ordersServed = G.ordersServed;
  return { value, kind, x, y, label, order, quality, riseMult };
}

export function riseMultiplier(G, order) {
  if (!order.riseStart) return 1;
  const p = Math.min(1, (G.now - order.riseStart) / RISE_MS);
  return 1 + (RISE_MAX_MULT - 1) * p;
}

export function riseProgress(G, order) {
  if (!order.riseStart) return 0;
  return Math.min(1, (G.now - order.riseStart) / RISE_MS);
}
