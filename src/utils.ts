// Small helpers used around the game.
// Colours are numbers like 0xff8800 (red, green, blue in one number).

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const random = (min: number, max: number) => min + Math.random() * (max - min);

// Blend two colours like 0xff0000 and 0x0000ff. t = 0..1
export function lerpColor(a: number, b: number, t: number): number {
  const r = lerp((a >> 16) & 255, (b >> 16) & 255, t);
  const g = lerp((a >> 8) & 255, (b >> 8) & 255, t);
  const bl = lerp(a & 255, b & 255, t);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

// How bright a colour looks, 0 (black) .. 1 (white)
export function luminance(c: number): number {
  const ch = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((c >> 16) & 255) + 0.7152 * ch((c >> 8) & 255) + 0.0722 * ch(c & 255);
}

// Contrast between two colours: 1 = identical, 21 = black on white
export function contrast(a: number, b: number): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// If `color` is too close to the background, push it towards white or
// black (whichever is further from the background) until it stands out.
export function ensureContrast(color: number, background: number, minContrast: number): number {
  const towards = luminance(background) > 0.35 ? 0x000000 : 0xffffff;
  let c = color;
  for (let i = 0; i < 12 && contrast(c, background) < minContrast; i++) {
    c = lerpColor(c, towards, 0.15);
  }
  return c;
}

// 0xff8800 -> "#ff8800" (for CSS)
export const toCss = (c: number) => '#' + c.toString(16).padStart(6, '0');

// Best score, kept in the browser. Wrapped in try/catch because some
// browsers (private mode) block storage.
export function loadBest(): number {
  try { return Number(localStorage.getItem('nimbus-best')) || 0; } catch { return 0; }
}
export function saveBest(value: number): void {
  try { localStorage.setItem('nimbus-best', String(value)); } catch { /* ignore */ }
}

// Whether the player has already steered both ways, so we can skip the hint.
export function loadSteerLearned(): boolean {
  try { return localStorage.getItem('nimbus-steer-learned') === '1'; } catch { return false; }
}
export function saveSteerLearned(): void {
  try { localStorage.setItem('nimbus-steer-learned', '1'); } catch { /* ignore */ }
}

// The name typed for the leaderboard last time, so players don't retype it.
export function loadName(): string {
  try { return localStorage.getItem('nimbus-name') ?? ''; } catch { return ''; }
}
export function saveName(name: string): void {
  try { localStorage.setItem('nimbus-name', name); } catch { /* ignore */ }
}
