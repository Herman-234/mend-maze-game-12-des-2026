// audio.js — synthesised WebAudio blips; no audio assets, no network.

let ctx = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export const sfx = {
  step() { tone(180, 0.05, 'triangle', 0.03); },
  bump() { tone(90, 0.09, 'square', 0.05); },
  pickup() { tone(660, 0.1, 'sine', 0.08); tone(990, 0.14, 'sine', 0.08, 0.07); },
  key() { tone(523, 0.12, 'sine', 0.09); tone(784, 0.12, 'sine', 0.09, 0.09); tone(1046, 0.2, 'sine', 0.09, 0.18); },
  caught() { tone(220, 0.25, 'sawtooth', 0.08); tone(165, 0.35, 'sawtooth', 0.08, 0.12); },
  fog() { tone(140, 0.4, 'sine', 0.07); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, i * 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, i * 0.16)); },
};
