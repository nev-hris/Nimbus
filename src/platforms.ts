import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import {
  GAME_W, TILE_SIZE, GAP_EASY, GAP_HARD, WIDTH_EASY, WIDTH_HARD,
  HARDEST_AT, MOVING_FROM, MOVING_SPEED, FRAGILE_FROM, ORB_FROM, ORB_CHANCE,
  PIXELS_PER_METRE, COLOR_EASE, type ThemeName,
} from './config';
import type { Player } from './player';
import { clamp, lerp, lerpColor, random } from './utils';

// The four pieces a platform is built from
export interface TileSet {
  single: Texture; // a 1-piece platform
  left: Texture;
  mid: Texture;
  right: Texture;
}

export type PlatformType = 'normal' | 'moving' | 'fragile';

// One platform in the world
export interface Platform {
  x: number;          // centre
  y: number;          // top surface (where the feet land)
  type: PlatformType;
  theme: ThemeName;
  width: number;
  dir: number;        // -1 = sliding left, 1 = sliding right (moving platforms)
  broken: boolean;    // fragile platform that was already used
  wobble: number;     // little dip after a landing
  view: Container;
}

// One light orb
export interface Orb {
  x: number;
  y: number;
  view: Graphics;
  phase: number;        // so orbs don't all bob in sync
  color: number | null; // null until its first colour is set
  taken?: boolean;
}

// Builds one platform out of tile pieces: [left][mid][mid]...[right]
// (or the single rounded piece for a 1-piece platform).
function buildPlatform(tiles: TileSet, pieces: number): Container {
  const view = new Container();
  const width = pieces * TILE_SIZE;
  for (let k = 0; k < pieces; k++) {
    let texture = tiles.mid;
    if (pieces === 1) texture = tiles.single;
    else if (k === 0) texture = tiles.left;
    else if (k === pieces - 1) texture = tiles.right;

    const s = new Sprite(texture);
    s.scale.set(TILE_SIZE / texture.width);
    s.x = -width / 2 + k * TILE_SIZE - 0.3; // tiny overlap hides seams
    s.width += 0.6;
    view.addChild(s);
  }
  return view;
}

function drawOrb(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 17).fill({ color: 0xffffff, alpha: 0.18 });
  g.circle(0, 0, 11).fill({ color: 0xffffff, alpha: 0.3 });
  g.circle(0, 0, 7).fill(0xffffff);
  return g;
}

// Makes, moves and removes all platforms and orbs.
export class Platforms {
  view = new Container();
  list: Platform[] = [];
  orbs: Orb[] = [];
  groundY = 0;  // world y of the floor
  nextY = 0;    // world y where the next platform will go

  tiles: Record<ThemeName, TileSet>;
  tilesFor: (worldY: number) => ThemeName;

  // tiles = { grass: {single,left,mid,right}, sand: {...}, ... }
  // tilesFor(worldY) = which style a new platform at that height should use
  constructor(tiles: Record<ThemeName, TileSet>, tilesFor: (worldY: number) => ThemeName) {
    this.tiles = tiles;
    this.tilesFor = tilesFor;
  }

  reset(groundY: number): void {
    this.view.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.list = [];
    this.orbs = [];

    // a wide floor to start from
    const pieces = Math.floor((GAME_W - 30) / TILE_SIZE);
    this.add({ x: GAME_W / 2, y: groundY, pieces, type: 'normal', theme: this.tilesFor(groundY) });
    this.groundY = groundY;
    this.nextY = groundY - GAP_EASY;
  }

  add({ x, y, pieces, type, theme }: { x: number; y: number; pieces: number; type: PlatformType; theme: ThemeName }): Platform {
    const p: Platform = {
      x, y, type, theme,
      width: pieces * TILE_SIZE,
      dir: Math.random() < 0.5 ? -1 : 1,
      broken: false,
      wobble: 0,
      view: buildPlatform(this.tiles[theme], pieces),
    };
    p.view.x = x;
    p.view.y = y;
    // break-once platforms are see-through: "this one won't hold twice"
    if (type === 'fragile') p.view.alpha = 0.5;
    this.view.addChild(p.view);
    this.list.push(p);
    return p;
  }

