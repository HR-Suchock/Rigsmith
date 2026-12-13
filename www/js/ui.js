import * as G from './state.js';
import { CATS, BY_ID, byCat, TIERS, SLOTS } from './parts.js';
import { fitReason, totalRam } from './compat.js';
import { boot, benchmark, thermals, GAMES, rating } from './sim.js';
import { renderRig } from './rig.js';
import { play, setSound } from './audio.js';
import { playDust, playPaste } from './minigames.js';
import { refreshFeed, ddgRefresh, feedUrl } from './prices.js';
import { APP_VERSION } from './config.js';

const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ui = { tab: 'home', bench: 'build', more: 'inv', cat: 'gpu', q: '', sort: 'price', fit: false };
let sheet = null;

const IC = {
  home: '<path d="M4 11l8-7 8 7v9H5z"/>', orders: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
  bench: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9z"/>', shop: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="10" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  more: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
  case: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="8" r="2"/><path d="M9 16h6"/>', mobo: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8" y="8" width="5" height="5"/><path d="M16 8v8"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>', cooler: '<circle cx="12" cy="12" r="8"/><path d="M12 12l4-4M12 12l-4-4M12 12v6"/>',
  ram: '<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M6 16v2M10 16v2M14 16v2M18 16v2M7 11h2M12 11h2"/>', gpu: '<rect x="2" y="7" width="20" height="9" rx="2"/><circle cx="8" cy="11.5" r="2.5"/><circle cx="15" cy="11.5" r="2.5"/><path d="M5 19h6"/>',
  psu: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M13 8l-3 4h4l-3 4"/>', drive: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', check: '<path d="M5 12l5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const ico = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const LABEL = { case: 'Case', mobo: 'Motherboard', cpu: 'Processor', cooler: 'CPU cooler', ram: 'Memory', gpu: 'Graphics card', psu: 'Power supply', drive: 'Storage' };
const gb = n => (n >= 1000 ? n / 1000 + ' TB' : n + ' GB');
export function spec(p) {
  switch (p.cat) {
    case 'cpu': return `${p.socket} · ${p.cores}C/${p.threads}T · ${p.tdp} W`;
    case 'mobo': return `${p.socket} · ${p.ram} · ${p.form} · ${p.m2}× M.2`;
    case 'ram': return `${p.type} · ${p.gb} GB · ${p.mhz} MHz`;
    case 'gpu': return `${p.vram} GB · ${p.len} mm · ${p.power} W`;
    case 'psu': return `${p.watts} W · ${p.eff} · ${p.form}`;
    case 'drive': return `${p.kind === 'NVME' ? 'NVMe' : p.kind} · ${gb(p.gb)} · ${p.speed} MB/s`;
    case 'cooler': return `${p.type === 'aio' ? p.size + ' mm liquid' : 'Air · ' + p.size + ' mm tall'} · ${p.rating} W`;
    case 'case': return `${p.forms.join('/')} · GPU ≤ ${p.maxGpu} mm`;
  }
}

// ---------- plumbing ----------
export function toast(msg, kind = 'info') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.setAttribute('role', 'status'); t.textContent = msg;
  document.getElementById('toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000);
}
G.hooks.toast = toast; G.hooks.sfx = play;
const openSheet = (title, render) => { sheet = { title, render }; paintSheet(); };
const closeSheet = () => { sheet = null; paintSheet(); };
function paintSheet() {
  const el = document.getElementById('sheet');
  if (!sheet) { el.innerHTML = ''; el.classList.remove('open'); document.body.classList.remove('noscroll'); return; }
  el.classList.add('open'); document.body.classList.add('noscroll');
  const keep = el.querySelector('.sheet-body'); const st = keep ? keep.scrollTop : 0;
  el.innerHTML = `<div class="scrim" data-act="close"></div><section class="sheet-card" role="dialog" aria-modal="true" aria-label="${esc(sheet.title)}"><header><h2>${esc(sheet.title)}</h2><button class="icon-btn" data-act="close" aria-label="Close">${ico('x')}</button></header><div class="sheet-body">${sheet.render()}</div></section>`;
  const nb = el.querySelector('.sheet-body'); if (nb) nb.scrollTop = st;
}
let rafPending = false;
export function render() {
  if (rafPending) return; rafPending = true;
  requestAnimationFrame(() => { rafPending = false; paint(); });
}
function paint() {
  const S = G.get();
  const main = app.querySelector('main'); const st = main ? main.scrollTop : 0;
  const [xp, xn] = G.xpInto();
  const inc = G.incomePerMin();
  app.innerHTML = `<header class="hud"><div class="brand"><b>Rig</b>smith</div><div class="hud-r"><div class="money" aria-label="Cash">${esc(G.fmt(S.money))}${inc ? `<small>+${esc(G.fmt(inc))}/min</small>` : ''}</div><div class="lvl" title="Level ${G.level()}"><span>Lv ${G.level()}</span><i style="--p:${Math.round(xp / xn * 100)}%"></i></div></div></header>
  <main id="main" tabindex="-1">${views[ui.tab]()}</main>
  <nav class="tabs" aria-label="Main">${[['home', 'Home'], ['orders', 'Orders'], ['bench', 'Bench'], ['shop', 'Shop'], ['more', 'More']].map(([k, l]) => `<button data-act="tab" data-v="${k}" class="${ui.tab === k ? 'on' : ''}" aria-current="${ui.tab === k}">${ico(k)}<span>${l}</span>${k === 'orders' && S.activeId ? '<em></em>' : ''}</button>`).join('')}</nav>`;
  const nm = app.querySelector('main'); if (nm) nm.scrollTop = st;
  if (sheet) paintSheet();
}
const card = (h, cls = '') => `<section class="card ${cls}">${h}</section>`;
const chip = (t, k = '') => `<span class="chip ${k}">${t}</span>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;

// ---------- HOME ----------
function homeView() {
  const S = G.get(), j = G.activeJob(), ev = G.marketEvent();
  let h = '';
  if (S.stats.built + S.stats.repaired === 0) h += card(`<h2>Welcome to your workshop</h2><ol class="steps"><li>Open <b>Orders</b> and accept a customer job.</li><li>Visit the <b>Shop</b> and buy parts. The shop tells you what fits.</li><li>Assemble on the <b>Bench</b>, power on and benchmark.</li><li>Deliver for cash, then upgrade your shop.</li></ol>`, 'hero');
  if (j) h += card(`<div class="row"><div><h3>Current order</h3><p><b>${esc(j.title)}</b> for ${esc(j.client)}</p></div>${chip(G.fmt(j.pay), 'gold')}</div><button class="btn primary wide" data-act="tab" data-v="bench">${j.kind === 'repair' ? 'Open repair desk' : 'Go to the bench'}</button>`);
  else h += card(`<h3>No active order</h3><p class="muted">${S.jobs.length} customers are waiting.</p><button class="btn primary wide" data-act="tab" data-v="orders">Browse orders</button>`);
  if (G.dailyReady()) h += card(`<div class="row"><div><h3>Daily bonus ready</h3><p class="muted">Streak: day ${Math.min(7, S.daily.streak + 1)}</p></div><button class="btn gold" data-act="daily">Claim</button></div>`);
  h += card(`<h3>Market news</h3><p>${ev ? esc(ev.text) : 'Prices are calm this week.'}</p><p class="muted small">Prices ${S.feed.updated ? 'synced from ' + esc(S.feed.source) + ' · ' + new Date(S.feed.updated).toLocaleDateString() : 'use catalogue values'}</p>`);
  h += card(`<h3>Your shop</h3><div class="grid3"><div><b>${S.stats.built}</b><small>PCs built</small></div><div><b>${S.stats.repaired}</b><small>Repairs</small></div><div><b>${S.stats.best || '–'}</b><small>Best score</small></div></div>`);
  return h;
}

// ---------- ORDERS ----------
function orderCard(j, active) {
  const S = G.get(), left = Math.max(0, j.exp - G.day());
  const reqs = j.kind === 'build' ? `<ul class="reqs"><li>CPU index ≥ ${j.req.cpu}</li><li>GPU index ≥ ${j.req.gpu}</li><li>${j.req.ram} GB RAM</li><li>${gb(j.req.storage)} SSD</li></ul>` : `<p class="muted">Symptom: ${esc(j.brief)}</p>`;
  return card(`<div class="row"><div><h3>${esc(j.title)}</h3><p class="muted small">${esc(j.client)} · ${esc(j.persona)}</p></div><div class="right">${chip(G.fmt(j.pay), 'gold')}<small class="muted">${j.kind === 'repair' ? 'Repair' : 'Build'} · T${j.tier}</small></div></div>${reqs}<div class="row"><small class="muted">${active ? 'In progress' : left + ' day' + (left === 1 ? '' : 's') + ' left'} · +${j.xp} XP</small>${active ? `<button class="btn" data-act="drop">Drop</button>` : `<button class="btn primary" data-act="accept" data-id="${j.id}" ${S.activeId ? 'disabled' : ''}>Accept</button>`}</div>`, active ? 'active' : '');
}
function ordersView() {
  const S = G.get(), a = G.activeJob(); G.ensureJobs();
  let h = '<h2 class="sec">Orders</h2>';
  if (a) h += orderCard(a, true);
  const open = S.jobs.filter(j => j.id !== S.activeId);
  h += `<p class="muted small">Board slots: ${open.length}/${3 + S.up.bench} · New customers walk in as days pass (a day is 15 minutes).</p>`;
  h += open.map(j => orderCard(j, false)).join('') || card('<p class="muted">No customers right now. Check back soon.</p>');
  return h;
}

// ---------- BENCH ----------
function slotRows(b) {
  const g = u => G.invPart(u);
  const row = (slot, arr) => `<div class="slot ${arr.length ? 'on' : ''}" data-act="slot" data-slot="${slot}" tabindex="0" role="button">${ico(slot)}<div><b>${LABEL[slot]}</b><small>${arr.length ? arr.map(p => esc(p.name)).join(' + ') : 'Empty. Tap to install'}</small></div><span>${arr.length ? '✓' : '+'}</span></div>`;
  return SLOTS.map(s => row(s, s === 'ram' ? b.ram.map(g).filter(Boolean) : s === 'drive' ? b.drives.map(g).filter(Boolean) : b[s] ? [g(b[s])] : [])).join('');
}
function benchView() {
  const seg = `<div class="seg">${[['build', 'Build'], ['repair', 'Repair desk']].map(([k, l]) => `<button data-act="benchtab" data-v="${k}" class="${ui.bench === k ? 'on' : ''}">${l}${k === 'repair' && G.activeJob() && G.activeJob().kind === 'repair' ? ' •' : ''}</button>`).join('')}</div>`;
  return seg + (ui.bench === 'repair' ? repairView() : buildView());
}
function buildView() {
  const S = G.get(), b = S.build, v = G.view(), j = G.activeJob();
  const ex = G.benchExtra(), t = thermals(v, ex), draw = G.buildDraw();
  let h = '';
  if (j && j.kind === 'build') {
    const bm = benchmark(v, ex), c = G.checkReq(j, v, bm);
    h += card(`<div class="row"><div><h3>${esc(j.title)}</h3><p class="muted small">for ${esc(j.client)}</p></div>${chip(G.fmt(j.pay), 'gold')}</div><ul class="check">${c.rows.map(([l, ok]) => `<li class="${ok ? 'ok' : ''}">${ico(ok ? 'check' : 'x')}${esc(l)}</li>`).join('')}</ul>`, 'active');
  }
  h += `<div class="rigwrap">${renderRig(v, { powered: b.powered, dust: b.dust })}</div>`;
  h += `<div class="stats"><div><small>Draw</small><b>${draw} W</b></div><div><small>PSU</small><b class="${v.psu && v.psu.watts < draw ? 'bad' : ''}">${v.psu ? v.psu.watts + ' W' : '–'}</b></div><div><small>Temp °C</small><b class="${t.cpu > 90 || t.gpu > 90 ? 'bad' : ''}">${v.cpu ? t.cpu : '–'} / ${v.gpu ? t.gpu : '–'}</b></div><div><small>RAM</small><b>${totalRam(v) || '–'} GB</b></div></div>`;
  h += `<div class="btns"><button class="btn primary" data-act="power">${b.powered ? '⟳ Restart' : '⏻ Power on'}</button><button class="btn" data-act="bench-run">Benchmark</button><button class="btn" data-act="tune">Overclock</button><button class="btn" data-act="paste">Paste</button></div>`;
  if (j && j.kind === 'build') h += `<button class="btn gold wide" data-act="deliver">Deliver to ${esc(j.client)}</button>`;
  h += `<h3 class="sec">Parts</h3><div class="slots">${slotRows(b)}</div><button class="btn wide ghost" data-act="teardown">Take everything apart</button>`;
  return h;
}

// repair desk
function repairView() {
  const j = G.activeJob();
  if (!j || j.kind !== 'repair') return card('<h3>No repair job</h3><p class="muted">Accept a repair order, then bring the PC here to diagnose it.</p><button class="btn primary wide" data-act="tab" data-v="orders">Browse orders</button>');
  const S = G.get(), f = G.FAULTS[j.fault], v = G.repairPC(j), L = S.up.tool;
  const o = { dust: j.fault === 'dust' ? 1 : 0.08, tilt: j.fault === 'gpu_unseated', deadFan: j.fault === 'fan_dead', deadPsu: j.fault === 'psu_dead', powered: false };
  let h = card(`<div class="row"><div><h3>${esc(j.client)}'s PC</h3><p class="muted small">${esc(j.persona)} · repair</p></div>${chip(G.fmt(j.pay), 'gold')}</div><p>${esc(j.brief)}</p>`, 'active');
  h += `<div class="rigwrap">${renderRig(v, o)}</div>`;
  h += `<h3 class="sec">Diagnose <small class="muted">${j.rep.clues.length} test(s) · ${j.rep.wrong} wrong fix(es)</small></h3><p class="muted small">Fewer tests and no wrong fixes earn more stars.</p><div class="tools">`;
  h += G.TOOLS.map(t => { const lock = t.lvl > L, used = j.rep.used[t.id]; const clue = j.rep.clues.find(c => c.tool === t.id); return `<button class="tool ${used ? 'used' : ''}" data-act="tool" data-id="${t.id}" ${lock || used ? 'disabled' : ''}>${lock ? ico('lock') : ''}<b>${t.name}</b><small>${lock ? 'Needs toolkit upgrade ' + t.lvl : used ? esc(clue.text) : esc(t.desc)}</small></button>`; }).join('') + '</div>';
  h += `<h3 class="sec">Fix it</h3><div class="slots">${G.REPAIR_ACTIONS.map(a => `<div class="slot on" data-act="fix" data-id="${a.id}" tabindex="0" role="button"><div><b>${esc(a.label)}</b><small>${a.cat ? 'Uses a part' : a.mini ? 'Mini-game' : 'Free'}</small></div><span>›</span></div>`).join('')}</div>`;
  return h;
}

