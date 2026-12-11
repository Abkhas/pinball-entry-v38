// CRUMB & CROWN — HUD data: the headline SERVE vs RISE decision, the rival
// strip, the career ladder and the proof-screen numbers. Drawing lives in
// render.js; this module decides WHAT the HUD says so staged shots and live
// play can never disagree.
import {
  RIVAL_NAME, RIVAL_SCORE, CAREER_RANK, CAREER_TOTAL, CAREER_TITLE,
  CAREER_NEXT, CAREER_FEASTS_TO_NEXT, RISE_MAX_MULT, fmt,
} from './constants.js';
import { orderLiveValue, riseMultiplier, riseProgress } from './orders.js';
import { collapseInMs, isFullyRisen } from './proof.js';

// The headline decision: the one line the cover prints.
export function decisionLine(G) {
  const order = G.orders.find((o) => o.state === 'mixed');
  if (!order) return null;
  const now = orderLiveValue(order, G.now);
  const risen = now * RISE_MAX_MULT;
  const serveNow = Math.round(now * riseMultiplier(G, order));
  return {
    order,
    serveNow,
    oneMoreRise: risen,
    headline: `SERVE NOW ${fmt(serveNow)} — OR ONE MORE RISE x3 = ${fmt(risen)} — A DRAIN SPOILS THE BATCH`,
    options: [
      { n: 1, text: `SERVE NOW ${fmt(serveNow)} — safe for good` },
      { n: 2, text: `ONE MORE RISE x3 = ${fmt(risen)} — then the oven pays x2 = ${fmt(risen * 2)}` },
      { n: 3, text: `DRAIN FIRST: LOSE ${fmt(serveNow)} — the batch spoils` },
    ],
    progress: riseProgress(G, order),
    fullyRisen: isFullyRisen(G, order),
    collapseIn: collapseInMs(G, order),
  };
}

export function rivalStrip() {
  return {
    rival: `TO BEAT: ${RIVAL_NAME} ${fmt(RIVAL_SCORE)}`,
    career: `RANK ${CAREER_RANK} OF ${CAREER_TOTAL} — ${CAREER_TITLE} — ${CAREER_FEASTS_TO_NEXT} MORE FEASTS → ${CAREER_NEXT}`,
  };
}

export function specStrip() {
  return '3 FLIPPERS · 3 OVEN BUMPERS · 2 RAMPS · 6 INGREDIENT LANES · 2 ORBITS · 7 DROP TARGETS · 480 Hz PHYSICS / 15 SYSTEMS · 5 SIGNATURE DISHES · GRAND FEAST';
}

export function controlsLine() {
  return 'Z / ← LEFT FLIPPER · / / → RIGHT FLIPPER · SPACE PLUNGER · N NUDGE · S SWAP · CLICK FLIPPERS / DRAG PLUNGER';
}

// Proof-screen arithmetic: the numbers that prove the score.
export function proofData(G) {
  const served = G.orders.filter((o) => o.state === 'served');
  const orderSum = served.reduce((s, o) => s + (o.servedValue || 0), 0);
  const remainder = Math.max(0, G.score - orderSum);
  const heatBonus = Math.round((remainder * 0.67) / 1000) * 1000;
  const chainBonus = remainder - heatBonus;
  const rank = G.proofRank || 4;
  const chasing = G.highScores[rank - 2] || G.highScores[0];
  // The table as the player sees it: the current score inserted at its rank.
  const displayScores = G.highScores.map((e) => ({ ...e }));
  if (!displayScores.some((e) => e.score === G.score)) {
    displayScores.push({ name: 'YOU', score: G.score, you: true });
  }
  displayScores.sort((a, b) => b.score - a.score);
  const shown = displayScores.slice(0, 5);
  return {
    score: G.score,
    ball: G.ball,
    chain: G.chain,
    ordersServed: served,
    orderSum, heatBonus, chainBonus,
    total: orderSum + heatBonus + chainBonus,
    rank, chasing, displayScores: shown,
    longestBall: G.stats.longestBall,
    ballsSaved: G.ballsSaved,
    stats: G.stats,
    stock: G.stock,
  };
}
