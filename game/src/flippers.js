// CRUMB & CROWN — flippers: fast up-stroke snap, slower return, hold-up and
// cradle. Two main flippers plus one upper mini-flipper on the right rail.
export const FLIPPER_LENGTH = 110;
export const FLIPPER_MINI_LENGTH = 70;
export const FLIPPER_SNAP_SPEED = 26;   // rad/s up-stroke — the snap
export const FLIPPER_RETURN_SPEED = 9;  // rad/s return — the settle

export function makeFlipper(pivotX, pivotY, restAngle, activeAngle, length) {
  const f = {
    pivotX, pivotY, restAngle, activeAngle, length,
    angle: restAngle, held: false, prevAngle: restAngle,
    angularVel: 0,
    tip() {
      return {
        x: this.pivotX + Math.cos(this.angle) * this.length,
        y: this.pivotY + Math.sin(this.angle) * this.length,
      };
    },
    surfaceVelocity() {
      // Velocity of the flipper's mid-point while it swings: the kick.
      const mid = 0.6 * this.length;
      const px = -Math.sin(this.angle), py = Math.cos(this.angle);
      return { vx: px * this.angularVel * mid, vy: py * this.angularVel * mid };
    },
  };
  return f;
}

export function makeFlippers() {
  return {
    left: makeFlipper(660, 838, 0.56, -0.49, FLIPPER_LENGTH),
    right: makeFlipper(940, 838, Math.PI - 0.56, Math.PI + 0.49, FLIPPER_LENGTH),
    upper: makeFlipper(1215, 470, 0.44, -0.35, FLIPPER_MINI_LENGTH),
  };
}

export function stepFlipper(f, dt) {
  f.prevAngle = f.angle;
  const target = f.held ? f.activeAngle : f.restAngle;
  const speed = f.held ? FLIPPER_SNAP_SPEED : FLIPPER_RETURN_SPEED;
  const diff = target - f.angle;
  const maxStep = speed * dt;
  const step = Math.max(-maxStep, Math.min(maxStep, diff));
  f.angle += step;
  f.angularVel = dt > 0 ? step / dt : 0;
}

export function stepFlippers(flippers, dt) {
  stepFlipper(flippers.left, dt);
  stepFlipper(flippers.right, dt);
  stepFlipper(flippers.upper, dt);
}