// ---------- SHOP ----------
function shopList() {
  const S = G.get(), v = G.view();
  let items = byCat(ui.cat).filter(p => !ui.q || p.name.toLowerCase().includes(ui.q.toLowerCase()));
  const why = p => (ui.cat === 'case' ? fitReason(v, 'case', p) : fitReason(v, ui.cat, p));
  const anyBuild = SLOTS.some(s => (s === 'ram' ? v.ram.length : s === 'drive' ? v.drives.length : v[s]));
  if (ui.fit && anyBuild) items = items.filter(p => !why(p));
  const key = { price: p => G.priceUSD(p.id), name: p => p.name, perf: p => -(p.perf || p.gb || p.watts || p.rating || p.maxGpu || 0) }[ui.sort];
  items.sort((a, b) => (key(a) > key(b) ? 1 : -1));
  return items.map(p => {
    const own = S.inv.filter(i => i.pid === p.id).length, tr = G.trend(p.id), r = anyBuild ? why(p) : null;
    return `<article class="part"><div class="pimg">${ico(p.cat)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small>${anyBuild ? `<small class="${r ? 'bad' : 'good'}">${r ? '✗ ' + esc(r) : '✓ Fits your build'}</small>` : ''}${own ? `<small class="muted">You own ${own}</small>` : ''}</div><div class="pbuy"><b>${esc(G.fmt(G.priceUSD(p.id)))}</b>${tr ? `<small class="${tr > 0 ? 'bad' : 'good'}">${tr > 0 ? '▲' : '▼'} ${Math.abs(tr).toFixed(0)}</small>` : ''}<button class="btn primary sm" data-act="buy" data-id="${p.id}">Buy</button></div></article>`;
  }).join('') || '<p class="muted">Nothing matches.</p>';
}
function shopView() {
  return `<h2 class="sec">Parts shop</h2><div class="chips" role="tablist">${CATS.map(c => `<button class="cat ${ui.cat === c.id ? 'on' : ''}" data-act="cat" data-v="${c.id}">${ico(c.id)}${c.label}</button>`).join('')}</div>
  <div class="tools-row"><input id="q" type="search" placeholder="Search parts" value="${esc(ui.q)}" aria-label="Search parts"><select id="sort" aria-label="Sort"><option value="price" ${ui.sort === 'price' ? 'selected' : ''}>Price</option><option value="perf" ${ui.sort === 'perf' ? 'selected' : ''}>Power</option><option value="name" ${ui.sort === 'name' ? 'selected' : ''}>Name</option></select></div>
  <label class="check-row"><input type="checkbox" id="fit" ${ui.fit ? 'checked' : ''}> Only parts that fit my current build</label>
  <div id="plist">${shopList()}</div><p class="muted small">Prices follow the live market feed and move a little every game day.</p>`;
}

