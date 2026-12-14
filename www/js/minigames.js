// Hands-on hardware mini-games. Each resolves with a quality 0..1, or -1 if the player backed out.
import { play } from './audio.js';
let active = null;
export const miniOpen = () => !!active;
export function cancelMini() { if (active) { const a = active; active = null; a.root.remove(); a.res(-1); return true; } return false; }
const NS = 'http://www.w3.org/2000/svg';
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
function open(title, hint, body, setup) {
  return new Promise(res => {
    const root = document.createElement('div'); root.className = 'mini'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', title);
    root.innerHTML = `<div class="mini-card"><h3>${title}</h3><p class="muted small mhint">${hint}</p>${body}<div class="mstat muted small" aria-live="polite">&nbsp;</div><button class="btn ghost wide" data-cancel>Cancel</button></div>`;
    document.body.appendChild(root); active = { root, res };
    root.querySelector('[data-cancel]').onclick = () => cancelMini();
    const api = {
      say: t => { root.querySelector('.mstat').textContent = t; },
      hint: t => { root.querySelector('.mhint').textContent = t; },
      finish: q => { if (active && active.root === root) { active = null; root.classList.add('out'); setTimeout(() => root.remove(), 220); res(clamp(q, 0, 1)); } },
      alive: () => active && active.root === root,
    };
    setup(root, api);
  });
}
const svgPt = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };

