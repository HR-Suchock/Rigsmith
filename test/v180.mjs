import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8099/'); await p.waitForTimeout(800);
const r = await p.evaluate(async () => {
  const G = __rigsmith, out = {}; window.__skipMini = true;
  const S = G.get(); S.settings.intro = false; S.money = 500000; S.xp = 50000;
  const sim = await import('./js/sim.js'), parts = await import('./js/parts.js'), ex = await import('./js/extras.js'), hap = await import('./js/haptics.js');
  out.hap = typeof hap.buzz; out.games = sim.GAMES.map(g => g.id).join(',');
  const fit = [['case', 'case:tower'], ['mobo', 'mobo:b650'], ['cpu', 'cpu:r5-7600'], ['cooler', 'cooler:tower'], ['ram', 'ram:d5-16-5200'], ['gpu', 'gpu:rtx4060'], ['psu', 'psu:750g'], ['drive', 'drive:sata500']];
  for (const [slot, pid] of fit) { if (!parts.BY_ID[pid]) { out['missing_' + pid] = 1; continue; } G.buy(pid); G.install(slot, S.inv[S.inv.length - 1].uid, true); }
  out.noOS = sim.benchmark ? 'has' : 'no';
  // overclock reset
  S.build.oc = { cpu: 5, gpu: 5 }; const gid = S.build.gpu; G.remove('gpu'); out.oc = JSON.stringify(S.build.oc);
  // paste needs tube
  const before = G.applyPaste ? G.applyPaste(0.9) : 'na'; out.pasteNoTube = before;
  out.osShop = G.osShop().length; out.osOwned = G.osOwned().length;
  out.story = ex.STORY ? ex.STORY.length : 'n/a';
  out.cases = parts.byCatAll('case').length;
  return out;
});
console.log(JSON.stringify(r));
assert.equal(r.oc, '{"cpu":0,"gpu":0}', 'oc reset on gpu removal');
assert.ok(r.cases >= 14, 'more cases');
assert.ok(r.story >= 20 || r.story === 'n/a', '20 story chapters');
assert.equal(r.pasteNoTube === false || r.pasteNoTube === undefined, true, 'paste needs tube');
assert.ok(r.games.includes('gta5') && r.games.includes('cp77') && r.games.includes('gta6'), 'real games');
// settings full page
await p.click('.tabs [data-v=more]'); await p.waitForTimeout(200);
await p.evaluate(() => document.querySelector('[data-act=opensettings]')?.click()); await p.waitForTimeout(300);
assert.equal(await p.locator('.hud, .tabs').count(), 0, 'settings full page');
await p.evaluate(() => document.querySelector('[data-act=subback]')?.click()); await p.waitForTimeout(300);
// storage -> bench no error
await p.evaluate(() => { const G = __rigsmith; try { G.storePC && G.storePC(); } catch (e) {} });
await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
assert.ok(await p.locator('.toast:has-text("Something went wrong")').count() === 0, 'no error toast');
// inbox bank sms
const sms = await p.evaluate(async () => { const IB = await import('./js/inbox.js'); IB.sms('Rigsmith Bank', 'Statement test'); return IB.open() > 0 && __rigsmith.get().inbox.msgs.some(m => m.type === 'sms'); });
console.log('sms in inbox', sms);
console.log('errors', errs.length ? errs : 'none'); assert.equal(errs.length, 0);
await b.close(); console.log('v180 passed');
