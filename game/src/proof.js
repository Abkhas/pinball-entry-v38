// CRUMB & CROWN — dough proof / rise. Once mixed, dough rises in real time;
// YEAST lane hits accelerate it. A fully risen batch pays x3 — but 8 s past
// full rise it COLLAPSES and the batch value is lost. Serve or lose it.
import { RISE_MS, RISE_COLLAPSE_MS } from './constants.js';

export const YEAST_ACCEL_MS = 2500; // each YEAST hit shaves 2.5 s off the rise

export function accelerateRise(G, order) {
  if (!order || order.state !== 'mixed' || !order.riseStart) return;
  order.riseStart -= YEAST_ACCEL_MS;
}

// Tick the proof clocks. Returns collapse events.
export function stepProof(G) {
  const events = [];
  for (const order of G.orders) {
    if (order.state !== 'mixed' || !order.riseStart) continue;
    const overMs = G.now - order.riseStart - RISE_MS;
    if (overMs > RISE_COLLAPSE_MS) {
      order.state = 'collapsed';
      const loss = order.value;
      events.push({ value: -loss, kind: 'collapsed', x: 800, y: 300, label: `${order.dish} OVER-PROOFED — COLLAPSED −${loss.toLocaleString('en-US')}` });
    }
  }
  return events;
}

export function collapseInMs(G, order) {
  if (!order || order.state !== 'mixed' || !order.riseStart) return null;
  return Math.max(0, RISE_MS + RISE_COLLAPSE_MS - (G.now - order.riseStart));
}

export function isFullyRisen(G, order) {
  return order && order.state === 'mixed' && order.riseStart
    && (G.now - order.riseStart) >= RISE_MS;
}
