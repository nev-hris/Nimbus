import { Application, Assets, Container } from 'pixi.js';
import {
  GAME_W, SKY_IMAGES, CHARACTER, PIXELS_PER_METRE, TILE_FOLDER, THEMES,
} from './config.js';
import { clamp, toCss, loadBest, saveBest } from './utils.js';
import { loadResized } from './loader.js';
import { startAudio, playLanding, toggleMute, isMuted } from './sound.js';
import { Sky } from './sky.js';
import { Player } from './player.js';
import { Platforms } from './platforms.js';
import { Effects } from './effects.js';

// ---------- Screen size ----------
// Width is always GAME_W. Height follows the phone's shape
// (on a computer we pretend to be a phone).
const aspect = clamp(window.innerHeight / window.innerWidth, 1.6, 2.3);
const GAME_H = Math.round(GAME_W * aspect);

const stage = document.getElementById('stage');
const ui = {
  hud: document.getElementById('hud'),
  score: document.getElementById('score'),
  title: document.getElementById('title-screen'),
  over: document.getElementById('over-screen'),
  final: document.getElementById('final'),
  best: document.querySelectorAll('.best'),
  bestLines: document.querySelectorAll('.best-line'),
  loading: document.getElementById('loading'),
  mute: document.getElementById('mute'),
};

// How many real screen pixels one game pixel covers.
// We draw at exactly that size, so nothing gets stretched (= no blur).
function pixelRatio() {
  const s = Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H);
  return { s, ratio: Math.min(s * (window.devicePixelRatio || 1), 3) };
}

// Scale the game box to fit the window, keeping its shape.
function fit() {
  const { s, ratio } = pixelRatio();
  stage.style.width = `${GAME_W * s}px`;
  stage.style.height = `${GAME_H * s}px`;
  if (app.renderer) app.renderer.resize(GAME_W, GAME_H, ratio);
}

// ---------- Start PixiJS ----------
const app = new Application();
await app.init({
  width: GAME_W,
  height: GAME_H,
  background: '#ffffff',
  antialias: true,
  resolution: pixelRatio().ratio,
});
stage.prepend(app.canvas);
window.addEventListener('resize', fit);
fit();

// ---------- Load the art ----------
const skyTex = await Assets.load(SKY_IMAGES);

// Character: shrunk once from your big exports to the exact size it shows
// on this screen (+ a little room for stretching), so it stays crisp.
const charSize = Math.ceil(CHARACTER.height * pixelRatio().ratio * 1.15);
const [straight, left, right] = await Promise.all([
  loadResized(CHARACTER.straight, charSize),
  loadResized(CHARACTER.left, charSize),
  loadResized(CHARACTER.right, charSize),
]);

// Platform pieces for every style: { grass: { single, left, mid, right }, ... }
const tiles = {};
await Promise.all(Object.entries(THEMES).map(async ([name, t]) => {
  const path = `${TILE_FOLDER}${t.folder}/${t.prefix}`;
  const [single, l, mid, r] = await Promise.all([
    loadResized(`${path}Half.png`, 128),
    loadResized(`${path}Half_left.png`, 128),
    loadResized(`${path}Half_mid.png`, 128),
    loadResized(`${path}Half_right.png`, 128),
  ]);
  tiles[name] = { single, left: l, mid, right: r };
}));

// ---------- Build the scene ----------
const sky = new Sky(SKY_IMAGES.map((path) => skyTex[path]), GAME_H);
const world = new Container(); // everything that scrolls with the camera
const platforms = new Platforms(tiles, (worldY) => sky.tilesFor(worldY));
const effects = new Effects();
const player = new Player({ straight, left, right });

app.stage.addChild(sky.view, world);
world.addChild(platforms.view, effects.view, player.view);

// ---------- Game state ----------
const GROUND_Y = GAME_H - 40;
let state = 'title'; // 'title' | 'play' | 'over'
let cameraY = 0;     // world y shown at the top of the screen (goes negative as we climb)
let best = loadBest();
let metres = 0;
let ghostTimer = 0;

function reset() {
  cameraY = 0;
  metres = 0;
  sky.update(0);
  platforms.reset(GROUND_Y);
  effects.reset();
  player.reset(GAME_W / 2, GROUND_Y);
  player.bounce();
  player.updateColor(inkAt(GROUND_Y - 30), 0, true);
}

