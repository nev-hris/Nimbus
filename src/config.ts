// =====================================================
//  NIMBUS
// =====================================================

// The game is always 400 "game pixels" wide. The height follows the
// phone's shape (see main.js), so a tall phone sees a bit more sky.
export const GAME_W = 400;

// ---------- Art ----------
// The art and sounds live in the public/ folder. Vite serves that folder
// from the site's base address, '/Nimbus/' (set in vite.config.ts), and
// fills in BASE_URL for us, so these paths work locally and online.
const BASE = import.meta.env.BASE_URL;

// The sky strips, from the ground upwards. They are drawn flipped
// vertically, so the TOP of 1.jpg is at the ground and the bottom of
// 16.jpg leads back into the top of 1.jpg (the sky loops forever).
export const SKY_FOLDER = `${BASE}sky/`;
export const SKY_IMAGES = Array.from(
  { length: 16 },
  (_, i) => `${SKY_FOLDER}${i + 1}.jpg`,
); // 1.jpg … 16.jpg

export const CHARACTER = {
  straight: `${BASE}character/straight.png`,
  halfLeft: `${BASE}character/lean-halfleft.png`, // in between straight and left
  left: `${BASE}character/lean-left.png`, // used while moving left
  halfRight: `${BASE}character/lean-halfright.png`, // in between straight and right
  right: `${BASE}character/lean-right.png`, // used while moving right
  height: 62, // on-screen height in game pixels
};

// When the character switches drawings (sideways speed in game pixels per second).
// Each pose has a "start" speed and a lower "end" speed, so the drawing
// doesn't flicker when you hover right around one number.
export const LEAN = {
  halfStart: 50, // faster than this = half lean
  halfEnd: 30, // slower than this = back to straight
  fullStart: 210, // faster than this = full lean
  fullEnd: 170, // slower than this = back to half lean
  // Shortest time each drawing stays on screen. Going from left to right
  // always passes through half-left, straight and half-right, and this
  // makes sure every in-between drawing is actually seen.
  hold: 0.05, // seconds
};

export const LOGO = `${BASE}logo.png`;

export const SOUNDS = {
  music: `${BASE}audio/theme.mp3`,
  landing: `${BASE}audio/landing.mp3`,
  musicVolume: 0.55,
  landingVolume: 0.7,
};

// How fast the sky scrolls compared to the platforms (1 = same speed).
// Higher = you travel through sunset/night/dawn sooner.
export const SKY_SPEED = 0.7;

// ---------- Platform styles ----------
// Floating platform pieces from the Platformer Pack Redux ground tiles.
// `splash` = colour of the little drops when you land.
export const TILE_FOLDER = `${BASE}tiles/`;
export const TILE_SIZE = 32; // width of one piece in game pixels

// Each style's pieces are in public/tiles/<name>/ and are called
// <name>Half.png, <name>Half_left.png, <name>Half_mid.png, <name>Half_right.png
export const THEMES = {
  grass: { splash: 0x8cc63f },
  sand: { splash: 0xf0e6c4 },
  dirt: { splash: 0xc99a66 },
  stone: { splash: 0xb5c1c2 },
  snow: { splash: 0xeafcff },
  planet: { splash: 0xb48ad0 },
};

// A platform style name: 'grass' | 'sand' | 'dirt' | ...
export type ThemeName = keyof typeof THEMES;

// One entry in ZONES below
export interface Zone {
  tiles: ThemeName; // platform style in front of this sky strip
  tileMixStart?: number; // optional: overrides TILE_MIX_START for this strip
}

// ---------- One entry per sky strip, in the same order ----------
// `tiles` = which platform style appears in front of that strip.
// Near the end of a strip platforms start mixing in the next style,
// so nothing switches all at once.
export const ZONES: Zone[] = [
  { tiles: "snow" }, // 1  pale haze → day blue
  { tiles: "grass" }, // 2  blue
  { tiles: "stone", tileMixStart: 0.85 }, // 3  deep blue → gold (stone lasts longer)
  { tiles: "stone", tileMixStart: 0.46 }, // 4  gold → orange (stone until it's properly orange, then dirt)
  { tiles: "dirt" }, // 5  red → night
  { tiles: "planet" }, // 6  stars
  { tiles: "planet" }, // 7  nebula
  { tiles: "planet" }, // 8  black
  { tiles: "planet" }, // 9  black → indigo
  { tiles: "snow" }, // 10 indigo
  { tiles: "snow" }, // 11 violet → rose
  { tiles: "snow" }, // 12 rose → red
  { tiles: "snow" }, // 13 red → pink
  { tiles: "sand" }, // 14 pink → white
  { tiles: "snow" }, // 15 white → light blue
  { tiles: "snow" }, // 16 light blue → white
];

