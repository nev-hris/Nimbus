import { Container, Sprite, Texture } from 'pixi.js';
import { GAME_W, SKY_SPEED, ZONES, INKS, GLOW, TILE_MIX_START, type ThemeName } from './config';

// The sky: the gradient strips stacked on top of each other, looping forever.
export class Sky {
  view = new Container();
  gameH: number;
  scroll = 0;         // how far the sky has moved up, in game pixels
  stripH: number;     // height of one strip on screen
  loopH: number;      // height of all strips together
  strips: Sprite[];

  constructor(textures: Texture[], gameH: number) {
    this.gameH = gameH;

    const scale = GAME_W / textures[0].width;
    this.stripH = Math.round(textures[0].height * scale);
    this.loopH = this.stripH * textures.length;

    this.strips = textures.map((texture) => {
      const s = new Sprite(texture);
      s.width = GAME_W;
      s.height = this.stripH + 2; // 2px taller so neighbours overlap (no seams)
      s.scale.y *= -1;            // negative y = flipped upside down
      this.view.addChild(s);
      return s;
    });
  }

  // cameraHeight = how far the camera has climbed (positive = up)
  update(cameraHeight: number): void {
    this.scroll = cameraHeight * SKY_SPEED;

    this.strips.forEach((strip, i) => {
      // distance from the bottom of the screen up to the bottom of this strip
      let d = i * this.stripH - this.scroll;
      d = ((d % this.loopH) + this.loopH) % this.loopH; // wrap around
      if (d > this.loopH - this.stripH) d -= this.loopH;

      // a flipped sprite grows upwards from its y, so y = its bottom edge
      strip.y = Math.round(this.gameH - d) + 1;
      strip.visible = d < this.gameH && d > -this.stripH;
    });
  }

  // Where a screen point is in the sky: which strip (i), how far into it (t)
  locate(screenY: number, scroll = this.scroll) {
    const pos = (this.gameH - screenY + scroll) / this.stripH;
    const n = ZONES.length;
    const i = ((Math.floor(pos) % n) + n) % n;
    return { i, next: (i + 1) % n, t: pos - Math.floor(pos) };
  }

  // Ink colour (character, orbs, score) at a point on screen.
  // It switches right at each `from` in INKS; the character and orbs then
  // fade to the new colour on their own (see COLOR_EASE).
  inkAt(screenY: number): number {
    const place = this.placeAt(screenY);
    return INKS.filter((entry) => entry.from <= place).at(-1)!.ink;
  }

  // Should the character glow at this point on screen? (see GLOW)
  glowsAt(screenY: number): boolean {
    const place = this.placeAt(screenY);
    return place >= GLOW.from && place < GLOW.to;
  }

  // Strip number and how far into it, as one number: 3.41 = 41% into strip 3
  private placeAt(screenY: number): number {
    const { i, t } = this.locate(screenY);
    return i + 1 + t;
  }

  // Platform style for a new platform at world height `worldY`.
  // We guess where the sky will be when that platform reaches the middle
  // of the screen, so the style matches the sky you'll see it against.
  // Towards the end of a strip the next style gets more and more likely,
  // and once it has appeared it stays (no flicking back and forth).
  private switchedStrip = -1;   // strip that has already changed to the next style
  private lastY = Infinity;     // height of the last platform asked about

  tilesFor(worldY: number): ThemeName {
    // platforms are made from the ground up, so a lower one means a new run
    if (worldY > this.lastY) this.switchedStrip = -1;
    this.lastY = worldY;

    const cameraY = worldY - this.gameH / 2;         // camera then
    const scroll = -cameraY * SKY_SPEED;             // sky then
    const { i, next, t } = this.locate(worldY - cameraY, scroll);
    if (this.switchedStrip === i) return ZONES[next].tiles;

    const start = ZONES[i].tileMixStart ?? TILE_MIX_START;
    const mix = (t - start) / (1 - start);
    if (Math.random() < mix) {
      this.switchedStrip = i;
      return ZONES[next].tiles;
    }
    return ZONES[i].tiles;
  }
}
