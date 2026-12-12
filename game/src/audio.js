// Tiny WebAudio synth: card flips, bubbles, lantern hum, heavy hits. No files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  card: () => tone(620, 0.09, 'triangle', 0.05, 240),
  hit: () => { tone(140, 0.16, 'sawtooth', 0.09, -70); tone(90, 0.2, 'sine', 0.1, -30); },
  block: () => tone(320, 0.12, 'square', 0.04, -80),
  heal: () => { tone(520, 0.18, 'sine', 0.06, 260); },
  bubble: () => tone(300 + Math.random() * 500, 0.12, 'sine', 0.035, 420),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.07), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.07), i * 170)),
  click: () => tone(880, 0.05, 'triangle', 0.04),
};
