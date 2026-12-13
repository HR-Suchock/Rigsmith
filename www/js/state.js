import { BY_ID, PARTS, TIERS, SLOTS } from './parts.js';
import { emptyView, fitReason, invalidSlots, powerDraw, totalRam, totalStorage, hasSSD } from './compat.js';
import { benchmark } from './sim.js';

const KEY = 'rigsmith.save.v1';
export const DAY_MS = 15 * 60 * 1000;
const listeners = new Set();
export const on = f => (listeners.add(f), () => listeners.delete(f));
let S;

export const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
export const rnd = (seed) => { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

const fresh = () => ({
  v: 1, money: 1200, xp: 0, day0: Date.now(), lastSeen: Date.now(), uidN: 1,
  inv: [], build: newBuild(), jobs: [], activeId: null, jobN: 1, boardDay: -99,
  up: { bench: 0, tool: 0, rack: 0 }, techs: [0, 0, 0],
  ach: {}, stats: { built: 0, repaired: 0, earned: 0, spent: 0, best: 0, sold: 0, crashes: 0, burned: 0 },
  daily: { last: '', streak: 0 }, settings: { cur: 'USD', sound: true, feed: '' },
  feed: { updated: null, fx: 120, items: {}, hist: {}, source: 'bundled' },
});
export const newBuild = () => ({ case: null, mobo: null, cpu: null, cooler: null, gpu: null, psu: null, ram: [], drives: [], pasteQ: 0.85, dust: 0, oc: { cpu: 0, gpu: 0 }, powered: false });

export function load() {
  try { const raw = localStorage.getItem(KEY); S = raw ? { ...fresh(), ...JSON.parse(raw) } : fresh(); } catch { S = fresh(); }
  S.build = { ...newBuild(), ...S.build };
  S.settings = { ...fresh().settings, ...S.settings };
  S.feed = { ...fresh().feed, ...S.feed };
  return S;
}
export const get = () => S;
let saveT;
export function save(notify = true) {
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage may be unavailable */ } }, 150);
  if (notify) listeners.forEach(f => f());
}
export const exportSave = () => JSON.stringify(S);
export function importSave(txt) { const o = JSON.parse(txt); if (!o || o.v !== 1 || typeof o.money !== 'number') throw new Error('Not a Rigsmith save'); S = { ...fresh(), ...o }; save(); }
export function reset() { S = fresh(); save(); }

// ---------- time & market ----------
export const day = () => Math.floor((Date.now() - S.day0) / DAY_MS);
export const level = () => { let l = 1, x = S.xp; while (x >= need(l)) { x -= need(l); l++; } return l; };
export const need = l => Math.round(90 * Math.pow(l, 1.45));
export const xpInto = () => { let l = 1, x = S.xp; while (x >= need(l)) { x -= need(l); l++; } return [x, need(l)]; };
export const maxTier = () => Math.min(7, 1 + Math.floor((level() - 1) / 1.5));

const EVENTS = [
  { cat: 'gpu', mult: 1.14, text: 'Graphics card shortage: GPU prices are up' },
  { cat: 'ram', mult: 0.88, text: 'Memory glut: RAM is on sale' },
  { cat: 'drive', mult: 0.9, text: 'Flash prices dip: SSDs are cheaper' },
  { cat: 'cpu', mult: 1.1, text: 'New CPU hype pushes processor prices up' },
  { cat: 'psu', mult: 1.08, text: 'Copper costs lift power supply prices' },
  { cat: 'case', mult: 0.9, text: 'Case clearance sale' },
];
export const marketEvent = (d = day()) => { const w = Math.floor(d / 24); const e = EVENTS[hash('ev', w) % (EVENTS.length + 2)]; return e || null; };
export const baseUSD = pid => (S.feed.items[pid] && S.feed.items[pid].usd) || BY_ID[pid].price;
export function priceUSD(pid, d = day()) {
  const p = BY_ID[pid]; const mood = 1 + (((hash('m', d, pid) % 2001) - 1000) / 1000) * 0.04;
  const ev = marketEvent(d); const m = ev && ev.cat === p.cat ? ev.mult : 1;
  return Math.max(5, Math.round(baseUSD(pid) * mood * m));
}
export const sellUSD = it => Math.round(priceUSD(it.pid) * 0.6 * (it.cond / 100));
export function trend(pid) { const h = S.feed.hist[pid]; if (!h || h.length < 2) return 0; return h[h.length - 1] - h[h.length - 2]; }

