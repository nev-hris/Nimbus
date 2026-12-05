// Small helpers used around the game.

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const random = (min, max) => min + Math.random() * (max - min);

// Blend two colours like 0xff0000 and 0x0000ff. t = 0..1
export function lerpColor(a, b, t) {
  const r = lerp((a >> 16) & 255, (b >> 16) & 255, t);
  const g = lerp((a >> 8) & 255, (b >> 8) & 255, t);
  const bl = lerp(a & 255, b & 255, t);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

// How bright a colour looks, 0 (black) .. 1 (white)
export function luminance(c) {
  const ch = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((c >> 16) & 255) + 0.7152 * ch((c >> 8) & 255) + 0.0722 * ch(c & 255);
}

// Contrast between two colours: 1 = identical, 21 = black on white
export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// If `color` is too close to the background, push it towards white or
// black (whichever is further from the background) until it stands out.
export function ensureContrast(color, background, minContrast) {
  const towards = luminance(background) > 0.35 ? 0x000000 : 0xffffff;
  let c = color;
  for (let i = 0; i < 12 && contrast(c, background) < minContrast; i++) {
    c = lerpColor(c, towards, 0.15);
  }
  return c;
}

// 0xff8800 -> "#ff8800" (for CSS)
export const toCss = (c) => '#' + c.toString(16).padStart(6, '0');

// Best score, kept in the browser. Wrapped in try/catch because some
// browsers (private mode) block storage.
export function loadBest() {
  try { return Number(localStorage.getItem('nimbus-best')) || 0; } catch { return 0; }
}
export function saveBest(value) {
  try { localStorage.setItem('nimbus-best', String(value)); } catch { /* ignore */ }
}
