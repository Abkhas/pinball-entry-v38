// CRUMB & CROWN — ball save ("FRESH TRAY") and tilt ("DROPPED TRAY").
// A fresh tray saves a drained ball for 5 s after launch and after a saved
// drain. Nudging shifts the table and risks a tilt: four quick nudges and
// the tray drops — the ball ends and the carried batch spoils.
import { BALL_SAVE_MS, TILT_NUDGES } from './constants.js';

export function makeBallSave() {
  return {
    ballSaveUntil: 0,
    nudges: 0, nudgeCooldownUntil: 0,
    tiltWarnings: 0, tilted: false, tiltEndsAt: 0,
  };
}

export function armBallSave(G) {
  G.ballSaveUntil = G.now + BALL_SAVE_MS;
  G.ballsSaved = (G.ballsSaved || 0);
}

export function ballSaveActive(G) {
  return G.now < G.ballSaveUntil;
}

export function ballSaveSecondsLeft(G) {
  return Math.max(0, (G.ballSaveUntil - G.now) / 1000);
}

// Returns 'saved' | 'drained' | 'tilted'. A saved drain re-serves the ball
// with a short 2 s grace, once per ball — the tray does not refill forever.
export function onDrain(G) {
  if (G.tilted) return 'tilted';
  if (ballSaveActive(G)) {
    G.ballsSaved++;
    if ((G.saveRearms || 0) < 1) {
      G.saveRearms = (G.saveRearms || 0) + 1;
      G.ballSaveUntil = G.now + 2000;
    } else {
      G.ballSaveUntil = 0;
    }
    return 'saved';
  }
  return 'drained';
}

export function nudge(G, dx, dy) {
  if (G.now < G.nudgeCooldownUntil) return { ok: false };
  G.nudgeCooldownUntil = G.now + 350;
  G.nudges++;
  G.tiltWarnings = Math.min(TILT_NUDGES, G.nudges);
  if (G.nudges >= TILT_NUDGES) {
    G.tilted = true;
    G.tiltEndsAt = G.now + 2500;
    G.nudges = 0;
    spoilBatch(G);
    return { ok: true, tilted: true };
  }
  return { ok: true, tilted: false, dx, dy };
}

export function spoilBatch(G) {
  const order = G.orders.find((o) => o.state === 'mixed');
  if (!order) return null;
  order.state = 'collapsed';
  return { value: -order.value, kind: 'spoiled', x: 800, y: 300, label: `DROPPED TRAY — ${order.dish} SPOILED −${order.value.toLocaleString('en-US')}` };
}

export function stepTilt(G) {
  if (G.tilted && G.now >= G.tiltEndsAt) {
    G.tilted = false;
    G.tiltWarnings = 0;
  }
  // Nudge meter cools down: one nudge forgiven every 6 s of calm play.
  if (G.now - (G.lastNudgeAt || 0) > 6000 && G.nudges > 0) G.nudges--;
}
