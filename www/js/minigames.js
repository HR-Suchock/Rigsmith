// Four small mini-games. Each resolves with a quality 0..1, or -1 if the player backed out.
import { play } from './audio.js';
let active = null;
export const miniOpen = () => !!active;
export function cancelMini() { if (active) { const a = active; active = null; a.root.remove(); a.res(-1); return true; } return false; }
function shell(html) {
  return new Promise(res => {
    const root = document.createElement('div'); root.className = 'mini'; root.innerHTML = `<div class="mini-card">${html}<button class="btn ghost wide" data-cancel>Cancel</button></div>`;
    document.body.appendChild(root); active = { root, res };
    root.querySelector('[data-cancel]').onclick = () => cancelMini();
    root._finish = q => { if (active && active.root === root) { active = null; root.remove(); res(q); } };
    shell.last = root;
  });
}
const start = (html, setup) => { const p = shell(html); setup(shell.last); return p; };

export const playDust = (startDust = 1) => start(`<h3>Clean the dust</h3><p class="muted">Drag over the dust to wipe it away.</p><canvas width="300" height="220" aria-label="Dust cleaning game"></canvas><div class="bar"><i id="mp"></i></div><button class="btn primary wide" id="md">Done</button>`, root => {
  const cv = root.querySelector('canvas'), g = cv.getContext('2d');
  const dust = document.createElement('canvas'); dust.width = 300; dust.height = 220; const d = dust.getContext('2d');
  for (let i = 0; i < 380 * Math.max(0.3, startDust); i++) { d.fillStyle = `rgba(150,140,125,${0.25 + Math.random() * 0.4})`; d.beginPath(); d.arc(Math.random() * 300, Math.random() * 220, 3 + Math.random() * 9, 0, 7); d.fill(); }
  const base = () => { g.fillStyle = '#1a2028'; g.fillRect(0, 0, 300, 220); g.fillStyle = '#2b323c'; g.fillRect(30, 30, 110, 110); g.fillRect(170, 60, 90, 90); g.strokeStyle = '#46515f'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(30, 36 + i * 12); g.lineTo(140, 36 + i * 12); g.stroke(); } g.beginPath(); g.arc(215, 105, 32, 0, 7); g.stroke(); g.drawImage(dust, 0, 0); };
  const total = () => { const px = d.getImageData(0, 0, 300, 220).data; let n = 0, k = 0; for (let i = 3; i < px.length; i += 4 * 37) { k++; if (px[i] > 30) n++; } return k ? n / k : 0; };
  const s0 = total() || 1; let down = false, last = 0;
  const done = () => root._finish(Math.max(0, Math.min(1, 1 - total() / s0)));
  const upd = () => { base(); const c = 1 - Math.min(1, total() / s0); root.querySelector('#mp').style.width = Math.round(c * 100) + '%'; if (c >= 0.96) setTimeout(done, 250); };
  const wipe = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * 300 / r.width, y = (e.clientY - r.top) * 220 / r.height; d.globalCompositeOperation = 'destination-out'; d.beginPath(); d.arc(x, y, 18, 0, 7); d.fill(); d.globalCompositeOperation = 'source-over'; const t = performance.now(); if (t - last > 120) { last = t; play('tap'); upd(); } else base(); };
  cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); wipe(e); }); cv.addEventListener('pointermove', e => down && wipe(e)); cv.addEventListener('pointerup', () => { down = false; upd(); });
  root.querySelector('#md').onclick = done; base();
});

