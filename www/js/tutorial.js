// Guided tutorial with a mascot. It highlights real controls with a spotlight ring and an arrow.
// It only needs a way to switch tabs and to read/write one flag, so it cannot affect gameplay code.
import * as G from './state.js';
let nav = () => {}, idx = -1, steps = [], timer = 0;
export const setNav = f => { nav = f; };

const REN = `<svg viewBox="0 0 120 140" class="ren" aria-hidden="true">
  <defs><linearGradient id="rh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs>
  <path d="M18 140c2-26 18-38 42-38s40 12 42 38z" fill="#2a3340"/><path d="M44 102l16 14 16-14" fill="none" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>
  <rect x="52" y="86" width="16" height="18" rx="6" fill="#f2c9a5"/>
  <path d="M22 60c0-30 16-46 38-46s38 16 38 46v14c0 8-6 12-10 12H32c-4 0-10-4-10-12z" fill="url(#rh)"/>
  <ellipse cx="60" cy="64" rx="31" ry="30" fill="#ffdcbf"/>
  <path d="M28 52c6-22 18-28 32-28s28 8 32 28c-10-10-22-14-32-14s-22 4-32 14z" fill="url(#rh)"/>
  <path d="M30 46c8-10 20-14 30-14" fill="none" stroke="#22d3ee" stroke-width="2" opacity=".6"/>
  <rect x="24" y="30" width="72" height="12" rx="6" fill="#3b4656"/><circle cx="44" cy="36" r="8" fill="#5cc8ff" stroke="#1d232b" stroke-width="3"/><circle cx="76" cy="36" r="8" fill="#5cc8ff" stroke="#1d232b" stroke-width="3"/><circle cx="41" cy="33" r="2.5" fill="#fff" opacity=".8"/><circle cx="73" cy="33" r="2.5" fill="#fff" opacity=".8"/>
  <g class="ren-eyes"><ellipse cx="46" cy="66" rx="6" ry="8" fill="#1d232b"/><ellipse cx="74" cy="66" rx="6" ry="8" fill="#1d232b"/><circle cx="48" cy="63" r="2.6" fill="#fff"/><circle cx="76" cy="63" r="2.6" fill="#fff"/><circle cx="44" cy="69" r="1.2" fill="#fff"/><circle cx="72" cy="69" r="1.2" fill="#fff"/></g>
  <ellipse cx="38" cy="78" rx="5" ry="3" fill="#ff9b8a" opacity=".55"/><ellipse cx="82" cy="78" rx="5" ry="3" fill="#ff9b8a" opacity=".55"/>
  <path d="M52 82q8 7 16 0" fill="none" stroke="#8a4b3a" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

const STEPS = () => [
  { text: "Hi, I'm Ren. First, your story. Your uncle passed away and left you his corner shop: a rusty bench, a soldering iron, an empty parts rack and a stack of unpaid bills.", tab: 'home' },
  { text: 'What you have now: ' + G.fmt0(G.get().money) + ' in the till, one workbench, and a neighbourhood that needs a PC shop that actually listens.', tab: 'home' },
  { text: 'What you have to do: take customer orders, buy parts, build or repair the PCs and deliver them. Finish story chapters in More > Story for rewards. Chapter 1 is: build and deliver 3 PCs.', tab: 'home' },
  { text: 'Now let me show you how everything works.', tab: 'home' },
  { text: 'This is your cash, level and the game date. Mail holds customer messages and offers. The gear opens settings.', target: '.hud', tab: 'home' },
  { text: 'Customers post orders here. Accept one to see what they need. Contracts with companies pay more and need several PCs.', target: '.tabs [data-v=orders]', tab: 'orders' },
  { text: 'The order price is what the customer pays and also your parts budget. On the bench a bar shows how much is spent and how much is left.', target: '#main .card', tab: 'orders' },
  { text: 'The shop sells parts. Prices move with the news. Tap the i button on any part for its details. Green means it fits your build.', target: '.tabs [data-v=shop]', tab: 'shop' },
  { text: 'This is the bench. Tap a dashed part, or an area of the board like RAM, M.2 or beside the CPU, to add a part.', target: '#rigwrap', tab: 'bench' },
  { text: 'Pinch or use the buttons to zoom. Small lights on the board turn green when the CPU, memory and graphics are found.', target: '#rigwrap', tab: 'bench' },
  { text: 'Fitting the motherboard, case or CPU opens a quick mini-game by itself: screws and thermal paste. Cables are done from the Assembly card once the PSU is in.', target: '#rigwrap', tab: 'bench' },
  { text: 'When every step is done, press the round power button and watch it boot. Then run a benchmark.', target: '.pwr', tab: 'bench' },
  { text: 'Finished PCs can be delivered, sold or kept in PC storage. When you deliver, sell or lease, the game asks which PC: the bench or storage.', target: '.tabs [data-v=bench]', tab: 'bench' },
  { text: 'The More tab has the repair desk work, PC storage, Market desk, bank and cards, black market, mining room and AI Lab. Check the news before you buy big. Good luck!', target: '.tabs [data-v=more]', tab: 'more' },
];
const root = () => document.getElementById('tut');
function place() {
  const el = root(); if (!el) return; const st = steps[idx]; if (!st) return;
  const t = st.target ? document.querySelector(st.target) : null;
  const ring = el.querySelector('.tutring'), box = el.querySelector('.tutbox'), arrow = el.querySelector('.tutarrow');
  if (t) {
    t.scrollIntoView?.({ block: 'nearest' });
    const r = t.getBoundingClientRect(); const pad = 6;
    ring.style.cssText = `display:block;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${Math.min(r.height, 420) + pad * 2}px`;
    const low = r.top + r.height / 2 > innerHeight * 0.5;
    box.className = 'tutbox ' + (low ? 'top' : 'bottom');
    arrow.style.cssText = `display:block;left:${Math.min(Math.max(r.left + r.width / 2 - 14, 8), innerWidth - 36)}px;top:${low ? r.top - 48 : Math.min(r.bottom + 12, innerHeight - 60)}px`;
    arrow.className = 'tutarrow ' + (low ? 'down' : 'up');
  } else { ring.style.display = 'none'; arrow.style.display = 'none'; box.className = 'tutbox mid'; el.classList.add('dim'); }
  el.classList.toggle('dim', !t);
}
function show() {
  const st = steps[idx]; if (!st) return finish(true);
  nav(st.tab);
  clearTimeout(timer); timer = setTimeout(() => {
    if (st.target && !document.querySelector(st.target)) { if (st.optional || true) { idx++; return show(); } }
    let el = root(); if (!el) { el = document.createElement('div'); el.id = 'tut'; document.body.appendChild(el); }
    const last = idx === steps.length - 1;
    el.innerHTML = `<div class="tutring"></div><div class="tutarrow"><svg viewBox="0 0 28 40"><path d="M14 2v30M4 22l10 12 10-12" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="tutbox bottom"><div class="tutchar">${REN}</div><div class="tutbub"><p>${st.text}</p><div class="tutbtns"><small class="muted">${idx + 1} / ${steps.length}</small><span></span><button class="btn sm ghost" data-tut="skip">Skip</button><button class="btn sm primary" data-tut="next">${last ? 'Done' : 'Next'}</button></div></div></div>`;
    place();
  }, 260);
}
export function start() { steps = STEPS(); idx = 0; show(); }
export function finish(done) { clearTimeout(timer); const el = root(); if (el) el.remove(); idx = -1; if (done) { G.get().tutDone = true; G.save(false); nav('home'); } }
export const active = () => idx >= 0;
// While the tutorial is open the overlay covers the screen, and every other tap, drag, key or scroll is swallowed.
// Only the Next and Skip buttons (and the back button, which skips) get through.
const inside = e => { const t = e.target; return t && t.closest && t.closest('.tutbox'); };
for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'dblclick', 'contextmenu', 'wheel'])
  document.addEventListener(ev, e => { if (active() && !inside(e)) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
document.addEventListener('keydown', e => {
  if (!active() || inside(e)) return;
  e.stopPropagation(); if (e.key === 'Escape') finish(true); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const b = document.querySelector('#tut [data-tut=next]'); if (b) b.focus({ preventScroll: true }); } else if (e.key === 'Tab') { e.preventDefault(); const b = document.querySelector('#tut [data-tut=next]'); if (b) b.focus({ preventScroll: true }); } else e.preventDefault();
}, true);
document.addEventListener('click', e => {
  if (active() && !inside(e)) { e.stopPropagation(); e.preventDefault(); return; }
  const b = e.target.closest && e.target.closest('[data-tut]'); if (!b) return;
  e.stopPropagation(); if (b.dataset.tut === 'skip') finish(true); else { idx++; show(); }
}, true);
addEventListener('resize', () => active() && place());
