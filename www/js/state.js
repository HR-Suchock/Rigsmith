import { BY_ID, PARTS, byCat, TIERS, SLOTS, MULTI, released, setClock } from './parts.js';
import * as MK from './market.js';
import { fitReason, invalidSlots, powerDraw, totalRam, totalStorage, hasSSD, styleScore, hasWifi } from './compat.js';
import { benchmark } from './sim.js';

const KEY = 'rigsmith.save.v1';
export const DAY_MS = 15 * 60 * 1000;
const listeners = new Set();
export const on = f => (listeners.add(f), () => listeners.delete(f));
let S;

export const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
export const rnd = (seed) => { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

export const DEFAULT_SETTINGS = { cur: 'USD', sound: true, music: true, master: 1, musicVol: 0.5, sfxVol: 0.8, track: 'lofi', haptics: true, accent: 'amber', scale: 100, reduceMotion: false, intro: true, confirm: true, hints: true, feed: '' };
const fresh = () => ({
  v: 2, money: 1200, xp: 0, rep: 20, day0: Date.now(), lastSeen: Date.now(), uidN: 1,
  inv: [], build: newBuild(), jobs: [], activeId: null, jobN: 1,
  up: { bench: 0, tool: 0, rack: 0, mine: 0 }, techs: [0, 0, 0], decor: {}, miners: [], garage: [],
  ach: {}, quests: { date: '', list: [] }, used: { sold: {}, tested: {} }, hall: [],
  stats: { built: 0, repaired: 0, earned: 0, spent: 0, best: 0, sold: 0, crashes: 0, burned: 0, bought: 0, boots: 0, pcsSold: 0, stars3: 0, vip: 0 },
  daily: { last: '', streak: 0 }, settings: { ...DEFAULT_SETTINGS },
  feed: { updated: null, fx: 120, items: {}, hist: {}, source: 'bundled' },
});
export const newBuild = () => ({ case: null, mobo: null, cpu: null, cooler: null, gpu: null, psu: null, ram: [], drives: [], fans: [], net: null, rgb: null, os: null, pasteQ: 0.85, tidy: 0, dust: 0, oc: { cpu: 0, gpu: 0 }, powered: false, leds: null, look: { rgb: '#00e5ff' }, bios: { xmp: false, curve: 'balanced', rebar: false, drv: 0, bad: false }, osOk: null, asm: { screws: false, cables: false, paste: false } });

export function load() {
  try { const raw = localStorage.getItem(KEY); S = raw ? { ...fresh(), ...JSON.parse(raw) } : fresh(); } catch { S = fresh(); }
  const f = fresh();
  S.build = { ...newBuild(), ...S.build }; S.build.look = { ...newBuild().look, ...(S.build.look || {}) };
  S.settings = { ...DEFAULT_SETTINGS, ...S.settings }; S.feed = { ...f.feed, ...S.feed };
  S.up = { ...f.up, ...S.up }; S.stats = { ...f.stats, ...S.stats }; S.used = { ...f.used, ...S.used }; S.quests = { ...f.quests, ...S.quests };
  S.decor = S.decor || {}; S.miners = S.miners || []; S.garage = S.garage || []; S.hall = S.hall || []; if (typeof S.rep !== 'number') S.rep = 20;
  S.v = 2; seedMarket(); return S;
}
export const get = () => S;
let saveT;
export function save(notify = true) {
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage may be unavailable */ } }, 150);
  if (notify) listeners.forEach(f => f());
}
export const exportSave = () => JSON.stringify(S);
export function importSave(txt) { const o = JSON.parse(txt); if (!o || typeof o.money !== 'number') throw new Error('Not a Rigsmith save'); localStorage.setItem(KEY, JSON.stringify(o)); load(); save(); }
export function reset() { const keep = { ...S.settings }; S = fresh(); S.settings = keep; seedMarket(); save(); }
function seedMarket() { MK.setSeed(Math.floor(S.day0 / 1000)); setClock(() => Math.floor((Date.now() - S.day0) / DAY_MS)); }

