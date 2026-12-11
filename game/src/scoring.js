// CRUMB & CROWN — score, the TASTE CHAIN combo ladder, and score popups.
// Consecutive scoring hits without a drain climb x2 -> x5; a drain resets
// the chain to x1. The multiplier is printed and is always below max
// somewhere: a streak you can lose.
import { TASTE_CHAIN_MAX, CHAIN_HITS_PER_STEP, RUSH_HOUR_MULT } from './constants.js';
import { fmt } from './constants.js';

export function makeScoreState() {
  return { score: 0, chainHits: 0, chain: 1, popups: [] };
}

export function chainMultiplier(chainHits) {
  return Math.min(TASTE_CHAIN_MAX, 1 + Math.floor(chainHits / CHAIN_HITS_PER_STEP));
}

// Apply one scoring event: chain + rush-hour multipliers, popup, stats.
// The popup always shows the FINAL points added (after multipliers), so the
// number on screen is the number the score actually gained.
export function award(G, event) {
  if (!event || event.value === undefined) return 0;
  const mult = G.grandFeast ? 5 : (G.rushHour.active ? RUSH_HOUR_MULT : 1);
  const chain = chainMultiplier(G.chainHits);
  G.chain = chain;
  let value = event.value;
  if (value > 0) {
    value = Math.round(value * chain * mult);
    G.chainHits++;
    G.chain = chainMultiplier(G.chainHits);
  }
  G.score += value;
  addPopup(G, event.x ?? 800, event.y ?? 400,
    value >= 0 ? `+${fmt(value)}` : `−${fmt(-value)}`, value >= 0);
  return value;
}

export function resetChain(G) {
  G.chainHits = 0;
  G.chain = 1;
}

export function stepPopups(G, dt) {
  for (const p of G.popups) p.age += dt;
  G.popups = G.popups.filter((p) => p.age < p.life);
}

export function addPopup(G, x, y, text, good = true) {
  G.popups.push({ x, y, text, age: 0, life: 1.8, good });
  if (G.popups.length > 12) G.popups.shift();
}
