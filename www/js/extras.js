// Bank, black market, AI lab, certification contracts and BIOS tuning. All fictional gameplay systems.
import * as IB from './inbox.js';
import * as G from './state.js';
import { BY_ID, byCat } from './parts.js';
import { benchmark, GAMES } from './sim.js';
const S = () => G.get();
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const fill = (s, k, d) => { const o = s[k]; if (!o || typeof o !== 'object') { s[k] = d; return; } for (const key of Object.keys(d)) if (o[key] === undefined) o[key] = d[key]; };
export function X() {
  const s = S();
  // fill defaults IN PLACE: other code holds references to these objects, so they must never be replaced
  fill(s, 'bank', { cards: [], loans: [], savings: 0, score: 620, tx: [], last: G.day(), mode: 'cash', month: Math.floor(G.day() / 30) }); if (typeof s.bank.mode !== 'string') s.bank.mode = 'cash';
  for (const l of s.bank.loans) { if (l.months == null) { l.months = 3; l.rate = Math.min(l.rate, 0.04); l.paid = 0; l.missed = 0; } }
  fill(s, 'bm', { heat: 0, last: G.day(), taken: {}, raids: 0, jobDay: -1 });
  fill(s, 'ai', { nodes: [] });
  fill(s, 'con', { gen: -1, list: [], streak: 0, done: 0 });
  fill(s, 'co', { gen: -1, offers: [], active: [], rel: {}, done: 0, failed: 0 });
  fill(s, 'story', { ch: 0 });
  fill(s.build, 'bios', { xmp: false, curve: 'balanced', rebar: false, drv: 0, bad: false });
  return s;
}
const tx = (t, amt) => { const b = S().bank; b.tx.unshift({ t, amt, d: G.day() }); if (b.tx.length > 40) b.tx.length = 40; };

