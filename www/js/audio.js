// Procedural audio: a small WebAudio synth for sound effects plus four generated music tracks.
// No audio files are shipped, so everything is original and tiny.
let ctx = null, master, musicG, sfxG, comp, noiseBuf, unlocked = false, timer = null, nextT = 0, step = 0, curTrack = null;
const S = { sound: true, music: true, master: 1, musicVol: 0.5, sfxVol: 0.8, track: 'lofi' };
const mid = n => 440 * Math.pow(2, (n - 69) / 12);

export const TRACKS = {
  lofi: { name: 'Workshop Lo-fi', bpm: 76, swing: 0.035, wave: 'triangle', arpWave: 'sine', cut: 1500,
    chords: [[57, [0, 3, 7, 10]], [53, [0, 4, 7, 11]], [60, [0, 4, 7, 11]], [55, [0, 4, 7, 10]]],
    bass: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], arp: [-1, 2, -1, 1, -1, 3, -1, 2, -1, 1, -1, 2, -1, 3, 1, -1],
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 2, pad: true, vol: 1 },
  synth: { name: 'Neon Circuit', bpm: 112, swing: 0, wave: 'sawtooth', arpWave: 'square', cut: 1800,
    chords: [[50, [0, 3, 7]], [46, [0, 4, 7]], [53, [0, 4, 7]], [48, [0, 4, 7]]],
    bass: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0], arp: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 1, 2, 1],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: 1, pad: true, vol: 0.9 },
  chip: { name: 'Turbo Rig', bpm: 132, swing: 0, wave: 'triangle', arpWave: 'square', cut: 4000,
    chords: [[52, [0, 3, 7]], [48, [0, 4, 7]], [55, [0, 4, 7]], [50, [0, 4, 7]]],
    bass: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], arp: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 1, 2, 0, 2],
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], hat: 1, pad: false, vol: 0.8 },
  ambient: { name: 'Quiet Bench', bpm: 60, swing: 0, wave: 'sine', arpWave: 'sine', cut: 1200,
    chords: [[48, [0, 4, 7, 14]], [45, [0, 3, 7, 14]], [53, [0, 4, 7, 11]], [43, [0, 4, 7, 10]]],
    bass: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], arp: [-1, -1, 3, -1, -1, -1, -1, 2, -1, -1, 4, -1, -1, -1, -1, -1],
    kick: new Array(16).fill(0), snare: new Array(16).fill(0), hat: 0, pad: true, vol: 1 },
};
export const TRACK_LIST = Object.entries(TRACKS).map(([id, t]) => ({ id, name: t.name }));

export function init() {
  if (ctx) return ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  master = ctx.createGain(); musicG = ctx.createGain(); sfxG = ctx.createGain(); comp = ctx.createDynamicsCompressor();
  musicG.connect(master); sfxG.connect(master); master.connect(comp); comp.connect(ctx.destination);
  const len = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes(); return ctx;
}
function applyVolumes() { if (!ctx) return; master.gain.value = S.master; musicG.gain.value = S.music ? S.musicVol * 0.55 : 0; sfxG.gain.value = S.sound ? S.sfxVol : 0; }
export function configure(s) {
  const trackChanged = s.track && s.track !== S.track; Object.assign(S, s); applyVolumes();
  if (!ctx || !unlocked) return;
  if (S.music) { if (trackChanged || !timer) startMusic(); } else stopMusic();
}
export function unlock() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); unlocked = true; if (S.music) startMusic(); }
export const isUnlocked = () => unlocked;
export function suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function resume() { if (ctx && unlocked && ctx.state === 'suspended') ctx.resume(); }

// ---------- instruments ----------
function osc(freq, t, dur, type, vol, dest, o = {}) {
  const g = ctx.createGain(), n = ctx.createOscillator(); n.type = type; n.frequency.setValueAtTime(freq, t);
  if (o.slide) n.frequency.exponentialRampToValueAtTime(Math.max(25, freq + o.slide), t + dur);
  let out = n; if (o.cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; n.connect(f); out = f; }
  const a = o.attack || 0.005; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  out.connect(g); g.connect(dest); n.start(t); n.stop(t + dur + 0.05);
}
function noise(t, dur, vol, dest, hp = 6000, lp = 0) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = lp ? 'lowpass' : 'highpass'; f.frequency.value = lp || hp;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const kick = (t, v, d) => osc(150, t, 0.16, 'sine', v, d, { slide: -105 });
const snare = (t, v, d) => { noise(t, 0.13, v * 0.8, d, 1800); osc(190, t, 0.08, 'triangle', v * 0.4, d); };

