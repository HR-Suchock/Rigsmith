// Opening animation: circuit traces draw, a chip powers up, the logo appears, then "tap to start".
import * as audio from './audio.js';
let el = null;
export const introActive = () => !!el;
export function skipIntro() { if (el && el._skip) el._skip(); }

export function runIntro({ ready = Promise.resolve(), reduce = false } = {}) {
  return new Promise(resolve => {
    el = document.createElement('div'); el.id = 'intro'; el.className = reduce ? 'rm-intro' : '';
    const traces = [[110, 70, 110, 10], [110, 150, 110, 210], [70, 110, 10, 110], [150, 110, 210, 110], [85, 85, 40, 40], [135, 85, 180, 40], [85, 135, 40, 180], [135, 135, 180, 180]];
    el.innerHTML = `<div class="in-wrap"><svg viewBox="0 0 220 220" class="in-svg" aria-hidden="true">
      ${traces.map(([a, b, c, d], i) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="tr" style="--i:${i}"/><circle cx="${c}" cy="${d}" r="3.5" class="nd" style="--i:${i}"/>`).join('')}
      <rect x="70" y="70" width="80" height="80" rx="10" class="chip-o"/><rect x="86" y="86" width="48" height="48" rx="6" class="chip-i"/>
      <path d="M97 122h26l-6-13h-9v-9h14l-5-12h-18z" class="bolt"/></svg>
      <h1 class="in-logo"><span>R</span><span>i</span><span>g</span><span class="a">s</span><span class="a">m</span><span class="a">i</span><span class="a">t</span><span class="a">h</span></h1>
      <p class="in-tag">Build it. Break it. Fix it.</p>
      <div class="in-load"><i></i></div><button class="in-start" disabled>Loading…</button></div>`;
    document.body.appendChild(el);
    const btn = el.querySelector('.in-start'); let done = false, ok = false;
    const finish = () => { if (done) return; done = true; audio.unlock(); audio.play('intro'); el.classList.add('out'); setTimeout(() => { el.remove(); el = null; resolve(); }, reduce ? 50 : 650); };
    el._skip = finish;
    const minWait = new Promise(r => setTimeout(r, reduce ? 300 : 2600));
    Promise.all([minWait, Promise.resolve(ready).catch(() => {})]).then(() => { ok = true; btn.disabled = false; btn.textContent = 'Tap to start'; btn.classList.add('pulse-b'); btn.focus({ preventScroll: true }); });
    el.addEventListener('click', () => { if (ok) finish(); });
    el.addEventListener('keydown', e => { if (ok && (e.key === 'Enter' || e.key === ' ')) finish(); });
  });
}