// ---------------------------------------------------------------- cable connection
// Five real connector types, each with its own shape. Drag every plug to the socket it fits.
const CABLES = [
  { id: 'atx', name: '24-pin motherboard power', w: 66, h: 22, pins: [2, 12], color: '#e8edf2', sock: [214, 118] },
  { id: 'cpu', name: '8-pin CPU power', w: 36, h: 22, pins: [2, 4], color: '#ffb020', sock: [112, 34] },
  { id: 'pcie', name: '8-pin graphics power', w: 40, h: 20, pins: [2, 4], color: '#5cc8ff', sock: [96, 226], notch: true },
  { id: 'sata', name: 'SATA data', w: 28, h: 12, pins: [1, 7], color: '#ff6b6b', sock: [236, 214], L: true },
  { id: 'satap', name: 'SATA power', w: 40, h: 12, pins: [1, 15], color: '#3ddc97', sock: [236, 252] },
];
const plugShape = (c, x, y, ghost) => {
  const pins = []; const [rows, cols] = c.pins; const gx = (c.w - 8) / Math.max(1, cols - 1), gy = rows > 1 ? (c.h - 8) / (rows - 1) : 0;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) pins.push(`<circle cx="${4 + k * gx + (cols === 1 ? c.w / 2 - 4 : 0)}" cy="${rows > 1 ? 4 + r * gy : c.h / 2}" r="${ghost ? 1.1 : 1.5}" fill="${ghost ? '#46515f' : '#c9a24a'}"/>`);
  const notch = c.notch ? `<path d="M${c.w - 10} 0v5h10" fill="none" stroke="${ghost ? '#46515f' : '#0d1117'}" stroke-width="2"/>` : '';
  const body = c.L ? `<path d="M0 0h${c.w}v${c.h - 5}h-${c.w - 6}v5h-6z" fill="${ghost ? 'none' : '#20262e'}" stroke="${ghost ? '#46515f' : c.color}" stroke-width="2" ${ghost ? 'stroke-dasharray="3 2"' : ''}/>` :
    `<rect width="${c.w}" height="${c.h}" rx="3" fill="${ghost ? 'none' : '#20262e'}" stroke="${ghost ? '#46515f' : c.color}" stroke-width="2" ${ghost ? 'stroke-dasharray="3 2"' : ''}/>`;
  return `<g transform="translate(${x},${y})">${body}${pins.join('')}${notch}</g>`;
};
export const playCables = () => open('Connect the cables', 'Drag each plug to the socket with the same shape.', '<svg viewBox="0 0 300 340" class="msvg" id="cs"></svg>', (root, api) => {
  const svg = root.querySelector('#cs'); const PSU = [150, 322];
  svg.innerHTML = `<rect x="6" y="6" width="288" height="276" rx="14" fill="#10161d" stroke="#2a323d"/><rect x="26" y="52" width="150" height="150" rx="8" fill="#10301f" stroke="#1d5a3a"/>
  <rect x="36" y="62" width="64" height="64" rx="4" fill="#20262e" stroke="#46515f"/><text x="68" y="98" text-anchor="middle" font-size="9" fill="#7d8b9a">CPU</text>
  <rect x="116" y="70" width="12" height="90" fill="#20262e"/><rect x="132" y="70" width="12" height="90" fill="#20262e"/>
  <rect x="38" y="214" width="150" height="14" rx="3" fill="#20262e" stroke="#46515f"/><text x="113" y="224.5" text-anchor="middle" font-size="8" fill="#7d8b9a">GRAPHICS CARD SLOT</text>
  <rect x="198" y="52" width="86" height="148" rx="6" fill="none" stroke="#2a323d" stroke-dasharray="4 3"/><text x="241" y="66" text-anchor="middle" font-size="8" fill="#7d8b9a">MOTHERBOARD EDGE</text>
  <rect x="204" y="196" width="80" height="80" rx="6" fill="#161b22" stroke="#2a323d"/><text x="244" y="208" text-anchor="middle" font-size="8" fill="#7d8b9a">STORAGE</text>
  <rect x="10" y="288" width="280" height="46" rx="10" fill="#161b22" stroke="#2a323d"/><text x="150" y="304" text-anchor="middle" font-size="9" fill="#7d8b9a">POWER SUPPLY CABLES</text>`;
  let wrong = 0, done = 0; const cableLayer = document.createElementNS(NS, 'g'), plugLayer = document.createElementNS(NS, 'g'); svg.append(cableLayer, plugLayer);
  const sockets = CABLES.map(c => { const g = document.createElementNS(NS, 'g'); g.innerHTML = plugShape(c, c.sock[0], c.sock[1], true); svg.insertBefore(g, cableLayer); return g; });
  const starts = CABLES.map((c, i) => [20 + i * 54, 300]);
  CABLES.forEach((c, i) => {
    const path = document.createElementNS(NS, 'path'); path.setAttribute('fill', 'none'); path.setAttribute('stroke', c.color); path.setAttribute('stroke-width', 4); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('opacity', '.85'); cableLayer.appendChild(path);
    const g = document.createElementNS(NS, 'g'); g.style.cursor = 'grab'; g.innerHTML = plugShape(c, 0, 0, false) + `<rect x="-8" y="-8" width="${c.w + 16}" height="${c.h + 16}" fill="transparent"/>`; plugLayer.appendChild(g);
    let x = starts[i][0] - c.w / 2 + 18, y = starts[i][1]; const origin = [x, y]; let lock = false, drag = null;
    const draw = () => { g.setAttribute('transform', `translate(${x},${y})`); const sx = PSU[0] + (i - 2) * 22, ex = x + c.w / 2, ey = y + c.h / 2; path.setAttribute('d', `M${sx} 336 C ${sx} 290, ${ex} ${ey + 60}, ${ex} ${ey}`); };
    draw();
    g.addEventListener('pointerdown', e => { if (lock) return; drag = { dx: svgPt(svg, e).x - x, dy: svgPt(svg, e).y - y }; g.setPointerCapture(e.pointerId); g.style.cursor = 'grabbing'; play('tap'); api.say(c.name); });
    g.addEventListener('pointermove', e => { if (!drag) return; const p = svgPt(svg, e); x = clamp(p.x - drag.dx, 0, 300 - c.w); y = clamp(p.y - drag.dy, 0, 340 - c.h); draw();
      sockets.forEach((s, k) => { s.style.opacity = Math.hypot(x - CABLES[k].sock[0], y - CABLES[k].sock[1]) < 26 ? 1 : 0.7; }); });
    const release = () => {
      if (!drag) return; drag = null; g.style.cursor = 'grab';
      const hit = CABLES.findIndex(o => Math.hypot(x - o.sock[0], y - o.sock[1]) < 26);
      if (hit === i) { x = c.sock[0]; y = c.sock[1]; draw(); lock = true; done++; play('clack'); api.say(`${c.name} connected (${done}/5)`); if (done === 5) { play('success'); setTimeout(() => api.finish(1 - 0.12 * wrong), 450); } }
      else { if (hit >= 0) { wrong++; play('err'); api.say(`That socket is shaped differently. ${c.name} does not fit there.`); } else api.say('Drag the plug onto its socket.'); x = origin[0]; y = origin[1]; draw(); }
    };
    g.addEventListener('pointerup', release); g.addEventListener('pointercancel', release);
  });
});

