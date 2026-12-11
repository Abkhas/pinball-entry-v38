// CRUMB & CROWN — logic unit test (Node, no DOM): multiball locks, oven
// heat windows, order decay/serve, proof collapse, swap, taste chain.
// Run: node dev/logic-test.mjs — exits non-zero on any failed assertion.
import { makeMultiball, addLock, tryJackpot } from '../game/src/multiball.js';
import { bakeQuality } from '../game/src/oven.js';
import { makeOrders, orderLiveValue, serveOrder } from '../game/src/orders.js';
import { stepProof } from '../game/src/proof.js';
import { trySwap, makeStock } from '../game/src/ingredients.js';
import { award, chainMultiplier } from '../game/src/scoring.js';
import { RISE_MS } from '../game/src/constants.js';

let pass = 0, fail = 0;
function check(name, cond, got) {
  if (cond) { pass++; console.log(`ok   ${name}`); }
  else { fail++; console.log(`FAIL ${name} (got ${JSON.stringify(got)})`); }
}

function mockG() {
  return {
    now: 120000, score: 0, chainHits: 0, chain: 1, popups: [],
    heat: 72, orders: makeOrders(), ordersServed: 0, ordersCancelled: 0,
    dishesServed: new Set(), stock: makeStock(), grandFeast: false,
    rushHour: { active: false }, multiball: makeMultiball(),
    stats: { locks: 0, jackpots: 0, swaps: 0, ordersServed: 0, ordersCancelled: 0 },
    rng: () => 0.5, ballsSaved: 0, ballSaveUntil: 0, ball: 1,
  };
}

// Multiball: 3 locks -> OVEN RUSH with jackpot lit at 5x = 250,000.
{
  const G = mockG();
  check('lock 1', addLock(G)?.label === 'LOCK 1/3', G.multiball.locks);
  check('lock 2', addLock(G)?.label === 'LOCK 2/3', G.multiball.locks);
  const third = addLock(G);
  check('lock 3 starts rush', third?.kind === 'rush' && G.multiball.rush === true, third);
  check('jackpot lit', G.multiball.jackpotLit === true, G.multiball.jackpotLit);
  const jp = tryJackpot(G, 300, 250);
  check('jackpot pays 250,000', jp?.value === 250000, jp?.value);
  check('jackpot spent', G.multiball.jackpotLit === false, G.multiball.jackpotLit);
}

// Oven heat windows.
check('heat 72 perfect', bakeQuality(72) === 'perfect', bakeQuality(72));
check('heat 50 raw', bakeQuality(50) === 'raw', bakeQuality(50));
check('heat 90 burned', bakeQuality(90) === 'burned', bakeQuality(90));

// Orders: decay -2,000/5s; serve in-window pays live x rise.
{
  const G = mockG();
  for (const o of G.orders) o.bornAt = 0;
  G.now = 25000;
  check('order decays 10,000 in 25s', orderLiveValue(G.orders[0], G.now) === 170000, orderLiveValue(G.orders[0], G.now));
  // Mix the sourdough: stock covers FLOUR 2, YEAST 1, SALT 1.
  G.stock = { FLOUR: 2, BUTTER: 0, SUGAR: 0, EGGS: 0, YEAST: 1, SALT: 1, SAFFRON: 0 };
  G.orders[0].state = 'mixed';
  G.orders[0].riseStart = G.now - RISE_MS; // fully risen: x3
  const served = serveOrder(G, 300, 250);
  check('serve fully risen pays 170,000 x 3', served?.value === 510000, served?.value);
  check('order served', G.ordersServed === 1, G.ordersServed);
  // Burn: heat over 85 loses the batch.
  const G2 = mockG();
  for (const o of G2.orders) o.bornAt = 0;
  G2.now = 0; G2.heat = 90;
  G2.stock = { FLOUR: 2, BUTTER: 0, SUGAR: 0, EGGS: 0, YEAST: 1, SALT: 1, SAFFRON: 0 };
  G2.orders[0].state = 'mixed'; G2.orders[0].riseStart = 0;
  const burned = serveOrder(G2, 300, 250);
  check('burned batch loses full value', burned?.kind === 'burned' && burned.value === -180000, burned);
}

// Proof: over-proof collapses the batch.
{
  const G = mockG();
  for (const o of G.orders) o.bornAt = 0;
  G.orders[0].state = 'mixed';
  G.orders[0].riseStart = G.now - RISE_MS - 9000; // 1 s past the collapse window
  const evs = stepProof(G);
  check('over-proof collapses', evs.length === 1 && evs[0].kind === 'collapsed' && evs[0].value === -180000, evs);
}

// Swap: 2 commons -> 1 saffron.
{
  const G = mockG();
  G.stock = { FLOUR: 1, BUTTER: 1, SUGAR: 0, EGGS: 0, YEAST: 0, SALT: 0, SAFFRON: 0 };
  const res = trySwap(G);
  check('swap 2 commons -> 1 saffron', res.ok === true && G.stock.SAFFRON === 1, res);
  const res2 = trySwap(G);
  check('swap fails with <2 commons', res2.ok === false, res2);
}

// Taste chain ladder + award multipliers.
check('chain 0 hits = x1', chainMultiplier(0) === 1, chainMultiplier(0));
check('chain 5 hits = x2', chainMultiplier(5) === 2, chainMultiplier(5));
check('chain 20 hits = x5', chainMultiplier(20) === 5, chainMultiplier(20));
check('chain 30 hits caps at x5', chainMultiplier(30) === 5, chainMultiplier(30));
{
  const G = mockG();
  G.chainHits = 10; // x3
  const v = award(G, { value: 2500, kind: 'bumper', x: 600, y: 300 });
  check('award applies chain x3', v === 7500 && G.score === 7500, v);
  G.rushHour.active = true;
  const v2 = award(G, { value: 2500, kind: 'bumper', x: 600, y: 300 });
  check('award applies chain x3 + rush x2', v2 === 15000, v2);
}

console.log(`\nlogic-test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
