import { Texture } from 'pixi.js';

// Loads an image and shrinks it to `height` pixels tall before the game uses it.
// Your big exports stay the source (sharp on any phone), but the game only
// keeps a small copy in memory. Shrinking in halves keeps edges smooth.
export async function loadResized(url: string, height: number): Promise<Texture> {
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

// Draws `source` onto a new canvas of size w × h and returns that canvas
function drawTo(source: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!; // "!" = we know a 2D canvas always exists
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  return canvas;
}
