// CRUMB & CROWN — ramps, orbits and rollovers: the aimed shots. A ramp hit
// needs upward speed through the zone; an orbit needs the ball to ride the
// top rail; a rollover lights its letter. Each has a printed value and a
// cooldown so one pass pays once.
import { RAMP_VALUE, ORBIT_VALUE, ROLLOVER_VALUE, ROLLOVER_SET_BONUS } from './constants.js';
import { RAMPS, ORBITS, ROLLOVERS, ROLLOVER_Y, inRect } from './table.js';

export function makeRampState() {
  return {
    oven: { lit: false, hits: 0, cooldown: 0, arrow: 0 },
    crust: { lit: false, hits: 0, cooldown: 0, arrow: 0 },
  };
}

export function checkRamps(ball, G, dt) {
  const events = [];
  for (const ramp of RAMPS) {
    const st = ramp.key === 'OVEN' ? G.ramps.oven : G.ramps.crust;
    if (st.cooldown > 0) { st.cooldown -= dt; continue; }
    if (inRect(ball, ramp) && ball.vy < -260) {
      st.cooldown = 1.2;
      st.hits++;
      st.arrow = 0.8;
      G.stats.ramps++;
      G.heat = Math.min(100, G.heat + 3);
      events.push({ value: RAMP_VALUE, kind: 'ramp', x: ball.x, y: ball.y, label: `+${RAMP_VALUE.toLocaleString('en-US')} ${ramp.label}` });
      if (ramp.key === 'OVEN') events.push({ kind: 'ovenRamp', x: ball.x, y: ball.y });
    }
  }
  return events;
}

export function checkOrbits(ball, G, dt) {
  const events = [];
  for (const orbit of ORBITS) {
    const key = orbit.key.toLowerCase();
    if (G.orbitCooldown[key] > 0) { G.orbitCooldown[key] -= dt; continue; }
    if (inRect(ball, orbit) && Math.abs(ball.vx) > 180) {
      G.orbitCooldown[key] = 1.5;
      G.stats.orbits++;
      events.push({ value: ORBIT_VALUE, kind: 'orbit', x: ball.x, y: ball.y, label: `+${ORBIT_VALUE.toLocaleString('en-US')} ORBIT` });
      if (orbit.key === 'LEFT') events.push({ kind: 'special', x: ball.x, y: ball.y });
      if (orbit.key === 'RIGHT') events.push({ kind: 'lock', x: ball.x, y: ball.y });
    }
  }
  return events;
}

export function makeRolloverState() {
  return ROLLOVERS.map((r) => ({ ...r, lit: false, cooldown: 0 }));
}

export function checkRollovers(ball, G, dt) {
  const events = [];
  for (const r of G.rollovers) {
    if (r.cooldown > 0) { r.cooldown -= dt; continue; }
    if (Math.abs(ball.x - r.x) < 34 && Math.abs(ball.y - ROLLOVER_Y) < 22 && ball.vy < 0) {
      r.cooldown = 1.5;
      if (!r.lit) {
        r.lit = true;
        G.stats.rollovers++;
        events.push({ value: ROLLOVER_VALUE, kind: 'rollover', x: r.x, y: ROLLOVER_Y, label: `+${ROLLOVER_VALUE.toLocaleString('en-US')}` });
        if (G.rollovers.every((q) => q.lit)) {
          events.push({ value: ROLLOVER_SET_BONUS, kind: 'rolloverSet', x: 800, y: 168, label: `ROLLOVER SET +${ROLLOVER_SET_BONUS.toLocaleString('en-US')}` });
          for (const q of G.rollovers) q.lit = false;
        }
      }
    }
  }
  return events;
}
