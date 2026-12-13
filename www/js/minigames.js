// Two small mini-games used by repairs and builds. Each resolves with a 0..1 quality.
import { play } from './audio.js';

export function playDust(startDust = 1) {
  return new Promise(res => {
    const root = document.createElement('div'); root.className = 'mini';
    root.innerHTML = `<div class="mini-card"><h3>Clean the dust</h3><p class="muted">Drag over the dust to wipe it away.</p><canvas width="300" height="220" aria-label="Dust cleaning game"></canvas><div class="bar"><i id="mp"></i></div><button class="btn primary" id="md">Done</button></div>`;
    document.body.appendChild(root);
    const cv = root.querySelector('canvas'), g = cv.getContext('2d');
    g.fillStyle = '#1a2028'; g.fillRect(0, 0, 300, 220);
    // dust layer
    const dust = document.createElement('canvas'); dust.width = 300; dust.height = 220; const d = dust.getContext('2d');
    for (let i = 0; i < 380 * Math.max(0.3, startDust); i++) { d.fillStyle = `rgba(150,140,125,${0.25 + Math.random() * 0.4})`; d.beginPath(); d.arc(Math.random() * 300, Math.random() * 220, 3 + Math.random() * 9, 0, 7); d.fill(); }
    const base = () => { g.fillStyle = '#1a2028'; g.fillRect(0, 0, 300, 220); g.fillStyle = '#2b323c'; g.fillRect(30, 30, 110, 110); g.fillRect(170, 60, 90, 90); g.strokeStyle = '#46515f'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(30, 36 + i * 12); g.lineTo(140, 36 + i * 12); g.stroke(); } g.beginPath(); g.arc(215, 105, 32, 0, 7); g.stroke(); g.drawImage(dust, 0, 0); };
    const total = () => { const px = d.getImageData(0, 0, 300, 220).data; let n = 0, k = 0; for (let i = 3; i < px.length; i += 4 * 37) { k++; if (px[i] > 30) n++; } return k ? n / k : 0; };
    const start = total() || 1; let down = false, last = 0;
    const done = () => { const left = total() / start; root.remove(); res(Math.max(0, Math.min(1, 1 - left))); };
    const upd = () => { base(); const c = 1 - Math.min(1, total() / start); root.querySelector('#mp').style.width = Math.round(c * 100) + '%'; if (c >= 0.96) setTimeout(done, 250); };
    const wipe = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * 300 / r.width, y = (e.clientY - r.top) * 220 / r.height; d.globalCompositeOperation = 'destination-out'; d.beginPath(); d.arc(x, y, 16, 0, 7); d.fill(); d.globalCompositeOperation = 'source-over'; const t = performance.now(); if (t - last > 120) { last = t; play('tap'); upd(); } else base(); };
    cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); wipe(e); });
    cv.addEventListener('pointermove', e => down && wipe(e));
    cv.addEventListener('pointerup', () => { down = false; upd(); });
    root.querySelector('#md').onclick = done; base();
  });
}

export function playPaste() {
  return new Promise(res => {
    const root = document.createElement('div'); root.className = 'mini';
    root.innerHTML = `<div class="mini-card"><h3>Thermal paste</h3><p class="muted">Tap <b>Squeeze</b> when the marker is in the green. A pea-sized dot is perfect.</p>
      <div class="pastebar"><span class="zone"></span><span class="mark" id="mk"></span></div><div class="die"><i id="dot"></i></div><div id="pr" class="muted">&nbsp;</div><button class="btn primary" id="sq">Squeeze</button></div>`;
    document.body.appendChild(root);
    let t0 = performance.now(), raf, stopped = false; const mk = root.querySelector('#mk'), dot = root.querySelector('#dot');
    const pos = () => 0.5 + 0.5 * Math.sin((performance.now() - t0) / 330);
    const loop = () => { mk.style.left = pos() * 100 + '%'; if (!stopped) raf = requestAnimationFrame(loop); }; loop();
    root.querySelector('#sq').onclick = e => {
      if (stopped) return; stopped = true; cancelAnimationFrame(raf);
      const p = pos(), q = Math.max(0.4, 1 - Math.abs(p - 0.5) * 1.7);
      dot.style.width = dot.style.height = (10 + (p) * 56) + 'px'; play(q > 0.9 ? 'cash' : 'tap');
      root.querySelector('#pr').textContent = q > 0.95 ? 'Perfect pea-sized dot!' : q > 0.75 ? 'Good coverage.' : p < 0.5 ? 'Too little paste.' : 'Too much paste.';
      e.target.textContent = 'Continue'; e.target.onclick = () => { root.remove(); res(q); };
    };
  });
}
