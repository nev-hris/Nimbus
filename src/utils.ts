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
