import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.addInitScript(() => { window.__skipMini = true; }); await p.goto('http://localhost:8099/'); await p.waitForTimeout(600);
await p.evaluate(() => { const G = __rigsmith, S = G.get(); S.settings.intro = false; S.money = 900000; S.xp = 30000; S.tutDone = true; S.settings.cur = 'BDT'; G.save(); });
await p.reload(); await p.waitForTimeout(1200);
// build a PC with the helper from earlier tests
const mk = () => p.evaluate(() => { const G = __rigsmith, S = G.get(); const T = { case: 'case:airflow', mobo: 'mobo:b650', cpu: 'cpu:r5-7600', cooler: 'cooler:tower', gpu: 'gpu:rtx4060', psu: 'psu:750g' };
  const out = {}; for (const [slot, pid] of Object.entries(T)) { if (!G.priceUSD(pid)) { out[slot] = 'noprice'; continue; } G.buy(pid); const it = S.inv.find(i => i.pid === pid && !G.isInstalled(i.uid)); if (it) out[slot] = G.install(slot, it.uid, true); }
  G.buy('ram:d5-16-5200'); G.buy('drive:sata500'); G.buy('os:win-home'); for (const [slot, pid] of [['ram', 'ram:d5-16-5200'], ['drive', 'drive:sata500'], ['os', 'os:win-home']]) { const it = S.inv.find(i => i.pid === pid && !G.isInstalled(i.uid)); if (it) out[slot] = G.install(slot, it.uid, true); }
  for (const k of ['screws', 'cables', 'paste']) G.doneAsm(k, 1); return out; });
console.log('built', JSON.stringify(await mk()));
const st = await p.evaluate(() => { const G = __rigsmith; return { stored: G.storePC(), garage: G.get().garage.length, bench: G.buildUids().length }; });
console.log('store', JSON.stringify(st));
await mk();
await p.evaluate(() => { __rigsmith.storePC(); });
console.log('garage now', await p.evaluate(() => __rigsmith.get().garage.length));
// storage view
await p.click('.tabs [data-v=more]'); await p.click('[data-act=moretab][data-v=garage]'); await p.waitForTimeout(300);
console.log('garage cards', await p.locator('.pccard').count());
await p.click('[data-act=subback]'); await p.waitForTimeout(200); console.log('back goes to menu', await p.locator('.tile').count() > 0);
// AI lease from storage via picker
await p.click('[data-act=moretab][data-v=ai]'); await p.waitForTimeout(300);
await p.click('[data-act=nodestart]'); await p.waitForTimeout(300);
console.log('picker options', await p.locator('[data-act=pcpick]').count());
await p.locator('[data-act=pcpick]').first().click(); await p.waitForTimeout(500);
console.log('nodes', await p.evaluate(() => __rigsmith.get().ai.nodes.length), 'garage', await p.evaluate(() => __rigsmith.get().garage.length));
console.log('income text', await p.locator('.card b.good').first().textContent().catch(() => '?'));
// scrap choice -> store
await p.click('[data-act=nodestop]'); await p.waitForTimeout(300);
console.log('scrap choices', await p.locator('[data-act=scrap]').count());
await p.click('[data-act=scrap][data-v=store]'); await p.waitForTimeout(400);
console.log('after store: nodes', await p.evaluate(() => __rigsmith.get().ai.nodes.length), 'garage', await p.evaluate(() => __rigsmith.get().garage.length));
// delivery picker
const dl = await p.evaluate(() => { const G = __rigsmith, S = G.get(); G.ensureJobs(); const j = S.jobs.find(x => x.kind === 'build'); if (!j) return 'nojob'; G.accept(j.id); return j.id; });
console.log('job', dl);
await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
await p.evaluate(() => { const G = __rigsmith; if (!G.buildUids().length) G.unstorePC(G.get().garage[0].id); });
await p.click('.tabs [data-v=orders]'); await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
if (await p.locator('[data-act=deliver]').count()) { await p.click('[data-act=deliver]'); await p.waitForTimeout(300); console.log('deliver picker rows', await p.locator('[data-act=pcpick]').count(), 'req text', await p.locator('.pccard .reqhead').first().textContent().catch(() => '-')); await p.keyboard.press('Escape'); }
// inbox currency text
console.log('curText', await p.evaluate(() => document.body.innerText.includes('$') ? 'has$' : 'no$'));
// search enter
await p.click('.tabs [data-v=shop]'); await p.waitForTimeout(200);
await p.fill('#q', 'ryzen'); await p.press('#q', 'Enter'); await p.waitForTimeout(200);
console.log('search blurred', await p.evaluate(() => document.activeElement && document.activeElement.id !== 'q'), 'rows', await p.locator('#plist .part').count());
// market desk
await p.click('.tabs [data-v=more]'); await p.click('[data-act=moretab][data-v=market]'); await p.waitForTimeout(300);
console.log('market rows', await p.locator('.part').count()); await p.click('[data-act=mktab][data-v=sellrack]'); await p.waitForTimeout(200); console.log('sell tab ok');
// auto-open hook
console.log('hook set', await p.evaluate(() => typeof __rigsmith.hooks.installed));
console.log('fmtRate', await p.evaluate(() => [__rigsmith.fmtRate(0.33), __rigsmith.fmtRate(25)].join(' ')));
console.log('errors', errs.length ? errs : 'none'); await b.close();
