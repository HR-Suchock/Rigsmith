// Pure helpers shared by the app and tools/update-prices.mjs (no DOM, no Node APIs).
export function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
}
export function htmlToText(html) {
  return decodeEntities(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
}
/** Pull USD amounts like $1,299.99 or $249 from text. */
export function extractPrices(text) {
  const out = [];
  const re = /\$\s?(\d{1,2}(?:,\d{3})+|\d{2,5})(?:\.(\d{2}))?/g;
  let m;
  while ((m = re.exec(text))) {
    const v = parseFloat(m[1].replace(/,/g, '') + (m[2] ? '.' + m[2] : ''));
    if (v >= 10 && v <= 6000) out.push(v);
  }
  return out;
}
export const median = a => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
/** Keep only candidates near the catalogue base price, so ads and accessories cannot wreck the economy. */
export function pickPrice(base, candidates, prev) {
  const ok = candidates.filter(v => v >= base * 0.45 && v <= base * 2.2);
  if (ok.length < 2) return null;
  const med = median(ok);
  let next = prev ? prev * 0.6 + med * 0.4 : med; // smoothing
  next = Math.min(base * 2, Math.max(base * 0.5, next)); // hard clamp
  return Math.round(next * 100) / 100;
}
export const ddgQuery = part => `${part.name} price USD`;
export const parseFx = text => {
  const m = text.match(/1\s*(?:US|United States)\s*Dollar\s*=?\s*(\d{2,3}(?:\.\d+)?)\s*(?:BDT|Bangladeshi)/i) || text.match(/(\d{2,3}\.\d{1,4})\s*Bangladeshi/i);
  const v = m ? parseFloat(m[1]) : NaN;
  return v > 60 && v < 250 ? v : null;
};
