// CRUMB & CROWN — ball physics: gravity, wall bounce, spin/friction, trail
// and drop shadow. The ball never tunnels: the step is substepped and the
// collision pass runs against every wall segment and flipper each substep.
import {
  BALL_R, GRAVITY, MAX_BALL_SPEED, RESTITUTION, SUBSTEPS,
  PLAY_LEFT, PLAY_RIGHT, PLAY_TOP, PLAY_BOTTOM,
} from './constants.js';

export function makeBall(x, y) {
  return {
    x, y, vx: 0, vy: 0, r: BALL_R,
    inLane: false, riding: false,
    trail: [], spin: 0, airTime: 0,
  };
}

function closestOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: x1 + t * dx, y: y1 + t * dy, t };
}

export function collideSegment(ball, x1, y1, x2, y2, rest, surfaceVx = 0, surfaceVy = 0) {
  const c = closestOnSegment(ball.x, ball.y, x1, y1, x2, y2);
  let nx = ball.x - c.x, ny = ball.y - c.y;
  const d = Math.hypot(nx, ny);
  if (d >= ball.r || d === 0) return false;
  nx /= d; ny /= d;
  ball.x = c.x + nx * ball.r;
  ball.y = c.y + ny * ball.r;
  const rvx = ball.vx - surfaceVx, rvy = ball.vy - surfaceVy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
    // Friction along the wall: a rolling ball loses a little sideways speed.
    ball.vx *= 0.995;
    ball.vy *= 0.995;
  }
  return true;
}

export function collideCircle(ball, cx, cy, cr, rest) {
  let nx = ball.x - cx, ny = ball.y - cy;
  const d = Math.hypot(nx, ny);
  const minD = ball.r + cr;
  if (d >= minD || d === 0) return false;
  nx /= d; ny /= d;
  ball.x = cx + nx * minD;
  ball.y = cy + ny * minD;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
  }
  return true;
}

export function stepBall(ball, dt, walls, flippers, bumpers, nudge) {
  const sub = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    ball.vy += GRAVITY * sub;
    // Gentle air drag so a fast ball settles instead of orbiting forever.
    ball.vx *= (1 - 0.02 * sub);
    ball.vy *= (1 - 0.005 * sub);
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp > MAX_BALL_SPEED) {
      ball.vx *= MAX_BALL_SPEED / sp;
      ball.vy *= MAX_BALL_SPEED / sp;
    }
    ball.x += (ball.vx + (nudge.x || 0)) * sub;
    ball.y += (ball.vy + (nudge.y || 0)) * sub;
    for (const w of walls) collideSegment(ball, w.x1, w.y1, w.x2, w.y2, RESTITUTION);
    for (const f of flippers) {
      const tip = f.tip();
      const surf = f.surfaceVelocity();
      collideSegment(ball, f.pivotX, f.pivotY, tip.x, tip.y, 0.35, surf.vx, surf.vy);
    }
    for (const b of bumpers) collideCircle(ball, b.x, b.y, b.r, b.rest);
  }
  ball.airTime += dt;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
  ball.trail.push({ x: ball.x, y: ball.y, t: 0 });
  if (ball.trail.length > 14) ball.trail.shift();
  for (const p of ball.trail) p.t += dt;
}

export function ballInPlayfield(ball) {
  return ball.x > PLAY_LEFT - 20 && ball.x < PLAY_RIGHT + 20
    && ball.y > PLAY_TOP - 20 && ball.y < PLAY_BOTTOM + 60;
}
