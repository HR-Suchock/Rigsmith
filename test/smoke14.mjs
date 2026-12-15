import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://localhost:8099/'); await p.waitForTimeout(800);
await p.evaluate(() => { const G = window.__rigsmith; G.get().settings.intro = false; G.get().day0 -= 40 * 15 * 60000; });
await p.evaluate(() => window.__rigsmith.save(false)); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(1500);
for (const v of ['news', 'market', 'bank']) { await p.click('.tabs [data-v=more]'); if (await p.locator('[data-act=moretab][data-v=""]').count()) await p.click('[data-act=moretab][data-v=""]'); await p.click(`[data-act=moretab][data-v=${v}]`); await p.waitForTimeout(250); console.log(v, (await p.locator('#view, main').first().innerText()).slice(0, 90).replace(/\n/g, ' | ')); }
await p.click('[data-act=openinbox]'); await p.waitForTimeout(300); console.log('inbox msgs', await p.locator('.msg').count()); if (await p.locator('[data-act=ibcustom]').count()) { await p.click('[data-act=ibcustom]'); await p.waitForTimeout(300); console.log('jobs custom', await p.evaluate(() => window.__rigsmith.get().jobs.filter(j => j.custom).length)); }
const r = await p.evaluate(() => { const G = window.__rigsmith; return { parts: G.news(3).map(n => n.title), p: G.priceUSD('gpu:rtx4070') }; }); console.log(JSON.stringify(r));
console.log('errors', errs.length ? errs : 'none'); await b.close();
