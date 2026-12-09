import { SOUNDS } from './config';

// Music + sound effects.
// Phones only allow sound after the player taps, so call startAudio()
// from a tap. Everything goes through one "master" volume knob,
// which is what the mute button turns off.

// Older Safari only has the "webkit" version of AudioContext
const AudioCtx: typeof AudioContext =
  window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
const ctx = new AudioCtx();

const master = ctx.createGain();
master.connect(ctx.destination);

// Music: a normal <audio> element (it streams, so the game starts fast),
// plugged into the same volume knob.
const music = new Audio(SOUNDS.music);
music.loop = true;
music.preload = 'auto';
const musicGain = ctx.createGain();
musicGain.gain.value = SOUNDS.musicVolume;
ctx.createMediaElementSource(music).connect(musicGain).connect(master);

// Landing sound: loaded fully into memory so it plays instantly every bounce.
let landingBuffer: AudioBuffer | null = null;
fetch(SOUNDS.landing)
  .then((res) => res.arrayBuffer())
  .then((data) => ctx.decodeAudioData(data))
  .then((buffer) => (landingBuffer = buffer))
  .catch(() => console.warn('Could not load', SOUNDS.landing));

let started = false;
let muted = false;
try { muted = localStorage.getItem('nimbus-muted') === '1'; } catch { /* ignore */ }
master.gain.value = muted ? 0 : 1;

export function startAudio(): void {
  if (started) return;
  started = true;
  ctx.resume();
  music.play().catch(() => {});
}

export function playLanding(): void {
  if (!landingBuffer || muted) return;
  const src = ctx.createBufferSource();
  src.buffer = landingBuffer;
  src.playbackRate.value = 0.94 + Math.random() * 0.14; // tiny variety
  const gain = ctx.createGain();
  gain.gain.value = SOUNDS.landingVolume;
  src.connect(gain).connect(master);
  src.start();
}

export function isMuted(): boolean {
  return muted;
}

// Switches sound on/off and returns true if it's now muted
export function toggleMute(): boolean {
  muted = !muted;
  // fade instead of cutting off
  master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.08);
  try { localStorage.setItem('nimbus-muted', muted ? '1' : '0'); } catch { /* ignore */ }
  return muted;
}

// Pause the music when the player switches apps / tabs
document.addEventListener('visibilitychange', () => {
  if (!started) return;
  if (document.hidden) {
    music.pause();
    ctx.suspend();
  } else {
    ctx.resume();
    music.play().catch(() => {});
  }
});