// ------------------------------------------------------------------ bank
// Time: one game day is 15 minutes of play. A bank month is 30 game days (7.5 hours of play).
// Rates are monthly, so money grows slowly and debt is a real cost.
export const MONTH = 30;
export const CARDS = [
  { id: 'debit', name: 'Spark Debit', limit: 0, mfee: 0, cash: 0.005, score: 0, apr: 0, perk: 'Spends your own cash. 0.5% back.' },
  { id: 'volt', name: 'Volt Credit', limit: 600, mfee: 0, cash: 0.01, score: 560, apr: 0.028, perk: '' },
  { id: 'titan', name: 'Titan Credit', limit: 3500, mfee: 2, cash: 0.015, score: 650, apr: 0.022, perk: '' },
  { id: 'quantum', name: 'Quantum Black', limit: 15000, mfee: 10, cash: 0.02, score: 740, apr: 0.016, perk: '' },
];
/** Card description in the player's currency. */
export const perkOf = (c, f) => c.limit ? `Limit ${f(c.limit)}. ${+(c.cash * 100).toFixed(1)}% back.${c.mfee ? ' ' + f(c.mfee) + ' monthly fee.' : ''}${c.apr ? ' ' + +(c.apr * 100).toFixed(1) + '% monthly interest on unpaid balance.' : ''}` : c.perk;
export const LOANS = [
  { id: 'micro', name: 'Micro loan', amount: 300, rate: 0.04, months: 2, score: 0 },
  { id: 'garage', name: 'Garage loan', amount: 1000, rate: 0.025, months: 3, score: 580 },
  { id: 'shop', name: 'Workshop loan', amount: 4000, rate: 0.02, months: 6, score: 650 },
  { id: 'expand', name: 'Expansion loan', amount: 15000, rate: 0.016, months: 9, score: 720 },
  { id: 'venture', name: 'Venture loan', amount: 50000, rate: 0.012, months: 12, score: 780 },
];
export const SAVINGS_RATE = 0.004, SAVINGS_CAP = 50000;
export const last4 = (id) => String(1000 + (G.hash('card', id, S().day0 % 9973) % 9000));
export const scoreBand = s => (s >= 780 ? 'Excellent' : s >= 700 ? 'Good' : s >= 620 ? 'Fair' : s >= 540 ? 'Poor' : 'Very poor');
export const creditLimit = () => X().bank.cards.reduce((n, c) => n + (CARDS.find(k => k.id === c.id).limit || 0), 0);
export const creditUsed = () => X().bank.cards.reduce((n, c) => n + (c.used || 0), 0);
export const debt = () => X().bank.loans.reduce((n, l) => n + l.owed, 0) + creditUsed();
export const nextStatement = () => MONTH - (G.day() % MONTH);
export const loanInstallment = l => Math.round(l.principal / l.months + l.owed * l.rate);
export function applyCard(id) {
  const b = X().bank, c = CARDS.find(k => k.id === id); if (!c || b.cards.some(k => k.id === id)) return false;
  if (b.score < c.score) return G.fail(`Declined. You need a credit score of ${c.score}.`);
  if (b.month == null || b.month > Math.floor(G.day() / MONTH)) b.month = Math.floor(G.day() / MONTH); b.cards.push({ id, used: 0, n: last4(id), since: G.day() }); tx(`${c.name} issued`, 0); G.sfx('cash'); G.toast(`${c.name} approved. Choose how to pay in Bank.`, 'good'); G.save(); return true;
}
/** Used by G.spend. mode 'card' puts purchases on a credit card first; 'cash' only uses credit when cash runs short. */
export function charge(n, short = true) {
  const b = X().bank; if (!short && b.mode !== 'card') return false; if (short && b.mode === 'never') return false;
  for (const c of b.cards) { const def = CARDS.find(k => k.id === c.id); if (!def.limit) continue; if (c.used + n <= def.limit) { c.used += n; c.fresh = n; tx('Card purchase', -n); b._cb = n; return true; } }
  return false;
}
export const preferCard = n => X().bank.mode === 'card' && charge(n, false);
export function cashback(n) {
  const b = X().bank; if (!b.cards.length || n < 20) return; let rate = 0;
  if (b._cb) { b._cb = 0; const used = b.cards.filter(c => c.fresh).map(c => CARDS.find(k => k.id === c.id).cash); rate = used.length ? Math.max(...used) : 0; b.cards.forEach(c => (c.fresh = 0)); }
  else if (b.mode === 'card' && b.cards.some(c => c.id === 'debit')) rate = 0.005;
  if (rate > 0) { const v = Math.round(n * rate * 100) / 100; S().money += v; tx('Cashback', v); }
}
export function payCard(id, amt) {
  const c = X().bank.cards.find(k => k.id === id); if (!c) return false; amt = Math.min(Math.round(amt), Math.ceil(c.used)); if (amt <= 0) return G.fail('Enter an amount');
  if (!G.spend(amt, true)) return G.fail('Not enough cash'); c.used = Math.max(0, c.used - amt); tx('Card payment', -amt); if (c.used < 0.5) { c.used = 0; X().bank.score = clamp(X().bank.score + 4, 300, 850); } G.sfx('buy'); G.toast('Card payment made', 'good'); G.save(); return true;
}
export function takeLoan(id) {
  const b = X().bank, d = LOANS.find(l => l.id === id); if (b.loans.length >= 2) return G.fail('Two open loans is the limit');
  if (b.score < d.score) return G.fail(`Declined. You need a credit score of ${d.score}.`);
  b.month = Math.floor(G.day() / MONTH); b.loans.push({ id, name: d.name, principal: d.amount, owed: d.amount, rate: d.rate, months: d.months, paid: 0, missed: 0, since: G.day() });
  S().money += d.amount; tx(d.name, d.amount); G.sfx('cash'); G.toast(`${d.name} paid out. First installment is due at the next statement.`, 'good'); G.save(); return true;
}
export function repayLoan(i, amt) {
  const b = X().bank, l = b.loans[i]; if (!l) return false; amt = Math.min(Math.ceil(l.owed), Math.round(amt)); if (amt <= 0) return G.fail('Enter an amount');
  if (!G.spend(amt, true)) return G.fail('Not enough cash'); l.owed -= amt; tx(l.name + ' repayment', -amt);
  if (l.owed < 0.5) { b.loans.splice(i, 1); b.score = clamp(b.score + (l.missed ? 6 : 20), 300, 850); G.toast('Loan paid off', 'good'); G.sfx('level'); } else { G.sfx('buy'); G.toast('Repayment made', 'good'); } G.save(); return true;
}
export function deposit(amt) { const b = X().bank; amt = Math.round(amt * 100) / 100; if (!(amt > 0)) return G.fail('Enter an amount'); if (!G.spend(amt, true)) return G.fail('Not enough cash'); b.savings += amt; tx('Deposit', -amt); G.sfx('buy'); G.toast('Deposited', 'good'); G.save(); return true; }
export function withdraw(amt) { const b = X().bank; amt = Math.round(amt * 100) / 100; if (!(amt > 0)) return G.fail('Enter an amount'); if (amt > b.savings + 0.001) return G.fail('That is more than your savings'); b.savings = Math.max(0, b.savings - amt); S().money += amt; tx('Withdrawal', amt); G.sfx('cash'); G.toast('Withdrawn', 'good'); G.save(); return true; }
export const setMode = m => { X().bank.mode = m; G.save(); };
function monthEnd() {
  const b = X().bank, s = S(); const sv0 = b.savings, cash0 = s.money, miss = [];
  // savings interest, capped
  const earn = Math.round(Math.min(b.savings, SAVINGS_CAP) * SAVINGS_RATE * 100) / 100; if (earn > 0) { b.savings += earn; tx('Savings interest', earn); }
  let clean = true;
  for (const c of b.cards) {
    const def = CARDS.find(k => k.id === c.id); if (G.day() - (c.since ?? -99) < 10) continue;
    if (def.mfee) { if (s.money >= def.mfee) { s.money -= def.mfee; tx(def.name + ' monthly fee', -def.mfee); } else { c.used += def.mfee; } }
    if (c.used > 0.5) {
      const interest = Math.round(c.used * def.apr * 100) / 100; c.used += interest; tx(def.name + ' interest', -interest);
      const min = Math.min(Math.ceil(c.used), Math.max(10, Math.ceil(c.used * 0.1)));
      if (s.money >= min) { s.money -= min; c.used = Math.max(0, c.used - min); tx(def.name + ' minimum payment', -min); }
      else { const fee = def.id === 'quantum' ? 0 : 15; c.used += fee; b.score = clamp(b.score - 25, 300, 850); clean = false; miss.push(`${def.name} minimum payment missed. Late fee ${G.fmt0(fee)}.`); G.toast(`Missed the ${def.name} minimum payment. Late fee ${G.fmt0(fee)}`, 'bad'); }
    }
  }
  for (const l of [...b.loans]) {
    if (G.day() - (l.since ?? -99) < 10) continue;
    const inst = Math.min(Math.ceil(l.owed + l.owed * l.rate), loanInstallment(l)), interest = l.owed * l.rate;
    if (s.money >= inst) { s.money -= inst; l.owed = Math.max(0, l.owed + interest - inst); l.paid++; tx(l.name + ' installment', -inst); l.missed = Math.max(0, l.missed - 0.0); }
    else {
      l.owed += interest; l.missed++; const fee = Math.round(inst * 0.05); l.owed += fee; b.score = clamp(b.score - 35, 300, 850); clean = false; miss.push(`${l.name} installment of ${G.fmt0(inst)} missed (${l.missed} in a row). Late fee ${G.fmt0(fee)}.${l.missed >= 2 ? ' Collections may act next month.' : ''}`); G.toast(`Missed a ${l.name} installment. Late fee ${G.fmt0(fee)}`, 'bad');
      if (l.missed >= 3) { const cut = Math.round(s.money * 0.4); s.money -= cut; l.owed = Math.max(0, l.owed - cut); const cand = s.inv.filter(i => !G.isInstalled(i.uid)); if (cand.length) { const it = cand[G.hash('seize', G.day()) % cand.length]; s.inv = s.inv.filter(i => i !== it); G.toast(`Collections took ${G.fmt0(cut)} and a ${BY_ID[it.pid].name}`, 'bad'); } else G.toast(`Collections took ${G.fmt0(cut)}`, 'bad'); l.missed = 1; b.score = clamp(b.score - 30, 300, 850); }
    }
    if (l.paid >= l.months && l.owed > 0.5) { /* term over: remaining balance rolls on */ }
    if (l.owed < 0.5) { b.loans.splice(b.loans.indexOf(l), 1); b.score = clamp(b.score + 20, 300, 850); G.toast(`${l.name} fully repaid`, 'good'); }
  }
  if (clean && (b.cards.some(c => c.used > 0) || b.loans.length)) b.score = clamp(b.score + 3, 300, 850);
  const ratio = creditUsed() / (creditLimit() || 1); if (creditLimit() && ratio > 0.8) b.score = clamp(b.score - 5, 300, 850);
  // text messages from the bank: a statement every month, and an alert for every missed payment
  const owed = b.loans.reduce((n, l) => n + l.owed, 0), card = creditUsed();
  IB.sms('Rigsmith Bank', `Statement ${G.dateText(G.day())}. Savings ${G.fmt0(b.savings)}${b.savings - sv0 > 0.5 ? ` (interest +${G.fmt0(b.savings - sv0)})` : ''}. Cash on hand ${G.fmt0(s.money)} (was ${G.fmt0(cash0)}). Card balance ${G.fmt0(card)}. Loans owed ${G.fmt0(owed)}. Credit score ${b.score}.`, 45);
  miss.forEach(t => IB.sms('Rigsmith Bank ALERT', 'Payment missed: ' + t + ` Credit score now ${b.score}.`, 45));
  b.warned = null;
}
/** A reminder a few days before the next statement, when something will be taken from your cash. */
function payWarn() {
  const b = X().bank, s = S(), m = Math.floor(G.day() / MONTH), left = (m + 1) * MONTH - G.day(); if (left > 3 || b.warned === m) return;
  let due = 0; const lines = [];
  for (const l of b.loans) { if (G.day() - (l.since ?? -99) < 10) continue; const inst = Math.min(Math.ceil(l.owed + l.owed * l.rate), loanInstallment(l)); due += inst; lines.push(`${l.name} ${G.fmt0(inst)}`); }
  for (const c of b.cards) { if (c.used > 0.5) { const min = Math.min(Math.ceil(c.used), Math.max(10, Math.ceil(c.used * 0.1))); due += min; lines.push(`${(CARDS.find(k => k.id === c.id) || {}).name || 'Card'} minimum ${G.fmt0(min)}`); } }
  if (due <= 0) return; b.warned = m;
  IB.sms(s.money < due ? 'Rigsmith Bank ALERT' : 'Rigsmith Bank', s.money < due ? `Low balance warning: ${G.fmt0(due)} is due in ${left} day${left === 1 ? '' : 's'} (${lines.join(', ')}) but you only have ${G.fmt0(s.money)} in cash. Add funds to avoid late fees.` : `Payment reminder: ${G.fmt0(due)} will be taken in ${left} day${left === 1 ? '' : 's'} (${lines.join(', ')}).`, 10);
}
function bankDay() { const b = X().bank, m = Math.floor(G.day() / MONTH); if (b.month == null) { b.month = m; return; } if (m > b.month) monthEnd(); b.month = m; payWarn(); }
// ------------------------------------------------------------------ black market
export const BM_MIN_LEVEL = 4;
export const heat = () => X().bm.heat;
const BMKIND = {
  grey: { f: 0.66, tag: 'Grey import', risk: 'Low risk' },
  stolen: { f: 0.42, tag: 'Hot goods', risk: 'Police interest' },
  fake: { f: 0.38, tag: 'Relabelled', risk: 'Too good to be true' },
  sample: { f: 0.34, tag: 'Engineering sample', risk: 'Unstable silicon' },
  leak: { f: 0.5, tag: 'Unreleased leak', risk: 'Prototype. May be dead, may draw a raid' },
  vault: { f: 0.62, tag: 'Premium stock', risk: 'Cheap flagship, some risk' },
};
export function bmListings(d = G.day()) {
  const r = G.rnd(G.hash('bm', Math.floor(d / 2))); const cats = ['cpu', 'gpu', 'gpu', 'ram', 'drive', 'mobo', 'psu', 'cooler']; const lv = G.maxTier();
  const out = [];
  for (let i = 0; i < 8; i++) {
    const cat = cats[Math.floor(r() * cats.length)], pool = byCat(cat).filter(p => p.price > 40); const p = pool[Math.floor(r() * pool.length)]; if (!p) continue;
    const q = r(); const kind = q < 0.4 ? 'grey' : q < 0.65 ? 'stolen' : q < 0.85 ? 'fake' : 'sample';
    out.push({ id: `${Math.floor(d / 2)}-${i}`, pid: p.id, kind, price: Math.max(8, Math.round(G.baseUSD(p.id) * BMKIND[kind].f)) });
  }
  // premium secrets: unreleased products and flagship stock at a discount
  const fut = G.listFuture(d); const pr = G.hash('bmp', Math.floor(d / 2));
  if (fut.length) { const p = fut[pr % fut.length]; out.push({ id: `${Math.floor(d / 2)}-L1`, pid: p.id, kind: 'leak', price: Math.max(20, Math.round(G.baseUSD(p.id) * BMKIND.leak.f)) }); if (fut.length > 2 && G.level() >= 8) { const q = fut[(pr + 1) % fut.length]; if (q.id !== p.id) out.push({ id: `${Math.floor(d / 2)}-L2`, pid: q.id, kind: 'leak', price: Math.max(20, Math.round(G.baseUSD(q.id) * BMKIND.leak.f)) }); } }
  const fl = ['gpu', 'cpu'].map(c => byCat(c).filter(p => p.price >= 600).sort((a, b) => b.price - a.price)[pr % 4]).filter(Boolean); for (const p of fl.slice(0, 1)) out.push({ id: `${Math.floor(d / 2)}-V1`, pid: p.id, kind: 'vault', price: Math.round(G.baseUSD(p.id) * BMKIND.vault.f) });
  return out.filter(o => !X().bm.taken[o.id]);
}
export const bmInfo = k => BMKIND[k];
export function buyBM(id) {
  const s = X(), o = bmListings().find(x => x.id === id); if (!o) return false;
  if (G.level() < BM_MIN_LEVEL) return G.fail(`Reach level ${BM_MIN_LEVEL} to get invited`);
  if (s.inv.length >= G.rackCap()) return G.fail('Storage rack is full');
  if (!G.spend(o.price)) return G.fail('Not enough cash');
  s.bm.taken[o.id] = true; S().stats.bmBought = (S().stats.bmBought || 0) + 1; const r = G.rnd(G.hash('bmb', id, s.uidN)); let msg = '', kind = 'info';
  if (o.kind === 'grey') { G.giveItem(o.pid, 70 + Math.floor(r() * 26)); msg = 'Delivered. Looks fine.'; }
  else if (o.kind === 'stolen') { if (r() < 0.14) { s.bm.heat += 10; msg = 'It was a sting. The seller vanished with your cash.'; kind = 'bad'; } else { const it = G.giveItem(o.pid, 85 + Math.floor(r() * 16)); it.hot = true; s.bm.heat = Math.min(100, s.bm.heat + 12); msg = 'Handed over in a car park. Keep your head down.'; } }
  else if (o.kind === 'fake') { const dead = r() < 0.55; G.giveItem(o.pid, dead ? 40 : 50 + Math.floor(r() * 25), dead); msg = dead ? 'The label lied. This one is dead.' : 'It works, barely. Worn out.'; kind = dead ? 'bad' : 'warn'; }
  else if (o.kind === 'leak') { const q = r(); if (q < 0.18) { s.bm.heat = Math.min(100, s.bm.heat + 14); msg = 'A decoy. The seller was a tip-off.'; kind = 'bad'; } else if (q < 0.4) { G.giveItem(o.pid, 55, true); msg = 'The prototype board is dead on arrival.'; kind = 'bad'; } else { const it = G.giveItem(o.pid, 78 + Math.floor(r() * 18)); it.hot = r() < 0.35; if (it.hot) s.bm.heat = Math.min(100, s.bm.heat + 6); msg = 'A pre-release unit. Not on sale anywhere yet.'; kind = 'good'; } }
  else if (o.kind === 'vault') { const q = r(); if (q < 0.12) { G.giveItem(o.pid, 45, true); msg = 'Damaged in transit. It is dead.'; kind = 'bad'; } else { G.giveItem(o.pid, 85 + Math.floor(r() * 14)); msg = 'Flagship stock at a quiet price.'; kind = 'good'; } }
  else { const dead = r() < 0.25; G.giveItem(o.pid, 60 + Math.floor(r() * 30), dead); msg = dead ? 'The sample never worked.' : 'An engineering sample. Runs, but who knows.'; kind = dead ? 'bad' : 'info'; }
  s.stats.bought++; G.toast(msg, kind); G.sfx(kind === 'bad' ? 'err' : 'buy'); G.save(); return true;
}
export function fence(uid) {
  const s = X(), it = G.invItem(uid); if (!it || G.isInstalled(uid)) return false;
  const v = Math.round(G.sellUSD(it) * 1.25); s.inv = s.inv.filter(i => i !== it); s.money += v; s.stats.earned += v; s.bm.heat = Math.min(100, s.bm.heat + 5); G.toast(`Fence paid ${G.fmt(v)}, no questions`, 'good'); G.sfx('cash'); G.save(); return true;
}
export function launder(uid) {
  const it = G.invItem(uid); if (!it || !it.hot) return false; const fee = Math.round(G.sellUSD(it) * 0.15 + 5); if (!G.spend(fee)) return G.fail('Not enough cash'); delete it.hot; G.toast('Serial numbers cleaned', 'good'); G.save(); return true;
}
export function nightJob() {
  const s = X(), d = G.day(); if (s.bm.jobDay === d) return G.fail('Nothing new until the next game day'); s.bm.jobDay = d;
  const r = G.rnd(G.hash('job', d, s.uidN)), pay = Math.round((120 + r() * 380) * (1 + G.level() * 0.12));
  if (r() < 0.3) { const fine = Math.round(pay * 0.6); s.money = Math.max(0, s.money - fine); s.bm.heat = Math.min(100, s.bm.heat + 15); G.toast(`The job went wrong. ${G.fmt0(fine)} in fines`, 'bad'); G.sfx('err'); }
  else { G.earn(pay, 20); s.bm.heat = Math.min(100, s.bm.heat + 8); G.toast(`Cash-in-hand job paid ${G.fmt0(pay)}`, 'good'); G.sfx('cash'); }
  G.save();
}
function bmDay() {
  const b = X().bm; b.heat = Math.max(0, b.heat - 4);
  if (b.heat >= 60 && G.rnd(G.hash('raid', G.day()))() < b.heat / 160) {
    const s = S(), fine = Math.max(100, Math.round(s.money * 0.15)); s.money = Math.max(0, s.money - fine);
    const hot = s.inv.filter(i => i.hot && !G.isInstalled(i.uid)); s.inv = s.inv.filter(i => !hot.includes(i)); b.heat = 20; b.raids++; G.addRep(-5);
    G.toast(`Raid! Fined ${G.fmt0(fine)}${hot.length ? ` and ${hot.length} hot part(s) seized` : ''}`, 'bad'); G.sfx('crash');
  }
}
// ------------------------------------------------------------------ AI lab
export const MODELS = [
  { id: '3b', name: 'Tiny 3B', b: 3, vram: 3, ram: 4 }, { id: '7b', name: 'Chat 7B', b: 7, vram: 5.5, ram: 8 }, { id: '13b', name: 'Chat 13B', b: 13, vram: 9.5, ram: 16 },
  { id: '34b', name: 'Coder 34B', b: 34, vram: 21, ram: 32 }, { id: '70b', name: 'Giant 70B', b: 70, vram: 42, ram: 64 },
];
export function tokensPerSec(v, m) {
  const gb = v.ram.reduce((n, r) => n + r.gb, 0), cpu = v.cpu;
  if (!cpu) return { tps: 0, mode: 'No CPU' };
  if (gb < m.ram * 0.5) return { tps: 0, mode: 'Out of memory' };
  const scale = Math.pow(7 / m.b, 0.85);
  if (v.gpu && v.gpu.vram >= m.vram) return { tps: Math.round(v.gpu.perf * 4.2 * scale * 10) / 10, mode: 'GPU' };
  if (v.gpu && v.gpu.vram >= m.vram * 0.4) return { tps: Math.max(0.4, Math.round((cpu.mt * 0.16 + v.gpu.perf * 0.5) * scale * 10) / 10), mode: 'Split to CPU' };
  return { tps: Math.max(0.3, Math.round(cpu.mt * 0.16 * scale * 10) / 10), mode: 'CPU only' };
}
export const aiDemand = (d = G.day()) => 0.7 + ((G.hash('ai', Math.floor(d / 3)) % 1000) / 1000) * 0.9;
export const nodeCap = () => Math.min(4, 1 + Math.floor(G.level() / 5));
export const nodeIncome = n => Math.max(0, n.tps * 0.008 * aiDemand() - n.draw * 0.002);
export const aiIncome = () => X().ai.nodes.reduce((n, k) => n + nodeIncome(k), 0);
export function startNode() {
  S().stats.leased = S().stats.leased || 0;
  const s = X(); if (s.ai.nodes.length >= nodeCap()) return G.fail('No free rack space. Reach a higher level.');
  const v = G.view(), bm = benchmark(v, G.benchExtra()); if (!bm.ok || bm.outcome !== 'stable' || !v.gpu) return G.fail('You need a stable PC with a graphics card');
  const t = tokensPerSec(v, MODELS[1]); if (t.mode !== 'GPU') return G.fail('The 7B model must fit in graphics memory');
  s.ai.nodes.push({ name: `${v.gpu.name.replace(/^(NVIDIA GeForce |AMD Radeon |Intel )/, '')} node`, tps: t.tps, draw: bm.draw, pc: G.detachBuild() }); G.sfx('level'); G.toast('Rig is now leasing AI compute', 'good'); G.save(); return true;
}
export function stopNode(i, how = 'scrap') { const s = X(), n = s.ai.nodes[i]; if (!n) return; if (n.pc && how === 'dismantle') G.dismantlePC(n.pc); else if (n.pc && how === 'store') { if (G.get().garage.length >= G.garageCap()) return G.fail('Your PC storage is full'); G.get().garage.push({ id: G.get().uidN++, name: n.name, ...n.pc, at: G.day() }); } s.ai.nodes.splice(i, 1); G.save(); return true; }
/** "Smith", the in-game advisor. Rule based, runs on the device. */
export function advise(kind, budget = 800) {
  const v = G.view(), out = [];
  if (!v.cpu && !v.gpu && !v.mobo) return ['Your bench is empty. Start with a motherboard, then a CPU.'];
  const bm = benchmark(v, G.benchExtra());
  if (!bm.ok) { out.push(`It will not boot yet: ${bm.boot.failure.title}. ${bm.boot.failure.hint}`); return out; }
  if (kind === 'review') {
    out.push(`Score ${bm.score.toLocaleString()}. CPU ${bm.cpuPerf.toFixed(0)}, graphics ${bm.gpuPerf.toFixed(0)}.`);
    if (bm.gpuPerf < bm.cpuPerf * 0.55) out.push('The graphics card is the bottleneck. Spend on the GPU first.'); else if (bm.cpuPerf < bm.gpuPerf * 0.9) out.push('The CPU holds the GPU back in many games. A faster CPU would add frames.');
    else out.push('CPU and GPU are well balanced.');
    if (bm.draw > v.psu.watts * 0.8) out.push(`The ${v.psu.watts} W PSU is above 80% load. Get more headroom.`);
    if (bm.temps.cpu > 85) out.push('The CPU runs hot. Re-apply thermal paste or fit a bigger cooler.'); if (bm.temps.gpu > 85) out.push('The GPU runs hot. Add case fans or tidy the cables.');
    const gb = v.ram.reduce((n, r) => n + r.gb, 0); if (gb < 16) out.push('Under 16 GB of RAM limits modern games.');
    if (!v.drives.some(d => d.kind !== 'HDD')) out.push('There is no SSD. It would make everything feel faster.');
    const t = tokensPerSec(v, MODELS[1]); out.push(`Local AI: a 7B model runs at about ${t.tps} tokens/s (${t.mode}).`);
  } else if (kind === 'upgrade') {
    const gpus = byCat('gpu').filter(p => v.gpu && p.perf > v.gpu.perf && p.len <= (v.case ? v.case.maxGpu : 999) && G.baseUSD(p.id) <= budget).sort((a, b) => b.perf / G.baseUSD(b.id) - a.perf / G.baseUSD(a.id));
    const cpus = byCat('cpu').filter(p => v.cpu && v.mobo && p.socket === v.mobo.socket && p.perf > v.cpu.perf && G.baseUSD(p.id) <= budget).sort((a, b) => b.perf / G.baseUSD(b.id) - a.perf / G.baseUSD(a.id));
    const wantGpu = bm.gpuPerf <= bm.cpuPerf * 0.9;
    if (wantGpu && gpus[0]) out.push(`Best value upgrade under ${G.fmt0(budget)}: ${gpus[0].name} for ${G.fmt0(G.priceUSD(gpus[0].id))}. About +${Math.round((gpus[0].perf / v.gpu.perf - 1) * 100)}% graphics.`);
    else if (cpus[0]) out.push(`Best value upgrade under ${G.fmt0(budget)}: ${cpus[0].name} for ${G.fmt0(G.priceUSD(cpus[0].id))}. It fits your ${v.mobo.socket} board.`);
    else out.push('Nothing in your budget beats what you have. Save up, or check the used market.');
  } else if (kind === 'cooling') {
    out.push(`CPU ${bm.temps.cpu}°C, GPU ${bm.temps.gpu}°C under load. ${bm.throttled ? 'Thermal throttling is costing you performance.' : 'No throttling.'}`);
    out.push(`Power: ${bm.draw} W of ${v.psu.watts} W (${Math.round(bm.draw / v.psu.watts * 100)}% load).${bm.draw > v.psu.watts * 0.8 ? ' Too tight. Fit a bigger PSU.' : ' Healthy headroom.'}`);
    const b = S().build; out.push(`Airflow: ${v.fans.length} case fan${v.fans.length === 1 ? '' : 's'}, cable tidiness ${Math.round((b.tidy || 0) * 100)}%, dust ${Math.round((b.dust || 0) * 100)}%, paste quality ${Math.round((b.pasteQ || 0) * 100)}%.`);
    out.push(`Estimated noise ${noise(v)} dB.`);
    if (bm.temps.cpu > 80) out.push('Tip: fresh paste, a bigger cooler, or turbo fan curve in the BIOS.'); if ((b.dust || 0) > 0.4) out.push('Tip: clean the dust at the repair desk.');
  } else if (kind === 'value') {
    const cost = G.buildCost(v), val = G.pcValue(v, bm);
    out.push(`Parts cost about ${G.fmt0(cost)}. A buyer would pay roughly ${G.fmt0(val)} today.`); out.push(val > cost * 1.1 ? 'This PC sells for a profit.' : 'Selling now would not cover the parts. Build for an order instead.');
    out.push(`Rigmark score ${bm.score.toLocaleString()}: ${G.fmt0(cost / Math.max(1, bm.score) * 1000)} per 1,000 points.`);
  } else if (kind === 'games') {
    const rows = GAMES.map(g => [g.name, bm.fps[g.id][1440]]).sort((a, b) => b[1] - a[1]);
    out.push('Frame rate at 1440p:'); rows.forEach(([n, f]) => out.push(`${n}: ${f} fps${f >= 60 ? '' : f >= 30 ? ' (playable)' : ' (too slow)'}`));
  } else if (kind === 'details') {
    out.push(`CPU: ${v.cpu.name}, ${v.cpu.cores} cores.`); out.push(`Graphics: ${v.gpu ? v.gpu.name + ', ' + v.gpu.vram + ' GB' : 'integrated'}.`);
    out.push(`Memory: ${v.ram.reduce((n, r) => n + r.gb, 0)} GB ${v.ram[0] ? v.ram[0].type : ''}.`); out.push(`Storage: ${v.drives.map(d => d.name).join(', ') || 'none'}.`);
    out.push(`Board: ${v.mobo.name} (${v.mobo.form}). Case: ${v.case ? v.case.name : 'none'}. PSU: ${v.psu.watts} W ${v.psu.eff || ''}.`); out.push(`System: ${v.os ? v.os.name : 'not installed yet'}. Wi-Fi: ${v.net || (v.mobo && v.mobo.wifi) ? 'yes' : 'no'}.`);
  } else if (kind === 'ai') {
    for (const m of MODELS) { const t = tokensPerSec(v, m); out.push(`${m.name}: ${t.tps ? t.tps + ' tokens/s' : 'does not fit'} (${t.mode})`); }
    out.push('More graphics memory matters most for AI. Bandwidth decides the speed.');
  }
  return out;
}
// ------------------------------------------------------------------ BIOS
export const CURVES = { silent: { name: 'Silent', temp: 6, db: -6 }, balanced: { name: 'Balanced', temp: 0, db: 0 }, turbo: { name: 'Turbo', temp: -5, db: 7 } };
export function noise(v) {
  const b = X().build.bios, parts = [...v.fans.map(f => f.db || 25), v.cooler ? v.cooler.db || 28 : 0, v.gpu ? 20 + v.gpu.power / 12 : 0].filter(Boolean);
  if (!parts.length) return 0; return Math.round(10 * Math.log10(parts.reduce((n, d) => n + Math.pow(10, d / 10), 0)) + CURVES[b.curve].db);
}
export function setBios(k, val) { const b = X().build.bios; b[k] = val; S().build.powered = false; G.save(); }
export function updateDriver() {
  const b = X().build.bios; if (b.drv >= 3 && !b.bad) return G.fail('Drivers are up to date');
  if (b.bad) { b.bad = false; G.toast('Rolled back to the previous driver', 'good'); } else { b.drv++; b.bad = G.rnd(G.hash('drv', b.drv, S().uidN))() < 0.2; G.toast(b.bad ? 'New driver installed, but frame rates dropped. Roll it back.' : 'Driver updated', b.bad ? 'warn' : 'good'); }
  S().build.powered = false; G.save(); return true;
}
export const biosExtra = () => { const b = X().build.bios; return { curveT: CURVES[b.curve].temp, fpsMul: (1 + b.drv * 0.02 - (b.bad ? 0.1 : 0)) * (b.rebar ? 1.03 : 1), ramMul: b.xmp ? 1.04 : 1 }; };
// ------------------------------------------------------------------ certification contracts
const bmCache = () => benchmark(G.view(), G.benchExtra());
const POOL = [
  l => { const g = GAMES[Math.floor(l.r() * GAMES.length)], res = [1080, 1440][Math.floor(l.r() * 2)], n = Math.round((40 + l.lv * 9) / 5) * 5; return { title: `Run ${g.name} at ${res}p at ${n}+ fps`, pay: 60 + n * 3, test: bm => bm.fps[g.id][res] >= n }; },
  l => { const t = 90 - Math.round(l.r() * 18); return { title: `Keep CPU and GPU under ${t}°C`, pay: 90 + (90 - t) * 5, test: bm => bm.temps.cpu <= t && bm.temps.gpu <= t }; },
  l => { const n = 36 + Math.round(l.r() * 8); return { title: `Build a quiet PC: ${n} dB or less`, pay: 120 + (45 - n) * 18, test: () => noise(G.view()) <= n }; },
  l => { const n = 8 + Math.round(l.r() * l.lv * 3); return { title: `Local AI: 7B model at ${n}+ tokens/s`, pay: 100 + n * 8, test: () => tokensPerSec(G.view(), MODELS[1]).tps >= n }; },
  l => { const w = 250 + Math.round(l.r() * 5) * 40, s = 1200 + l.lv * 450; return { title: `Efficient rig: under ${w} W with a score of ${s}+`, pay: 140 + s / 6, test: bm => bm.draw <= w && bm.score >= s }; },
  l => { const gb = [16, 32, 64][Math.floor(l.r() * 3)]; return { title: `Workstation: ${gb} GB RAM and a fast SSD`, pay: 110 + gb * 6, test: () => { const v = G.view(); return v.ram.reduce((n, r) => n + r.gb, 0) >= gb && v.drives.some(d => d.speed >= 3000); } }; },
];
export function contracts() {
  const c = X().con, g = Math.floor(G.day() / 3);
  if (c.gen !== g) {
    if (c.gen >= 0 && c.list.length && !c.list.some(k => k.claimed)) c.streak = 0;
    const r = G.rnd(G.hash('con', g)), lv = G.level(); c.gen = g; c.list = [];
    const used = new Set(); while (c.list.length < 4) { const i = Math.floor(r() * POOL.length); if (used.has(i)) continue; used.add(i); const d = POOL[i]({ r, lv }); c.list.push({ i, g, title: d.title, pay: Math.round(d.pay * (1 + lv * 0.08)), claimed: false, seed: [i, g] }); }
  }
  return c.list;
}
export function checkContract(idx) {
  const c = X().con, k = contracts()[idx]; if (!k || k.claimed) return false;
  const r = G.rnd(G.hash('con', k.g)), lv = G.level(), used = new Set(); let def = null, n = 0;
  while (n < 4) { const i = Math.floor(r() * POOL.length); if (used.has(i)) continue; used.add(i); const d = POOL[i]({ r, lv }); if (i === k.i) def = d; n++; }
  const bm = bmCache(); if (!bm.ok || bm.outcome !== 'stable') return G.fail('Your PC must boot and pass a stable benchmark first');
  if (!def || !def.test(bm)) return G.fail('Not there yet. Your current build does not meet the brief.');
  k.claimed = true; c.streak++; c.done++; const bonus = 1 + Math.min(0.5, (c.streak - 1) * 0.05), pay = Math.round(k.pay * bonus);
  G.earn(pay, 35); G.toast(`Contract complete: ${G.fmt0(pay)}${c.streak > 1 ? ` (streak ×${c.streak})` : ''}`, 'good'); G.sfx('cash'); G.save(); return true;
}

