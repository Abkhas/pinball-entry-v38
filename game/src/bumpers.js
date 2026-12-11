// CRUMB & CROWN — the three OVEN VENT pop bumpers. Each hit pays, flashes,
/// and stokes the oven (+6 heat). A bumper hit is the fastest way to push the
// oven over 85 — and burn the batch.
import { BUMPER_VALUE, OVEN_HEAT_BUMPER, BUMPER_RESTITUTION } from './constants.js';

export function makeBumpers() {
  return [
    { x: 600, y: 300, r: 42, flash: 0, hits: 0, label: 'VENT', rest: BUMPER_RESTITUTION },
    { x: 800, y: 262, r: 42, flash: 0, hits: 0, label: 'VENT', rest: BUMPER_RESTITUTION },
    { x: 1000, y: 300, r: 42, flash: 0, hits: 0, label: 'VENT', rest: BUMPER_RESTITUTION },
  ];
}

// Called from the collision pass when the ball touches a bumper.
// Returns the score event or null.
export function bumperHit(bumper, G) {
  if (bumper.flash > 0.12) return null; // still flashing from the last hit
  bumper.flash = 0.35;
  bumper.hits++;
  G.heat = Math.min(100, G.heat + OVEN_HEAT_BUMPER);
  G.stats.bumpers++;
  return { value: BUMPER_VALUE, kind: 'bumper', x: bumper.x, y: bumper.y, label: `+${BUMPER_VALUE.toLocaleString('en-US')}` };
}

export function stepBumpers(bumpers, dt) {
  for (const b of bumpers) if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
}
