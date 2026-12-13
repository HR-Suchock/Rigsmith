import { FEED_URL } from './config.js';
import * as G from './state.js';
import { BY_ID, byCat } from './parts.js';
import { htmlToText, extractPrices, pickPrice, ddgQuery } from './pricing-core.js';

const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
export const feedUrl = () => G.get().settings.feed || FEED_URL;

/** Pull the price file that the GitHub Action refreshes from DuckDuckGo. Falls back to the bundled copy. */
export async function refreshFeed() {
  const tries = [];
  const u = feedUrl(); if (u) tries.push([u + (u.includes('?') ? '&' : '?') + 't=' + Date.now(), 'online feed']);
  tries.push(['data/prices.json', 'bundled data']);
  for (const [url, label] of tries) {
    try {
      const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
      const f = await r.json(); const n = G.applyFeed(f, label);
      return { ok: true, label, n, updated: f.updated };
    } catch { /* try next source */ }
  }
  return { ok: false };
}

/** Experimental: ask DuckDuckGo directly from the phone (native HTTP has no CORS limits). */
export async function ddgRefresh(cat, onProgress) {
  if (!isNative()) return { ok: false, reason: 'Direct DuckDuckGo search only works inside the Android app. The online feed is already refreshed by GitHub Actions.' };
  const S = G.get(), parts = byCat(cat).slice(0, 12); let hit = 0;
  const items = {};
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; onProgress && onProgress(i + 1, parts.length, p.name);
    try {
      const r = await fetch('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(ddgQuery(p)), { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) Rigsmith' } });
      const txt = htmlToText(await r.text());
      const prev = S.feed.items[p.id] && S.feed.items[p.id].usd;
      const price = pickPrice(p.price, extractPrices(txt), prev);
      if (price) { items[p.id] = { usd: price, src: 'duckduckgo', ts: new Date().toISOString() }; hit++; }
    } catch { /* skip part */ }
    await new Promise(r => setTimeout(r, 1200));
  }
  G.applyFeed({ items, updated: new Date().toISOString() }, 'DuckDuckGo (on device)');
  return { ok: true, hit, total: parts.length };
}
