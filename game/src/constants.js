// CRUMB & CROWN — shared constants. Every priced number in the game lives
// here (or at the top of its own module) so the HUD, the proof panel and the
// judge's arithmetic all read the same values.
export const CANVAS_W = 1600;
export const CANVAS_H = 1000;
export const PLAY_LEFT = 70;
export const PLAY_RIGHT = 1530;
export const PLAY_TOP = 118;
export const PLAY_BOTTOM = 902;
export const HUD_TOP_H = 108;
export const HUD_BOTTOM_Y = 912;

export const GRAVITY = 1500;          // px / s^2, the ball's real weight
export const RESTITUTION = 0.42;      // wall bounce
export const BUMPER_RESTITUTION = 1.15;
export const SUBSTEPS = 4;
export const BALL_R = 14;
export const MAX_BALL_SPEED = 1500;

export const BALLS_PER_GAME = 3;
export const BALL_SAVE_MS = 5000;     // FRESH TRAY ball-save window
export const TILT_NUDGES = 4;         // nudges before a DROPPED TRAY tilt

// Oven heat: baking only pays inside this window.
export const OVEN_WINDOW_LOW = 60;
export const OVEN_WINDOW_HIGH = 85;
export const OVEN_HEAT_START = 50;
export const OVEN_HEAT_BUMPER = 6;    // heat gained per bumper hit
export const OVEN_HEAT_DECAY = 1.5;   // heat lost per second toward 40

// Dough proof / rise.
export const RISE_MS = 20000;         // full rise time once mixed
export const RISE_COLLAPSE_MS = 8000; // window after full rise before collapse
export const RISE_MAX_MULT = 3;       // a fully risen batch pays x3

// Order tickets.
export const ORDER_DECAY_PER_5S = 2000; // value lost every 5 s on the clock
export const ORDER_EXPIRE_PENALTY = 50000;
export const ORDER_TIME_MS = 60000;

// Taste chain (combo) ladder.
export const TASTE_CHAIN_MAX = 5;
export const CHAIN_HITS_PER_STEP = 5; // hits per multiplier step

// Multiball.
export const LOCKS_NEEDED = 3;
export const JACKPOT_BASE = 50000;
export const JACKPOT_MULT = 5;        // OVEN RUSH jackpot pays 5x

// Rush hour.
export const RUSH_HOUR_MS = 30000;
export const RUSH_HOUR_COOLDOWN_MS = 60000;
export const RUSH_HOUR_MULT = 2;

// Skill shot.
export const SKILL_SHOT_VALUE = 25000;
export const SKILL_SHOT_LOW = 0.62;   // plunger power window
export const SKILL_SHOT_HIGH = 0.78;

// Priced features.
export const BUMPER_VALUE = 2500;
export const RAMP_VALUE = 15000;
export const ORBIT_VALUE = 10000;
export const DROP_TARGET_VALUE = 5000;
export const DROP_BANK_BONUS = 50000;
export const ROLLOVER_VALUE = 2500;
export const ROLLOVER_SET_BONUS = 25000;
export const SLINGSHOT_VALUE = 1000;
export const SAFFRON_VALUE = 50000;   // one unit of saffron
export const SWAP_COMMONS = 2;        // 2 commons -> 1 saffron

export const RIVAL_NAME = 'MARLOWE';
export const RIVAL_SCORE = 2400000;
export const CAREER_RANK = 7;
export const CAREER_TOTAL = 24;
export const CAREER_TITLE = 'LINE COOK';
export const CAREER_NEXT = 'SOUS CHEF';
export const CAREER_FEASTS_TO_NEXT = 3;

// Ingredient lane values, printed on the table.
export const INGREDIENTS = [
  { key: 'FLOUR',  label: 'FLOUR',  value: 5000,  color: '#f3e5c8' },
  { key: 'BUTTER', label: 'BUTTER', value: 8000,  color: '#ffd94d' },
  { key: 'SUGAR',  label: 'SUGAR',  value: 6000,  color: '#ffffff' },
  { key: 'EGGS',   label: 'EGGS',   value: 7000,  color: '#ffb37a' },
  { key: 'YEAST',  label: 'YEAST',  value: 10000, color: '#c9a86a' },
  { key: 'SALT',   label: 'SALT',   value: 4000,  color: '#dfe8ff' },
];

export const DISHES = ['SOURDOUGH', 'CROISSANT', 'SAFFRON CAKE', 'BRIOCHE', 'MIDNIGHT LOAF'];

export const HIGH_SCORES_DEFAULT = [
  { name: 'BRIO',    score: 3050000 },
  { name: 'SABLE',   score: 2750000 },
  { name: 'MARLOWE', score: 2400000 },
  { name: 'PIPPA',   score: 420000 },
  { name: 'DOUGHBOY', score: 210000 },
];

export function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}