export const FX = { USD: 1, BDT: 1 };
export function fmt(usd) {
  if (S.settings.cur === 'BDT') return '৳' + Math.round(usd * S.feed.fx).toLocaleString('en-US');
  return '$' + Math.round(usd).toLocaleString('en-US');
}

// ---------- money / xp ----------
export function earn(n, xp = 0) { S.money += n; S.stats.earned += Math.max(0, n); addXp(xp); }
export function addXp(x) { const before = level(); S.xp += x; const after = level(); if (after > before) { toast(`Level ${after}! New customers and parts tiers unlocked`, 'good'); sfx('level'); } }
export function spend(n) { if (S.money < n) return false; S.money -= n; S.stats.spent += n; return true; }

// ---------- inventory ----------
export const rackCap = () => 20 + S.up.rack * 20;
export const invItem = uid => S.inv.find(i => i.uid === uid);
export const invPart = uid => { const i = invItem(uid); return i ? BY_ID[i.pid] : null; };
export function giveItem(pid, cond = 100) { const it = { uid: 'u' + S.uidN++, pid, cond }; S.inv.push(it); return it; }
export function buy(pid, qty = 1) {
  const price = priceUSD(pid) * qty;
  if (S.inv.length + qty > rackCap()) return fail('Storage rack is full. Sell parts or upgrade the rack.');
  if (!spend(price)) return fail('Not enough cash');
  for (let i = 0; i < qty; i++) giveItem(pid);
  sfx('buy'); check(); save(); return true;
}
export function sell(uid) {
  const it = invItem(uid); if (!it || isInstalled(uid)) return false;
  earn(sellUSD(it)); S.stats.sold++; S.inv = S.inv.filter(i => i.uid !== uid); sfx('buy'); check(); save(); return true;
}
export const isInstalled = uid => { const b = S.build; return SLOTS.some(s => (s === 'ram' || s === 'drive') ? b[s === 'drive' ? 'drives' : s].includes(uid) : b[s] === uid); };

