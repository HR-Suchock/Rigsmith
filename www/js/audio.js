let ctx = null, on = true;
export const setSound = v => { on = v; };
const ac = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } if (ctx.state === 'suspended') ctx.resume(); return ctx; };
function tone(f, d, type = 'sine', vol = 0.06, when = 0, slide = 0) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.02);
}
export function play(name) {
  if (!on) return;
  switch (name) {
    case 'tap': tone(520, 0.05, 'triangle', 0.03); break;
    case 'click': tone(300, 0.08, 'square', 0.04); tone(620, 0.06, 'triangle', 0.03, 0.04); break;
    case 'buy': tone(880, 0.08, 'triangle', 0.05); tone(1320, 0.12, 'triangle', 0.05, 0.07); break;
    case 'cash': [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.12, 'triangle', 0.05, i * 0.07)); break;
    case 'level': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'sine', 0.06, i * 0.1)); break;
    case 'err': tone(180, 0.22, 'sawtooth', 0.05, 0, -60); break;
    case 'beep': tone(1000, 0.12, 'square', 0.03); break;
    case 'post': tone(1400, 0.07, 'square', 0.025); break;
    case 'power': tone(80, 0.7, 'sawtooth', 0.04, 0, 160); break;
    case 'crash': tone(120, 0.5, 'sawtooth', 0.07, 0, -80); tone(90, 0.5, 'square', 0.05, 0.1); break;
    case 'pop': tone(60, 0.35, 'sawtooth', 0.08, 0, -20); break;
  }
}
