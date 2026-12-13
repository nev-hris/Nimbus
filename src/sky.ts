import { Container, Sprite, Texture } from 'pixi.js';
import { GAME_W, SKY_SPEED, ZONES, INK_CONTRAST, TILE_MIX_START, INK_MIX_START, type ThemeName } from './config';
import { clamp, lerpColor, ensureContrast } from './utils';

const ROWS = 64; // how many colour samples we keep per sky strip

// The sky: the gradient strips stacked on top of each other, looping forever.
export class Sky {
  view = new Container();
  gameH: number;
  scroll = 0;         // how far the sky has moved up, in game pixels
  stripH: number;     // height of one strip on screen
  loopH: number;      // height of all strips together
  strips: Sprite[];
  samples: number[][]; // for each strip: its average colour, row by row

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

    this.samples = textures.map(sampleColumn);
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

  // Ink colour (character, orbs, score) for the sky behind a point on screen
  inkAt(screenY: number): number {
    const { i, next, t } = this.locate(screenY);
    const behind = this.samples[i][Math.min(ROWS - 1, Math.floor(t * ROWS))];
    // hold this strip's colour, then fade into the next one near the end
    const fade = clamp((t - INK_MIX_START) / (1 - INK_MIX_START), 0, 1);
    const ink = lerpColor(ZONES[i].ink, ZONES[next].ink, fade);
    return ensureContrast(ink, behind, INK_CONTRAST);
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

// Average colour of each horizontal band of an image, from its top
// (= the bottom in game, because the strips are flipped) to its bottom.
function sampleColumn(texture: Texture): number[] {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = ROWS;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(texture.source.resource as CanvasImageSource, 0, 0, 8, ROWS); // shrinking = averaging
  const data = ctx.getImageData(0, 0, 8, ROWS).data;

  const colors: number[] = [];
  for (let y = 0; y < ROWS; y++) {
    let r = 0, g = 0, b = 0;
    for (let x = 0; x < 8; x++) {
      const k = (y * 8 + x) * 4;
      r += data[k]; g += data[k + 1]; b += data[k + 2];
    }
    colors.push((Math.round(r / 8) << 16) | (Math.round(g / 8) << 8) | Math.round(b / 8));
  }
  return colors;
}
