import { FEED_URL } from './config.js';
import * as G from './state.js';
import { PARTS } from './parts.js';
import { htmlToText, extractPrices, pickPrice, ddgQuery } from './pricing-core.js';

// Prices are kept up to date without the player doing anything:
//  1. the GitHub workflow searches DuckDuckGo every two days and publishes prices.json (the app reads it),
//  2. inside the Android app the phone can also ask DuckDuckGo itself, a few parts at a time,
//  3. the catalogue values bundled in the app are the final fallback, so prices always exist.
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const DAY = 864e5;

async function readFeed() {
  const tries = [];
  if (FEED_URL) tries.push([FEED_URL + '?t=' + Date.now(), 'market feed']);
  tries.push(['data/prices.json', 'catalogue']);
  for (const [url, label] of tries) {
    try {
      const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
      const f = await r.json(); return { label, f, n: G.applyFeed(f, label) };
    } catch { /* try the next source */ }
  }
  return null;
}

/** Search DuckDuckGo from the phone for the parts whose price is oldest. Native app only (no CORS there). */
async function ddgBatch(limit = 10, onProgress) {
  if (!isNative()) return { ok: false, hit: 0, total: 0 };
  const S = G.get(), now = Date.now();
  const age = p => { const t = S.feed.items[p.id] && S.feed.items[p.id].ts; return t ? now - Date.parse(t) : Infinity; };
  const todo = PARTS.filter(p => p.price > 0).sort((a, b) => age(b) - age(a)).slice(0, limit);
  const items = {}; let hit = 0;
  for (let i = 0; i < todo.length; i++) {
    const p = todo[i]; onProgress && onProgress(i + 1, todo.length, p.name);
    try {
      const r = await fetch('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(ddgQuery(p)), { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) Rigsmith' } });
      const price = pickPrice(p.price, extractPrices(htmlToText(await r.text())), S.feed.items[p.id] && S.feed.items[p.id].usd);
      if (price) { items[p.id] = { usd: price, src: 'duckduckgo', ts: new Date().toISOString() }; hit++; }
    } catch { /* skip this part */ }
    await new Promise(r => setTimeout(r, 1100));
  }
  if (hit) G.applyFeed({ items, updated: new Date().toISOString() }, 'live search');
  return { ok: hit > 0, hit, total: todo.length };
}

/** Update prices now (the button). Returns a short human message. */
export async function refreshPrices(onProgress) {
  const a = await readFeed();
  const b = await ddgBatch(10, onProgress);
  G.get().feed.checked = Date.now(); G.save();
  if (!a && !b.ok) return { ok: false, msg: 'Offline. Using the last known prices.' };
  return { ok: true, msg: b.ok ? `Prices updated (${b.hit} live searches${a ? ' + market feed' : ''})` : `Prices updated (${a.n} changed)` };
}

/** Quiet refresh on launch. Reads the feed every time and searches DuckDuckGo at most once a day. */
export async function autoRefresh() {
  const S = G.get(); const a = await readFeed();
  const stale = !S.feed.ddgAt || Date.now() - S.feed.ddgAt > DAY;
  let b = { ok: false };
  if (isNative() && stale) { S.feed.ddgAt = Date.now(); b = await ddgBatch(8); }
  S.feed.checked = Date.now(); G.save();
  return { ok: !!a || b.ok, n: a ? a.n : 0, hit: b.hit || 0 };
}
export const refreshFeed = autoRefresh; // old name used by tests