// ---------- music scheduler ----------
function scheduleStep(T, st, t) {
  const spb = 60 / T.bpm, i = st % 16, bar = Math.floor(st / 16) % 4, [root, notes] = T.chords[bar], v = T.vol, d = musicG;
  const sw = i % 2 ? T.swing * spb : 0; t += sw;
  if (T.pad && i === 0) notes.forEach((n, k) => osc(mid(root + 12 + n), t, spb * 4 * 0.98, 'triangle', 0.05 * v, d, { attack: spb * 0.8, cut: 900 + k * 100 }));
  if (T.bass[i]) osc(mid(root - 12), t, spb * 0.45, T.wave === 'sine' ? 'sine' : T.wave, 0.17 * v, d, { cut: 500 });
  const a = T.arp[i]; if (a >= 0) osc(mid(root + 12 + notes[a % notes.length] + (a >= notes.length ? 12 : 0)), t, spb * 0.4, T.arpWave, 0.06 * v, d, { cut: T.cut });
  if (T.kick[i]) kick(t, 0.5 * v, d);
  if (T.snare[i]) snare(t, 0.22 * v, d);
  if (T.hat && i % T.hat === 0 && (T.hat === 1 || i % 4 !== 0)) noise(t, 0.04, 0.05 * v, d, 7500);
}
function pump() {
  if (!ctx || !curTrack) return; const T = TRACKS[curTrack];
  while (nextT < ctx.currentTime + 0.3) { scheduleStep(T, step, nextT); nextT += 60 / T.bpm / 4; step++; }
}
export function startMusic() {
  if (!ctx || !unlocked) return; stopMusic(); curTrack = TRACKS[S.track] ? S.track : 'lofi';
  step = 0; nextT = ctx.currentTime + 0.1; timer = setInterval(pump, 80); pump();
}
export function stopMusic() { if (timer) clearInterval(timer); timer = null; curTrack = null; }

