import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8099/'); await p.waitForTimeout(600);
await p.evaluate(() => { const G = __rigsmith; G.get().settings.intro = false; G.get().money = 90000; G.get().xp = 20000; for (const [slot, pid] of [['case', 'case:tower'], ['mobo', 'mobo:b650']]) { G.buy(pid); G.install(slot, G.get().inv[G.get().inv.length - 1].uid, true); } });
await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
await p.locator('.slot[data-slot=cpu]').first().click({ force: true }); await p.waitForTimeout(300);
console.log('sheet', await p.locator('.sheet-card').count(), (await p.locator('.sheet-card').innerText().catch(()=>'')).slice(0,700)); console.log('buyinst', await p.locator('[data-act=buyinst]').count(), 'buy', await p.locator('[data-act=buy]').count());
await p.locator('[data-act=buyinst]').first().click(); await p.waitForTimeout(400);
console.log('cpu installed', await p.evaluate(() => !!__rigsmith.get().build.cpu));
// multiple ram/drives/fans overflow
await p.evaluate(() => { const G = __rigsmith; for (const [slot, pid] of [['ram', 'ram:d5-32-6000'], ['ram', 'ram:d5-32-6000'], ['drive', 'drive:nvme1'], ['drive', 'drive:nvme2'], ['fan', 'fan:120']]) { if (!G.buy(pid)) continue; G.install(slot, G.get().inv[G.get().inv.length - 1].uid, true); } });
await p.evaluate(() => document.querySelector('[data-act=close]')?.click()); await p.waitForTimeout(300); await p.waitForTimeout(300);
console.log('overflow', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), await p.evaluate(() => [...document.querySelectorAll('.slot')].some(e => e.scrollWidth > e.clientWidth + 1)));
await p.screenshot({ path: 'test/shots/qb14.png' });
console.log(errs.length ? errs : 'no errors'); await b.close();
