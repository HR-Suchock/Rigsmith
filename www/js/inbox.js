// Customer inbox: part requests (haggle), advice requests (upsell for commission) and custom build orders.
// Self-contained: only reads the catalogue and the state API, so changes elsewhere cannot break it.
import * as G from './state.js';
import { BY_ID, byCat, TIERS } from './parts.js';
const FIRST = ['Maya', 'Arif', 'Sofia', 'Tanvir', 'Leo', 'Nadia', 'Omar', 'Ivy', 'Rafi', 'Kenji', 'Lina', 'Sami', 'Zara', 'Dev', 'Mira'];
const LAST = ['Rahman', 'Chen', 'Alvarez', 'Hossain', 'Novak', 'Okafor', 'Silva', 'Khan', 'Brown', 'Ito'];
const USES = [
  { id: 'game', label: 'competitive gaming', gpu: 1, cpu: 0.8 }, { id: 'edit', label: 'video editing', gpu: 0.8, cpu: 1, ram: 32 },
  { id: 'office', label: 'office and study', gpu: 0.15, cpu: 0.4 }, { id: 'stream', label: 'streaming', gpu: 0.9, cpu: 1, ram: 32 }, { id: 'ai', label: 'running local AI models', gpu: 1.2, cpu: 0.8, ram: 32 },
];
const CATS = ['gpu', 'cpu', 'ram', 'drive', 'psu', 'cooler', 'case'];
const NAMEC = { gpu: 'graphics card', cpu: 'processor', ram: 'memory kit', drive: 'drive', psu: 'power supply', cooler: 'cooler', case: 'case', mobo: 'motherboard' };
const hs = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rr = (...a) => (hs(...a) % 10000) / 10000;
const box = () => { const S = G.get(); if (!S.inbox) S.inbox = { msgs: [], seen: 0, last: -1, n: 1 }; return S.inbox; };
export const messages = () => box().msgs.slice().sort((a, b) => b.d - a.d);
export const unread = () => box().msgs.filter(m => !m.done && !m.read).length;
export const markSeen = () => { const b = box(); b.msgs.forEach(m => { m.read = true; }); b.seen = G.day(); G.save(false); };
/** Bank text messages: statements and payment warnings. They are plain notices with no buttons. */
export function sms(from, text, expDays = 30) { const b = box(), d = G.day(); b.msgs.push({ id: b.n++, d, exp: d + expDays, from, type: 'sms', text, read: false }); if (b.msgs.length > 60) b.msgs = b.msgs.slice(-60); G.save(false); }
export const open = () => box().msgs.filter(m => !m.done).length;