// ---------- time & market ----------
export const clockText = () => { const f = ((Date.now() - S.day0) % DAY_MS) / DAY_MS * 24, h = Math.floor(f), m = Math.floor((f - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WKD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CAL0 = Date.UTC(2025, 0, 1);
const calD = d => new Date(CAL0 + Math.max(0, d | 0) * 864e5);
export const dateText = d => { const t = calD(d); return t.getUTCDate() + ' ' + MON[t.getUTCMonth()] + ' ' + t.getUTCFullYear(); };
export const weekday = d => WKD[calD(d).getUTCDay()];
export const day = () => Math.floor((Date.now() - S.day0) / DAY_MS);
export const level = () => { let l = 1, x = S.xp; while (x >= need(l)) { x -= need(l); l++; } return l; };
export const need = l => Math.round(90 * Math.pow(l, 1.45));
export const xpInto = () => { let l = 1, x = S.xp; while (x >= need(l)) { x -= need(l); l++; } return [x, need(l)]; };
export const maxTier = () => Math.min(7, 1 + Math.floor((level() - 1) / 1.5));
export const REP_NAMES = ['Unknown', 'Local', 'Trusted', 'Famous', 'Legend'];
export const repName = () => REP_NAMES[Math.min(4, Math.floor(S.rep / 20))];

// Market: events, demand waves and launches live in market.js (pure function of the game day).
export const marketEvents = (d = day()) => MK.activeEvents(d);
export const marketEvent = (d = day()) => { const e = MK.activeEvents(d)[0]; return e ? { text: e.title, mult: e.m, kind: e.kind } : null; };
export const baseUSD = pid => BY_ID[pid].price;
export function priceUSD(pid, d = day()) {
  const p = BY_ID[pid]; if (!p || p.price === 0) return 0;
  return Math.max(3, Math.round(p.price * MK.mult(pid, d)));
}
export const sellUSD = it => Math.round(priceUSD(it.pid) * (it.bad ? 0.1 : 0.6) * (it.cond / 100));
export function trend(pid) { const d = day(); return priceUSD(pid, d) - priceUSD(pid, d - 1); }
export const listFuture = (d = day()) => PARTS.filter(p => p.future && p.launch > d && p.ann - 12 <= d + 40);
export const news = (n = 40) => MK.newsFeed(day(), n);
export const upcoming = () => MK.upcoming(day());
export const unreadNews = () => MK.newsFeed(day(), 60).filter(n => n.d > (S.newsSeen || 0)).length;
export const markNewsSeen = () => { S.newsSeen = day(); save(false); };
export function fmt(usd) {
  if (usd === 0) return 'Free';
  if (S.settings.cur === 'BDT') return '৳' + Math.round(usd * S.feed.fx).toLocaleString('en-US');
  return '$' + Math.round(usd).toLocaleString('en-US');
}
export const fmt0 = usd => (S.settings.cur === 'BDT' ? '৳' + Math.round(usd * S.feed.fx).toLocaleString('en-US') : '$' + Math.round(usd).toLocaleString('en-US'));

// ---------- decor (cosmetic + small bonuses) ----------
export const DECOR = [
  { id: 'plant', name: 'Desk plant', cost: 120, bonus: '+1 reputation per finished order' },
  { id: 'poster', name: 'Hardware posters', cost: 300, bonus: 'Tips are 15% bigger' },
  { id: 'coffee', name: 'Coffee machine', cost: 600, bonus: 'New customers wait 4 days longer' },
  { id: 'neon', name: 'Neon sign', cost: 900, bonus: '+5% pay on every order' },
  { id: 'chair', name: 'Ergonomic chair', cost: 1500, bonus: '+10% XP from orders' },
];
export const hasDecor = id => !!S.decor[id];
export function buyDecor(id) { const d = DECOR.find(x => x.id === id); if (!d || S.decor[id]) return false; if (!spend(d.cost)) return fail('Not enough cash'); S.decor[id] = true; sfx('level'); toast(d.name + ' installed', 'good'); save(); return true; }

// ---------- money / xp / reputation ----------
export function earn(n, xp = 0) { S.money += n; if (n > 0) { S.stats.earned += n; questEvent('earn', n); } addXp(Math.round(xp * (hasDecor('chair') ? 1.1 : 1))); }
export function addXp(x) { const before = level(); S.xp += x; const after = level(); if (after > before) { toast(`Level ${after}! New customers and parts tiers unlocked`, 'good'); sfx('level'); } }
export function spend(n, noCredit = false) { if (!noCredit && hooks.prefer && hooks.prefer(n)) { S.stats.spent += n; return true; } if (S.money >= n) { S.money -= n; S.stats.spent += n; return true; } if (!noCredit && hooks.charge && hooks.charge(n, true)) { S.stats.spent += n; toast('Paid by card', 'info'); return true; } return false; }
export function addRep(n) { const b = Math.floor(S.rep / 20); S.rep = Math.max(0, Math.min(100, S.rep + n)); if (Math.floor(S.rep / 20) > b) toast(`Reputation: ${repName()}! VIP customers notice you`, 'good'); }

// ---------- inventory ----------
export const rackCap = () => 20 + S.up.rack * 20;
export const invItem = uid => S.inv.find(i => i.uid === uid);
const badCache = new Map();
export const partOf = it => { if (!it) return null; if (!it.bad) return BY_ID[it.pid]; let c = badCache.get(it.uid); if (!c) { c = { ...BY_ID[it.pid], bad: true }; badCache.set(it.uid, c); } return c; };
export const invPart = uid => partOf(invItem(uid));
export function giveItem(pid, cond = 100, bad = false) { const it = { uid: 'u' + S.uidN++, pid, cond }; if (bad) it.bad = true; S.inv.push(it); return it; }
export function buy(pid, qty = 1) {
  const price = priceUSD(pid) * qty;
  if (S.inv.length + qty > rackCap()) return fail('Storage rack is full. Sell parts or upgrade the rack.');
  if (!spend(price)) return fail('Not enough cash');
  for (let i = 0; i < qty; i++) giveItem(pid);
  if (hooks.cashback) hooks.cashback(price);
  S.stats.bought += qty; questEvent('buy', qty); sfx('buy'); check(); save(); return true;
}
const heatUp = n => { if (S.bm) S.bm.heat = Math.min(100, (S.bm.heat || 0) + n); };
export function hotInBuild() { const b = S.build, ids = [b.case, b.mobo, b.cpu, b.cooler, b.gpu, b.psu, b.net, b.rgb, b.os, ...b.ram, ...b.drives, ...b.fans].filter(Boolean); return ids.filter(u => { const i = invItem(u); return i && i.hot; }).length; }
export function sell(uid) {
  const it = invItem(uid); if (!it || isInstalled(uid)) return false;
  if (it.hot && Math.random() < 0.45) { const fine = Math.round(sellUSD(it) * 0.2); S.money = Math.max(0, S.money - fine); S.inv = S.inv.filter(i => i.uid !== uid); heatUp(12); addRep(-3); toast(`Serial flagged as stolen. Part confiscated and a ${fmt0(fine)} fine`, 'bad'); sfx('err'); save(); return false; }
  earn(sellUSD(it)); S.stats.sold++; S.inv = S.inv.filter(i => i.uid !== uid); sfx('buy'); check(); save(); return true;
}
const key = slot => ({ drive: 'drives', fan: 'fans' }[slot] || slot);
export const isInstalled = uid => SLOTS.some(s => (MULTI.includes(s) ? S.build[key(s)].includes(uid) : S.build[s] === uid));
export const buildUids = (b = S.build) => SLOTS.flatMap(s => (MULTI.includes(s) ? b[key(s)] : [b[s]])).filter(Boolean);

// ---------- used market ----------
export function usedList(d = day()) {
  for (const k of Object.keys(S.used.sold)) if (+k.split('-')[0] < d - 3) { delete S.used.sold[k]; delete S.used.tested[k]; }
  const r = rnd(hash('used', d)); const pool = PARTS.filter(p => released(p) && !['os', 'paste', 'rgb'].includes(p.cat) && p.price >= 15); const out = [];
  for (let i = 0; i < 8; i++) {
    const p = pool[Math.floor(r() * pool.length)], cond = Math.round(40 + r() * 55), bad = r() < 0.18;
    out.push({ id: d + '-' + i, pid: p.id, cond, bad, price: Math.max(5, Math.round(priceUSD(p.id, d) * (0.35 + 0.4 * cond / 100))) });
  }
  return out.filter(x => !S.used.sold[x.id]);
}
export function buyUsed(id) {
  const l = usedList().find(x => x.id === id); if (!l) return false;
  if (S.inv.length + 1 > rackCap()) return fail('Storage rack is full');
  if (!spend(l.price)) return fail('Not enough cash');
  giveItem(l.pid, l.cond, l.bad); S.used.sold[id] = 1; S.stats.bought++; questEvent('buy', 1); sfx('buy'); save(); return true;
}
export function testUsed(id) { if (S.used.tested[id]) return true; if (!spend(12)) return fail('Not enough cash'); S.used.tested[id] = true; sfx('beep'); save(); return true; }

// ---------- bench ----------
export function view(b = S.build) {
  const g = u => (u ? invPart(u) : null);
  return { case: g(b.case), mobo: g(b.mobo), cpu: g(b.cpu), cooler: g(b.cooler), gpu: g(b.gpu), psu: g(b.psu), ram: b.ram.map(g).filter(Boolean), drives: b.drives.map(g).filter(Boolean), fans: b.fans.map(g).filter(Boolean), net: g(b.net), rgb: g(b.rgb), os: g(b.os) };
}
export const viewOfIds = t => { const g = id => (id ? BY_ID[id] : null); return { case: g(t.case), mobo: g(t.mobo), cpu: g(t.cpu), cooler: g(t.cooler), gpu: g(t.gpu), psu: g(t.psu), ram: (t.ram || []).map(g), drives: (t.drives || []).map(g), fans: (t.fans || []).map(g), net: g(t.net), rgb: g(t.rgb), os: g(t.os) }; };
export function benchExtra(b = S.build) {
  const lot = u => (u ? (hash('lot', u) % 1000) / 1000 : 0.5);
  const bi = b.bios || {}, cv = { silent: 6, balanced: 0, turbo: -5 }[bi.curve] || 0;
  const mq = b.mq || {};
  return { pasteQ: b.pasteQ * (0.9 + 0.1 * (mq.screws ?? 0.85)) / 0.985, dust: b.dust, tidy: b.tidy, oc: b.oc, lotCpu: lot(b.cpu), lotGpu: lot(b.gpu), curveT: cv, fpsMul: (1 + (bi.drv || 0) * 0.02 - (bi.bad ? 0.1 : 0)) * (bi.rebar ? 1.03 : 1) * (0.96 + 0.04 * (mq.gpu ?? 0.85)) / 0.994 * (0.985 + 0.015 * (mq.m2 ?? 0.85)) / 0.998 * (0.99 + 0.01 * (mq.wifi ?? 0.85)) / 0.9985, ramMul: bi.xmp ? 1.04 : 1 };
}
export function install(slot, uid, force = false) {
  const b = S.build, it = invItem(uid), part = partOf(it);
  if (!part || part.cat !== slot) return false;
  const reason = fitReason(view(), slot, part);
  if (reason) { toast(reason, 'bad'); sfx('err'); return false; }
  const pend = force ? [] : asmPending();
  if (slot !== 'case' && slot !== 'mobo' && pend.some(x => x.id === 'screws')) { toast('Screw the board in first', 'bad'); sfx('err'); return false; }
  if (slot === 'cooler' && pend.some(x => x.id === 'paste')) { toast('Apply thermal paste before the cooler', 'bad'); sfx('err'); return false; }
  const wasCables = !!(asmOf(b).cables && b.psu), replaced = !MULTI.includes(slot) && !!b[slot];
  b.powered = false; b.leds = null; if (['mobo', 'cpu', 'gpu'].includes(slot)) b.oc = { cpu: 0, gpu: 0 }; if (b.mq) { const mk = { gpu: 'gpu', net: 'wifi', mobo: 'screws', case: 'screws', cooler: 'screws', drive: 'm2' }[slot]; if (mk) delete b.mq[mk]; } resetAsm(slot);
  if (MULTI.includes(slot)) b[key(slot)].push(uid); else b[slot] = uid;
  if (slot === 'cpu') b.pasteQ = 0.85;
  const ej = pruneBuild();
  sfx('clack'); save();
  if (!force && hooks.installed) hooks.installed(slot, { wasCables, replaced, part });
  if (ej.length) toast(`${ej.length} part(s) no longer fit and were removed`, 'warn');
  return true;
}
export const asmOf = b => b.asm || (b.asm = { screws: true, cables: true, paste: true });
const ASM_SLOTS = { screws: ['mobo', 'case'], cables: ['psu', 'mobo', 'gpu', 'drive'], paste: ['cpu'] };
function resetAsm(slot) { const a = asmOf(S.build); for (const [k, list] of Object.entries(ASM_SLOTS)) if (list.includes(slot)) a[k] = false; }
/** The setup jobs a build still needs before it can be powered on. */
export function asmSteps(v = view(), b = S.build) {
  const a = asmOf(b);
  return [
    { id: 'screws', label: 'Screw the board in', hint: 'Fasten the motherboard to the case standoffs', need: !!(v.case && v.mobo), done: a.screws },
    { id: 'cables', label: 'Connect the cables', hint: 'Power supply to board, CPU and graphics card, plus drives', need: !!(v.mobo && v.psu && v.cpu && v.ram.length), done: a.cables },
    { id: 'paste', label: 'Apply thermal paste', hint: 'Every new processor needs fresh paste before the cooler goes on', need: !!v.cpu, done: a.paste },
  ];
}
export const asmPending = () => asmSteps().filter(x => x.need && !x.done);
export function setMini(k, q) { const b = S.build; b.mq = b.mq || {}; b.mq[k] = Math.max(0, Math.min(1, q)); save(false); }
export function doneAsm(id, q) {
  const a = asmOf(S.build); a[id] = true;
  if (id === 'cables') S.build.tidy = Math.max(0, Math.min(1, q));
  if (id === 'screws') setMini('screws', q);
  S.build.powered = false; save();
}
export function pruneBuild() {
  const out = [], b = S.build;
  for (let n = 0; n < 12; n++) {
    const bad = invalidSlots(view()); if (!bad.length) break;
    const [slot, part] = bad[0];
    if (MULTI.includes(slot)) { const arr = b[key(slot)]; const i = arr.findIndex(u => invPart(u) === part); if (i >= 0) { out.push(arr[i]); arr.splice(i, 1); } else break; }
    else { out.push(b[slot]); b[slot] = null; }
  }
  return out;
}
export function remove(slot, uid) {
  const b = S.build; b.powered = false; b.leds = null; if (['mobo', 'cpu', 'gpu'].includes(slot)) b.oc = { cpu: 0, gpu: 0 }; if (b.mq) { const mk = { gpu: 'gpu', net: 'wifi', mobo: 'screws', case: 'screws', cooler: 'screws', drive: 'm2' }[slot]; if (mk) delete b.mq[mk]; } resetAsm(slot);
  if (MULTI.includes(slot)) b[key(slot)] = b[key(slot)].filter(u => u !== uid); else b[slot] = null;
  const ej = pruneBuild();
  if (slot === 'cpu') b.pasteQ = 0.85;
  if (slot === 'case') b.dust = 0;
  sfx('clack'); save(); return ej;
}
export function teardown() { const look = S.build.look; S.build = newBuild(); S.build.look = look; save(); }
export const buildDraw = () => powerDraw(view(), S.build.oc);
export function noteBoot() { S.stats.boots++; save(false); }
export const hasPaste = () => S.inv.some(i => BY_ID[i.pid].cat === 'paste');
/** One paste flow for everything: the Assembly list and the processor sheet both end up here.
 *  A tube from the rack is used if you own one (better quality), otherwise the paste that comes with the cooler. */
export function applyPaste(q) {
  if (!S.build.cpu) return false;
  const it = S.inv.find(i => BY_ID[i.pid].cat === 'paste'); if (!it) return fail('You have no thermal paste. Buy a tube first.');
  const grade = BY_ID[it.pid].grade; S.inv = S.inv.filter(i => i !== it);
  asmOf(S.build).paste = true; S.build.pasteQ = Math.min(1, q * grade + 0.04); S.build.powered = false; S.build.leds = null; save(); return S.build.pasteQ;
}
/** Operating systems are installed at boot (or from the BIOS), never by hand on the rig. */
export function osOwned() { return S.inv.filter(i => BY_ID[i.pid].cat === 'os' && i.uid !== S.build.os).map(i => ({ uid: i.uid, pid: i.pid, name: BY_ID[i.pid].name, win: !!BY_ID[i.pid].win })); }
export function osShop() { return byCat('os').filter(p => released(p)).map(p => ({ pid: p.id, name: p.name, win: !!p.win, price: priceUSD(p.id) })); }
export function setOS(uid) {
  const it = invItem(uid); if (!it || BY_ID[it.pid].cat !== 'os') return null;
  S.build.os = uid; S.build.osOk = null; S.build.powered = false; save(false); return partOf(it);
}
export function pasteShop() { return byCat('paste').map(p => ({ pid: p.id, name: p.name, price: priceUSD(p.id) })).sort((a, b) => a.price - b.price).slice(0, 3); }
export function setLeds(l) { S.build.leds = l; save(false); }export function setTidy(q) { S.build.tidy = Math.max(0, Math.min(1, q)); S.build.powered = false; save(); }
export function setRgb(hex) { S.build.look.rgb = hex; save(); }

// ---------- sell a finished PC / mining ----------
export function consumeBuild() { const gone = new Set(buildUids()); S.inv = S.inv.filter(i => !gone.has(i.uid)); const look = S.build.look; S.build = newBuild(); S.build.look = look; }
export function pcValue(v, bm) {
  const parts = Object.values(v).flat().filter(Boolean);
  const base = parts.reduce((n, p) => n + baseUSD(p.id) * 0.8, 0);
  const mood = 0.92 + (hash('pcd', day()) % 1000) / 1000 * 0.25;
  return Math.round((base + bm.score * 0.12 + bm.style * 25) * mood);
}
export function sellBuild(mode = 'std') {
  const v = view(), bm = benchmark(v, benchExtra());
  if (!bm.ok || bm.outcome !== 'stable') return fail('Make the PC boot and pass a benchmark first');
  let val = pcValue(v, bm); const hot = hotInBuild();
  const M = { quick: [0.85, 0], std: [1, 0.15], top: [1.12, 0.35] }[mode] || [1, 0.15]; val = Math.round(val * M[0]);
  if (mode !== 'quick' && Math.random() < M[1] && !hot) { val = Math.round(val * 0.88); toast('The buyer haggled the price down', 'warn'); }
  if (hot) { heatUp(8 * hot); if (Math.random() < 0.4) { val = Math.round(val * 0.5); addRep(-4); toast('Buyer spotted a flagged serial and haggled hard', 'warn'); } }
  consumeBuild();
  earn(val, 20 + Math.round(bm.score / 150)); S.stats.pcsSold++; questEvent('sellpc', 1); addRep(1);
  toast(`Sold your PC for ${fmt(val)}`, 'good'); sfx('cash'); check(); save(); return val;
}

// ---------- PC storage (garage): finished PCs kept off the bench ----------
export const fmtRate = n => {
  if (Math.abs(n) >= 10) return fmt0(n);
  if (S.settings.cur === 'BDT') { const t = n * S.feed.fx; return '৳' + (Math.abs(t) >= 100 ? Math.round(t) : t.toFixed(1)).toLocaleString('en-US'); }
  return '$' + n.toFixed(2);
};
const cloneB = b => JSON.parse(JSON.stringify(b));
/** Take everything on the bench off it, keeping the parts together. */
export function detachBuild() {
  const ids = new Set(buildUids()), items = S.inv.filter(i => ids.has(i.uid)), look = S.build.look;
  const pc = { build: cloneB(S.build), items: items.map(i => ({ ...i })) };
  S.inv = S.inv.filter(i => !ids.has(i.uid)); S.build = newBuild(); S.build.look = look; return pc;
}
export function pcName(v) { const c = v.cpu ? v.cpu.name.replace(/^(AMD |Intel )/, '').replace(/ Processor$/, '') : 'No CPU', g = v.gpu ? v.gpu.name.replace(/^(NVIDIA GeForce |AMD Radeon |Intel )/, '') : 'no GPU'; return `${c} + ${g}`; }
export function storePC() {
  if (!buildUids().length) return fail('The bench is empty');
  if (S.garage.length >= garageCap()) return fail('Your PC storage is full. Upgrade the rack or sell a PC.');
  const v = view(), name = pcName(v), pc = detachBuild(); S.garage.push({ id: S.uidN++, name, ...pc, at: day() });
  toast('PC moved to storage', 'good'); sfx('clack'); save(); return true;
}
export const garageCap = () => 4 + S.up.rack * 2;
export function unstorePC(id) {
  const e = S.garage.find(g => g.id === id); if (!e) return false;
  if (buildUids().length) return fail('Clear the bench first');
  S.inv.push(...e.items); const look = S.build.look; S.build = e.build; S.build.look = look; S.garage = S.garage.filter(g => g !== e); toast('PC is back on the bench', 'good'); save(); return true;
}
export function dismantlePC(pc) { S.inv.push(...pc.items); }
export function dismantleStored(id) { const e = S.garage.find(g => g.id === id); if (!e) return false; dismantlePC(e); S.garage = S.garage.filter(g => g !== e); toast('Parts are back in your rack', 'good'); save(); return true; }
function swapIn(pc) { const saved = S.build; S.inv.push(...pc.items); S.build = pc.build; return saved; }
/** Look at a stored PC (read only): runs fn with it temporarily on the bench. */
export function peekStored(pc, fn) { const saved = S.build, n = S.inv.length; S.inv.push(...pc.items); S.build = pc.build; try { return fn(); } finally { S.build = saved; S.inv.length = n; } }
/** Run an action (deliver, sell, lease...) on a stored PC. If it uses the PC up, the entry is removed. */
export function runStored(id, fn) {
  const e = S.garage.find(g => g.id === id); if (!e) return false;
  const saved = swapIn(e); let r;
  try { r = fn(); } finally {
    const used = buildUids().length === 0 || S.build === saved;
    if (used) S.garage = S.garage.filter(g => g !== e);
    else { const ids = new Set(buildUids()); e.items = S.inv.filter(i => ids.has(i.uid)); e.build = S.build; S.inv = S.inv.filter(i => !ids.has(i.uid)); }
    S.build = saved;
  }
  save(); return r;
}
export function pcInfo(pc, j) {
  return peekStored(pc, () => { const v = view(), bm = benchmark(v, benchExtra()), stable = bm.ok && bm.outcome === 'stable', val = stable ? pcValue(v, bm) : 0; const req = j ? checkReq(j, v, bm) : null; const ram = totalRam(v), sto = totalStorage(v);
    return { name: pcName(v), stable, val, score: Math.round(bm.score || 0), ram, sto, os: v.os ? v.os.name : 'No OS', pending: asmPending().length, met: req ? req.rows.filter(r => r[1]).length : 0, tot: req ? req.rows.length : 0, ok: !!(req && req.ok && !asmPending().length), cost: buildCost(v) }; });
}
export const MINE_COSTS = [2500, 7000, 16000, 35000];
export const cryptoMood = (d = day()) => 0.8 + (hash('btc', Math.floor(d / 4)) % 1000) / 1000 * 0.8;
export const minerIncome = m => Math.max(0, m.hash * 0.035 * cryptoMood() - m.draw * 0.0035);
export function startMining() {
  if (S.miners.length >= S.up.mine) return fail('Your mining room is full. Upgrade it first.');
  const v = view(), bm = benchmark(v, benchExtra());
  if (!bm.ok || bm.outcome !== 'stable' || !v.gpu) return fail('You need a stable PC with a graphics card');
  S.miners.push({ name: `${v.cpu.name.split(' ').slice(-1)[0]} + ${v.gpu.name.replace(/^(NVIDIA GeForce |AMD Radeon |Intel )/, '')}`, hash: Math.round(bm.gpuPerf), draw: bm.draw, pc: detachBuild() }); sfx('level'); toast('Rig moved to the mining room', 'good'); save(); return true;
}
export function stopMining(i, how = 'scrap') { const m = S.miners[i]; if (!m) return; if (m.pc && how === 'dismantle') dismantlePC(m.pc); else if (m.pc && how === 'store') { if (S.garage.length >= garageCap()) return fail('Your PC storage is full'); S.garage.push({ id: S.uidN++, name: m.name, ...m.pc, at: day() }); } S.miners.splice(i, 1); save(); return true; }

// ---------- jobs ----------
const FIRST = ['Amir', 'Nadia', 'Rafi', 'Tania', 'Imran', 'Sadia', 'Kabir', 'Mim', 'Arif', 'Lina', 'Sam', 'Priya', 'Jon', 'Mina', 'Omar', 'Ruby', 'Zayn', 'Elsa', 'Tariq', 'Hana', 'Noor', 'Dev', 'Lucas', 'Aiko'];
const LAST = ['Rahman', 'Khan', 'Hossain', 'Ali', 'Das', 'Chowdhury', 'Reed', 'Park', 'Silva', 'Ng', 'Ortiz', 'Haque', 'Stone', 'Ahmed', 'Mori', 'Singh'];
const PERSONAS = { 1: ['student', 'office worker'], 2: ['esports rookie', 'student'], 3: ['gamer'], 4: ['gamer', 'modder'], 5: ['streamer', 'gamer'], 6: ['video editor', '3D artist', 'modder'], 7: ['collector', 'pro streamer'] };
const WIN = new Set(['gamer', 'esports rookie', 'pro streamer', 'streamer']), WIFI = new Set(['student', 'office worker', 'video editor']);
const STYLE = { modder: 2, collector: 3, streamer: 1, 'pro streamer': 2 };

export function refCost(t) { return [t.case, t.mobo, t.cpu, t.cooler, t.gpu, t.psu, t.os, t.rgb, ...t.ram, ...t.drives, ...(t.fans || [])].filter(Boolean).reduce((n, id) => n + priceUSD(id), 0); }
export const faultsFor = () => {
  const L = S.up.tool; const a = ['gpu_unseated', 'dust', 'psu_dead', 'cmos', 'loose_cables'];
  if (L >= 1) a.push('ssd_fail', 'ram_fault', 'os_corrupt', 'bios_old');
  if (L >= 2) a.push('dry_paste', 'fan_dead', 'net_dead');
  return a;
};
export const FAULTS = {
  gpu_unseated: { title: 'Fans spin, no picture', symptoms: 'Lights and fans come on but the monitor stays black.', fix: 'reseat', labor: 35 },
  dust: { title: 'Loud and slow', symptoms: 'The fans roar and games stutter after a few minutes.', fix: 'clean', labor: 45 },
  psu_dead: { title: 'Completely dead', symptoms: 'Nothing happens when the power button is pressed.', fix: 'psu', labor: 55 },
  cmos: { title: 'Forgets the time', symptoms: 'The clock resets every day and the BIOS keeps losing its settings.', fix: 'cmos', labor: 30 },
  ssd_fail: { title: 'No boot device', symptoms: 'It starts, then says there is nothing to boot from.', fix: 'drive', labor: 60 },
  ram_fault: { title: 'Beeps and freezes', symptoms: 'Random crashes, and sometimes a string of beeps at startup.', fix: 'ram', labor: 60 },
  os_corrupt: { title: 'Blue screen loop', symptoms: 'Reaches the logo, then blue-screens over and over.', fix: 'os', labor: 50 },
  dry_paste: { title: 'Cooks its CPU', symptoms: 'Shuts down minutes into any game. The inside looks clean.', fix: 'paste', labor: 70 },
  fan_dead: { title: 'Silent and scorching', symptoms: 'Quiet at first, then it overheats and shuts off.', fix: 'cooler', labor: 65 },
  loose_cables: { title: 'Drops out at random', symptoms: 'The PC cuts out when the desk is bumped and sometimes loses its drive.', fix: 'cables', labor: 40 },
  bios_old: { title: 'Ignores its new CPU', symptoms: 'After an upgrade the board will not start with the new processor.', fix: 'bios', labor: 55 },
  net_dead: { title: 'No Wi-Fi', symptoms: 'Everything works except the wireless network, which never appears.', fix: 'net', labor: 50 },
};
export function ensureJobs() {
  const d = day(); const cap = 3 + S.up.bench;
  S.jobs = S.jobs.filter(j => j.id === S.activeId || j.exp > d);
  if (S.jobs.filter(j => j.id !== S.activeId).length >= cap) return;
  const r = rnd(hash('board', S.jobN, S.xp, d));
  let guard = 0;
  while (S.jobs.filter(j => j.id !== S.activeId).length < cap && guard++ < 12) S.jobs.push(makeJob(r, d));
}
/** The amount the customer names is the budget. Parts may not cost more than that. */
export const jobBudget = j => (j && j.kind === 'build' ? j.pay : 0);
export const isBig = j => !!j && j.kind === 'build' && (j.pay >= 1200 || !!j.vip || !!j.custom);
function takeAdvance(j, rate) { const a = Math.round(j.pay * rate / 10) * 10; j.advance = a; S.money += a; S.stats.earned += a; questEvent('earn', a); return a; }
export function buildCost(v = view()) { let n = 0; for (const x of Object.values(v)) for (const p of (Array.isArray(x) ? x : [x])) if (p && p.id && BY_ID[p.id]) n += priceUSD(p.id); return n; }
const makeJob = (r, d) => makeJob0(r, d);
function makeJob0(r, d) {
  const vip = S.rep >= 40 && level() >= 3 && r() < 0.2, urgent = !vip && level() >= 2 && r() < 0.18;
  let tier = Math.max(1, Math.min(maxTier(), 1 + Math.floor(r() * (maxTier() + 0.4)))); if (vip) tier = Math.min(7, maxTier() + 1);
  const t = TIERS[tier], name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)];
  const personas = PERSONAS[tier]; const persona = personas[Math.floor(r() * personas.length)];
  const id = S.jobN++; const wait = (urgent ? 5 : 14 + Math.floor(r() * 16)) + (hasDecor('coffee') ? 4 : 0);
  const mult = (vip ? 1.35 : 1) * (urgent ? 1.2 : 1) * (hasDecor('neon') ? 1.05 : 1);
  const tag = { vip, urgent };
  if (r() < 0.42 && !vip) {
    const kind = faultsFor(); const fault = kind[Math.floor(r() * kind.length)]; const f = FAULTS[fault];
    const rt = Math.max(1, Math.min(tier, 4));
    return { id, kind: 'repair', client: name, persona, tier: rt, fault, title: f.title, brief: f.symptoms, pay: Math.round(f.labor * (1 + rt * 0.35) * mult), exp: d + 10 + wait % 12, xp: 18 + rt * 8, ...tag, rep: { used: {}, clues: [], wrong: 0, actions: 0, dust: fault === 'dust' ? 1 : 0.1 } };
  }
  const cpu = BY_ID[t.cpu], gpu = BY_ID[t.gpu];
  const ramGB = t.ram.reduce((n, x) => n + BY_ID[x].gb, 0), sto = t.drives.reduce((n, x) => n + BY_ID[x].gb, 0);
  const req = { cpu: Math.round(cpu.perf * 0.92), gpu: Math.round(gpu.perf * 0.92), mt: Math.round(cpu.mt * 0.9), ram: ramGB, storage: sto, ssd: true, os: true };
  if (WIN.has(persona) && tier >= 2) req.win = true;
  if (WIFI.has(persona)) req.wifi = true;
  const refStyle = styleScore(viewOfIds(t)); if (STYLE[persona] && STYLE[persona] > 0) req.style = Math.min(3, Math.max(STYLE[persona], 1));
  let cost = refCost(t);
  if (req.wifi && !BY_ID[t.mobo].wifi) cost += priceUSD('net:ax200');
  if (req.style && req.style > refStyle) cost += priceUSD(req.style > 1 ? 'rgb:hue' : 'rgb:strip');
  const pay = Math.round((cost * (1.22 + r() * 0.2) * mult) / 5) * 5;
  return { id, kind: 'build', client: name, persona, tier, title: `${vip ? 'VIP: ' : ''}${t.name} PC`, brief: `${name} is a ${persona} who wants a ${t.name.toLowerCase()} machine.`, req, pay, exp: d + wait, xp: 30 + tier * 22, ...tag };
}
export const jobById = id => S.jobs.find(j => j.id === id);
export const activeJob = () => (S.activeId ? jobById(S.activeId) : null);
export function accept(id) {
  if (S.activeId) return fail('Finish or drop your current order first');
  const j = jobById(id); if (!j) return false; S.activeId = id; delete j.budget; sfx('click');
  if (isBig(j) && !j.advance) { const a = takeAdvance(j, j.vip || j.elite ? 0.5 : 0.4); toast(`${j.client} paid ${fmt0(a)} upfront`, 'good'); sfx('cash'); }
  save(); return true;
}
/** Ask the customer to pay part of the price first. They agree more often when your reputation is good, and you only get one try. */
export function askAdvance() {
  const j = activeJob(); if (!j || j.kind !== 'build' || j.advance || j.asked) return false;
  j.asked = true; const p = Math.max(0.35, Math.min(0.95, 0.45 + S.rep / 120)), roll = rnd(hash('adv', j.id, S.rep >> 3))();
  if (roll < p) { const a = takeAdvance(j, 0.3); toast(`${j.client} agreed to pay ${fmt0(a)} first`, 'good'); sfx('cash'); save(); return true; }
  toast(`${j.client} would rather pay on delivery`, 'warn'); sfx('err'); save(); return false;
}
export function drop() {
  const j = activeJob(); if (!j) return; S.jobs = S.jobs.filter(x => x.id !== j.id); S.activeId = null;
  const back = j.advance ? Math.min(S.money, j.advance) : 0; S.money -= back; addRep(j.advance ? -5 : -3);
  toast(j.advance ? `Order dropped. ${fmt0(back)} advance refunded (reputation -5)` : 'Order dropped (reputation -3)', 'warn'); save();
}

export function checkReq(j, v = view(), bm) {
  const r = j.req; bm = bm || benchmark(v, benchExtra());
  const bootOk = bm.ok;
  const rows = [
    ['Boots and runs a benchmark', bootOk],
    ['Gaming CPU index ≥ ' + r.cpu, bootOk && bm.cpuPerf >= r.cpu - 0.001],
    ['Graphics index ≥ ' + r.gpu, bootOk && !!v.gpu && bm.gpuPerf >= r.gpu - 0.001],
    ['Multi-core index ≥ ' + r.mt, bootOk && bm.mt >= r.mt - 0.001],
    [`Memory ≥ ${r.ram} GB`, totalRam(v) >= r.ram],
    [`Storage ≥ ${r.storage >= 1000 ? r.storage / 1000 + ' TB' : r.storage + ' GB'}`, totalStorage(v) >= r.storage],
    ['Has an SSD', hasSSD(v)],
    ['Operating system installed', !!v.os],
    ['Stays below 90 °C', bootOk && bm.temps.cpu < 90 && bm.temps.gpu < 90],
  ];
  if (j.kind === 'build') { const c = buildCost(v); rows.push([`Parts within the ${fmt0(j.pay)} budget (now ${fmt0(c)})`, c <= j.pay]); }
  if (r.win) rows.push(['Runs Windows', !!(v.os && v.os.win)]);
  if (r.wifi) rows.push(['Has Wi-Fi (board or card)', hasWifi(v)]);
  if (r.style) rows.push(['Looks the part: style ≥ ' + r.style, styleScore(v) >= r.style]);
  return { rows, ok: rows.every(x => x[1]) && bm.outcome === 'stable' };
}
export function deliverBuild() {
  const j = activeJob(); if (!j || j.kind !== 'build') return false;
  if (asmPending().length) { toast('Finish the assembly first', 'bad'); sfx('err'); return false; }
  const v = view(), bm = benchmark(v, benchExtra()), c = checkReq(j, v, bm);
  if (!c.ok) { toast('This PC does not meet the order yet', 'bad'); sfx('err'); return false; }
  const over = (bm.gpuPerf / j.req.gpu + bm.cpuPerf / j.req.cpu) / 2;
  const tipMult = hasDecor('poster') ? 1.15 : 1;
  const tip = Math.round((j.pay * Math.min(0.2, Math.max(0, (over - 1) * 0.2)) + (S.build.pasteQ > 0.95 ? j.pay * 0.04 : 0) + (S.build.tidy > 0.8 ? j.pay * 0.03 : 0) + Math.max(0, bm.style - (j.req.style || 0)) * j.pay * 0.02) * tipMult);
  const hot = hotInBuild(); let flagged = false;
  if (hot) { heatUp(8 * hot); flagged = Math.random() < 0.4; }
  consumeBuild();
  if (flagged) { addRep(-6); const p2 = Math.round(j.pay * 0.4); toast('The client found a flagged serial number. Pay cut to 40% and your reputation dropped', 'bad'); sfx('err'); return completeJob(j, Math.max(0, p2 - (j.advance || 0)), `Delivered ${j.title} with a hot part: ${fmt(p2)}`, 'built'); }
  addRep(2 + (tip > 0 ? 1 : 0) + (hasDecor('plant') ? 1 : 0) + (j.vip ? 2 : 0));
  const adv = j.advance || 0;
  return completeJob(j, j.pay + tip - adv, `Delivered ${j.title}: ${fmt(j.pay + tip - adv)}${adv ? ' now, ' + fmt(adv) + ' was paid upfront' : ''}${tip ? ', incl. ' + fmt(tip) + ' tip' : ''}`, 'built');
}
function completeJob(j, pay, msg, stat) {
  earn(pay, j.xp); S.stats[stat]++; if (j.vip) S.stats.vip++; questEvent(stat === 'built' ? 'build' : 'repair', 1);
  S.jobs = S.jobs.filter(x => x.id !== j.id); S.activeId = null;
  toast(msg, 'good'); sfx('cash'); check(); ensureJobs(); save(); return true;
}

// ---- repairs
export const TOOLS = [
  { id: 'visual', name: 'Visual inspection', lvl: 0, desc: 'Open the case and look around.' },
  { id: 'post', name: 'POST code reader', lvl: 0, desc: 'Reads the diagnostic code from the board.' },
  { id: 'psu', name: 'PSU tester', lvl: 1, desc: 'Measures every voltage rail.' },
  { id: 'smart', name: 'Drive health scan', lvl: 1, desc: 'Reads SMART data from the drive.' },
  { id: 'mem', name: 'Memory test', lvl: 2, desc: 'Runs a full memory pattern test.' },
  { id: 'therm', name: 'Thermal camera', lvl: 2, desc: 'Shows hot spots under load.' },
  { id: 'net', name: 'Network tester', lvl: 2, desc: 'Checks the wireless adapter.' },
  { id: 'meter', name: 'Multimeter', lvl: 1, desc: 'Checks the CMOS cell, fan header and 12 V line.' },
  { id: 'beep', name: 'Beep code listener', lvl: 0, desc: 'Plays back the startup beeps and names the pattern.' },
];
const NORMAL = { visual: 'Nothing unusual. Everything looks clean and seated.', post: 'Code 0x00: hardware passes POST.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'No errors.', therm: 'Temperatures normal.', net: 'Wi-Fi adapter works.', meter: 'CMOS cell 3.0 V, fan header 1,200 RPM, 12 V line steady.', beep: 'One short beep: POST passed.' };
const CLUES = {
  gpu_unseated: { visual: 'The graphics card sits slightly crooked in its slot.', post: 'Code 0xB2: display adapter not detected.' },
  dust: { visual: 'Thick dust blankets the heatsink and every fan.', therm: 'CPU 96 °C, GPU 88 °C. Heat is trapped.' },
  psu_dead: { visual: 'No LEDs, no fan spin. Not even a flicker.', post: 'No code. The board has no power.', psu: '0 V on every rail. The supply is dead.', smart: 'Cannot test: no power.', mem: 'Cannot test: no power.', therm: 'Cold, as expected.', net: 'Cannot test: no power.' },
  cmos: { visual: 'A flat coin cell sits on the board.', post: 'Code 0x52: CMOS checksum error.' },
  ssd_fail: { post: 'Code 0xA0: no boot device.', smart: 'Health 3%. 4,812 reallocated sectors. The drive is dying.' },
  ram_fault: { post: 'Code 0xC1: memory error.', mem: 'Errors in bank 2. A stick is failing.' },
  os_corrupt: {},
  dry_paste: { therm: 'CPU 99 °C, GPU normal. The CPU contact is bad.' },
  fan_dead: { visual: 'The CPU cooler fan is not spinning.', post: 'Code 0x3F: CPU fan error.', therm: 'CPU 100 °C. Cooler is not moving heat.' },
  loose_cables: { visual: 'A SATA power cable dangles loose behind the drive.', post: 'Code 0xA1: drive link lost, intermittent.', smart: 'Sectors fine, but a flood of link CRC errors.' },
  bios_old: { post: 'Code 0x19: CPU not recognised. The BIOS is too old.' },
  net_dead: { visual: 'The Wi-Fi card LED is dark.', net: 'No adapter found. The card is dead.' },
};
export const clueFor = (fault, tool) => (CLUES[fault] && CLUES[fault][tool]) || NORMAL[tool];
const BEEPS = { ram_fault: ['Three long beeps: memory error.', 3], gpu_unseated: ['One long, two short beeps: no display adapter.', 3], psu_dead: ['Silence. The board is not powered.', 0], cmos: ['Two short beeps: CMOS checksum error.', 2], ssd_fail: ['One short beep, then a boot-device error.', 1], bios_old: ['Continuous beeping: the board rejects this CPU.', 5] };
const METER = { cmos: 'CMOS cell reads 1.9 V. It is flat.', psu_dead: '12 V line reads 0 V. The supply is dead.', fan_dead: 'CPU fan header: 0 RPM. The fan is dead.', loose_cables: '12 V line jumps between 11.9 and 0 V when the cable is wiggled.' };
export function useTool(id) {
  const j = activeJob(); if (!j || j.kind !== 'repair') return;
  if (j.rep.used[id]) return;
  j.rep.used[id] = true;
  let text = clueFor(j.fault, id);
  if (id === 'beep' && BEEPS[j.fault]) { text = BEEPS[j.fault][0]; for (let i = 0; i < BEEPS[j.fault][1]; i++) setTimeout(() => sfx('beep'), i * 320); } else if (id === 'beep') sfx('beep');
  if (id === 'meter' && METER[j.fault]) text = METER[j.fault];
  j.rep.clues.push({ tool: id, text }); if (id !== 'beep') sfx('beep'); save();
}
export function repairPC(j) {
  const v = viewOfIds(TIERS[j.tier]), sw = (j.rep && j.rep.swaps) || {}, g = id => BY_ID[id];
  if (sw.psu) v.psu = g(sw.psu); if (sw.cooler) v.cooler = g(sw.cooler); if (sw.net) v.net = g(sw.net);
  if (sw.ram) v.ram = [g(sw.ram)]; if (sw.drive) v.drives = [g(sw.drive), ...v.drives.slice(1)];
  return v;
}
export const REPAIR_ACTIONS = [
  { id: 'reseat', label: 'Reseat the graphics card', free: true, mini: 'ram' },
  { id: 'clean', label: 'Clean out the dust', free: true, mini: 'dust' },
  { id: 'paste', label: 'Re-apply thermal paste', free: true, mini: 'paste' },
  { id: 'cables', label: 'Re-seat and tidy the cables', free: true, mini: 'cables' },
  { id: 'cmos', label: 'Reset BIOS / swap CMOS battery', free: true, mini: 'cmos' },
  { id: 'bios', label: 'Flash the latest BIOS', free: true, mini: 'flash' },
  { id: 'os', label: 'Reinstall the operating system', free: true },
  { id: 'psu', label: 'Replace the power supply', cat: 'psu' },
  { id: 'ram', label: 'Replace the memory', cat: 'ram' },
  { id: 'drive', label: 'Replace the boot drive', cat: 'drive' },
  { id: 'cooler', label: 'Replace the CPU cooler', cat: 'cooler' },
  { id: 'net', label: 'Replace the Wi-Fi card', cat: 'net' },
];
export function repairCandidates(cat) {
  const j = activeJob(); const t = TIERS[j.tier]; const v = viewOfIds(t);
  const ok = p => {
    if (cat === 'psu') return p.watts >= powerDraw(v) && !(p.form === 'ATX' && v.case.psuForm === 'SFX');
    if (cat === 'ram') return p.type === v.mobo.ram && p.sticks <= v.mobo.slots;
    if (cat === 'cooler') return p.sockets.includes(v.cpu.socket) && p.rating >= v.cpu.tdp * 0.95 && (p.type === 'air' ? p.size <= v.case.maxCooler : v.case.rads.includes(p.size));
    return true;
  };
  return PARTS.filter(p => released(p) && p.cat === cat && ok(p));
}
export function doRepair(actionId, partRef) {
  const j = activeJob(); if (!j || j.kind !== 'repair') return null;
  if (j.rep.fixed) { toast('Already fixed. Power it on to check', 'info'); return null; }
  const act = REPAIR_ACTIONS.find(a => a.id === actionId); const f = FAULTS[j.fault];
  let cost = 0;
  if (act.cat) {
    let pid;
    if (partRef.uid) { const it = invItem(partRef.uid); if (!it) return null; pid = it.pid; S.inv = S.inv.filter(i => i.uid !== it.uid); cost = Math.round(priceUSD(pid)); }
    else { pid = partRef.pid; cost = priceUSD(pid); if (!spend(cost)) { toast('Not enough cash', 'bad'); return null; } }
    j.rep.partCost = (j.rep.partCost || 0) + cost; (j.rep.swaps = j.rep.swaps || {})[act.cat] = pid;
  }
  j.rep.actions++;
  const right = f.fix === actionId;
  if (!right) { j.rep.wrong++; sfx('err'); save(); return { right: false }; }
  const stars = j.rep.wrong === 0 && j.rep.clues.length <= 3 ? 3 : j.rep.wrong <= 1 && j.rep.clues.length <= 5 ? 2 : 1;
  j.rep.fixed = true; j.rep.tested = false; j.rep.stars = stars; j.rep.reimb = Math.round((j.rep.partCost || 0) * 1.15); save();
  return { right: true, fixed: true, stars };
}
/** Power the repaired PC on. Only a fixed PC passes the check. */
export function testRepair() { const j = activeJob(); if (!j || j.kind !== 'repair' || !j.rep.fixed) return false; j.rep.tested = true; save(); return true; }
/** Hand the checked PC back and get paid. */
export function returnRepair() {
  const j = activeJob(); if (!j || j.kind !== 'repair' || !j.rep.fixed || !j.rep.tested) return null;
  const stars = j.rep.stars || 1, pay = Math.round(j.pay * [0, 0.8, 1, 1.3][stars]) + (j.rep.reimb || 0);
  if (stars === 3) S.stats.stars3++;
  addRep(stars - 1 + (hasDecor('plant') ? 1 : 0) + (j.urgent ? 1 : 0));
  completeJob(j, pay, `Fixed ${j.client}'s PC ${'★'.repeat(stars)}: ${fmt(pay)}`, 'repaired');
  return { stars, pay };
}

// ---------- quests ----------
const today = () => new Date().toISOString().slice(0, 10);
export function ensureQuests() {
  const t = today(); if (S.quests.date === t && S.quests.list.length) return;
  const r = rnd(hash('quests', t)), L = level();
  const pool = [
    { type: 'build', goal: 1 + (L > 4 ? 1 : 0), text: n => `Deliver ${n} customer build${n > 1 ? 's' : ''}`, reward: n => 140 * n + L * 20 },
    { type: 'repair', goal: 2 + (L > 3 ? 1 : 0), text: n => `Fix ${n} broken PCs`, reward: n => 70 * n + L * 15 },
    { type: 'buy', goal: 4 + Math.floor(r() * 3), text: n => `Buy ${n} parts`, reward: () => 80 + L * 10 },
    { type: 'bench', goal: 1500 + L * 450, text: n => `Reach a benchmark score of ${n.toLocaleString()}`, reward: () => 160 + L * 25 },
    { type: 'earn', goal: 500 + L * 250, text: n => `Earn ${fmt0(n)} from orders and sales`, reward: () => 150 + L * 20 },
    { type: 'sellpc', goal: 1, text: () => 'Sell a finished PC on the market', reward: () => 200 + L * 20 },
  ];
  const list = []; const used = new Set();
  while (list.length < 3) { const q = pool[Math.floor(r() * pool.length)]; if (used.has(q.type)) continue; used.add(q.type); list.push({ type: q.type, goal: q.goal, text: q.text(q.goal), reward: Math.round(q.reward(q.goal)), prog: 0, claimed: false }); }
  S.quests = { date: t, list };
}
export function questEvent(type, n) {
  if (!S || !S.quests) return;
  for (const q of S.quests.list) if (q.type === type && !q.claimed) { if (type === 'bench') q.prog = Math.max(q.prog, n); else q.prog = Math.min(q.goal, q.prog + n); }
}
export function claimQuest(i) { const q = S.quests.list[i]; if (!q || q.claimed || q.prog < q.goal) return false; q.claimed = true; earn(q.reward, 40); sfx('cash'); toast('Quest reward: ' + fmt(q.reward), 'good'); save(); return true; }
export const questsDone = () => S.quests.list.filter(q => q.prog >= q.goal && !q.claimed).length;

// ---------- hall of fame ----------
export function addHall(name, score, v) { S.hall.push({ name, score, ts: Date.now(), cpu: v.cpu && v.cpu.name, gpu: v.gpu && v.gpu.name }); S.hall.sort((a, b) => b.score - a.score); S.hall = S.hall.slice(0, 8); save(); }

// ---------- guide ----------
export const guideSteps = () => [
  ['Buy a part in the Shop', S.stats.bought > 0], ['Install parts on the bench', buildUids().length > 0 || S.stats.boots > 0],
  ['Power the PC on', S.stats.boots > 0], ['Run a benchmark', S.stats.best > 0],
  ['Finish your first order', S.stats.built + S.stats.repaired > 0], ['Upgrade your workshop', Object.values(S.up).some(x => x > 0)],
];

// ---------- upgrades & staff ----------
export const UPG = {
  bench: { name: 'Work bench', desc: 'More customers on the order board', costs: [400, 1200, 3500, 9000, 20000], max: 5 },
  tool: { name: 'Diagnostic toolkit', desc: 'Unlock better diagnostic tools and harder repair jobs', costs: [300, 1500], max: 2 },
  rack: { name: 'Storage rack', desc: 'Hold 20 more parts per level', costs: [250, 900, 2800, 7000], max: 4 },
  mine: { name: 'Mining room', desc: 'Park finished PCs here to mine crypto for passive income', costs: MINE_COSTS, max: 4 },
};
export function upgrade(k) {
  const u = UPG[k], lv = S.up[k]; if (lv >= u.max) return false;
  if (!spend(u.costs[lv])) return fail('Not enough cash');
  S.up[k]++; sfx('level'); toast(`${u.name} upgraded`, 'good'); check(); save(); return true;
}
export const TECHS = [
  { name: 'Junior tech', base: 600, rate: 1.6, lvl: 1 }, { name: 'Senior tech', base: 3200, rate: 8, lvl: 4 }, { name: 'Wizard', base: 16000, rate: 42, lvl: 7 },
];
export const techCost = i => Math.round(TECHS[i].base * Math.pow(1.35, S.techs[i]));
export const techIncome = () => S.techs.reduce((n, c, i) => n + c * TECHS[i].rate, 0);
export const mineIncome = () => S.miners.reduce((n, m) => n + minerIncome(m), 0);
export const incomePerMin = () => techIncome() + mineIncome() + (hooks.extraIncome ? hooks.extraIncome() : 0);
export function hire(i) {
  if (level() < TECHS[i].lvl) return fail(`Reach level ${TECHS[i].lvl} first`);
  if (S.techs[i] >= 8) return fail('Team is full for this role');
  if (!spend(techCost(i))) return fail('Not enough cash');
  S.techs[i]++; sfx('level'); check(); save(); return true;
}
export function tick(sec) { const m = incomePerMin(); if (m > 0) { S.money += (m / 60) * sec; S.stats.earned += (m / 60) * sec; } }
export function offlineEarnings() {
  const away = Math.min(6 * 3600, (Date.now() - S.lastSeen) / 1000);
  const m = incomePerMin(); S.lastSeen = Date.now();
  if (away > 120 && m > 0) { const g = Math.round((m / 60) * away); S.money += g; S.stats.earned += g; return { away, gain: g }; }
  return null;
}

// ---------- daily reward ----------
export const dailyReady = () => S.daily.last !== today();
export function claimDaily() {
  if (!dailyReady()) return 0;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  S.daily.streak = S.daily.last === y ? Math.min(7, S.daily.streak + 1) : 1; S.daily.last = today();
  const amt = 50 + S.daily.streak * 30 + level() * 10; earn(amt); sfx('cash'); save(); return amt;
}

// ---------- achievements ----------
export const ACH = [
  { id: 'first', name: 'First customer', desc: 'Deliver or fix your first order', test: s => s.stats.built + s.stats.repaired >= 1 },
  { id: 'b5', name: 'Rig factory', desc: 'Build 5 customer PCs', test: s => s.stats.built >= 5 },
  { id: 'r5', name: 'Doctor Rig', desc: 'Repair 5 PCs', test: s => s.stats.repaired >= 5 },
  { id: 'rich', name: 'Four figures', desc: 'Hold 5,000 USD at once', test: s => s.money >= 5000 },
  { id: 'score3', name: 'Respectable', desc: 'Reach a score of 3,500', test: s => s.stats.best >= 3500 },
  { id: 'score9', name: 'Legendary', desc: 'Reach a score of 9,000', test: s => s.stats.best >= 9000 },
  { id: 'burn', name: 'Smoke show', desc: 'Burn out a part overclocking', test: s => s.stats.burned >= 1 },
  { id: 'hire', name: 'Boss mode', desc: 'Hire your first tech', test: s => s.techs.some(x => x > 0) },
  { id: 'bench', name: 'Big shop', desc: 'Max the work bench', test: s => s.up.bench >= 5 },
  { id: 'lvl10', name: 'Master smith', desc: 'Reach level 10', test: () => level() >= 10 },
  { id: 'stars', name: 'Perfectionist', desc: 'Get 3 stars on 5 repairs', test: s => s.stats.stars3 >= 5 },
  { id: 'vip', name: 'VIP treatment', desc: 'Finish a VIP order', test: s => s.stats.vip >= 1 },
  { id: 'miner', name: 'Crypto cowboy', desc: 'Start a mining rig', test: s => s.miners.length >= 1 },
  { id: 'pcsold', name: 'PC dealer', desc: 'Sell 3 finished PCs', test: s => s.stats.pcsSold >= 3 },
  { id: 'legend', name: 'Local legend', desc: 'Reach Legend reputation', test: s => s.rep >= 80 },
];
export function check() { for (const a of ACH) if (!S.ach[a.id] && a.test(S)) { S.ach[a.id] = Date.now(); toast('Achievement: ' + a.name, 'good'); } }

// ---------- ui plumbing (set by ui.js) ----------
export const hooks = { installed: null, toast: () => {}, sfx: () => {}, charge: null, prefer: null, cashback: null, extraIncome: null };
export function toast(m, k) { hooks.toast(m, k); }
export function sfx(n) { hooks.sfx(n); }
function fail(m) { toast(m, 'bad'); sfx('err'); return false; }
export { fail };