// ---------------------------------------------------------------- thermal paste
// Hold to squeeze a dot onto the heat spreader, then mount the cooler and see how the paste spreads.
export const playPaste = () => open('Apply thermal paste', 'Press and hold on the processor to squeeze paste. A pea-sized dot in the middle is ideal.', '<canvas id="pc" width="300" height="300" class="msvg" aria-label="Processor"></canvas><div class="btns"><button class="btn" id="pr">Wipe</button><button class="btn primary" id="pm" disabled>Mount cooler</button></div>', (root, api) => {
  const cv = root.querySelector('#pc'), g = cv.getContext('2d'); const IHS = { x: 60, y: 60, w: 180, h: 180 };
  let amount = 0, px = 150, py = 150, hold = false, t0 = 0, phase = 'dot', spread = 0, raf, cool = 0;
  const base = () => {
    g.fillStyle = '#10161d'; g.fillRect(0, 0, 300, 300);
    g.fillStyle = '#1e3b2c'; g.fillRect(24, 24, 252, 252); g.strokeStyle = '#2f6a49'; g.strokeRect(24.5, 24.5, 251, 251);
    for (let i = 0; i < 18; i++) { g.fillStyle = '#c9a24a'; g.fillRect(30 + i * 13.5, 28, 6, 4); g.fillRect(30 + i * 13.5, 268, 6, 4); }
    const gr = g.createLinearGradient(IHS.x, IHS.y, IHS.x + IHS.w, IHS.y + IHS.h); gr.addColorStop(0, '#d9dee4'); gr.addColorStop(1, '#8e99a6');
    g.fillStyle = gr; g.beginPath(); g.roundRect(IHS.x, IHS.y, IHS.w, IHS.h, 10); g.fill(); g.strokeStyle = '#5b6672'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#4b5563'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillText('PROCESSOR', 150, 80);
  };
  const blob = (x, y, r, a = 1) => { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); gr.addColorStop(0, `rgba(200,205,214,${a})`); gr.addColorStop(1, `rgba(120,128,140,${a})`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, 7); g.fill(); };
  const radius = () => Math.sqrt(amount) * 2.2;
  const draw = () => {
    base();
    if (phase === 'dot') { if (hold) amount = clamp((performance.now() - t0) / 1000 * 38, 0, 120); if (amount > 0) blob(px, py, radius()); }
    else { // spread: area grows until the cooler is fully down
      const r = radius() + (spread * 1.0) * (Math.sqrt(amount) * 7 + 10); const cx = px + (150 - px) * 0, cy = py;
      g.save(); g.beginPath(); g.rect(0, 0, 300, 300); g.clip(); blob(cx, cy, r, 0.95); g.restore();
      if (cool < 1) { g.fillStyle = `rgba(80,92,108,${0.95 - cool * 0.9})`; g.beginPath(); g.roundRect(30 - (1 - cool) * 0, 30, 240, 240, 14); g.fill(); g.fillStyle = '#9aa7b4'; g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillText('COOLER', 150, 156); }
    }
    raf = requestAnimationFrame(draw);
  };
  draw(); cv.addEventListener('contextmenu', e => e.preventDefault());
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 300 / r.height]; };
  cv.addEventListener('pointerdown', e => { if (phase !== 'dot') return; const [x, y] = pos(e); if (amount === 0) { px = x; py = y; } hold = true; t0 = performance.now() - (amount / 38) * 1000; cv.setPointerCapture(e.pointerId); play('tap'); });
  const up = () => { if (!hold) return; hold = false; root.querySelector('#pm').disabled = amount < 4; api.say(amount < 14 ? 'A little thin. Hold longer.' : amount < 44 ? 'Looks like a pea. Nice.' : amount < 80 ? 'That is a lot of paste.' : 'Far too much paste.'); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  root.querySelector('#pr').onclick = () => { amount = 0; phase = 'dot'; spread = 0; cool = 0; root.querySelector('#pm').disabled = true; api.say('Wiped clean with isopropyl alcohol.'); play('whoosh'); };
  root.querySelector('#pm').onclick = async e => {
    if (phase !== 'dot' || amount < 4) return; phase = 'press'; e.target.disabled = true; play('whoosh');
    const t = performance.now(); await new Promise(r => { const k = () => { const u = clamp((performance.now() - t) / 900, 0, 1); spread = 1 - (1 - u) * (1 - u); cool = u; if (u < 1) requestAnimationFrame(k); else r(); }; k(); });
    // quality: how much of the spreader is covered, minus paste that squeezes out over the edge, minus an off-centre dot
    const r = radius() + (Math.sqrt(amount) * 7 + 10); const cx = px, cy = py; let cov = 0, over = 0, n = 0;
    for (let i = 0; i < 400; i++) { const x = IHS.x + Math.random() * IHS.w, y = IHS.y + Math.random() * IHS.h; n++; if (Math.hypot(x - cx, y - cy) < r) cov++; }
    const edge = Math.max(0, Math.hypot(cx - 150, cy - 150) + r - 128); over = clamp(edge / 60, 0, 1);
    const coverage = cov / n, q = clamp(coverage * 0.9 + 0.1 - over * 0.35 - (r > 150 ? 0.15 : 0), 0.15, 1);
    api.say(q > 0.9 ? 'Even coverage. Perfect.' : coverage < 0.7 ? 'Bare corners. It will run hot.' : over > 0.3 ? 'Paste squeezed onto the socket. Messy.' : 'Good enough.'); play(q > 0.85 ? 'success' : 'tap'); cancelAnimationFrame(raf);
    setTimeout(() => api.finish(q), 1100);
  };
  const stop = new MutationObserver(() => { if (!document.body.contains(root)) { cancelAnimationFrame(raf); stop.disconnect(); } }); stop.observe(document.body, { childList: true });
});

