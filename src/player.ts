import { Container, Sprite, Texture } from 'pixi.js';
import {
  CHARACTER, LEAN, GAME_W, GRAVITY, JUMP_SPEED, BOOST_SPEED, MAX_FALL_SPEED,
  FLOAT_RANGE, FLOAT_GRAVITY, MOVE_SPEED, MOVE_SMOOTHING, COLOR_EASE, GLOW,
} from './config';
import { clamp, lerp, lerpColor } from './utils';
import { makeGlow, glowBorder } from './loader';

// The character's five drawings
export type Pose = 'left' | 'halfLeft' | 'straight' | 'halfRight' | 'right';

// The drawings in order, from leaning fully left to fully right.
// lean = -2 is 'left', 0 is 'straight', 2 is 'right'.
const POSES: Pose[] = ['left', 'halfLeft', 'straight', 'halfRight', 'right'];

// The little cloaked figure.
export class Player {
  textures: Record<Pose, Texture>;
  glows = {} as Record<Pose, Texture>; // a blurred copy of each drawing
  view = new Container();
  body = new Container(); // squash, stretch and lean happen here
  glow: Sprite; // the light behind the character (see GLOW in config.ts)
  sprite: Sprite;
  pose: Pose = 'straight';
  lean = 0;        // -2 … 2, which drawing is showing (see POSES)
  poseTimer = 0;   // time left before the drawing may change again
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

    const { height } = textures.straight;
    const blur = GLOW.size * (height / CHARACTER.height); // game pixels -> drawing pixels
    const border = glowBorder(blur);
    for (const pose of POSES) this.glows[pose] = makeGlow(textures[pose], blur);
    this.glow = new Sprite(this.glows.straight);
    this.glow.anchor.set(0.5, (height + border) / (height + border * 2)); // between the feet too
    this.glow.tint = GLOW.color;
    this.glow.blendMode = 'add'; // adds light instead of painting over
    this.body.addChild(this.glow);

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
    this.glow.alpha = 0;
    this.setLean(0);
  }

  // Shows the drawing for `lean` (-2 … 2)
  setLean(lean: number): void {
    this.lean = lean;
    this.pose = POSES[lean + 2];
    this.sprite.texture = this.textures[this.pose];
    this.glow.texture = this.glows[this.pose];
  }

  // How far the character should lean for the current speed (-2 … 2).
  // Uses the start/end speeds from LEAN so the pose holds steady.
  wantedLean(): number {
    const speed = Math.abs(this.vx);
    const dir = Math.sign(this.vx);
    // only count the current lean if it's in the same direction we're moving
    const now = Math.sign(this.lean) === dir ? Math.abs(this.lean) : 0;

    let amount = 0;
    if (speed > LEAN.fullStart || (now === 2 && speed > LEAN.fullEnd)) amount = 2;
    else if (speed > LEAN.halfStart || (now >= 1 && speed > LEAN.halfEnd)) amount = 1;
    return amount * dir;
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
    // --- Which pose? The faster you move sideways, the more you lean.
    // The drawing moves ONE step at a time (left → half-left → straight → ...),
    // so turning around plays every in-between drawing like a little animation.
    this.poseTimer -= dt;
    const wanted = this.wantedLean();
    if (wanted !== this.lean && this.poseTimer <= 0) {
      this.setLean(this.lean + Math.sign(wanted - this.lean));
      this.poseTimer = LEAN.hold;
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

  // Fade the light in or out
  updateGlow(on: boolean, dt: number): void {
    const k = 1 - Math.exp(-GLOW.ease * dt);
    this.glow.alpha = lerp(this.glow.alpha, on ? GLOW.strength : 0, k);
    this.glow.visible = this.glow.alpha > 0.005; // skip drawing it when it's off
  }
}
