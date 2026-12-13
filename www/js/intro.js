// Opening animation: circuit traces draw, a chip powers up, the logo appears, then "tap to start".
import * as audio from './audio.js';
import { markSvg } from './logo.js';
let el = null;
export const introActive = () => !!el;
export function skipIntro() { if (el && el._skip) el._skip(); }

export function runIntro({ ready = Promise.resolve(), reduce = false } = {}) {
  return new Promise(resolve => {
    el = document.createElement('div'); el.id = 'intro'; el.className = reduce ? 'rm-intro' : '';
    el.innerHTML = `<div class="in-wrap">${markSvg({ cls: 'in-mark', animate: true })}
      <h1 class="in-logo"><span>R</span><span>i</span><span>g</span><span class="a">s</span><span class="a">m</span><span class="a">i</span><span class="a">t</span><span class="a">h</span></h1>
      <p class="in-tag">Build it. Break it. Fix it.</p>
      <div class="in-load"><i></i></div><button class="in-start" disabled>Loading</button></div>`;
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