// How far into a strip (0..1) the next platform style can start appearing
// (once it appears, it stays)
export const TILE_MIX_START = 0.6;

// ---------- Ink: colour of the character, orbs and score ----------
// `from` = where in the sky this colour starts: the strip number, then how
// far into it. So 3.41 means 41% of the way through strip 3.
// Move a switch by changing its number. Keep the list in order.
export const INKS = [
  { from: 1, ink: 0x2c4f8f }, // dark blue on the pale haze
  { from: 1.87, ink: 0xffffff }, // white on the blue
  { from: 3.07, ink: 0xc3ccd8 }, // pale grey while the blue turns to gold (slate would vanish here)
  { from: 3.33, ink: 0x5c6874 }, // cool grey on the gold and first orange (matches the stone)
  { from: 4.55, ink: 0x4a2c17 }, // dark brown on orange (matches the dirt)
  { from: 4.85, ink: 0x4c1a12 }, // redder brown once the orange turns red
  { from: 5.36, ink: 0xffffff }, // white as the red darkens, all through the night and dawn
  { from: 11.7, ink: 0x8a1b23 }, // warm red-burgundy on the first rose
  { from: 12.66, ink: 0x5c0f17 }, // the same warm red, darker, for the bright red sky
  { from: 13.7, ink: 0x7a1f3a }, // burgundy on light pink, until it turns white (starts with the sand)
  { from: 14.9, ink: 0x3a5f8f }, // soft blue on white
  { from: 15.9, ink: 0x2c4f8f }, // dark blue again, leading back into strip 1
];

// A soft light around the character in the black sky after the galaxy.
// `from` and `to` work like `from` in INKS.
export const GLOW = {
  from: 8.2,
  to: 9.25,
  color: 0xb98cff, // lilac, like the galaxy and the planet platforms
  size: 16, // how far the light reaches, in game pixels
  strength: 0.9, // 0 = off, 1 = brightest
  ease: 1.2, // how quickly it fades in and out. Lower = slower
};

// How quickly colours follow the sky. Lower = slower, softer changes.
export const COLOR_EASE = 2.5;

// ---------- Jumping ----------
export const GRAVITY = 1900; // pulls down, pixels per second²
export const JUMP_SPEED = 820; // speed of every bounce
export const BOOST_SPEED = 1550; // speed when you touch a light orb
export const MAX_FALL_SPEED = 1100;
// Near the top of a jump gravity gets weaker for a moment,
// which gives the soft, floaty Gris feeling.
export const FLOAT_RANGE = 170; // "near the top" = moving slower than this
export const FLOAT_GRAVITY = 0.5; // gravity multiplier while floating

// ---------- Steering ----------
export const MOVE_SPEED = 340; // top sideways speed
export const MOVE_SMOOTHING = 9; // higher = snappier, lower = more drifty
export const STEER_HINT_HOLD = 0.3; // seconds you steer one way before its hint fades away

// ---------- Platforms ----------
export const GAP_EASY = 70; // vertical space between platforms at the start
export const GAP_HARD = 140; // ...and once it's hardest (keep under ~170!)
export const WIDTH_EASY = 96; // rounded to whole pieces (TILE_SIZE)
export const WIDTH_HARD = 60;
export const HARDEST_AT = 2500; // metres where difficulty stops growing

export const MOVING_FROM = 150; // metres where sliding platforms start
export const MOVING_SPEED = 70;
export const FRAGILE_FROM = 300; // metres where break-once platforms start
export const ORB_FROM = 60; // metres where light orbs start
export const ORB_CHANCE = 0.05; // chance per platform

// 10 game pixels = 1 metre on the score
export const PIXELS_PER_METRE = 10;

// ---------- Online leaderboard ----------
// The database has the same name limit (see supabase/leaderboard.sql),
// so change both if you change it here.
export const LEADERBOARD = {
  nameMaxLength: 12, // characters
  topCount: 10, // how many scores the leaderboard shows
  timeoutMs: 8000, // give up on a slow connection after this long
};