// ---------- bench ----------
export function view(b = S.build) {
  const g = u => (u ? invPart(u) : null);
  return { case: g(b.case), mobo: g(b.mobo), cpu: g(b.cpu), cooler: g(b.cooler), gpu: g(b.gpu), psu: g(b.psu), ram: b.ram.map(g).filter(Boolean), drives: b.drives.map(g).filter(Boolean) };
}
export const viewOfIds = t => { const g = id => (id ? BY_ID[id] : null); return { case: g(t.case), mobo: g(t.mobo), cpu: g(t.cpu), cooler: g(t.cooler), gpu: g(t.gpu), psu: g(t.psu), ram: (t.ram || []).map(g), drives: (t.drives || []).map(g) }; };
export function benchExtra(b = S.build) {
  const lot = u => (u ? (hash('lot', u) % 1000) / 1000 : 0.5);
  return { pasteQ: b.pasteQ, dust: b.dust, oc: b.oc, lotCpu: lot(b.cpu), lotGpu: lot(b.gpu) };
}
const key = slot => (slot === 'drive' ? 'drives' : slot);
export function install(slot, uid) {
  const b = S.build, it = invItem(uid), part = it && BY_ID[it.pid];
  if (!part || part.cat !== slot) return false;
  const v = view();
  const reason = fitReason(v, slot, part);
  if (reason) { toast(reason, 'bad'); sfx('err'); return false; }
  b.powered = false;
  if (slot === 'ram' || slot === 'drive') b[key(slot)].push(uid);
  else { if (b[slot]) { /* swap returns old to inventory implicitly (it never left) */ } b[slot] = uid; }
  if (slot === 'cpu') b.pasteQ = 0.85;
  const ej = pruneBuild();
  sfx('click'); save();
  if (ej.length) toast(`${ej.length} part(s) no longer fit and were removed`, 'warn');
  return true;
}
export function pruneBuild() {
  const out = [];
  for (let n = 0; n < 8; n++) {
    const v = view(); const bad = invalidSlots(v); if (!bad.length) break;
    const [slot, part] = bad[0];
    const b = S.build;
    if (slot === 'ram' || slot === 'drive') { const arr = b[key(slot)]; const i = arr.findIndex(u => invPart(u) === part); if (i >= 0) { out.push(arr[i]); arr.splice(i, 1); } }
    else { out.push(b[slot]); b[slot] = null; }
  }
  return out;
}
export function remove(slot, uid) {
  const b = S.build; b.powered = false;
  if (slot === 'ram' || slot === 'drive') b[key(slot)] = b[key(slot)].filter(u => u !== uid); else b[slot] = null;
  const ej = pruneBuild();
  if (slot === 'cpu') b.pasteQ = 0.85;
  if (slot === 'case') b.dust = 0;
  sfx('click'); save(); return ej;
}
export function teardown() { S.build = newBuild(); save(); }
export const buildDraw = () => powerDraw(view(), S.build.oc);

// ---------- jobs ----------
const FIRST = ['Amir', 'Nadia', 'Rafi', 'Tania', 'Imran', 'Sadia', 'Kabir', 'Mim', 'Arif', 'Lina', 'Sam', 'Priya', 'Jon', 'Mina', 'Omar', 'Ruby', 'Zayn', 'Elsa', 'Tariq', 'Hana'];
const LAST = ['Rahman', 'Khan', 'Hossain', 'Ali', 'Das', 'Chowdhury', 'Reed', 'Park', 'Silva', 'Ng', 'Ortiz', 'Haque', 'Stone', 'Ahmed'];
const PERSONAS = { 1: ['student', 'office worker'], 2: ['esports rookie', 'student'], 3: ['gamer'], 4: ['gamer', 'modder'], 5: ['streamer'], 6: ['video editor', '3D artist'], 7: ['collector', 'pro streamer'] };