// ---------- MORE ----------
function moreView() {
  const seg = [['inv', 'Inventory'], ['up', 'Upgrades'], ['market', 'Market'], ['stats', 'Progress'], ['settings', 'Settings']];
  return `<div class="seg scroll">${seg.map(([k, l]) => `<button data-act="moretab" data-v="${k}" class="${ui.more === k ? 'on' : ''}">${l}</button>`).join('')}</div>` + ({ inv: invView, up: upView, market: marketView, stats: statsView, settings: settingsView }[ui.more])();
}
function invView() {
  const S = G.get();
  if (!S.inv.length) return card('<h3>Your rack is empty</h3><p class="muted">Buy parts in the shop. Parts you own show up here and can be installed on the bench.</p>');
  let h = `<p class="muted small">Rack ${S.inv.length}/${G.rackCap()}</p>`;
  for (const c of CATS) {
    const its = S.inv.filter(i => BY_ID[i.pid].cat === c.id); if (!its.length) continue;
    h += `<h3 class="sec">${c.label}</h3>` + its.map(i => { const p = BY_ID[i.pid], inst = G.isInstalled(i.uid); return `<article class="part"><div class="pimg">${ico(p.cat)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small><small class="muted">Condition ${Math.round(i.cond)}%${inst ? ' · installed' : ''}</small></div><div class="pbuy"><b>${esc(G.fmt(G.sellUSD(i)))}</b><button class="btn sm" data-act="sell" data-id="${i.uid}" ${inst ? 'disabled' : ''}>Sell</button></div></article>`; }).join('');
  }
  return h;
}
function upView() {
  const S = G.get(); let h = '<h3 class="sec">Workshop</h3>';
  for (const [k, u] of Object.entries(G.UPG)) {
    const lv = S.up[k], maxed = lv >= u.max;
    h += card(`<div class="row"><div><h3>${u.name} <small class="muted">Lv ${lv}/${u.max}</small></h3><p class="muted small">${u.desc}</p></div><button class="btn primary" data-act="upgrade" data-id="${k}" ${maxed ? 'disabled' : ''}>${maxed ? 'Maxed' : esc(G.fmt(u.costs[lv]))}</button></div>`);
  }
  h += `<h3 class="sec">Staff <small class="muted">earn while you're away (up to 6 h)</small></h3>`;
  h += G.TECHS.map((t, i) => card(`<div class="row"><div><h3>${t.name} <small class="muted">×${S.techs[i]}</small></h3><p class="muted small">+${esc(G.fmt(t.rate))}/min each · needs level ${t.lvl}</p></div><button class="btn primary" data-act="hire" data-id="${i}" ${G.level() < t.lvl || S.techs[i] >= 8 ? 'disabled' : ''}>${esc(G.fmt(G.techCost(i)))}</button></div>`)).join('');
  return h;
}
function spark(vals, w = 90, h = 26) {
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="${vals.map((x, i) => `${(i / (vals.length - 1)) * w},${h - 2 - ((x - mn) / r) * (h - 4)}`).join(' ')}"/></svg>`;
}
function marketView() {
  const d = G.day(), ev = G.marketEvent(); let h = card(`<h3>This week</h3><p>${ev ? esc(ev.text) : 'Calm market.'}</p>`);
  const movers = byCat(ui.cat === 'case' ? 'gpu' : ui.cat);
  h += `<div class="chips">${CATS.map(c => `<button class="cat ${ui.cat === c.id ? 'on' : ''}" data-act="cat" data-v="${c.id}">${ico(c.id)}${c.label}</button>`).join('')}</div>`;
  h += movers.map(p => { const hist = []; for (let i = 14; i >= 0; i--) hist.push(G.priceUSD(p.id, Math.max(0, d - i))); const ch = hist[14] - hist[0]; return `<article class="part"><div class="pinfo"><b>${esc(p.name)}</b><small class="muted">${ch >= 0 ? '▲' : '▼'} ${esc(G.fmt(Math.abs(ch)))} over 14 days</small></div><div class="pbuy ${ch > 0 ? 'bad' : 'good'}">${spark(hist)}<b>${esc(G.fmt(hist[14]))}</b></div></article>`; }).join('');
  return h;
}
function statsView() {
  const S = G.get(); const st = S.stats;
  return card(`<div class="grid3"><div><b>${st.built}</b><small>PCs built</small></div><div><b>${st.repaired}</b><small>Repairs</small></div><div><b>${st.best || '–'}</b><small>Best score</small></div><div><b>${esc(G.fmt(st.earned))}</b><small>Earned</small></div><div><b>${st.burned}</b><small>Parts burned</small></div><div><b>${st.crashes}</b><small>Crashes</small></div></div>`)
    + `<h3 class="sec">Achievements</h3>` + G.ACH.map(a => `<div class="ach ${S.ach[a.id] ? 'got' : ''}">${ico(S.ach[a.id] ? 'check' : 'lock')}<div><b>${a.name}</b><small>${a.desc}</small></div></div>`).join('');
}
function settingsView() {
  const S = G.get(), f = S.feed;
  return card(`<h3>Display</h3><div class="row"><span>Currency</span><div class="seg tight"><button data-act="cur" data-v="USD" class="${S.settings.cur === 'USD' ? 'on' : ''}">USD $</button><button data-act="cur" data-v="BDT" class="${S.settings.cur === 'BDT' ? 'on' : ''}">BDT ৳</button></div></div><div class="row"><span>Sound</span><button class="btn sm" data-act="sound">${S.settings.sound ? 'On' : 'Off'}</button></div>`)
    + card(`<h3>Live prices</h3><p class="muted small">Source: ${esc(f.source)} · ${f.updated ? new Date(f.updated).toLocaleString() : 'never'}<br>1 USD = ${f.fx} BDT</p><p class="muted small">A GitHub workflow searches DuckDuckGo for every part price every two days and publishes it. The app downloads that file.</p><label class="field">Price feed URL<input id="feed" value="${esc(feedUrl())}" placeholder="https://raw.githubusercontent.com/you/repo/main/www/data/prices.json"></label><div class="btns"><button class="btn primary" data-act="feed">Refresh prices</button><button class="btn" data-act="ddg">Search DuckDuckGo now</button></div>`)
    + card(`<h3>Save data</h3><div class="btns"><button class="btn" data-act="export">Export</button><button class="btn" data-act="import">Import</button><button class="btn danger" data-act="reset">Reset</button></div>`)
    + card(`<h3>About</h3><p class="muted small">Rigsmith ${APP_VERSION}. An original PC building and repair game. No ads. No purchases. Works offline.</p>`);
}

const views = { home: homeView, orders: ordersView, bench: benchView, shop: shopView, more: moreView };

// ---------- sheets / flows ----------
function pickerSheet(slot) {
  const S = G.get(), b = S.build;
  const cat = slot; const label = LABEL[slot];
  openSheet(label, () => {
    const v = G.view();
    const inst = slot === 'ram' ? b.ram : slot === 'drive' ? b.drives : b[slot] ? [b[slot]] : [];
    let h = inst.length ? '<h4>Installed</h4>' + inst.map(u => { const p = G.invPart(u); return `<article class="part"><div class="pimg">${ico(cat)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div><div class="pbuy"><button class="btn sm danger" data-act="unslot" data-slot="${slot}" data-id="${u}">Remove</button></div></article>`; }).join('') : '';
    const own = S.inv.filter(i => BY_ID[i.pid].cat === cat && !G.isInstalled(i.uid));
    h += '<h4>In your rack</h4>';
    h += own.length ? own.map(i => { const p = BY_ID[i.pid], r = fitReason(v, slot, p); return `<article class="part"><div class="pimg">${ico(cat)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small>${r ? `<small class="bad">✗ ${esc(r)}</small>` : '<small class="good">✓ Fits</small>'}</div><div class="pbuy"><button class="btn primary sm" data-act="install" data-slot="${slot}" data-id="${i.uid}" ${r ? 'disabled' : ''}>Install</button></div></article>`; }).join('')
      : `<p class="muted">You don't own any ${label.toLowerCase()} parts.</p><button class="btn primary wide" data-act="shopfor" data-v="${cat}">Open the shop</button>`;
    return h;
  });
}
function runBoot() {
  const S = G.get(), v = G.view(), ex = G.benchExtra(), r = boot(v, ex); let n = 0; S.build.powered = false; play('power');
  const total = r.steps.length;
  openSheet('Power on', () => {
    const done = n >= total;
    return `<ul class="post">${r.steps.slice(0, n).map(s => `<li class="${s.ok ? 'ok' : 'no'}">${ico(s.ok ? 'check' : 'x')}${esc(s.label)}</li>`).join('')}</ul>` +
      (done ? (r.ok ? `<div class="result good"><h3>Booted</h3><p>Everything checks out. Your PC is up and running. Run a benchmark to see what it can do.</p></div>` : `<div class="result bad"><h3>${esc(r.failure.title)}</h3><p>${esc(r.failure.hint)}</p></div>`) + '<button class="btn primary wide" data-act="close">OK</button>' : '<p class="muted">Running self-test…</p>');
  });
  const iv = setInterval(() => {
    if (!sheet) return clearInterval(iv);
    const st = r.steps[n]; n++; play(st && st.ok ? 'post' : 'err');
    if (n >= total || (st && !st.ok)) { n = total; clearInterval(iv); S.build.powered = r.ok; if (r.ok) play('cash'); else play('crash'); G.save(); }
    paintSheet(); render();
  }, 340);
  // stop at first failure
  const orig = r.steps.findIndex(s => !s.ok); if (orig >= 0) r.steps.length = orig + 1;
}
function runBench() {
  const S = G.get(), v = G.view(), ex = G.benchExtra(); const pre = boot(v, ex);
  if (!pre.ok) return toastBoot(pre);
  let p = 0, res = null; const phases = ['Warming up', 'Stressing CPU', 'Rendering test scene', 'Running game suite', 'Collecting results'];
  openSheet('Benchmark', () => res ? benchResult(res) : `<p>${phases[Math.min(phases.length - 1, Math.floor(p / 20))]}…</p>${bar(p)}`);
  const iv = setInterval(() => {
    if (!sheet) return clearInterval(iv);
    p += 4; play('post');
    if (p >= 100) {
      clearInterval(iv); res = benchmark(v, ex); G.get().build.powered = res.outcome === 'stable';
      if (res.outcome === 'stable') { S.stats.best = Math.max(S.stats.best, res.score); play('cash'); }
      else if (res.outcome === 'burnout') { play('pop'); S.stats.burned++; const slot = res.culprit; const uid = S.build[slot]; if (uid) { G.remove(slot, uid); S.inv = S.inv.filter(i => i.uid !== uid); } }
      else { play('crash'); S.stats.crashes++; }
      G.check(); G.save();
    }
    paintSheet();
  }, 90);
}
const toastBoot = r => { G.toast(r.failure ? r.failure.title + ': ' + r.failure.hint : 'Cannot boot', 'bad'); play('err'); };
function benchResult(r) {
  if (r.outcome !== 'stable') {
    const m = { crash: ['Blue screen', `The overclock was unstable. Lower the ${r.culprit.toUpperCase()} offset.`], overheat: ['Thermal shutdown', 'Something hit 100 °C. Improve cooling, add paste, or lower the overclock.'], psu: ['Power supply tripped', `The load needs about ${r.draw} W. Fit a stronger PSU.`], burnout: ['Smoke! A part burned out', `Your ${r.culprit.toUpperCase()} was pushed far past its limit and died. It has been removed from your rack.`] }[r.outcome];
    return `<div class="result bad"><h3>${m[0]}</h3><p>${m[1]}</p></div><button class="btn primary wide" data-act="close">OK</button>`;
  }
  const rows = GAMES.map(g => `<tr><td>${g.name}</td>${[1080, 1440, 2160].map(x => `<td class="${r.fps[g.id][x] >= 60 ? 'good' : r.fps[g.id][x] < 30 ? 'bad' : ''}">${r.fps[g.id][x]}</td>`).join('')}</tr>`).join('');
  return `<div class="score"><small>Rigmark score</small><b>${r.score.toLocaleString()}</b><span>${rating(r.score)}</span></div><div class="stats"><div><small>CPU temp</small><b>${r.temps.cpu}°</b></div><div><small>GPU temp</small><b>${r.temps.gpu}°</b></div><div><small>Draw</small><b>${r.draw} W</b></div><div><small>Boot</small><b>${r.loadSec}s</b></div></div>${r.throttled ? '<p class="bad">Thermal throttling cost you performance.</p>' : ''}<table class="fps"><thead><tr><th>Game</th><th>1080p</th><th>1440p</th><th>4K</th></tr></thead><tbody>${rows}</tbody></table><button class="btn primary wide" data-act="close">Done</button>`;
}
function tuneSheet() {
  const S = G.get(), b = S.build, v = G.view();
  openSheet('Overclock', () => {
    const cpuOk = v.cpu && !v.cpu.locked && v.mobo && v.mobo.oc;
    const why = !v.cpu ? 'Install a CPU first.' : v.cpu.locked ? 'This CPU is locked.' : !v.mobo.oc ? 'This motherboard cannot overclock.' : '';
    const t = thermals(v, G.benchExtra());
    return `<p class="muted small">Every chip is different. Push too far and it crashes. Push much too far and it burns out for good.</p>
    <label class="field">CPU offset: <b id="ocv-c">+${Math.round(b.oc.cpu * 100)}%</b><input type="range" min="0" max="15" step="1" value="${Math.round(b.oc.cpu * 100)}" data-oc="cpu" ${cpuOk ? '' : 'disabled'}></label>${cpuOk ? '' : `<p class="bad small">${why}</p>`}
    <label class="field">GPU offset: <b id="ocv-g">+${Math.round(b.oc.gpu * 100)}%</b><input type="range" min="0" max="15" step="1" value="${Math.round(b.oc.gpu * 100)}" data-oc="gpu" ${v.gpu ? '' : 'disabled'}></label>
    <div class="stats"><div><small>Draw</small><b>${G.buildDraw()} W</b></div><div><small>CPU °C</small><b>${v.cpu ? t.cpu : '–'}</b></div><div><small>GPU °C</small><b>${v.gpu ? t.gpu : '–'}</b></div></div>
    <button class="btn primary wide" data-act="bench-run">Stress test</button>`;
  });
}
async function pasteFlow() {
  const S = G.get(); if (!S.build.cpu) return G.toast('Install a CPU first', 'warn');
  const q = await playPaste(); S.build.pasteQ = q; G.save(); G.toast(q > 0.95 ? 'Perfect paste job' : 'Paste applied', 'good');
}
function repairPick(actionId) {
  const a = G.REPAIR_ACTIONS.find(x => x.id === actionId), S = G.get(); const cands = G.repairCandidates(a.cat);
  openSheet(a.label, () => {
    const own = S.inv.filter(i => BY_ID[i.pid].cat === a.cat && cands.some(c => c.id === i.pid) && !G.isInstalled(i.uid));
    let h = '<p class="muted small">The customer pays your parts back plus 15% if this is the real fault. Otherwise the part is on you.</p><h4>From your rack</h4>';
    h += own.length ? own.map(i => { const p = BY_ID[i.pid]; return `<article class="part"><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div><div class="pbuy"><button class="btn primary sm" data-act="usepart" data-id="${actionId}" data-uid="${i.uid}">Use</button></div></article>`; }).join('') : '<p class="muted">Nothing suitable in your rack.</p>';
    h += '<h4>Buy new</h4>' + cands.slice().sort((x, y) => G.priceUSD(x.id) - G.priceUSD(y.id)).slice(0, 6).map(p => `<article class="part"><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div><div class="pbuy"><b>${esc(G.fmt(G.priceUSD(p.id)))}</b><button class="btn sm" data-act="usepart" data-id="${actionId}" data-pid="${p.id}">Buy &amp; fit</button></div></article>`).join('');
    return h;
  });
}
async function doFix(id, ref) {
  const a = G.REPAIR_ACTIONS.find(x => x.id === id), j = G.activeJob();
  if (a.mini === 'dust') { const c = await playDust(j.fault === 'dust' ? 1 : 0.4); if (c < 0.6) return G.toast('Still dusty. Give it another go', 'warn'); }
  if (a.mini === 'paste') { const q = await playPaste(); if (q < 0.6) return G.toast('Bad paste job. Try again', 'warn'); }
  const r = G.doRepair(id, ref || {}); closeSheet();
  if (!r) return;
  if (!r.right) G.toast('That was not the fault. Keep investigating.', 'bad');
  else openSheet('Fixed!', () => `<div class="result good"><h3>${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</h3><p>Customer paid ${esc(G.fmt(r.pay))}.</p></div><button class="btn primary wide" data-act="close">Nice</button>`);
}
function textSheet(title, body, actionHtml = '') { openSheet(title, () => body + actionHtml); }

