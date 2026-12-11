// CRUMB & CROWN — bonus countdown, game over and the high-score table.
// At each ball's end the bonus counts down on screen; at game over the
// player enters initials and the table shows five named entries spanning
// more than 10x, so the score always has a named baker to chase.
import { HIGH_SCORES_DEFAULT, BALLS_PER_GAME, fmt } from './constants.js';

export function makeBonus() {
  return {
    highScores: loadHighScores(),
    bonusLines: [], bonusTotal: 0, bonusCounting: false,
    gameOver: false, entered: false,
  };
}

function loadHighScores() {
  try {
    const raw = localStorage.getItem('crumb-crown-scores');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 5) return parsed;
    }
  } catch { /* storage unavailable: defaults */ }
  return HIGH_SCORES_DEFAULT.map((s) => ({ ...s }));
}

export function saveHighScores(G) {
  try {
    localStorage.setItem('crumb-crown-scores', JSON.stringify(G.highScores));
  } catch { /* storage unavailable */ }
}

export function computeBonus(G) {
  const lines = [
    { label: 'ORDERS SERVED', count: G.ordersServed, per: 10000, value: G.ordersServed * 10000 },
    { label: 'INGREDIENTS STOCKED', count: totalStock(G), per: 1000, value: totalStock(G) * 1000 },
    { label: 'LOCKS LIT', count: G.multiball.locks, per: 5000, value: G.multiball.locks * 5000 },
    { label: 'DISHES COMPLETED', count: G.dishesServed.size, per: 25000, value: G.dishesServed.size * 25000 },
  ];
  const total = lines.reduce((s, l) => s + l.value, 0);
  return { lines, total };
}

function totalStock(G) {
  return Object.values(G.stock).reduce((s, n) => s + (n || 0), 0);
}

export function rankOf(G, score) {
  let rank = 1;
  for (const entry of G.highScores) if (score < entry.score) rank++;
  return rank;
}

export function insertHighScore(G, name, score) {
  const entry = { name: (name || 'YOU').toUpperCase().slice(0, 8), score };
  G.highScores.push(entry);
  G.highScores.sort((a, b) => b.score - a.score);
  G.highScores = G.highScores.slice(0, 5);
  saveHighScores(G);
  return rankOf(G, score);
}

export function isGameOver(G) {
  return G.ball > BALLS_PER_GAME;
}

export function bonusLineText(line) {
  return `${line.label} ${line.count} x ${fmt(line.per)} = ${fmt(line.value)}`;
}
