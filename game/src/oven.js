// CRUMB & CROWN — oven heat. The gauge runs 0–100; baking only pays in
// the 60–85 window. Over 85 the batch BURNS (lost, minus its full value);
// under 60 it comes out RAW (half value). Bumper hits stoke the oven, so the
// player manages heat by choosing shots — the risk is the player's own.
import { OVEN_WINDOW_LOW, OVEN_WINDOW_HIGH, OVEN_HEAT_DECAY } from './constants.js';

export function stepHeat(G, dt) {
  // Heat drifts down toward 40 when the player stops stoking it.
  const target = 40;
  if (G.heat > target) G.heat = Math.max(target, G.heat - OVEN_HEAT_DECAY * dt);
  else if (G.heat < target) G.heat = Math.min(target, G.heat + OVEN_HEAT_DECAY * dt);
}

// Returns 'perfect' | 'raw' | 'burned' for a bake at the current heat.
export function bakeQuality(heat) {
  if (heat > OVEN_WINDOW_HIGH) return 'burned';
  if (heat < OVEN_WINDOW_LOW) return 'raw';
  return 'perfect';
}

export function heatWindowLabel(heat) {
  if (heat > OVEN_WINDOW_HIGH) return 'TOO HOT — WILL BURN';
  if (heat < OVEN_WINDOW_LOW) return 'TOO COOL — WILL BE RAW';
  return 'IN THE WINDOW — BAKE NOW';
}
