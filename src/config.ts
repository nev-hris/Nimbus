// =====================================================
//  NIMBUS — all the numbers you might want to tweak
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
export const SKY_IMAGES = Array.from({ length: 16 }, (_, i) => `${SKY_FOLDER}${i + 1}.jpg`); // 1.jpg … 16.jpg

export const CHARACTER = {
  straight: `${BASE}character/straight.png`,
  left: `${BASE}character/lean-left.png`,   // used while moving left
  right: `${BASE}character/lean-right.png`, // used while moving right
  height: 62,                               // on-screen height in game pixels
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

// Each style's pieces are in public/assets/tiles/<name>/ and are called
// <name>Half.png, <name>Half_left.png, <name>Half_mid.png, <name>Half_right.png
export const THEMES = {
  grass:  { splash: 0x8cc63f },
  sand:   { splash: 0xf0e6c4 },
  dirt:   { splash: 0xc99a66 },
  stone:  { splash: 0xb5c1c2 },
  snow:   { splash: 0xeafcff },
  planet: { splash: 0xb48ad0 },
};

// A platform style name: 'grass' | 'sand' | 'dirt' | ...
export type ThemeName = keyof typeof THEMES;

// One entry in ZONES below
export interface Zone {
  tiles: ThemeName; // platform style in front of this sky strip
  ink: number;      // colour as 0xRRGGBB
}

// ---------- One entry per sky strip, in the same order ----------
// `tiles` = which platform style appears in front of that strip.
// `ink`   = colour of the character, orbs and score.
// Near the end of a strip platforms start mixing in the next style,
// and colours blend smoothly, so nothing switches all at once.
export const ZONES: Zone[] = [
  { tiles: 'snow',   ink: 0x2c4f8f }, // 1  pale haze → day blue (soft start)
  { tiles: 'grass',  ink: 0xffffff }, // 2  blue
  { tiles: 'sand',   ink: 0xffffff }, // 3  deep blue → gold
  { tiles: 'stone',  ink: 0xffffff }, // 4  orange
  { tiles: 'stone',  ink: 0xffffff }, // 5  red → night
  { tiles: 'planet', ink: 0xffffff }, // 6  stars
  { tiles: 'planet', ink: 0xffffff }, // 7  nebula
  { tiles: 'planet', ink: 0xffffff }, // 8  black
  { tiles: 'planet', ink: 0xffffff }, // 9  black → indigo
  { tiles: 'snow',   ink: 0xffffff }, // 10 indigo
  { tiles: 'snow',   ink: 0xffffff }, // 11 violet → rose
  { tiles: 'snow',   ink: 0xffffff }, // 12 rose → red
  { tiles: 'snow',   ink: 0xffffff }, // 13 red → pink
  { tiles: 'sand',   ink: 0x7a1f3a }, // 14 pink → white
  { tiles: 'snow',   ink: 0x3a5f8f }, // 15 white → light blue
  { tiles: 'snow',   ink: 0x2c4f8f }, // 16 light blue → white
];

// How far into a strip (0..1) platforms start mixing in the next style
export const TILE_MIX_START = 0.6;

// If the ink colour is too close to the sky, it's made lighter/darker
// until it reaches this contrast (1 = invisible, 21 = black on white).
export const INK_CONTRAST = 3;
// How quickly colours follow the sky. Lower = slower, softer changes.
export const COLOR_EASE = 2.5;

// ---------- Jumping ----------
export const GRAVITY = 1900;        // pulls down, pixels per second²
export const JUMP_SPEED = 820;      // speed of every bounce
export const BOOST_SPEED = 1550;    // speed when you touch a light orb
export const MAX_FALL_SPEED = 1100;
// Near the top of a jump gravity gets weaker for a moment,
// which gives the soft, floaty Gris feeling.
export const FLOAT_RANGE = 170;     // "near the top" = moving slower than this
export const FLOAT_GRAVITY = 0.5;   // gravity multiplier while floating

// ---------- Steering ----------
export const MOVE_SPEED = 340;      // top sideways speed
export const MOVE_SMOOTHING = 9;    // higher = snappier, lower = more drifty

// ---------- Platforms ----------
export const GAP_EASY = 70;         // vertical space between platforms at the start
export const GAP_HARD = 140;        // ...and once it's hardest (keep under ~170!)
export const WIDTH_EASY = 96;    // rounded to whole pieces (TILE_SIZE)
export const WIDTH_HARD = 60;
export const HARDEST_AT = 2500;     // metres where difficulty stops growing

export const MOVING_FROM = 150;     // metres where sliding platforms start
export const MOVING_SPEED = 70;
export const FRAGILE_FROM = 300;    // metres where break-once platforms start
export const ORB_FROM = 60;         // metres where light orbs start
export const ORB_CHANCE = 0.05;     // chance per platform

// 10 game pixels = 1 metre on the score
export const PIXELS_PER_METRE = 10;

// ---------- Online leaderboard ----------
// The database has the same name limit (see supabase/leaderboard.sql),
// so change both if you change it here.
export const LEADERBOARD = {
  nameMaxLength: 12,  // characters
  topCount: 10,       // how many scores the leaderboard shows
  timeoutMs: 8000,    // give up on a slow connection after this long
};