  // Keep making platforms until they fill the space above the camera.
  fillUpTo(topY: number): void {
    while (this.nextY > topY - 200) {
      const metres = (this.groundY - this.nextY) / PIXELS_PER_METRE;
      const d = clamp(metres / HARDEST_AT, 0, 1); // difficulty 0..1

      const pieces = Math.max(2, Math.round(lerp(WIDTH_EASY, WIDTH_HARD, d) / TILE_SIZE));
      const half = (pieces * TILE_SIZE) / 2;
      const x = random(half + 8, GAME_W - half - 8);
      const movingChance = metres > MOVING_FROM ? lerp(0.12, 0.35, d) : 0;
      const type = Math.random() < movingChance ? 'moving' : 'normal';
      const theme = this.tilesFor(this.nextY);

      const p = this.add({ x, y: this.nextY, pieces, type, theme });

      if (metres > ORB_FROM && type === 'normal' && Math.random() < ORB_CHANCE) {
        this.addOrb(p.x, p.y - 34);
      }

      // Extra break-once platforms in between (never the only way up)
      if (metres > FRAGILE_FROM && Math.random() < lerp(0.15, 0.35, d)) {
        const fx = random(40, GAME_W - 40);
        if (Math.abs(fx - x) > 90) {
          this.add({ x: fx, y: this.nextY - random(25, 50), pieces: 3, type: 'fragile', theme });
        }
      }

      const gap = lerp(GAP_EASY, GAP_HARD, d);
      this.nextY -= random(gap * 0.75, gap);
    }
  }

  addOrb(x: number, y: number): void {
    const view = drawOrb();
    view.x = x;
    view.y = y;
    this.view.addChild(view);
    this.orbs.push({ x, y, view, phase: Math.random() * 6, color: null });
  }

  // inkAt(worldY) = the character/orb colour for the sky at that height
  update(dt: number, bottomY: number, inkAt: (worldY: number) => number): void {
    const t = performance.now() / 1000;

    for (const p of this.list) {
      if (p.type === 'moving') {
        p.x += p.dir * MOVING_SPEED * dt;
        const half = p.width / 2 + 6;
        if (p.x < half) { p.x = half; p.dir = 1; }
        if (p.x > GAME_W - half) { p.x = GAME_W - half; p.dir = -1; }
        p.view.x = p.x;
      }
      // a little dip when landed on, springing back
      p.wobble *= Math.max(0, 1 - 10 * dt);
      p.view.y = p.y + p.wobble;
    }

    const k = 1 - Math.exp(-COLOR_EASE * dt);
    for (const o of this.orbs) {
      o.view.y = o.y + Math.sin(t * 2.2 + o.phase) * 5; // gentle bobbing
      o.view.scale.set(1 + Math.sin(t * 3 + o.phase) * 0.06);
      const target = inkAt(o.y);
      o.color = o.color === null ? target : lerpColor(o.color, target, k);
      o.view.tint = o.color;
    }

    // remove what fell off the bottom of the screen
    this.list = this.list.filter((p) => {
      if (p.y > bottomY + 60 || p.broken) { p.view.destroy({ children: true }); return false; }
      return true;
    });
    this.orbs = this.orbs.filter((o) => {
      if (o.y > bottomY + 60 || o.taken) { o.view.destroy(); return false; }
      return true;
    });
  }

  // Did the player land on something this frame? Returns that platform.
  checkLanding(player: Player): Platform | null {
    if (player.vy <= 0) return null; // only while falling
    for (const p of this.list) {
      const wasAbove = player.prevY <= p.y + 2;
      const isBelow = player.y >= p.y;
      const insideX = Math.abs(player.x - p.x) < p.width / 2 + 12;
      if (wasAbove && isBelow && insideX) return p;
    }
    return null;
  }

  checkOrb(player: Player): Orb | null {
    for (const o of this.orbs) {
      const dx = player.x - o.x;
      const dy = (player.y - 30) - o.view.y; // middle of the body
      if (dx * dx + dy * dy < 34 * 34) { o.taken = true; return o; }
    }
    return null;
  }
}