export function refCost(t) { return [t.case, t.mobo, t.cpu, t.cooler, t.gpu, t.psu, ...t.ram, ...t.drives].reduce((n, id) => n + priceUSD(id), 0); }
export const faultsFor = () => {
  const L = S.up.tool; const a = ['gpu_unseated', 'dust', 'psu_dead', 'cmos'];
  if (L >= 1) a.push('ssd_fail', 'ram_fault', 'os_corrupt');
  if (L >= 2) a.push('dry_paste', 'fan_dead');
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
};
export function ensureJobs() {
  const d = day(); const cap = 3 + S.up.bench;
  S.jobs = S.jobs.filter(j => j.id === S.activeId || j.exp > d);
  if (S.jobs.filter(j => j.id !== S.activeId).length >= cap) return;
  const r = rnd(hash('board', S.jobN, S.xp, d));
  let guard = 0;
  while (S.jobs.filter(j => j.id !== S.activeId).length < cap && guard++ < 12) S.jobs.push(makeJob(r, d));
}
function makeJob(r, d) {
  const tier = Math.max(1, Math.min(maxTier(), 1 + Math.floor(r() * (maxTier() + 0.4))));
  const t = TIERS[tier], name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)];
  const personas = PERSONAS[tier]; const persona = personas[Math.floor(r() * personas.length)];
  const id = S.jobN++;
  if (r() < 0.42) {
    const kind = faultsFor(); const fault = kind[Math.floor(r() * kind.length)]; const f = FAULTS[fault];
    const rt = Math.max(1, Math.min(tier, 4));
    return { id, kind: 'repair', client: name, persona, tier: rt, fault, title: f.title, brief: f.symptoms, pay: Math.round(f.labor * (1 + rt * 0.35)), exp: d + 10 + Math.floor(r() * 12), xp: 18 + rt * 8, rep: { used: {}, clues: [], wrong: 0, actions: 0, dust: fault === 'dust' ? 1 : 0.1 } };
  }
  const cpu = BY_ID[t.cpu], gpu = BY_ID[t.gpu];
  const ramGB = t.ram.reduce((n, x) => n + BY_ID[x].gb, 0), sto = t.drives.reduce((n, x) => n + BY_ID[x].gb, 0);
  const cost = refCost(t), pay = Math.round((cost * (1.22 + r() * 0.2)) / 5) * 5;
  return {
    id, kind: 'build', client: name, persona, tier, title: `${t.name} PC`,
    brief: `${name} is a ${persona} who wants a ${t.name.toLowerCase()} machine.`,
    req: { cpu: Math.round(cpu.perf * 0.92), gpu: Math.round(gpu.perf * 0.92), mt: Math.round(cpu.mt * 0.9), ram: ramGB, storage: sto, ssd: true },
    pay, exp: d + 14 + Math.floor(r() * 16), xp: 30 + tier * 22,
  };
}
export const jobById = id => S.jobs.find(j => j.id === id);
export const activeJob = () => (S.activeId ? jobById(S.activeId) : null);
export function accept(id) {
  if (S.activeId) return fail('Finish or drop your current order first');
  const j = jobById(id); if (!j) return false; S.activeId = id; sfx('click'); save(); return true;
}
export function drop() { const j = activeJob(); if (!j) return; S.jobs = S.jobs.filter(x => x.id !== j.id); S.activeId = null; toast('Order dropped', 'warn'); save(); }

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
    ['Stays below 90 °C', bootOk && bm.temps.cpu < 90 && bm.temps.gpu < 90],
  ];
  return { rows, ok: rows.every(x => x[1]) && bm.outcome === 'stable' };
}
export function deliverBuild() {
  const j = activeJob(); if (!j || j.kind !== 'build') return false;
  const v = view(), bm = benchmark(v, benchExtra()), c = checkReq(j, v, bm);
  if (!c.ok) { toast('This PC does not meet the order yet', 'bad'); sfx('err'); return false; }
  const over = (bm.gpuPerf / j.req.gpu + bm.cpuPerf / j.req.cpu) / 2;
  const tip = Math.round(j.pay * Math.min(0.2, Math.max(0, (over - 1) * 0.2)) + (S.build.pasteQ > 0.95 ? j.pay * 0.04 : 0));
  const b = S.build, gone = new Set([b.case, b.mobo, b.cpu, b.cooler, b.gpu, b.psu, ...b.ram, ...b.drives].filter(Boolean));
  S.inv = S.inv.filter(i => !gone.has(i.uid)); // the parts leave with the customer
  S.build = newBuild();
  return completeJob(j, j.pay + tip, `Delivered ${j.title}: ${fmt(j.pay)}${tip ? ' + ' + fmt(tip) + ' tip' : ''}`, 'built');
}
export const deliverBuildSafe = deliverBuild;
function completeJob(j, pay, msg, stat) {
  earn(pay, j.xp); S.stats[stat]++; S.jobs = S.jobs.filter(x => x.id !== j.id); S.activeId = null;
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
];
const CLUES = {
  gpu_unseated: { visual: 'The graphics card sits slightly crooked in its slot.', post: 'Code 0xB2: display adapter not detected.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'No errors.', therm: 'Temperatures normal.' },
  dust: { visual: 'Thick dust blankets the heatsink and every fan.', post: 'Code 0x00: boots fine.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'No errors.', therm: 'CPU 96 °C, GPU 88 °C. Heat is trapped.' },
  psu_dead: { visual: 'No LEDs, no fan spin. Not even a flicker.', post: 'No code. The board has no power.', psu: '0 V on every rail. The supply is dead.', smart: 'Cannot test: no power.', mem: 'Cannot test: no power.', therm: 'Cold, as expected.' },
  cmos: { visual: 'A flat coin cell sits on the board.', post: 'Code 0x52: CMOS checksum error.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'No errors.', therm: 'Temperatures normal.' },
  ssd_fail: { visual: 'Everything looks clean and seated.', post: 'Code 0xA0: no boot device.', psu: 'All rails normal.', smart: 'Health 3%. 4,812 reallocated sectors. The drive is dying.', mem: 'No errors.', therm: 'Temperatures normal.' },
  ram_fault: { visual: 'Nothing odd. Both sticks look seated.', post: 'Code 0xC1: memory error.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'Errors in bank 2. A stick is failing.', therm: 'Temperatures normal.' },
  os_corrupt: { visual: 'Clean inside, everything seated.', post: 'Code 0x00: hardware passes.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'No errors.', therm: 'Temperatures normal.' },
  dry_paste: { visual: 'Clean inside. Heatsink looks fine.', post: 'Code 0x00: boots, then thermal trip.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'No errors.', therm: 'CPU 99 °C, GPU normal. The CPU contact is bad.' },
  fan_dead: { visual: 'The CPU cooler fan is not spinning.', post: 'Code 0x3F: CPU fan error.', psu: 'All rails normal.', smart: 'Drive healthy.', mem: 'No errors.', therm: 'CPU 100 °C. Cooler is not moving heat.' },
};
export function useTool(id) {
  const j = activeJob(); if (!j || j.kind !== 'repair') return;
  if (j.rep.used[id]) return;
  j.rep.used[id] = true; j.rep.clues.push({ tool: id, text: CLUES[j.fault][id] }); sfx('click'); save();
}
export const repairPC = j => viewOfIds(TIERS[j.tier]);
export const REPAIR_ACTIONS = [
  { id: 'reseat', label: 'Reseat the graphics card', free: true },
  { id: 'clean', label: 'Clean out the dust', free: true, mini: 'dust' },
  { id: 'paste', label: 'Re-apply thermal paste', free: true, mini: 'paste' },
  { id: 'cmos', label: 'Reset BIOS / swap CMOS battery', free: true },
  { id: 'os', label: 'Reinstall the operating system', free: true },
  { id: 'psu', label: 'Replace the power supply', cat: 'psu' },
  { id: 'ram', label: 'Replace the memory', cat: 'ram' },
  { id: 'drive', label: 'Replace the boot drive', cat: 'drive' },
  { id: 'cooler', label: 'Replace the CPU cooler', cat: 'cooler' },
];
export function repairCandidates(cat) {
  const j = activeJob(); const t = TIERS[j.tier]; const v = viewOfIds(t);
  const ok = p => {
    if (cat === 'psu') return p.watts >= powerDraw(v) && !(p.form === 'ATX' && v.case.psuForm === 'SFX');
    if (cat === 'ram') return p.type === v.mobo.ram && p.sticks <= v.mobo.slots;
    if (cat === 'cooler') return p.sockets.includes(v.cpu.socket) && p.rating >= v.cpu.tdp * 0.95 && (p.type === 'air' ? p.size <= v.case.maxCooler : v.case.rads.includes(p.size));
    return true;
  };
  return PARTS.filter(p => p.cat === cat && ok(p));
}
export function doRepair(actionId, partRef) {
  const j = activeJob(); if (!j || j.kind !== 'repair') return null;
  const act = REPAIR_ACTIONS.find(a => a.id === actionId); const f = FAULTS[j.fault];
  let cost = 0;
  if (act.cat) {
    let pid;
    if (partRef.uid) { const it = invItem(partRef.uid); if (!it) return null; pid = it.pid; S.inv = S.inv.filter(i => i.uid !== it.uid); }
    else { pid = partRef.pid; cost = priceUSD(pid); if (!spend(cost)) { toast('Not enough cash', 'bad'); return null; } }
    cost = Math.max(cost, Math.round(priceUSD(pid)));
    j.rep.partCost = (j.rep.partCost || 0) + cost;
  }
  j.rep.actions++;
  const right = f.fix === actionId;
  if (!right) { j.rep.wrong++; sfx('err'); save(); return { right: false }; }
  const stars = j.rep.wrong === 0 && j.rep.clues.length <= 3 ? 3 : j.rep.wrong <= 1 && j.rep.clues.length <= 5 ? 2 : 1;
  const mult = [0, 0.8, 1, 1.3][stars];
  const reimb = Math.round((j.rep.partCost || 0) * 1.15);
  const pay = Math.round(j.pay * mult) + reimb;
  completeJob(j, pay, `Fixed ${j.client}'s PC ${'★'.repeat(stars)}: ${fmt(pay)}`, 'repaired');
  return { right: true, stars, pay };
}

// ---------- upgrades & staff ----------
export const UPG = {
  bench: { name: 'Work bench', desc: 'More customers on the order board', costs: [400, 1200, 3500, 9000, 20000], max: 5 },
  tool: { name: 'Diagnostic toolkit', desc: 'Unlock better diagnostic tools and harder repair jobs', costs: [300, 1500], max: 2 },
  rack: { name: 'Storage rack', desc: 'Hold 20 more parts per level', costs: [250, 900, 2800, 7000], max: 4 },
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
export const incomePerMin = () => S.techs.reduce((n, c, i) => n + c * TECHS[i].rate, 0);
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
const today = () => new Date().toISOString().slice(0, 10);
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
  { id: 'rich', name: 'Four figures', desc: 'Hold $5,000 at once', test: s => s.money >= 5000 },
  { id: 'score3', name: 'Respectable', desc: 'Reach a score of 3,500', test: s => s.stats.best >= 3500 },
  { id: 'score9', name: 'Legendary', desc: 'Reach a score of 9,000', test: s => s.stats.best >= 9000 },
  { id: 'burn', name: 'Smoke show', desc: 'Burn out a part overclocking', test: s => s.stats.burned >= 1 },
  { id: 'hire', name: 'Boss mode', desc: 'Hire your first tech', test: s => s.techs.some(x => x > 0) },
  { id: 'bench', name: 'Big shop', desc: 'Max the work bench', test: s => s.up.bench >= 5 },
  { id: 'lvl10', name: 'Master smith', desc: 'Reach level 10', test: () => level() >= 10 },
];
export function check() { for (const a of ACH) if (!S.ach[a.id] && a.test(S)) { S.ach[a.id] = Date.now(); toast('Achievement: ' + a.name, 'good'); } }

// ---------- feed ----------
export function applyFeed(f, source) {
  if (!f || !f.items) return 0;
  let n = 0;
  for (const [pid, v] of Object.entries(f.items)) {
    if (!BY_ID[pid] || !(v.usd > 0)) continue;
    const prev = S.feed.items[pid]; if (!prev || prev.usd !== v.usd) { const h = (S.feed.hist[pid] ||= []); h.push(v.usd); if (h.length > 30) h.shift(); n++; }
    S.feed.items[pid] = v;
  }
  if (f.fx && f.fx.BDT) S.feed.fx = f.fx.BDT;
  S.feed.updated = f.updated || new Date().toISOString(); S.feed.source = source; save(); return n;
}

// ---------- ui plumbing (set by ui.js) ----------
export const hooks = { toast: () => {}, sfx: () => {} };
export function toast(m, k) { hooks.toast(m, k); }
export function sfx(n) { hooks.sfx(n); }
function fail(m) { toast(m, 'bad'); sfx('err'); return false; }
export { fail };