// ---------- sound effects ----------
import { buzz } from './haptics.js';
export function play(name) {
  buzz(name);
  if (!S.sound || !ctx || !unlocked) { if (!ctx && S.sound) init(); if (!unlocked) return; }
  if (!ctx) return; const t = ctx.currentTime, d = sfxG, o = (f, du, ty, v, w = 0, sl = 0) => osc(f, t + w, du, ty, v, d, { slide: sl });
  switch (name) {
    case 'tap': o(520, 0.05, 'triangle', 0.05); break;
    case 'click': o(300, 0.08, 'square', 0.05); o(620, 0.06, 'triangle', 0.04, 0.04); break;
    case 'clack': noise(t, 0.05, 0.18, d, 0, 1500); o(130, 0.09, 'sine', 0.22, 0, -40); break;
    case 'screw': for (let i = 0; i < 3; i++) { o(900 + i * 80, 0.03, 'square', 0.04, i * 0.04); noise(t + i * 0.04, 0.03, 0.05, d, 3000); } break;
    case 'buy': o(880, 0.08, 'triangle', 0.06); o(1320, 0.12, 'triangle', 0.06, 0.07); break;
    case 'cash': [660, 880, 1100, 1320].forEach((f, i) => o(f, 0.12, 'triangle', 0.06, i * 0.07)); break;
    case 'level': [523, 659, 784, 1047].forEach((f, i) => o(f, 0.2, 'sine', 0.07, i * 0.1)); break;
    case 'err': o(180, 0.22, 'sawtooth', 0.06, 0, -60); break;
    case 'beep': o(1000, 0.12, 'square', 0.035); break;
    case 'post': o(1400, 0.07, 'square', 0.03); break;
    case 'pcstart': noise(t, 0.05, 0.2, d, 0, 1200); o(90, 0.06, 'square', 0.12); o(55, 1.4, 'sawtooth', 0.035, 0.1, 140); noise(t + 0.1, 1.3, 0.05, d, 0, 700); noise(t + 0.9, 0.5, 0.03, d, 1800, 4000); o(1000, 0.12, 'square', 0.05, 1.25); o(1500, 0.06, 'triangle', 0.03, 1.5); [1.7, 1.78, 1.9].forEach(w => { noise(t + w, 0.02, 0.12, d, 2500); }); break;
    case 'power': o(70, 0.8, 'sawtooth', 0.05, 0, 170); noise(t, 0.6, 0.04, d, 0, 900); break;
    case 'crash': o(120, 0.5, 'sawtooth', 0.08, 0, -80); o(90, 0.5, 'square', 0.06, 0.1); break;
    case 'pop': o(60, 0.35, 'sawtooth', 0.1, 0, -20); noise(t, 0.3, 0.15, d, 0, 1200); break;
    case 'whoosh': noise(t, 0.5, 0.12, d, 300); break;
    case 'success': [523, 659, 784].forEach((f, i) => o(f, 0.16, 'triangle', 0.07, i * 0.08)); break;
    case 'hiss': noise(t, 0.14, 0.09, d, 2500, 9000); break;
    case 'airburst': noise(t, 0.35, 0.16, d, 1800, 11000); o(210, 0.25, 'sine', 0.03, 0, -90); break;
    case 'brush': noise(t, 0.09, 0.07, d, 3500, 7000); break;
    case 'vac': noise(t, 0.2, 0.07, d, 150, 1400); o(110, 0.2, 'sawtooth', 0.02); break;
    case 'snap': noise(t, 0.03, 0.2, d, 2500); o(1800, 0.03, 'square', 0.06); o(240, 0.07, 'sine', 0.16, 0.01, -80); break;
    case 'seat': noise(t, 0.04, 0.2, d, 0, 2200); o(95, 0.12, 'sine', 0.26, 0, -30); o(1400, 0.03, 'square', 0.04, 0.02); break;
    case 'lever': noise(t, 0.12, 0.1, d, 900, 3000); o(180, 0.14, 'triangle', 0.1, 0, 120); o(300, 0.05, 'square', 0.05, 0.14); break;
    case 'ding': o(1568, 0.5, 'sine', 0.08); o(2093, 0.4, 'sine', 0.04, 0.02); break;
    case 'tick': o(1700, 0.015, 'square', 0.03); break;
    case 'fanspin': noise(t, 0.7, 0.05, d, 200, 1100); o(60, 0.7, 'sawtooth', 0.025, 0, 40); break;
    case 'hdd': for (let i = 0; i < 5; i++) { noise(t + i * 0.07 + Math.random() * 0.03, 0.02, 0.1, d, 2000, 5000); o(110 + i * 10, 0.03, 'square', 0.04, i * 0.07); } break;
    case 'chime': [659, 988, 1319].forEach((f, i) => o(f, 0.6, 'sine', 0.06, i * 0.12)); break;
    case 'powerup': o(48, 1.6, 'sawtooth', 0.05, 0, 180); noise(t, 1.2, 0.05, d, 100, 800); [200, 300].forEach((f, i) => o(f, 0.3, 'triangle', 0.03, 0.9 + i * 0.1)); break;
    case 'spark': noise(t, 0.08, 0.15, d, 4000); o(2200, 0.05, 'square', 0.05, 0, -1500); break;
    case 'intro': noise(t, 0.9, 0.1, d, 200); [262, 330, 392, 523, 659, 784].forEach((f, i) => o(f, 0.4, 'triangle', 0.06, 0.15 + i * 0.09)); o(130, 1.2, 'sine', 0.12, 0.1); break;
  }
}
// ---------- held loops (cleaning tools): sound follows the finger ----------
let LP = null;
export function loopOn(kind) {
  if (!ctx || !unlocked || !S.sound) return; loopOff(true);
  const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(), g = ctx.createGain(), nodes = [src, f, g]; g.gain.value = 0.0001;
  if (kind === 'air') { f.type = 'bandpass'; f.frequency.value = 4200; f.Q.value = 0.7; }
  else if (kind === 'brush') { f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.5; }
  else if (kind === 'smear') { f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 0.2; }
  else { f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 1.2; }
  src.connect(f); f.connect(g); g.connect(sfxG); src.start(t, Math.random() * 0.5);
  let hum = null;
  if (kind === 'vac') { hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 95; const hg = ctx.createGain(); hg.gain.value = 0.05; const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 420; hum.connect(hf); hf.connect(hg); hg.connect(g); hum.start(t); nodes.push(hum, hg, hf); }
  LP = { kind, src, f, g, hum, nodes };
  g.gain.linearRampToValueAtTime(kind === 'vac' ? 0.28 : kind === 'smear' ? 0.02 : 0.04, t + 0.05);
}
export function loopMove(level) {
  if (!LP || !ctx) return; const t = ctx.currentTime, l = Math.max(0, Math.min(1, level)), k = LP.kind;
  if (k === 'air') { LP.g.gain.setTargetAtTime(0.12 + l * 0.2, t, 0.03); LP.f.frequency.setTargetAtTime(3400 + l * 3000, t, 0.05); }
  else if (k === 'brush') { LP.g.gain.setTargetAtTime(0.02 + l * 0.22, t, 0.04); LP.f.frequency.setTargetAtTime(1800 + l * 2600, t, 0.05); }
  else if (k === 'smear') { LP.g.gain.setTargetAtTime(0.012 + l * 0.1, t, 0.07); LP.f.frequency.setTargetAtTime(800 + l * 1300, t, 0.08); }
  else { LP.g.gain.setTargetAtTime(0.22 + l * 0.14, t, 0.1); LP.f.frequency.setTargetAtTime(500 + l * 700, t, 0.1); if (LP.hum) LP.hum.frequency.setTargetAtTime(90 + l * 55, t, 0.15); }
}
export function loopOff(now) {
  if (!LP || !ctx) { LP = null; return; } const L = LP; LP = null; const t = ctx.currentTime;
  try { L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0.0001, t, now ? 0.01 : 0.06); } catch {}
  setTimeout(() => { try { L.src.stop(); if (L.hum) L.hum.stop(); } catch {} L.nodes.forEach(n => { try { n.disconnect(); } catch {} }); }, 400);
}
export const setSound = v => { S.sound = v; applyVolumes(); };
