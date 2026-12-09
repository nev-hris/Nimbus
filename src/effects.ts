import { Container, Graphics, Sprite } from 'pixi.js';
import type { Platform } from './platforms';
import { random } from './utils';

// Settings for something spawned by Effects (all optional)
interface SpawnOptions {
  vx?: number;       // sideways speed
  vy?: number;       // up/down speed
  gravity?: number;  // how fast it starts falling
  spin?: number;     // turning speed
  life?: number;     // seconds before it disappears
  shrink?: boolean;  // gets smaller as it fades
}

// One moving, fading thing on screen
interface Item {
  obj: Container;
  vx: number;
  vy: number;
  gravity: number;
  spin: number;
  life: number;
  maxLife: number;
  shrink: boolean;
  startAlpha: number;
}

// Little splashes, falling pieces and the after-image trail.
export class Effects {
  view = new Container();
  items: Item[] = [];

  reset(): void {
    this.view.removeChildren().forEach((c) => c.destroy());
    this.items = [];
  }

  // add any display object that moves, spins and fades on its own
  spawn(obj: Container, { vx = 0, vy = 0, gravity = 0, spin = 0, life = 0.6, shrink = false }: SpawnOptions): void {
    this.view.addChild(obj);
    this.items.push({ obj, vx, vy, gravity, spin, life, maxLife: life, shrink, startAlpha: obj.alpha });
  }

  // soft paint drops where the feet touch the platform
  splash(x: number, y: number, color: number, count = 7): void {
    for (let i = 0; i < count; i++) {
      const g = new Graphics().circle(0, 0, random(1.5, 3.5)).fill(color);
      g.x = x + random(-14, 14);
      g.y = y;
      this.spawn(g, { vx: random(-90, 90), vy: random(-220, -60), gravity: 700, life: random(0.35, 0.6), shrink: true });
    }
  }

  // a ring of light when an orb is caught
  burst(x: number, y: number, color: number): void {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const g = new Graphics().circle(0, 0, random(2, 4)).fill(color);
      g.x = x;
      g.y = y;
      this.spawn(g, { vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 0.5, shrink: true });
    }
  }

  // the pieces of a fragile platform tumbling down
  breakPlatform(p: Platform): void {
    for (const piece of p.view.children as Sprite[]) {
      const s = new Sprite(piece.texture);
      s.anchor.set(0.5);
      s.scale.copyFrom(piece.scale);
      s.alpha = p.view.alpha;
      s.x = p.x + piece.x + piece.width / 2;
      s.y = p.y + piece.height / 2;
      const side = Math.sign(piece.x + piece.width / 2) || random(-1, 1);
      this.spawn(s, { vx: side * random(30, 80), vy: random(0, 60), gravity: 900, spin: side * random(2, 4), life: 0.8 });
    }
  }

  // a faded copy of the character left behind (like Gris's dress echo)
  // `body` is the player's body container (it holds the scale and lean)
  ghost(sprite: Sprite, body: Container, x: number, y: number): void {
    const s = new Sprite(sprite.texture);
    s.anchor.copyFrom(sprite.anchor);
    s.scale.copyFrom(body.scale);
    s.rotation = body.rotation;
    s.tint = sprite.tint;
    s.alpha = 0.35;
    s.x = x;
    s.y = y;
    this.spawn(s, { life: 0.35 });
  }

  update(dt: number): void {
    this.items = this.items.filter((it) => {
      it.life -= dt;
      if (it.life <= 0) { it.obj.destroy(); return false; }
      it.vy += it.gravity * dt;
      it.obj.x += it.vx * dt;
      it.obj.y += it.vy * dt;
      it.obj.rotation += it.spin * dt;
      const k = it.life / it.maxLife; // 1 → 0
      it.obj.alpha = it.startAlpha * k;
      if (it.shrink) it.obj.scale.set(k);
      return true;
    });
  }
}
