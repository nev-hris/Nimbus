import { Container, Sprite, Texture } from 'pixi.js';
import {
  CHARACTER, GAME_W, GRAVITY, JUMP_SPEED, BOOST_SPEED, MAX_FALL_SPEED,
  FLOAT_RANGE, FLOAT_GRAVITY, MOVE_SPEED, MOVE_SMOOTHING, COLOR_EASE,
} from './config';
import { clamp, lerpColor } from './utils';

// The character's three drawings
export type Pose = 'straight' | 'left' | 'right';

// The little cloaked figure.
export class Player {
  textures: Record<Pose, Texture>;
  view = new Container();
  body = new Container(); // squash, stretch and lean happen here
  sprite: Sprite;
  pose: Pose = 'straight';
  color = 0xffffff;

  // Position and speed (set properly in reset)
  x = 0;
  y = 0;           // y = between the feet
  prevY = 0;       // y on the previous frame (for landing checks)
  vx = 0;
  vy = 0;          // negative = going up
  squash = 0;      // < 0 = squashed flat, > 0 = stretched tall
  squashVel = 0;
  spin = 0;        // twirl timer after an orb boost
  boosting = false;

  constructor(textures: Record<Pose, Texture>) {
    this.textures = textures;
    this.view.addChild(this.body);

    this.sprite = new Sprite(textures.straight);
    this.sprite.anchor.set(0.5, 1); // x,y = between the feet
    this.body.addChild(this.sprite);

    this.reset(GAME_W / 2, 0);
  }

  reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.prevY = y;
    this.vx = 0;
    this.vy = 0;
    this.squash = 0;
    this.squashVel = 0;
    this.spin = 0;
    this.boosting = false;
  }

  // Called when landing on a platform
  bounce(): void {
    this.vy = -JUMP_SPEED;
    this.squash = -0.32;  // squish...
    this.squashVel = 0;   // ...the spring below pops it back up
  }

  boost(): void {
    this.vy = -BOOST_SPEED;
    this.spin = 0.75;     // seconds of twirling
    this.boosting = true;
    this.squash = 0.25;
  }

  // direction: -1 = steer left, 0 = no steering, 1 = steer right
  update(dt: number, direction: number): void {
    // --- sideways: ease towards the wanted speed (feels drifty, not twitchy)
    const target = direction * MOVE_SPEED;
    this.vx += (target - this.vx) * Math.min(1, dt * MOVE_SMOOTHING);
    this.x += this.vx * dt;

    // walk off one side, appear on the other
    if (this.x < -20) this.x = GAME_W + 20;
    if (this.x > GAME_W + 20) this.x = -20;

    // --- up/down: gravity, softer near the top of the jump
    const floating = Math.abs(this.vy) < FLOAT_RANGE;
    this.vy += GRAVITY * (floating ? FLOAT_GRAVITY : 1) * dt;
    this.vy = Math.min(this.vy, MAX_FALL_SPEED);
    this.prevY = this.y;
    this.y += this.vy * dt;
    if (this.vy > 0) this.boosting = false;

    this.animate(dt);
  }

  animate(dt: number): void {
    // --- Which pose? Moving left = lean-left drawing, etc.
    // (a lean starts at a decent speed but only ends once you've really
    //  slowed down, so quick taps don't flicker between drawings)
    let wanted = this.pose;
    if (this.vx < -110) wanted = 'left';
    else if (this.vx > 110) wanted = 'right';
    else if (Math.abs(this.vx) < 45) wanted = 'straight';
    if (wanted !== this.pose) {
      this.pose = wanted;
      this.sprite.texture = this.textures[wanted];
    }

    // --- Squash & stretch: a little spring. Rising fast = stretched.
    const want = this.vy < 0 ? clamp(-this.vy / JUMP_SPEED, 0, 1) * 0.1 : -0.02;
    this.squashVel += (want - this.squash) * 420 * dt;
    this.squashVel *= Math.max(0, 1 - 14 * dt);
    this.squash += this.squashVel * dt;

    const base = CHARACTER.height / this.sprite.texture.height;
    let sx = base * (1 - this.squash * 0.7);
    const sy = base * (1 + this.squash);

    // Twirl after a boost: squeeze the width through a full turn
    if (this.spin > 0) {
      this.spin = Math.max(0, this.spin - dt);
      sx *= Math.cos((1 - this.spin / 0.75) * Math.PI * 2);
    }

    this.body.scale.set(sx, sy);
    this.body.rotation = clamp(this.vx / MOVE_SPEED, -1, 1) * 0.14;

    // a gentle sway at the top of the jump
    this.body.x = Math.sin(performance.now() / 260) * (Math.abs(this.vy) < FLOAT_RANGE ? 1.5 : 0);

    this.view.x = this.x;
    this.view.y = this.y;
  }

  // Ease the colour towards `target` instead of jumping straight to it
  updateColor(target: number, dt: number, instant = false): void {
    const k = instant ? 1 : 1 - Math.exp(-COLOR_EASE * dt);
    this.color = lerpColor(this.color, target, k);
    this.sprite.tint = this.color;
  }
}
