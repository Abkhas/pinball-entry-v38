// CRUMB & CROWN — plunger and the FIRST RISE skill shot. Hold to charge,
// release to launch; a launch inside the skill window pays 25,000 and lights
// the YEAST lane. A soft launch stays in the lane and can be re-charged.
import { SKILL_SHOT_VALUE, SKILL_SHOT_LOW, SKILL_SHOT_HIGH } from './constants.js';

export const PLUNGER_X = 1490;
export const PLUNGER_TOP_Y = 150;
export const PLUNGER_REST_Y = 800;
export const PLUNGER_MAX_POWER = 1650; // px/s launch speed at full charge

export function makePlunger() {
  return { charging: false, power: 0, dir: 1 };
}

export function stepPlunger(plunger, dt) {
  if (!plunger.charging) return;
  plunger.power += plunger.dir * dt * 1.4;
  if (plunger.power >= 1) { plunger.power = 1; plunger.dir = -1; }
  if (plunger.power <= 0) { plunger.power = 0; plunger.dir = 1; }
}

export function launchPower(plunger) {
  return 0.25 + plunger.power * 0.75;
}

// Returns { value, skillShot } — the launch result for the scorer.
export function releasePlunger(plunger, ball) {
  const power = launchPower(plunger);
  plunger.charging = false;
  plunger.power = 0;
  plunger.dir = 1;
  ball.vy = -PLUNGER_MAX_POWER * power;
  ball.vx = 0;
  ball.inLane = true;
  const skillShot = power >= SKILL_SHOT_LOW && power <= SKILL_SHOT_HIGH;
  return { value: skillShot ? SKILL_SHOT_VALUE : 0, skillShot, power };
}

export function laneExitSpeed(ball) {
  // The one-way gate at the top of the lane bends the ball left into play.
  return ball.vy < -500;
}