export const playPaste = () => start(`<h3>Thermal paste</h3><p class="muted">Tap <b>Squeeze</b> when the marker is in the green. A pea-sized dot is perfect.</p><div class="pastebar"><span class="zone"></span><span class="mark" id="mk"></span></div><div class="die"><i id="dot"></i></div><div id="pr" class="muted">&nbsp;</div><button class="btn primary wide" id="sq">Squeeze</button>`, root => {
  const t0 = performance.now(); let raf, stopped = false; const mk = root.querySelector('#mk'), dot = root.querySelector('#dot');
  const pos = () => 0.5 + 0.5 * Math.sin((performance.now() - t0) / 330);
  const loop = () => { mk.style.left = pos() * 100 + '%'; if (!stopped && document.body.contains(root)) raf = requestAnimationFrame(loop); }; loop();
  root.querySelector('#sq').onclick = e => {
    if (stopped) return; stopped = true; cancelAnimationFrame(raf);
    const p = pos(), q = Math.max(0.4, 1 - Math.abs(p - 0.5) * 1.7);
    dot.style.width = dot.style.height = (10 + p * 56) + 'px'; play(q > 0.9 ? 'cash' : 'tap');
    root.querySelector('#pr').textContent = q > 0.95 ? 'Perfect pea-sized dot!' : q > 0.75 ? 'Good coverage.' : p < 0.5 ? 'Too little paste.' : 'Too much paste.';
    e.target.textContent = 'Continue'; e.target.onclick = () => root._finish(q);
  };
});

export const playScrews = () => start(`<h3>Secure the card</h3><p class="muted">Tighten the screws in numbered order. Tap each one three times.</p><div class="plate" id="pl"></div><div id="sr" class="muted">&nbsp;</div>`, root => {
  const pl = root.querySelector('#pl'); const pos = [[18, 18], [72, 72], [72, 18], [18, 72]]; let next = 0, mistakes = 0; const turns = [0, 0, 0, 0];
  pos.forEach(([x, y], i) => { const b = document.createElement('button'); b.className = 'screw'; b.style.left = x + '%'; b.style.top = y + '%'; b.textContent = i + 1; b.setAttribute('aria-label', 'Screw ' + (i + 1));
    b.onclick = () => { if (i !== next) { mistakes++; play('err'); root.querySelector('#sr').textContent = 'Wrong order! Follow the numbers.'; return; } turns[i]++; b.style.transform = `translate(-50%,-50%) rotate(${turns[i] * 120}deg)`; play('screw');
      if (turns[i] >= 3) { b.classList.add('done'); next++; root.querySelector('#sr').textContent = `${next}/4 tight`; if (next >= 4) setTimeout(() => root._finish(Math.max(0.4, 1 - 0.15 * mistakes)), 350); } };
    pl.appendChild(b); });
});

export const playCables = () => start(`<h3>Tidy the cables</h3><p class="muted">Tap a cable, then the port with the same colour.</p><div class="cb"><div id="cl"></div><div id="pr2"></div></div><div id="cs" class="muted">&nbsp;</div>`, root => {
  const colors = ['#ff6b6b', '#ffb020', '#3ddc97', '#5cc8ff', '#c792ff']; const order = [...colors].sort(() => Math.random() - 0.5); let sel = null, ok = 0, mistakes = 0;
  const L = root.querySelector('#cl'), P = root.querySelector('#pr2');
  colors.forEach(c => { const b = document.createElement('button'); b.className = 'cable'; b.style.background = c; b.setAttribute('aria-label', 'Cable ' + c); b.onclick = () => { if (b.classList.contains('done')) return; L.querySelectorAll('.cable').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = { c, b }; play('tap'); }; L.appendChild(b); });
  order.forEach(c => { const b = document.createElement('button'); b.className = 'port'; b.style.borderColor = c; b.setAttribute('aria-label', 'Port ' + c); b.onclick = () => { if (!sel || b.classList.contains('done')) return; if (sel.c === c) { b.classList.add('done'); b.style.background = c; sel.b.classList.add('done'); sel.b.classList.remove('sel'); sel = null; ok++; play('clack'); if (ok >= 5) setTimeout(() => root._finish(Math.max(0.4, 1 - 0.12 * mistakes)), 300); } else { mistakes++; play('err'); root.querySelector('#cs').textContent = 'Wrong port!'; } }; P.appendChild(b); });
});
