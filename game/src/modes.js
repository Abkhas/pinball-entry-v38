// CRUMB & CROWN — modes: the five signature dishes, the GRAND FEAST wizard
// ladder, RUSH HOUR, and the DAILY SPECIAL mystery lane. Completing all five
// dishes lights GRAND FEAST: every shot x5 for one ball.
import {
  DISHES, RUSH_HOUR_MS, RUSH_HOUR_COOLDOWN_MS, RUSH_HOUR_MULT,
} from './constants.js';
import { pick } from './random.js';

export function makeModes() {
  return {
    dishesServed: new Set(),
    grandFeast: false,
    grandFeastBall: 0,
    rushHour: { active: false, endsAt: 0, nextAt: 45000, cooldownEndsAt: 0 },
  };
}

export function dishesComplete(G) {
  return DISHES.every((d) => G.dishesServed.has(d));
}

export function checkGrandFeast(G) {
  if (!G.grandFeast && dishesComplete(G)) {
    G.grandFeast = true;
    G.grandFeastBall = G.ball;
    return { value: 0, kind: 'feast', x: 800, y: 420, label: 'GRAND FEAST LIT — EVERY SHOT x5 THIS BALL' };
  }
  return null;
}

export function stepRushHour(G) {
  const rh = G.rushHour;
  if (!rh.active && G.now >= rh.nextAt && G.mode === 'play') {
    rh.active = true;
    rh.endsAt = G.now + RUSH_HOUR_MS;
    return { value: 0, kind: 'rushStart', x: 800, y: 420, label: `RUSH HOUR — ALL ORDERS x${RUSH_HOUR_MULT} FOR 30 s` };
  }
  if (rh.active && G.now >= rh.endsAt) {
    rh.active = false;
    rh.nextAt = G.now + RUSH_HOUR_COOLDOWN_MS;
    return { value: 0, kind: 'rushEnd', x: 800, y: 420, label: 'RUSH HOUR OVER — BACK TO NORMAL PRICES' };
  }
  return null;
}

export function rushSecondsLeft(G) {
  return G.rushHour.active ? Math.max(0, (G.rushHour.endsAt - G.now) / 1000) : 0;
}

// DAILY SPECIAL mystery: a lit hit awards a priced random reward — or a
// priced penalty. The lane is the left orbit's end.
export const SPECIAL_OUTCOMES = [
  { value: 120000, label: '+120,000 FREE YEAST', kind: 'special' },
  { value: 80000, label: '+80,000 GOLDEN CRUST', kind: 'special' },
  { value: 50000, label: '+50,000 FRESH TRAY EXTENDED', kind: 'special' },
  { value: -60000, label: '−60,000 BURNT TRAY', kind: 'special' },
];

export function rollSpecial(G) {
  const outcome = pick(G.rng, SPECIAL_OUTCOMES);
  if (outcome.value > 0 && outcome.label.includes('YEAST')) G.stock.YEAST += 2;
  if (outcome.label.includes('FRESH TRAY')) G.ballSaveUntil = Math.max(G.ballSaveUntil, G.now + 5000);
  G.stats.specials++;
  return { ...outcome, x: 200, y: 300 };
}