function showBest() {
  ui.best.forEach((el) => (el.textContent = best));
  ui.bestLines.forEach((el) => el.classList.toggle('hidden', best === 0));
}

function startGame() {
  startAudio();
  reset();
  state = 'play';
  ui.title.classList.add('hidden');
  ui.over.classList.add('hidden');
  ui.hud.classList.remove('hidden');
}

function gameOver() {
  state = 'over';
  if (metres > best) { best = metres; saveBest(best); }
  ui.final.textContent = metres;
  showBest();
  ui.hud.classList.add('hidden');
  // tiny delay so a panicked tap doesn't instantly restart
  setTimeout(() => ui.over.classList.remove('hidden'), 350);
}

// ---------- Mute button ----------
ui.mute.classList.toggle('off', isMuted());
ui.mute.addEventListener('pointerdown', (e) => {
  e.stopPropagation(); // don't start the game or steer
  ui.mute.classList.toggle('off', toggleMute());
});

// ---------- Input ----------
// Touch: hold the left or right half. Keyboard: arrows or A / D.
const keys = { left: false, right: false };
const touches = new Map(); // pointerId -> x position

function steerDirection() {
  let d = 0;
  if (keys.left) d -= 1;
  if (keys.right) d += 1;
  const middle = stage.getBoundingClientRect().left + stage.clientWidth / 2;
  for (const x of touches.values()) d += x < middle ? -1 : 1;
  return clamp(d, -1, 1);
}

window.addEventListener('pointerdown', (e) => {
  if (state === 'title') { startGame(); return; }
  if (state === 'over') {
    if (!ui.over.classList.contains('hidden')) startGame();
    return;
  }
  touches.set(e.pointerId, e.clientX);
});
window.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e.clientX);
});
const release = (e) => touches.delete(e.pointerId);
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
  if (e.key === 'm') ui.mute.classList.toggle('off', toggleMute());
  if ((e.key === ' ' || e.key === 'Enter') && state !== 'play') startGame();
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
});

// ---------- The loop: runs every frame ----------
// Ink colour of the sky behind a WORLD y position
const inkAt = (worldY) => sky.inkAt(worldY - cameraY);

function land(platform) {
  player.y = platform.y;
  player.bounce();
  platform.wobble = 4;
  effects.splash(player.x, platform.y, THEMES[platform.theme].splash);
  playLanding();
  if (platform.type === 'fragile') {
    platform.broken = true;
    effects.breakPlatform(platform);
  }
}

function update(dt) {
  if (state === 'play') {
    player.update(dt, steerDirection());

    const landed = platforms.checkLanding(player);
    if (landed) land(landed);

    const orb = platforms.checkOrb(player);
    if (orb) {
      player.boost();
      effects.burst(orb.x, orb.view.y, orb.color);
    }

    // after-images while boosting
    ghostTimer -= dt;
    if (player.boosting && ghostTimer <= 0) {
      ghostTimer = 0.045;
      effects.ghost(player.sprite, player.body, player.x + player.body.x, player.y);
    }

    // camera only follows upwards
    const targetY = player.y - GAME_H * 0.42;
    if (targetY < cameraY) cameraY += (targetY - cameraY) * Math.min(1, dt * 10);

    metres = Math.max(metres, Math.floor((GROUND_Y - player.y) / PIXELS_PER_METRE));
    ui.score.textContent = metres;

    if (player.y - cameraY > GAME_H + 80) gameOver();
  } else if (state === 'title') {
    // idle: bounce on the floor in the middle
    player.update(dt, 0);
    if (player.y >= GROUND_Y) { player.y = GROUND_Y; player.bounce(); }
  }

  // on the title screen only the floor is shown, so the title stays clean
  if (state !== 'title') platforms.fillUpTo(cameraY);
  platforms.update(dt, cameraY + GAME_H, inkAt);
  effects.update(dt);

  world.y = -cameraY;
  sky.update(-cameraY);

  // colours ease towards the sky instead of switching at once
  player.updateColor(inkAt(player.y - 30), dt);
  ui.hud.style.color = toCss(player.color);
}

reset();
showBest();
ui.loading.classList.add('hidden');

app.ticker.add((ticker) => {
  // cap the step so a hiccup (or a hidden tab) doesn't teleport the player
  update(Math.min(ticker.deltaMS / 1000, 1 / 30));
});