// ------------------------------------------------------------------ company contracts
// Multi-PC supply deals with real-world clients: a deposit on signing, a deadline, a spec, and a penalty if you miss it.
export const COMPANIES = [
  { id: 'northwind', name: 'Northwind Schools', kind: 'School computer lab', tag: 'Education', units: [4, 8], spec: { score: 0.5, ram: 8 }, rate: 0.85, days: 14 },
  { id: 'brightline', name: 'Brightline Net Cafe', kind: 'Internet cafe gaming seats', tag: 'Gaming', units: [4, 6], spec: { score: 1.0, ram: 16, gpu: true }, rate: 1.0, days: 12 },
  { id: 'hexa', name: 'Hexa Finance Group', kind: 'Office fit-out', tag: 'Office', units: [3, 6], spec: { score: 0.7, ram: 16, noise: 40 }, rate: 1.05, days: 10 },
  { id: 'vortex', name: 'Vortex Esports', kind: 'Pro team rigs', tag: 'Esports', units: [2, 5], spec: { score: 1.6, ram: 32, gpu: true }, rate: 1.3, days: 9 },
  { id: 'medion', name: 'Medion Clinic', kind: 'Reception and records PCs', tag: 'Healthcare', units: [2, 4], spec: { score: 0.6, ram: 16, noise: 38 }, rate: 1.15, days: 10 },
  { id: 'civic', name: 'City Procurement Office', kind: 'Public tender', tag: 'Tender', units: [6, 10], spec: { score: 0.8, ram: 16 }, rate: 0.8, days: 21 },
  { id: 'pixelwave', name: 'Pixelwave Studio', kind: 'Render workstations', tag: 'Creative', units: [2, 4], spec: { score: 1.8, ram: 64, gpu: true }, rate: 1.35, days: 12 },
  { id: 'kestrel', name: 'Kestrel Logistics', kind: 'Warehouse terminals', tag: 'Industry', units: [5, 8], spec: { score: 0.45, ram: 8 }, rate: 0.9, days: 14 },
];
const ratingOf = id => { const n = X().co.rel[id] || 0; return n >= 8 ? 3 : n >= 4 ? 2 : n >= 1 ? 1 : 0; };
export const relLabel = id => ['New client', 'Known supplier', 'Trusted supplier', 'Preferred partner'][ratingOf(id)];
export function companyOffers() {
  const c = X().co, g = Math.floor(G.day() / 4);
  if (c.gen !== g) {
    c.gen = g; const r = G.rnd(G.hash('co', g)), lv = G.level(); c.offers = [];
    const pool = COMPANIES.filter(k => lv >= 3 || ['northwind', 'kestrel', 'hexa'].includes(k.id));
    const used = new Set(); const want = Math.min(3, pool.length);
    while (c.offers.length < want) {
      const k = pool[Math.floor(r() * pool.length)]; if (used.has(k.id)) continue; used.add(k.id);
      const n = k.units[0] + Math.floor(r() * (k.units[1] - k.units[0] + 1)), perUnit = Math.round((420 + lv * 55) * (0.7 + k.spec.score * 0.7) * k.rate * (1 + ratingOf(k.id) * 0.06) * (0.95 + r() * 0.15));
      c.offers.push({ id: g * 10 + c.offers.length, co: k.id, name: k.name, kind: k.kind, tag: k.tag, units: n, per: perUnit, spec: k.spec, days: k.days + Math.floor(r() * 4), dep: 0.25, pen: 0.2 });
    }
  }
  return c.offers;
}
export const companyActive = () => X().co.active;
export function acceptCompany(id) {
  const c = X().co, o = c.offers.find(x => x.id === id); if (!o) return false;
  if (c.active.length >= 2) return G.fail('Finish one of your two active contracts first');
  const total = o.units * o.per, dep = Math.round(total * o.dep); c.offers = c.offers.filter(x => x !== o);
  c.active.push({ ...o, total, dep, due: G.day() + o.days, delivered: 0 }); G.earn(dep); G.toast(`Signed with ${o.name}. Deposit ${G.fmt0(dep)} received`, 'good'); G.sfx('cash'); G.save(); return true;
}
export function specCheck(spec, bm, v) {
  const out = []; const ram = v.ram.reduce((n, r) => n + r.gb, 0);
  out.push(['Stable benchmark', bm.ok && bm.outcome === 'stable']); if (bm.ok) out.push([`Score ${Math.round(spec.score * 1000)}+`, bm.score >= spec.score * 1000]); if (spec.ram) out.push([`${spec.ram} GB RAM`, ram >= spec.ram]);
  if (spec.gpu) out.push(['Dedicated graphics card', !!v.gpu]); if (spec.noise) out.push([`${spec.noise} dB or quieter`, noise(v) <= spec.noise]);
  return out;
}
export const specLabels = spec => [`Score ${Math.round(spec.score * 1000)}+`, spec.ram && `${spec.ram} GB RAM`, spec.gpu && 'Graphics card', spec.noise && `${spec.noise} dB or quieter`].filter(Boolean);
export function deliverCompany(idx) {
  const c = X().co, k = c.active[idx]; if (!k) return false;
  if (G.day() > k.due) return G.fail('This contract is overdue');
  const v = G.view(), bm = bmCache(), rows = specCheck(k.spec, bm, v);
  if (rows.some(r => !r[1])) return G.fail('The bench PC does not meet the spec: ' + rows.filter(r => !r[1]).map(r => r[0]).join(', '));
  if (G.asmPending().length) return G.fail('Finish the assembly first');
  G.consumeBuild(); k.delivered++; G.sfx('cash'); G.toast(`Unit ${k.delivered} of ${k.units} delivered to ${k.name}`, 'good');
  if (k.delivered >= k.units) {
    const pay = k.total - k.dep, bonus = G.day() <= k.due - Math.ceil(k.days / 3) ? Math.round(k.total * 0.08) : 0;
    G.earn(pay + bonus, 40 + k.units * 12); G.addRep(3); c.rel[k.co] = (c.rel[k.co] || 0) + 1; c.done++; c.active.splice(idx, 1);
    G.toast(`${k.name} contract complete: ${G.fmt0(pay)}${bonus ? ' + early bonus ' + G.fmt0(bonus) : ''}`, 'good');
  }
  G.save(); return true;
}
export function dropCompany(idx) {
  const c = X().co, k = c.active[idx]; if (!k) return false;
  const fine = Math.round(k.total * k.pen); G.get().money = Math.max(0, G.get().money - fine); G.addRep(-6); c.failed++; c.rel[k.co] = Math.max(0, (c.rel[k.co] || 0) - 1); c.active.splice(idx, 1);
  G.toast(`Cancelled. ${k.name} kept the deposit and fined you ${G.fmt0(fine)}`, 'bad'); G.save(); return true;
}
function companyDay() {
  const c = X().co, d = G.day(); for (let i = c.active.length - 1; i >= 0; i--) { const k = c.active[i]; if (d > k.due + 1) { const fine = Math.round(k.total * k.pen); G.get().money = Math.max(0, G.get().money - fine); G.addRep(-6); c.failed++; c.rel[k.co] = Math.max(0, (c.rel[k.co] || 0) - 1); c.active.splice(i, 1); G.toast(`Missed the deadline for ${k.name}. Fined ${G.fmt0(fine)}`, 'bad'); G.sfx('err'); } }
}
// ------------------------------------------------------------------ daily tick
export function tickDays() {
  const b = X().bank, d = G.day(); let n = clamp(d - b.last, 0, 60);
  for (let i = 0; i < n; i++) { bankDay(); bmDay(); }
  companyDay();
  b.last = d; if (n) G.save(false);
}