// ---------- events ----------
const acts = {
  close: () => closeSheet(),
  tab: e => { ui.tab = e.v; render(); },
  benchtab: e => { ui.bench = e.v; render(); },
  moretab: e => { ui.more = e.v; render(); },
  cat: e => { ui.cat = e.v; render(); },
  shopfor: e => { closeSheet(); ui.cat = e.v; ui.tab = 'shop'; render(); },
  buy: e => { if (G.buy(e.id)) G.toast('Bought ' + BY_ID[e.id].name, 'good'); },
  sell: e => { G.sell(e.id); },
  accept: e => { if (G.accept(+e.id)) { const j = G.activeJob(); ui.tab = 'bench'; ui.bench = j.kind === 'repair' ? 'repair' : 'build'; render(); } },
  drop: () => G.drop(),
  daily: () => { const n = G.claimDaily(); if (n) G.toast('Daily bonus: ' + G.fmt(n), 'good'); },
  slot: e => pickerSheet(e.slot),
  install: e => { if (G.install(e.slot, e.id)) { closeSheet(); } },
  unslot: e => { G.remove(e.slot, e.id); paintSheet(); },
  power: () => runBoot(), 'bench-run': () => runBench(), tune: () => tuneSheet(), paste: () => pasteFlow(),
  teardown: () => { if (confirm('Take the whole build apart? Parts stay in your rack.')) G.teardown(); },
  deliver: () => { if (G.deliverBuild()) { ui.bench = 'build'; } },
  tool: e => G.useTool(e.id),
  fix: e => { const a = G.REPAIR_ACTIONS.find(x => x.id === e.id); if (a.cat) repairPick(e.id); else doFix(e.id); },
  usepart: e => doFix(e.id, e.uid ? { uid: e.uid } : { pid: e.pid }),
  upgrade: e => G.upgrade(e.id), hire: e => G.hire(+e.id),
  cur: e => { G.get().settings.cur = e.v; G.save(); },
  sound: () => { const s = G.get().settings; s.sound = !s.sound; setSound(s.sound); G.save(); },
  feed: async () => { const u = document.getElementById('feed'); if (u) { G.get().settings.feed = u.value.trim(); } const r = await refreshFeed(); G.toast(r.ok ? `Prices updated from ${r.label} (${r.n} changed)` : 'Could not reach the price feed', r.ok ? 'good' : 'bad'); },
  ddg: async () => { G.toast('Searching DuckDuckGo…'); const r = await ddgRefresh(ui.cat === 'case' ? 'gpu' : ui.cat, (i, n, name) => { }); G.toast(r.ok ? `Updated ${r.hit}/${r.total} prices` : r.reason, r.ok ? 'good' : 'warn'); },
  export: () => textSheet('Export save', `<p class="muted small">Copy this text and keep it safe.</p><textarea readonly rows="8" class="ta" id="exp">${esc(G.exportSave())}</textarea>`, '<button class="btn primary wide" data-act="copy">Copy</button>'),
  copy: async () => { const t = document.getElementById('exp'); try { await navigator.clipboard.writeText(t.value); G.toast('Copied', 'good'); } catch { t.select(); } },
  import: () => textSheet('Import save', '<p class="muted small">Paste a saved game. This replaces your current progress.</p><textarea rows="8" class="ta" id="imp"></textarea>', '<button class="btn primary wide" data-act="doimport">Import</button>'),
  doimport: () => { try { G.importSave(document.getElementById('imp').value); closeSheet(); G.toast('Save imported', 'good'); } catch (err) { G.toast(err.message || 'Invalid save', 'bad'); } },
  reset: () => { if (confirm('Erase all progress?')) { G.reset(); G.toast('Fresh start'); } },
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-slot]'); if (!t) return;
  if (t.dataset.act) { const f = acts[t.dataset.act]; if (f) { play('tap'); f({ ...t.dataset }); } return; }
  if (t.dataset.slot && t.closest('.rig')) { pickerSheet(t.dataset.slot); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.slot')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && sheet) closeSheet(); });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; document.getElementById('plist').innerHTML = shopList(); }
  if (e.target.dataset && e.target.dataset.oc) { const k = e.target.dataset.oc; G.get().build.oc[k] = e.target.value / 100; document.getElementById(k === 'cpu' ? 'ocv-c' : 'ocv-g').textContent = '+' + e.target.value + '%'; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'sort') { ui.sort = e.target.value; render(); }
  if (e.target.id === 'fit') { ui.fit = e.target.checked; render(); }
  if (e.target.dataset && e.target.dataset.oc) { G.save(false); paintSheet(); render(); }
});
