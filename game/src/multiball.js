// CRUMB & CROWN — OVEN RUSH multiball. Three locks (right-orbit rollovers),
// then the OVEN RUSH: a second ball serves and the JACKPOT lights on the
// OVEN ramp at 5x. Locks persist across balls; the jackpot is the table's
// single biggest priced moment.
import { LOCKS_NEEDED, JACKPOT_BASE, JACKPOT_MULT } from './constants.js';

export function makeMultiball() {
  return {
    locks: 0, rush: false, jackpotLit: false,
    jackpotValue: JACKPOT_BASE * JACKPOT_MULT,
    rushBalls: 0,
  };
}

export function addLock(G) {
  if (G.multiball.rush) return null;
  if (G.multiball.locks >= LOCKS_NEEDED) return null;
  G.multiball.locks++;
  G.stats.locks++;
  if (G.multiball.locks >= LOCKS_NEEDED) {
    return startOvenRush(G);
  }
  return { value: 0, kind: 'lock', x: 1310, y: 300, label: `LOCK ${G.multiball.locks}/${LOCKS_NEEDED}` };
}

export function startOvenRush(G) {
  G.multiball.rush = true;
  G.multiball.jackpotLit = true;
  G.multiball.rushBalls = 2;
  return { value: 0, kind: 'rush', x: 800, y: 420, label: 'OVEN RUSH — MULTIBALL — JACKPOT LIT 5x' };
}

// A jackpot pays only on the OVEN ramp while it is lit.
export function tryJackpot(G, x, y) {
  if (!G.multiball.jackpotLit) return null;
  G.multiball.jackpotLit = false;
  G.stats.jackpots++;
  return { value: G.multiball.jackpotValue, kind: 'jackpot', x, y, label: `JACKPOT +${G.multiball.jackpotValue.toLocaleString('en-US')}` };
}

export function endOvenRush(G) {
  G.multiball.rush = false;
  G.multiball.jackpotLit = false;
  G.multiball.locks = 0;
}
