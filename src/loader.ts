import { Texture } from "pixi.js";

// Loads an image and shrinks it to `height` pixels tall before the game uses it.

export async function loadResized(
  url: string,
  height: number,
): Promise<Texture> {
  const img = new Image();
  img.src = url;
  await img.decode();

  // a picture we can draw from: the image at first, then each smaller copy
  let source: CanvasImageSource = img;
  let w = img.width;
  let h = img.height;

  while (h / 2 >= height) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    source = drawTo(source, w, h);
  }

  const finalW = Math.round((w * height) / h);
  return Texture.from(drawTo(source, finalW, height));
}

// Makes a blurred white copy of a drawing: the light around the character.
// It's blurred once here, so it costs nothing extra while playing.
// `blur` is in the picture's own pixels, and so is the empty border around it.
export function makeGlow(texture: Texture, blur: number): Texture {
  const source = texture.source.resource as HTMLCanvasElement;
  const border = glowBorder(blur);
  const canvas = document.createElement("canvas");
  canvas.width = source.width + border * 2;
  canvas.height = source.height + border * 2;
  const ctx = canvas.getContext("2d")!;

  // Draw the picture outside the canvas, so only its blurred shadow shows
  const away = canvas.width * 2;
  ctx.shadowColor = "#ffffff";
  ctx.shadowOffsetX = away;
  for (const size of [blur, blur * 0.4]) {
    ctx.shadowBlur = size; // a wide soft light, then a brighter one close by
    ctx.drawImage(source, border - away, border);
  }
  return Texture.from(canvas);
}

// Room around the drawing, so the light isn't cut off at the edges
export const glowBorder = (blur: number) => Math.ceil(blur * 1.2);

// Draws `source` onto a new canvas of size w × h and returns that canvas
function drawTo(
  source: CanvasImageSource,
  w: number,
  h: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!; // "!" = we know a 2D canvas always exists
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, w, h);
  return canvas;
}
