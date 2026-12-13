// Refreshes www/data/prices.json by asking DuckDuckGo for each part's price.
// Run in CI (GitHub Actions) or locally: node tools/update-prices.mjs [--limit N] [--dry]
import { readFile, writeFile } from 'node:fs/promises';
import { PARTS } from '../www/js/parts.js';
import { htmlToText, extractPrices, pickPrice, ddgQuery, parseFx } from '../www/js/pricing-core.js';

const FILE = new URL('../www/data/prices.json', import.meta.url);
const args = process.argv.slice(2);
const limit = +(args[args.indexOf('--limit') + 1] || 0) || PARTS.length;
const dry = args.includes('--dry');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function ddg(q) {
  for (const [url, init] of [
    ['https://html.duckduckgo.com/html/', { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'q=' + encodeURIComponent(q) }],
    ['https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q), { headers: { 'User-Agent': UA } }],
  ]) {
    try { const r = await fetch(url, init); if (r.status === 200) return htmlToText(await r.text()); } catch { /* try next */ }
    await sleep(1500);
  }
  return null;
}

let feed = { updated: null, fx: { BDT: 120 }, items: {} };
try { feed = JSON.parse(await readFile(FILE, 'utf8')); } catch { /* first run */ }
feed.items ||= {}; feed.fx ||= { BDT: 120 };
let hit = 0, miss = 0;

for (const p of PARTS.filter(x => x.price > 0).slice(0, limit)) {
  const text = await ddg(ddgQuery(p));
  const prev = feed.items[p.id] && feed.items[p.id].usd;
  const price = text ? pickPrice(p.price, extractPrices(text), prev) : null;
  if (price) { feed.items[p.id] = { usd: price, src: 'duckduckgo', ts: new Date().toISOString() }; hit++; console.log('✓', p.name, '$' + price); }
  else { feed.items[p.id] ||= { usd: p.price, src: 'catalogue', ts: new Date().toISOString() }; miss++; console.log('·', p.name, 'kept'); }
  await sleep(2200 + Math.random() * 1200);
}
const fxText = await ddg('1 USD to BDT');
const fx = fxText && parseFx(fxText);
if (fx) feed.fx.BDT = Math.round(fx * 100) / 100;
feed.updated = new Date().toISOString();
console.log(`updated ${hit}, kept ${miss}, USD→BDT ${feed.fx.BDT}`);
if (!dry) await writeFile(FILE, JSON.stringify(feed, null, 1) + '\n');
