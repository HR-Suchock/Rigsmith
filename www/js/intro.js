// Opening animation: the mark draws itself, the name appears, then the game starts on its own. A tap skips it.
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
      <div class="in-load"><i></i></div></div>`;
    document.body.appendChild(el);
    let done = false;
    const finish = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => { el.remove(); el = null; resolve(); }, reduce ? 40 : 520); };
    el._skip = finish;
    audio.play('intro'); // plays at once where the WebView allows it, otherwise after the first touch
    el.addEventListener('pointerdown', () => { audio.unlock(); });
    const minWait = new Promise(r => setTimeout(r, reduce ? 250 : 2900));
    const cap = new Promise(r => setTimeout(r, 6000)); // never hold the player for a slow network
    Promise.all([minWait, Promise.race([Promise.resolve(ready).catch(() => {}), cap])]).then(finish);
    el.addEventListener('click', finish);
  });
}