// ---------------------------------------------------------------- screws (cross pattern)
// Hold a screw to turn it. Stop in the green band: loose is wobbly, over-tightened strips the thread.
export const playScrews = () => open('Mount it down', 'Tighten the screws in numbered order (a cross pattern). Hold a screw to turn it and let go in the green band.', '<svg viewBox="0 0 300 260" class="msvg" id="ss"></svg>', (root, api) => {
  const svg = root.querySelector('#ss'); const pos = [[70, 60], [230, 200], [230, 60], [70, 200]];
  svg.innerHTML = `<rect x="30" y="20" width="240" height="220" rx="12" fill="#2b323c" stroke="#46515f"/><rect x="100" y="80" width="100" height="100" rx="8" fill="#1a2028" stroke="#46515f"/><text x="150" y="134" text-anchor="middle" font-size="11" fill="#7d8b9a">COOLER PLATE</text>`;
  let next = 0, score = 0, wrong = 0; const tally = [];
  pos.forEach(([x, y], i) => {
    const gr = document.createElementNS(NS, 'g'); gr.style.cursor = 'pointer';
    gr.innerHTML = `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="#2a323d" stroke-width="5"/><path id="a${i}" d="" fill="none" stroke="#ffb020" stroke-width="5" stroke-linecap="round"/><path d="M${x + 0.1} ${y - 20.5}A20.5 20.5 0 0 1 ${x + 14} ${y - 15}" stroke="#3ddc97" stroke-width="5" fill="none" opacity="0"/>
      <g id="h${i}" transform="rotate(0 ${x} ${y})"><circle cx="${x}" cy="${y}" r="15" fill="#8a96a3" stroke="#cdd6df" stroke-width="2"/><path d="M${x - 9} ${y}h18M${x} ${y - 9}v18" stroke="#2b323c" stroke-width="3"/></g><text x="${x}" y="${y + 44}" text-anchor="middle" font-size="12" fill="#cdd6df">${i + 1}</text>`;
    svg.appendChild(gr);
    const arc = gr.querySelector('#a' + i), head = gr.querySelector('#h' + i); let p = 0, hold = false, t0 = 0, raf, locked = false;
    const arcPath = v => { const a = -Math.PI / 2 + v * Math.PI * 2 * 0.999, ex = x + 26 * Math.cos(a), ey = y + 26 * Math.sin(a); return v < 0.01 ? '' : `M${x} ${y - 26}A26 26 0 ${v > 0.5 ? 1 : 0} 1 ${ex} ${ey}`; };
    const tick = () => { if (!hold) return; p = clamp((performance.now() - t0) / 1500, 0, 1); head.setAttribute('transform', `rotate(${p * 720} ${x} ${y})`); arc.setAttribute('d', arcPath(p)); arc.setAttribute('stroke', p < 0.65 ? '#ffb020' : p < 0.92 ? '#3ddc97' : '#ff6b6b'); if (Math.floor(p * 12) !== tick.last) { tick.last = Math.floor(p * 12); play('screw'); } if (p >= 1) endHold(); else raf = requestAnimationFrame(tick); };
    const endHold = () => {
      if (!hold) return; hold = false; cancelAnimationFrame(raf); if (locked) return;
      if (i !== next) { wrong++; api.say('Wrong order. Follow the numbers.'); play('err'); p = 0; head.setAttribute('transform', `rotate(0 ${x} ${y})`); arc.setAttribute('d', ''); return; }
      if (p < 0.65) { api.say('Too loose. It would wobble. Turn it more.'); play('err'); return; }
      locked = true; const s = p <= 0.92 ? 1 : 0.35; tally.push(s); next++; arc.setAttribute('stroke', s === 1 ? '#3ddc97' : '#ff6b6b'); api.say(s === 1 ? `Screw ${i + 1} snug (${next}/4)` : `Screw ${i + 1} over-tightened. The thread is damaged.`); play(s === 1 ? 'clack' : 'err');
      if (next >= 4) setTimeout(() => api.finish(tally.reduce((a, b) => a + b, 0) / 4 - 0.08 * wrong), 450);
    };
    gr.addEventListener('pointerdown', e => { if (locked) return; hold = true; t0 = performance.now() - p * 1500; gr.setPointerCapture(e.pointerId); tick.last = -1; raf = requestAnimationFrame(tick); });
    gr.addEventListener('pointerup', endHold); gr.addEventListener('pointercancel', endHold);
  });
});

