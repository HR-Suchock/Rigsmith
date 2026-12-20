import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://localhost:8099/'); await p.waitForTimeout(600);
await p.evaluate(() => { const G = __rigsmith; G.get().settings.intro = false; G.get().money = 90000; G.get().xp = 20000; });
const out = await p.evaluate(() => { const G = __rigsmith, S = G.get(); const P = G.byCatAll ? null : null; const log = [];
  for (const [slot, pid] of [['case', 'case:tower'], ['mobo', 'mobo:b650'], ['cpu', 'cpu:r5-7600'], ['cooler', 'cooler:tower'], ['ram', 'ram:d5-32-6000'], ['gpu', 'gpu:rtx4060'], ['psu', 'psu:650g'], ['drive', 'drive:nvme1'], ['os', 'os:win-home']]) { if (!G.buy(pid)) { log.push('buy fail ' + pid); continue; } const it = S.inv[S.inv.length - 1]; if (!G.install(slot, it.uid, true)) log.push('install fail ' + pid); }
  return log; });
console.log('setup', JSON.stringify(out));
await p.waitForTimeout(400);
await p.evaluate(() => { __rigsmith.save(false); });
await p.click('.tabs [data-v=more]'); await p.click('[data-act=moretab][data-v=ai]'); await p.waitForTimeout(300);
const lease = p.locator('[data-act=nodestart]'); console.log('lease btns', await lease.count());
const res = await p.evaluate(() => { const X = null; return Object.keys(__rigsmith).length; });
if (await lease.count()) { await lease.first().click(); await p.waitForTimeout(400); await p.click('[data-act=pcpick]'); await p.waitForTimeout(500); }
const st = await p.evaluate(() => { const G = __rigsmith, S = G.get(); return { nodes: S.ex ? S.ex.ai.nodes.length : (S.ai ? S.ai.nodes.length : '?'), inv: S.inv.length, build: Object.entries(S.build).filter(([k, v]) => v && (Array.isArray(v) ? v.length : typeof v === 'string')).map(x => x[0]) }; });
console.log(JSON.stringify(st));
for (const [tab] of [['home'], ['orders'], ['bench'], ['shop'], ['more']]) { await p.click(`.tabs [data-v=${tab}]`); await p.waitForTimeout(250); }
await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(200); for (const slot of ['cpu', 'gpu', 'ram']) { await p.locator(`.slot[data-slot=${slot}]`).first().click({ force: true }); await p.waitForTimeout(250); console.log(slot, 'sheet', await p.locator('.sheet-card').count(), 'quickbuy', await p.locator('[data-act=buyinst]').count()); await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('[data-act=close]')?.click()); await p.waitForTimeout(150); }
await p.click('[data-act=power]'); await p.waitForSelector('.mon', { timeout: 8000 }).catch(() => console.log('no mon')); await p.waitForTimeout(500); console.log('power with empty bench ok', await p.locator('.mon').count());
console.log('errors', errs.length ? errs : 'none'); await b.close();
