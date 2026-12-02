// audio.js — tiny synthesised sound effects for Sunny Acres.
// No audio files: every sound is a short WebAudio oscillator blip, so the
// game never loads anything over the network. Audio starts only after the
// player's first gesture, as browsers require.

let audioCtx = null;
let audioMuted = false;

function ensureAudio() {
  if (audioMuted) return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) {
    return null;
  }
}

function beep(freq, durationMs, type, volume, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + durationMs / 1000);
    gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
  } catch (e) { /* sound is decoration; never break the game */ }
}

function soundPlant()   { beep(520, 90, 'triangle', 0.12, 760); }
function soundWater()   { beep(900, 220, 'sine', 0.08, 320); beep(1200, 160, 'sine', 0.05, 500); }
function soundHarvest() { beep(660, 100, 'triangle', 0.14); setTimeout(() => beep(880, 140, 'triangle', 0.14), 90); }
function soundBuy()     { beep(440, 80, 'square', 0.06, 660); }
function soundError()   { beep(180, 140, 'square', 0.07, 120); }
function soundDay()     { beep(523, 120, 'sine', 0.10); setTimeout(() => beep(784, 180, 'sine', 0.10), 120); }
function soundSeason()  { beep(523, 140, 'triangle', 0.12); setTimeout(() => beep(659, 140, 'triangle', 0.12), 130); setTimeout(() => beep(784, 260, 'triangle', 0.12), 260); }
