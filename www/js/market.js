// In-game market simulation. Everything is a pure function of the game day (plus the save seed), so prices and news
// can be computed for any day, never need to be stored, and never change when you reload.
import { BY_ID, PARTS, byCatAll } from './parts.js';
let seed = 1;
export const setSeed = n => { seed = (n % 9973) + 1; };
const hs = (...a) => { let h = 2166136261 ^ seed; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const u = (...a) => (hs(...a) % 10000) / 10000;
const SLOT = 4; // an event may start every 4 game days (one real hour)

// kind: 'up' raises prices, 'down' lowers them. why: the cause shown in the news.
const TEMPLATES = [
  { id: 'ai', kind: 'up', cats: ['gpu'], m: [1.14, 1.32], dur: [12, 30], title: 'AI data centers are buying every high-end GPU', body: 'Cloud companies placed record orders for accelerator cards. Retail graphics cards are getting scarce.', end: 'AI cloud orders slow down, graphics card stock recovers' },
  { id: 'ai-mem', kind: 'up', cats: ['ram', 'drive'], m: [1.1, 1.22], dur: [10, 24], title: 'AI servers soak up memory and flash chips', body: 'Fabs are shifting capacity to server memory. Consumer RAM and SSD prices are creeping up.', end: 'Memory supply catches up with AI demand' },
  { id: 'war', kind: 'up', cats: ['cpu', 'gpu', 'mobo', 'ram'], m: [1.08, 1.2], dur: [10, 28], title: 'Conflict disrupts chip shipping routes', body: 'Freight is being rerouted around a conflict zone. Chips are arriving weeks late and costs are rising.', end: 'Shipping routes reopen, chip deliveries normalise' },
  { id: 'recession', kind: 'down', cats: null, m: [0.88, 0.95], dur: [12, 30], title: 'Recession fears hit tech spending', body: 'Shoppers are holding back. Retailers are cutting prices to move stock.', end: 'Consumer confidence returns, discounts fade' },
  { id: 'inflation', kind: 'up', cats: null, m: [1.04, 1.1], dur: [14, 34], title: 'Inflation lifts the cost of materials', body: 'Copper, plastic and shipping all cost more this quarter. Expect higher shelf prices.', end: 'Inflation cools, parts prices ease' },
  { id: 'tariff', kind: 'up', cats: ['cpu', 'gpu', 'mobo', 'psu', 'case', 'cooler'], m: [1.07, 1.16], dur: [14, 36], title: 'New import tariffs on electronics', body: 'Parliament approved tariffs on imported PC hardware. Importers pass the cost on to buyers.', end: 'Tariffs are suspended after trade talks' },
  { id: 'trade', kind: 'down', cats: ['cpu', 'gpu', 'mobo', 'psu', 'case', 'cooler'], m: [0.9, 0.96], dur: [10, 24], title: 'Trade deal removes electronics duties', body: 'Lower import costs are reaching shelves. Hardware is getting cheaper.', end: 'Trade discounts end' },
  { id: 'fab-fire', kind: 'up', cats: ['ram', 'drive'], m: [1.2, 1.45], dur: [8, 18], title: 'Power cut at a memory fab ruins wafers', body: 'A major memory plant lost a production run. Spot prices for RAM and SSDs jumped.', end: 'The memory plant is back online' },
  { id: 'glut', kind: 'down', cats: ['ram', 'drive'], m: [0.78, 0.9], dur: [10, 26], title: 'Memory glut: warehouses are overflowing', body: 'Manufacturers overproduced. RAM and SSD prices are falling fast.', end: 'Memory prices stabilise as stock clears' },
  { id: 'crypto-crash', kind: 'down', cats: ['gpu'], m: [0.82, 0.92], dur: [8, 20], title: 'Crypto crash floods the market with GPUs', body: 'Miners are dumping cards. Graphics card prices are sliding.', end: 'Used GPU flood dries up' },
  { id: 'crypto-boom', kind: 'up', cats: ['gpu'], m: [1.12, 1.28], dur: [8, 20], title: 'Crypto rally revives mining demand', body: 'Mining returns to profit. Graphics cards are selling out.', end: 'Mining profits drop, GPU demand cools' },
  { id: 'holiday', kind: 'down', cats: null, m: [0.88, 0.94], dur: [6, 12], title: 'Holiday sales are live', body: 'Retailers are running big discounts on almost everything.', end: 'Holiday sale ends' },
  { id: 'strike', kind: 'up', cats: ['case', 'psu', 'cooler', 'fan'], m: [1.06, 1.14], dur: [8, 18], title: 'Port strike delays bulky hardware', body: 'Cases, power supplies and coolers are stuck at the docks.', end: 'The port strike is over' },
  { id: 'copper', kind: 'up', cats: ['psu', 'cooler'], m: [1.06, 1.15], dur: [10, 24], title: 'Copper price spike', body: 'Metal costs push up power supply and cooler prices.', end: 'Copper falls back' },
  { id: 'quake', kind: 'up', cats: ['cpu', 'gpu'], m: [1.15, 1.35], dur: [8, 18], title: 'Earthquake halts a chip foundry', body: 'A leading foundry paused production for inspections. Processors and graphics cards will be tight.', end: 'The foundry restarts production' },
  { id: 'subsidy', kind: 'down', cats: ['cpu', 'mobo'], m: [0.92, 0.97], dur: [12, 26], title: 'Government chip subsidies lower prices', body: 'New subsidies let makers cut prices on processors and boards.', end: 'Subsidy window closes' },
  { id: 'rival', kind: 'down', cats: ['cpu', 'gpu'], m: [0.9, 0.96], dur: [8, 16], title: 'Price war between rival chipmakers', body: 'Two big names are undercutting each other. Good news for buyers.', end: 'The price war ends' },
  { id: 'energy', kind: 'up', cats: ['psu', 'cooler', 'case'], m: [1.04, 1.1], dur: [10, 22], title: 'Energy prices raise factory costs', body: 'Metal and plastic parts cost more to make this month.', end: 'Energy prices ease' },
];
const PART_EVENTS = [
  { id: 'eol', kind: 'up', m: [1.15, 1.3], dur: [10, 24], title: n => `${n} is being discontinued`, body: n => `Stock of the ${n} is running out. Collectors and last-minute buyers are pushing the price up.`, end: n => `${n} prices settle` },
  { id: 'recall', kind: 'down', m: [0.8, 0.92], dur: [8, 16], title: n => `Recall notice for the ${n}`, body: n => `A batch issue hurt trust in the ${n}. Shops are discounting it.`, end: n => `The ${n} recall is resolved` },
  { id: 'review', kind: 'up', m: [1.06, 1.14], dur: [6, 14], title: n => `Reviewers rave about the ${n}`, body: n => `A wave of glowing reviews made the ${n} the one everyone wants.`, end: n => `Hype around the ${n} cools` },
];
const CATLABEL = { cpu: 'processors', gpu: 'graphics cards', ram: 'memory', drive: 'storage', mobo: 'motherboards', psu: 'power supplies', case: 'cases', cooler: 'coolers', fan: 'fans', net: 'Wi-Fi cards' };
const FLUFF = [
  ['A big retailer opens a flash sale on accessories', 'No effect on parts prices.'], ['Driver update improves frame times in popular games', 'Free for everyone.'], ['Review sites crown the best budget gaming build', 'Entry-level parts are in demand.'],
  ['Cooler makers show quieter fans at a trade show', 'New fan designs arrive next year.'], ['Esports final breaks viewer records', 'More people want a gaming PC.'], ['Open-source community ships a faster Linux scheduler', 'Gamers on Linux report smoother play.'],
  ['PC sales rise for the third quarter running', 'Analysts say the repair business is booming too.'], ['Overclockers set a new world record', 'Liquid nitrogen was involved.'],
];
const eventAt = k => {
  if (u('slot', k) > 0.62) return null; const start = k * SLOT + Math.floor(u('st', k) * SLOT);
  if (u('pe', k) < 0.22) { const pool = PARTS.filter(p => !p.future && ['gpu', 'cpu', 'ram', 'drive'].includes(p.cat) && p.price > 120); const p = pool[hs('pp', k) % pool.length]; const t = PART_EVENTS[hs('pt', k) % PART_EVENTS.length];
    const dur = t.dur[0] + Math.floor(u('d', k) * (t.dur[1] - t.dur[0])); return { k, id: t.id + k, kind: t.kind, pid: p.id, cats: null, m: +(t.m[0] + u('m', k) * (t.m[1] - t.m[0])).toFixed(3), start, end: start + dur, title: t.title(shortName(p)), body: t.body(shortName(p)), endTitle: t.end(shortName(p)) }; }
  const t = TEMPLATES[hs('tp', k) % TEMPLATES.length]; const dur = t.dur[0] + Math.floor(u('d', k) * (t.dur[1] - t.dur[0]));
  return { k, id: t.id + k, kind: t.kind, cats: t.cats, m: +(t.m[0] + u('m', k) * (t.m[1] - t.m[0])).toFixed(3), start, end: start + dur, title: t.title, body: t.body + (t.cats ? ` Affects ${t.cats.map(c => CATLABEL[c]).join(', ')}.` : ' Affects everything.'), endTitle: t.end };
};
const shortName = p => p.name.replace(/^(NVIDIA GeForce |NVIDIA |AMD Radeon |AMD |Intel Core |Intel )/, '');
export const activeEvents = d => { const out = []; for (let k = Math.floor(d / SLOT) - 9; k <= Math.floor(d / SLOT); k++) { const e = k >= 0 ? eventAt(k) : null; if (e && e.start <= d && d < e.end) out.push(e); } return out; };
const futBy = {}; for (const p of PARTS) if (p.future) (futBy[p.cat] ||= []).push(p);
const lvl = p => p.perf || p.gb || p.watts || 0;
/** Price multiplier for a part on a game day. */
export function mult(pid, d) {
  const p = BY_ID[pid]; if (!p) return 1;
  let m = 1 + 0.045 * Math.sin(d / 11 + u('ph1', p.cat) * 6.28) + 0.025 * Math.sin(d / 29 + u('ph2', p.cat) * 6.28);
  for (const e of activeEvents(d)) { if (e.pid ? e.pid === pid : (!e.cats || e.cats.includes(p.cat))) { const inten = Math.min(1, (d - e.start + 1) / 3, (e.end - d) / 3); m *= 1 + (e.m - 1) * Math.max(0, inten); } }
  if (!p.future && futBy[p.cat]) { const n = futBy[p.cat].filter(f => f.launch <= d && lvl(f) > lvl(p)).length; m *= Math.max(0.8, 1 - 0.025 * n); }
  m *= 1 + ((hs('n', d, pid) % 1001) / 1000 - 0.5) * 0.05;
  return m;
}
/** News feed up to game day d, newest first. */
export function newsFeed(d, limit = 50) {
  const out = [];
  for (let k = Math.max(0, Math.floor((d - 60) / SLOT) - 1); k <= Math.floor(d / SLOT); k++) {
    const e = eventAt(k); if (e) { if (e.start <= d) out.push({ id: 'e' + e.id, d: e.start, tone: e.kind, title: e.title, body: e.body, tag: e.pid ? 'Product' : 'Market', cats: e.cats, pid: e.pid, end: e.end }); if (e.end <= d) out.push({ id: 'x' + e.id, d: e.end, tone: 'info', title: e.endTitle, body: 'Prices are returning to normal.', tag: 'Market' }); }
    if (u('fl', k) < 0.3 && k * SLOT <= d) { const f = FLUFF[hs('f', k) % FLUFF.length]; out.push({ id: 'f' + k, d: k * SLOT + 1, tone: 'info', title: f[0], body: f[1], tag: 'Industry' }); }
  }
  for (const p of PARTS) if (p.future) { if (p.ann <= d && d < p.launch) out.push({ id: 'a' + p.id, d: p.ann, tone: 'launch', title: `${p.name} announced`, body: `On sale in about ${p.launch - d} game days. Rumour says leaked units are already moving on the black market.`, tag: 'Launch', pid: p.id }); if (p.launch <= d) { out.push({ id: 'a' + p.id, d: p.ann, tone: 'launch', title: `${p.name} announced`, body: 'Launch date confirmed.', tag: 'Launch', pid: p.id }); out.push({ id: 'l' + p.id, d: p.launch, tone: 'launch', title: `${p.name} is on sale now`, body: `Available in the shop from ${fmtUSD(p.price)}. Older models in the same class get cheaper.`, tag: 'Launch', pid: p.id }); } }
  return out.filter(n => n.d <= d && n.d >= d - 60).sort((a, b) => b.d - a.d || (a.id < b.id ? 1 : -1)).slice(0, limit);
}
const fmtUSD = n => '$' + Math.round(n).toLocaleString('en-US');
export const upcoming = d => PARTS.filter(p => p.future && p.launch > d).sort((a, b) => a.launch - b.launch);
export const headline = d => newsFeed(d, 1)[0] || null;
/** Short read on the market for a category right now. */
export function mood(cat, d) { const ps = byCatAll(cat).filter(p => !p.future).slice(0, 12); if (!ps.length) return 1; return ps.reduce((n, p) => n + mult(p.id, d), 0) / ps.length; }