// ---------------------------------------------------------------- dust (compressed air)
export const playDust = (startDust = 1) => open('Blow out the dust', 'Drag the air can nozzle over the heatsink and fan. Hold the fan still in real life, then blow in short bursts.', '<canvas id="dc" width="300" height="240" class="msvg" aria-label="Dusty heatsink and fan"></canvas><div class="bar"><i id="dp"></i></div>', (root, api) => {
  const cv = root.querySelector('#dc'), g = cv.getContext('2d');
  const dust = document.createElement('canvas'); dust.width = 300; dust.height = 240; const d = dust.getContext('2d');
  const n = Math.round(520 * clamp(startDust, 0.25, 1)); for (let i = 0; i < n; i++) { const x = 20 + Math.random() * 260, y = 20 + Math.random() * 200, r = 3 + Math.random() * 11; const gr = d.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,140,125,.55)'); gr.addColorStop(1, 'rgba(150,140,125,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, 7); d.fill(); }
  const puffs = []; let down = false, mx = 150, my = 120, last = 0, fanA = 0, raf;
  const total = () => { const px = d.getImageData(0, 0, 300, 240).data; let c = 0, k = 0; for (let i = 3; i < px.length; i += 4 * 41) { k++; c += px[i]; } return k ? c / k : 0; };
  const s0 = total() || 1;
  const scene = () => {
    g.fillStyle = '#10161d'; g.fillRect(0, 0, 300, 240); g.fillStyle = '#3a4350'; g.fillRect(20, 20, 260, 200);
    g.fillStyle = '#5b6672'; for (let i = 0; i < 22; i++) g.fillRect(24 + i * 11.6, 24, 6, 192);
    g.save(); g.translate(150, 120); g.rotate(fanA); g.fillStyle = '#1a2028'; g.beginPath(); g.arc(0, 0, 84, 0, 7); g.fill(); g.fillStyle = '#2b323c'; for (let b = 0; b < 7; b++) { g.rotate(Math.PI * 2 / 7); g.beginPath(); g.ellipse(40, 0, 36, 14, 0.3, 0, 7); g.fill(); } g.restore();
    g.fillStyle = '#0d1117'; g.beginPath(); g.arc(150, 120, 14, 0, 7); g.fill();
    g.drawImage(dust, 0, 0);
    puffs.forEach(p => { g.fillStyle = `rgba(220,232,245,${p.a})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }); // air
    if (down) { g.strokeStyle = '#cdd6df'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + 34, my + 34); g.lineTo(mx + 8, my + 8); g.stroke(); }
  };
  const step = t => {
    fanA += down ? 0.35 : 0.01; for (const p of puffs) { p.r += 0.9; p.a -= 0.05; } while (puffs.length && puffs[0].a <= 0) puffs.shift();
    scene(); const c = 1 - clamp(total() / s0, 0, 1); root.querySelector('#dp').style.width = Math.round(c * 100) + '%';
    if (c >= 0.96 && api.alive()) { api.say('Spotless.'); play('success'); api.finish(1); return; }
    if (api.alive()) raf = requestAnimationFrame(step);
  };
  const blow = e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) * 300 / r.width; my = (e.clientY - r.top) * 240 / r.height; puffs.push({ x: mx, y: my, r: 6, a: 0.35 }); d.globalCompositeOperation = 'destination-out'; const gr = d.createRadialGradient(mx, my, 4, mx, my, 30); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(mx, my, 30, 0, 7); d.fill(); d.globalCompositeOperation = 'source-over'; if (performance.now() - last > 90) { last = performance.now(); play('whoosh'); } };
  cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); blow(e); }); cv.addEventListener('pointermove', e => down && blow(e));
  const up = () => { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  raf = requestAnimationFrame(step);
  api.say('Hold and drag across the fins.');
});