// ------------------------------------------------------------------ STORY
/** A short career in chapters. Each chapter has a goal, a reward and a line of story. */
export const STORY = [
  { t: 'Chapter 1: The garage', story: 'Your uncle left you a rusty bench, a soldering iron and a stack of unpaid bills. The neighbourhood needs a PC shop that actually listens.', goal: 'Build and deliver 3 PCs', ok: s => s.stats.built >= 3, prog: s => `${Math.min(3, s.stats.built)}/3`, pay: 400, xp: 60 },
  { t: 'Chapter 2: Word of mouth', story: 'Omar from the tea stall tells everyone about the fix you did for him. Phones start ringing.', goal: 'Fix 3 broken PCs', ok: s => s.stats.repaired >= 3, prog: s => `${Math.min(3, s.stats.repaired)}/3`, pay: 700, xp: 90 },
  { t: 'Chapter 3: Reputation', story: 'A local gaming cafe wants to know if you are the real deal. They ask around.', goal: 'Reach reputation 40', ok: s => s.rep >= 40, prog: s => `${Math.min(40, Math.round(s.rep))}/40`, pay: 1200, xp: 140 },
  { t: 'Chapter 4: Wires and money', story: 'Parts cost real money up front. A friend says the bank has a plan for people like you.', goal: 'Take a bank loan or open a card', ok: s => s.bank && (s.bank.loans.length || s.bank.cards.length), prog: s => (s.bank.loans.length || s.bank.cards.length ? 'Done' : 'Not yet'), pay: 800, xp: 100 },
  { t: 'Chapter 5: Back alley', story: 'A man in a grey jacket mentions parts that have not been released yet. Cheap, quiet, risky.', goal: 'Buy something from the black market', ok: s => s.stats.bmBought >= 1, prog: s => `${Math.min(1, s.stats.bmBought || 0)}/1`, pay: 1500, xp: 160 },
  { t: 'Chapter 6: The machine room', story: 'AI labs are renting any spare GPU they can find. A PC that sleeps at night could pay your rent.', goal: 'Lease a PC in the AI Lab or run a mining rig', ok: s => (s.ai.nodes.length + s.miners.length) >= 1 || s.stats.leased >= 1, prog: s => ((s.ai.nodes.length + s.miners.length) ? 'Running' : 'Not yet'), pay: 3000, xp: 220 },
  { t: 'Chapter 7: Big contracts', story: 'A company wants twenty office PCs and expects invoices, deadlines and no excuses.', goal: 'Finish a company contract', ok: s => s.co.done >= 1, prog: s => `${Math.min(1, s.co.done)}/1`, pay: 6000, xp: 320 },
  { t: 'Chapter 8: Rigsmith', story: 'The sign above the door finally has your name on it. People drive across town for a build with your name on the invoice.', goal: 'Reach level 10 and earn a 3-star repair', ok: s => G.level() >= 10 && s.stats.stars3 >= 1, prog: s => `Level ${Math.min(10, G.level())}/10`, pay: 15000, xp: 600 },
  { t: 'Chapter 9: The benchmark kid', story: 'A teenager from the next street keeps asking what your best machine scores. He posts the numbers online. Everyone starts comparing.', goal: 'Reach a Rigmark score of 6,000', ok: s => s.stats.best >= 6000, prog: s => `${Math.min(6000, Math.round(s.stats.best))}/6000`, pay: 8000, xp: 400 },
  { t: 'Chapter 10: The supply crunch', story: 'A shipping delay empties every distributor. Shops raise prices overnight. You buy smart and keep your customers.', goal: 'Buy 40 parts in total', ok: s => s.stats.bought >= 40, prog: s => `${Math.min(40, s.stats.bought)}/40`, pay: 9000, xp: 420 },
  { t: 'Chapter 11: Second shift', story: 'You cannot be at the bench all day. A hired hand takes the dull jobs while you chase the big ones.', goal: 'Hire a helper or upgrade the workshop', ok: s => (s.up && Object.values(s.up).some(v => v > 0)) || (s.techs && s.techs.some(x => x > 0)), prog: s => ((s.up && Object.values(s.up).some(v => v > 0)) ? 'Done' : 'Not yet'), pay: 6000, xp: 300 },
  { t: 'Chapter 12: Clean hands', story: 'Word reaches you that a few of your parts were hot. Police interest is a real thing. Keep your heat low and your name clean.', goal: 'Reach reputation 60', ok: s => s.rep >= 60, prog: s => `${Math.min(60, Math.round(s.rep))}/60`, pay: 12000, xp: 500 },
  { t: 'Chapter 13: The silent hum', story: 'Rows of fans in the back room. Passive income at 3 a.m. while you sleep. Your electricity bill gets interesting.', goal: 'Lease or mine with 3 PCs at once', ok: s => (s.ai.nodes.length + s.miners.length) >= 3, prog: s => `${Math.min(3, s.ai.nodes.length + s.miners.length)}/3`, pay: 20000, xp: 600 },
  { t: 'Chapter 14: Five-star shop', story: 'A reviewer from the city magazine drops by unannounced. He watches you work. You had better be good.', goal: 'Earn 3 perfect (3-star) repairs', ok: s => s.stats.stars3 >= 3, prog: s => `${Math.min(3, s.stats.stars3)}/3`, pay: 18000, xp: 650 },
  { t: 'Chapter 15: Elite machines', story: 'Collectors want showpieces: custom loops, matching RGB, a legendary score. They pay for bragging rights.', goal: 'Reach a Rigmark score of 9,000', ok: s => s.stats.best >= 9000, prog: s => `${Math.min(9000, Math.round(s.stats.best))}/9000`, pay: 30000, xp: 800 },
  { t: 'Chapter 16: The regional partner', story: 'A regional chain wants you as their preferred builder. Contracts, deadlines, no room for mistakes.', goal: 'Finish 3 company contracts', ok: s => s.co.done >= 3, prog: s => `${Math.min(3, s.co.done)}/3`, pay: 45000, xp: 900 },
  { t: 'Chapter 17: A name on the box', story: 'Your builds ship with your own sticker on the case. Strangers recognise it.', goal: 'Sell or deliver 40 PCs in total', ok: s => (s.stats.built + s.stats.pcsSold) >= 40, prog: s => `${Math.min(40, s.stats.built + s.stats.pcsSold)}/40`, pay: 60000, xp: 1000 },
  { t: 'Chapter 18: Level 20', story: 'The old garage is a showroom now. New kids ask to apprentice. The uncle who left you the bench would smile.', goal: 'Reach level 20', ok: s => G.level() >= 20, prog: s => `Level ${Math.min(20, G.level())}/20`, pay: 100000, xp: 1500 },
  { t: 'Chapter 19: Legend of the bench', story: 'Magazines print your scores. The hall of fame has your name. One last challenge: a machine nobody has built.', goal: 'Reach a Rigmark score of 12,000', ok: s => s.stats.best >= 12000, prog: s => `${Math.min(12000, Math.round(s.stats.best))}/12000`, pay: 200000, xp: 2500 },
  { t: 'Chapter 20: Rigsmith forever', story: 'The shop runs on its own and still smells of solder. You built something that outlasts the bench. The story is done. The shop keeps running.', goal: 'Reach reputation 100', ok: s => s.rep >= 99.5, prog: s => `${Math.min(100, Math.round(s.rep))}/100`, pay: 500000, xp: 5000 },
];
export const storyState = () => { const s = X(), c = STORY[s.story.ch]; return { done: s.story.ch >= STORY.length, ch: c, idx: s.story.ch, ready: !!c && !!c.ok(s) }; };
export function claimStory() {
  const s = X(), c = STORY[s.story.ch]; if (!c || !c.ok(s)) return false;
  s.story.ch++; G.earn(c.pay, c.xp); G.toast(`${c.t} complete: +${G.fmt0(c.pay)}`, 'good'); G.sfx('success'); G.save(); return true;
}