function make(d, k) {
  const b = box(), S = G.get(); const nm = FIRST[hs('f', d, k) % FIRST.length] + ' ' + LAST[hs('l', d, k) % LAST.length];
  const roll = rr('t', d, k), lvl = G.level();
  const id = b.n++;
  if (roll < 0.4) { // wants a specific kind of part
    const cat = CATS[hs('c', d, k) % CATS.length]; const pool = byCat(cat).filter(p => p.price > 25);
    const p = pool[hs('p', d, k) % pool.length]; if (!p) return null;
    return { id, d, exp: d + 7, from: nm, type: 'want', cat, pid: p.id, patience: 2, ask: 0, text: `Hi, I'm after a ${p.name}. If you have one on your rack I'll pay a fair price. I can't go too high.`, max: 1.05 + rr('m', d, k) * 0.25 };
  }
  if (roll < 0.75) { // advice / upsell
    const use = USES[hs('u', d, k) % USES.length]; const cat = use.gpu >= 0.8 && rr('x', d, k) < 0.6 ? 'gpu' : ['cpu', 'ram', 'drive'][hs('y', d, k) % 3];
    const budget = Math.round((120 + lvl * 60 + rr('b', d, k) * 400) / 10) * 10;
    return { id, d, exp: d + 8, from: nm, type: 'advice', cat, use: use.label, budget, text: `I want a new ${NAMEC[cat]} for ${use.label}. My budget is ${G.fmt0(budget)}. What do you recommend? I might spend a bit more if it is worth it.` };
  }
  // custom order
  if (lvl >= 9 && rr('el', d, k) < 0.3) { const bud = Math.round((30000 + rr('eb', d, k) * 20000) / 500) * 500; const use = USES[hs('ue', d, k) % 4 + (hs('ue', d, k) % 4 === 2 ? 1 : 0)]; return { id, d, exp: d + 14, from: nm + ' (collector)', type: 'custom', elite: true, use: use.label, tier: G.maxTier(), budget: bud, wants: ['rgb', 'win', 'wifi'].slice(0, 2 + (rr('ew', d, k) < 0.5 ? 1 : 0)), text: `Money is no object. I want the best PC you can build for ${use.label}, up to ${G.fmt0(bud)}. RGB, Windows and top-tier everything. Do not cut corners.` }; }
  const use = USES[hs('u2', d, k) % USES.length]; const t = Math.max(1, Math.min(G.maxTier(), 1 + Math.floor(rr('tt', d, k) * (G.maxTier() + 0.4))));
  const budget = Math.round(G.refCost(TIERS[t]) * (1.4 + rr('bb', d, k) * 0.3) / 10) * 10;
  const wants = []; if (rr('w', d, k) < 0.5) wants.push('wifi'); if (rr('rg', d, k) < 0.5) wants.push('rgb'); if (use.id !== 'office' && rr('ww', d, k) < 0.4) wants.push('win');
  const nice = { wifi: 'built-in Wi-Fi', rgb: 'RGB lighting', win: 'Windows installed' };
  return { id, d, exp: d + 10, from: nm, type: 'custom', use: use.label, tier: t, budget, wants, text: `I'd like you to build me a PC for ${use.label}. Budget: ${G.fmt0(budget)}${wants.length ? '. Must have: ' + wants.map(w => nice[w]).join(', ') : ''}. Can you do it?` };
}
export function tick() { return tick_(); }
function tick_() {
  const b = box(), d = G.day(); if (b.last < 0) b.last = d - 1;
  let from = Math.max(b.last + 1, d - 6);
  for (let x = from; x <= d; x++) {
    if (rr('slot', x) < 0.55) { const m = make(x, 0); if (m && b.msgs.filter(q => !q.done && q.type !== 'sms').length < 12) { b.msgs.push(m); } }
  }
  b.last = d; const before = b.msgs.length; b.msgs = b.msgs.filter(m => (!m.done && m.exp >= d) || (m.done && m.d > d - 10)); return b.msgs.length !== before;
}
const find = id => box().msgs.find(m => m.id === id);
const reply = (m, text, ok) => { m.done = true; m.result = { text, ok }; G.save(); };
/** The rack items that can answer a want-message */
export const matching = m => G.get().inv.filter(i => !i.bad && i.pid === m.pid);
export const marketPrice = m => G.priceUSD(m.pid);
export function offer(id, uid, mult) {
  const m = find(id), it = G.invItem(uid); if (!m || m.done || !it) return false;
  const price = Math.round(G.priceUSD(it.pid) * (it.cond / 100) * mult), cap = Math.round(G.priceUSD(m.pid) * m.max * (it.cond / 100));
  if (price <= cap) { G.get().inv = G.get().inv.filter(i => i.uid !== uid); G.earn(price, 12); G.addRep(2); G.sfx('cash'); G.save(); reply(m, `${m.from} bought it for ${G.fmt0(price)}.`, true); G.toast(`Sold for ${G.fmt0(price)}`, 'good'); return true; }
  m.patience--; if (m.patience < 0) { reply(m, `${m.from} walked away. The price was too high.`, false); G.toast('Customer left', 'warn'); return false; }
  m.counter = Math.round((price + cap) / 2); m.text = `That's too much for me. Would you take ${G.fmt0(m.counter)}? (${m.patience + 1} tries left)`; G.save(); return false;
}
export function takeCounter(id, uid) {
  const m = find(id), it = G.invItem(uid); if (!m || m.done || !it || !m.counter) return false;
  G.get().inv = G.get().inv.filter(i => i.uid !== uid); G.earn(m.counter, 10); G.addRep(1); G.save(); reply(m, `Deal. ${m.from} paid ${G.fmt0(m.counter)}.`, true); G.toast(`Sold for ${G.fmt0(m.counter)}`, 'good'); return true;
}
export const decline = id => { const m = find(id); if (m && !m.done) { reply(m, 'You declined.', false); } };
/** Advice: three suggestions, one cheap, one fair, one stretch */
export function options(id) {
  const m = find(id); if (!m || m.type !== 'advice') return [];
  const list = byCat(m.cat).filter(p => p.price > 20).sort((a, b) => a.price - b.price);
  const within = list.filter(p => G.priceUSD(p.id) <= m.budget), over = list.filter(p => G.priceUSD(p.id) > m.budget && G.priceUSD(p.id) <= m.budget * 1.35);
  const pick = [];
  const best = within.slice().sort((a, b) => (b.perf || b.gb || b.watts || 0) - (a.perf || a.gb || a.watts || 0))[0]; if (best) pick.push({ p: best, tag: 'Best within budget' });
  const cheap = within[Math.floor(within.length * 0.35)]; if (cheap && !pick.some(x => x.p.id === cheap.id)) pick.push({ p: cheap, tag: 'Value pick' });
  const up = over[over.length - 1]; if (up) pick.push({ p: up, tag: 'Stretch upsell' });
  return pick;
}
export function recommend(id, pid) {
  const m = find(id); if (!m || m.done) return false; const price = G.priceUSD(pid), over = price > m.budget;
  const buys = !over || rr('up', m.id, pid) < 0.5;
  if (!buys) { reply(m, `${m.from} thought it was more than they wanted to spend.`, false); G.toast('They passed on the upsell', 'warn'); return false; }
  const profit = Math.round(price * (over ? 0.18 : 0.12)); G.earn(profit, 10); G.addRep(over ? 2 : 1); G.sfx('cash'); G.save();
  reply(m, `${m.from} bought the ${BY_ID[pid].name}. Your commission: ${G.fmt0(profit)}.`, true); G.toast(`Commission ${G.fmt0(profit)}`, 'good'); return true;
}
export function acceptCustom(id) {
  const m = find(id), S = G.get(); if (!m || m.done) return false;
  const tier = TIERS[m.tier]; const cpu = BY_ID[tier.cpu], gpu = BY_ID[tier.gpu]; const use = USES.find(u => u.label === m.use) || USES[0];
  const ram = Math.max(use.ram || 0, tier.ram.reduce((n, x) => n + BY_ID[x].gb, 0)), sto = tier.drives.reduce((n, x) => n + BY_ID[x].gb, 0);
  const req = { cpu: Math.round(cpu.perf * 0.9 * (0.6 + 0.4 * use.cpu)), gpu: Math.round(gpu.perf * 0.9 * (0.4 + 0.6 * Math.min(1, use.gpu))), mt: Math.round(cpu.mt * 0.85), ram, storage: sto, ssd: true, os: true };
  if (m.elite) { req.cpu = Math.round(req.cpu * 1.1); req.gpu = Math.round(req.gpu * 1.1); req.mt = Math.round(req.mt * 1.1); req.style = 2; }
  if (m.wants.includes('wifi')) req.wifi = true; if (m.wants.includes('rgb')) req.style = 1; if (m.wants.includes('win')) req.win = true;
  const d = G.day(); const job = { id: S.jobN++, kind: 'build', client: m.from, persona: 'custom client', tier: m.tier, title: `Custom PC for ${m.use}`, brief: `${m.from} asked for a PC for ${m.use}.`, req, pay: m.budget, exp: d + 20, xp: 40 + m.tier * 25, custom: true, elite: !!m.elite };
  S.jobs.push(job); const took = !S.activeId && G.accept(job.id); G.save(); reply(m, took ? `Order accepted and active. Build it on the Bench. Budget ${G.fmt0(m.budget)}. Part of it is paid upfront.` : `Order added to your Orders tab. Finish your current order first. Budget ${G.fmt0(m.budget)}.`, true); G.toast(took ? 'Order accepted. Open the Bench' : 'Order added to Orders', 'good'); return true;
}
