// CRUMB & CROWN — playfield layout: walls, slingshots, inlane/outlane
// guides, the drain, and every trigger zone (ramps, orbits, lanes, targets).
// All coordinates are canvas pixels (1600x1000). The right edge is the
// plunger lane; the drain is the gap between the two main flippers.
import { PLAY_LEFT, PLAY_RIGHT, PLAY_TOP, PLAY_BOTTOM } from './constants.js';

export const DRAIN_X1 = 742;
export const DRAIN_X2 = 858;
export const DRAIN_Y = 905;

export function buildWalls() {
  const L = PLAY_LEFT, R = PLAY_RIGHT, T = PLAY_TOP, B = PLAY_BOTTOM;
  const walls = [
    // Outer frame.
    { x1: L, y1: T + 90, x2: L, y2: B },                 // left wall
    { x1: R - 90, y1: T + 150, x2: R - 90, y2: B },     // plunger divider (gap at top: the lane exit)
    { x1: L, y1: T + 90, x2: L + 130, y2: T },          // top-left curve
    { x1: L + 130, y1: T, x2: R - 220, y2: T },         // top wall
    { x1: R - 220, y1: T, x2: R - 90, y2: T + 90 },     // top-right curve
    { x1: R - 90, y1: B, x2: R, y2: B },                // bottom-right
    { x1: R, y1: T, x2: R, y2: B },                     // right outer wall
    // Lower approach walls: slope down to the flipper pivots, so a ball in
    // the inlane rolls onto a flipper and an outlane ball falls to the drain.
    { x1: 300, y1: 780, x2: 660, y2: 838 },             // left approach
    { x1: 1300, y1: 780, x2: 940, y2: 838 },            // right approach
    // Slingshot housings (closed triangles above the flippers).
    { x1: 470, y1: 700, x2: 560, y2: 770 },
    { x1: 560, y1: 770, x2: 600, y2: 690 },
    { x1: 600, y1: 690, x2: 470, y2: 700 },
    { x1: 1130, y1: 700, x2: 1040, y2: 770 },
    { x1: 1040, y1: 770, x2: 1000, y2: 690 },
    { x1: 1000, y1: 690, x2: 1130, y2: 700 },
    // Outlane / inlane guides.
    { x1: 170, y1: 640, x2: 300, y2: 760 },             // left outlane guide
    { x1: 300, y1: 760, x2: 330, y2: 700 },
    { x1: 1430, y1: 640, x2: 1300, y2: 760 },           // right outlane guide
    { x1: 1300, y1: 760, x2: 1270, y2: 700 },
  ];
  return walls;
}

export function buildSlingshots() {
  // Kicker faces: ball contact here gets a sideways kick + 1,000.
  return [
    { x1: 470, y1: 700, x2: 560, y2: 770, kickX: 260, kickY: -180, side: 'left', flash: 0 },
    { x1: 1130, y1: 700, x2: 1040, y2: 770, kickX: -260, kickY: -180, side: 'right', flash: 0 },
  ];
}

// Ingredient lanes: six vertical gates across the mid-table.
export const INGREDIENT_LANES = [
  { key: 'FLOUR',  x: 420 },
  { key: 'BUTTER', x: 560 },
  { key: 'SUGAR',  x: 700 },
  { key: 'EGGS',   x: 840 },
  { key: 'YEAST',  x: 980 },
  { key: 'SALT',   x: 1120 },
];
export const INGREDIENT_LANE_Y = 560;
export const INGREDIENT_LANE_HALF_W = 34;

// Drop-target bank: seven targets spelling the crumb line.
export const DROP_TARGETS = [
  { letter: 'C', x: 400 }, { letter: 'R', x: 456 }, { letter: 'U', x: 512 },
  { letter: 'M', x: 568 }, { letter: 'B', x: 624 }, { letter: '★', x: 680 },
  { letter: '★', x: 736 },
];
export const DROP_TARGET_Y = 372;

// Top rollover lanes.
export const ROLLOVERS = [
  { letter: 'C', x: 650 }, { letter: 'R', x: 800 }, { letter: 'U', x: 950 },
];
export const ROLLOVER_Y = 168;

// Ramp trigger zones (ball entering with upward speed scores).
export const RAMPS = [
  { key: 'OVEN', label: 'OVEN RAMP', x: 180, y: 190, w: 300, h: 120, dir: -1 },
  { key: 'CRUST', label: 'CRUST-FLOW RAMP', x: 1080, y: 190, w: 300, h: 120, dir: -1 },
];

// Orbit trigger zones at the top corners.
export const ORBITS = [
  { key: 'LEFT', x: 120, y: 150, w: 170, h: 90 },
  { key: 'RIGHT', x: 1240, y: 150, w: 170, h: 90 },
];

export const LOCK_ROLLOVER = { x: 1330, y: 360, r: 26, label: 'LOCK' };
export const SPECIAL_LANE = { x: 200, y: 300, r: 26, label: 'DAILY SPECIAL' };
export const SWAP_TARGET = { x: 1390, y: 540, r: 26, label: 'SWAP' };

export function inRect(ball, z) {
  return ball.x > z.x && ball.x < z.x + z.w && ball.y > z.y && ball.y < z.y + z.h;
}
