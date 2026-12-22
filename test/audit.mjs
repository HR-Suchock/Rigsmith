// Presses every button on every screen and fails on any console or page error.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.URL || 'http://127.0.0.1:8099/';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const page = await ctx.newPage(); const errs = []; let pressed = 0;
page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); }); page.on('pageerror', e => errs.push('page: ' + e));
await page.addInitScript(() => { window.__skipMini = true; }); await page.goto(URL_);
await page.evaluate(() => { const G = __rigsmith, S = G.get(); S.settings.intro = false; S.tutDone = true; S.settings.confirm = true; S.money = 900000; S.xp = 4000; S.up.tool = 3; S.up.mine = 2; G.save(); document.getElementById('tut')?.remove(); });
await page.waitForTimeout(400); await page.reload(); await page.waitForSelector('.hud');
await page.evaluate(() => { const G = __rigsmith; for (const p of ['case:airflow', 'mobo:b660', 'cpu:i5-12400f', 'cooler:tower', 'ram:d4-16-3200', 'gpu:rtx4060', 'psu:650g', 'drive:nvme1', 'os:win-home', 'fan:p12', 'paste:mx4', 'net:ax200']) { if (!__rigsmith.get().inv.length || true) G.buy(p); } for (const [s, p] of [['case', 'case:airflow'], ['mobo', 'mobo:b660'], ['cpu', 'cpu:i5-12400f'], ['cooler', 'cooler:tower'], ['ram', 'ram:d4-16-3200'], ['gpu', 'gpu:rtx4060'], ['psu', 'psu:650g'], ['drive', 'drive:nvme1'], ['os', 'os:win-home'], ['fan', 'fan:p12']]) { const it = G.get().inv.find(i => i.pid === p && !G.isInstalled(i.uid)); if (it) G.install(s, it.uid, true); } });
const SKIP = new Set(['export', 'import', 'copy', 'prices']); // network or clipboard
const close = async () => { for (let i = 0; i < 3; i++) { if (await page.locator('.mini').count()) await page.evaluate(() => document.querySelector('.mini .btn, .mini button')?.click()); await page.keyboard.press('Escape'); await page.waitForTimeout(40); } };
async function crawl(label, restore) {
  const n = await page.locator('main [data-act]').count();
  for (let i = 0; i < n; i++) {
    const el = page.locator('main [data-act]').nth(i); if (!(await el.count())) break;
    const act = await el.getAttribute('data-act', { timeout: 1500 }).catch(() => null); if (!act) continue; if (SKIP.has(act) || act === 'reset') continue;
    if (!(await el.isVisible({ timeout: 800 }).catch(() => false)) || (await el.isDisabled({ timeout: 800 }).catch(() => true))) continue;
    try { await el.click({ timeout: 1500, force: true }); pressed++; } catch { }
    await page.waitForTimeout(60);
    // press every button inside an opened sheet too
    const m = await page.locator('#sheet [data-act]').count();
    for (let j = 0; j < Math.min(m, 14); j++) { const s = page.locator('#sheet [data-act]').nth(j); if (!(await s.count())) break; const sa = await s.getAttribute('data-act', { timeout: 1500 }).catch(() => null); if (!sa) continue; if (['close', 'yes', 'doimport', 'copy', 'sellinst', 'sellpc', 'mine', 'teardown'].includes(sa)) continue; try { await s.click({ timeout: 800, force: true }); pressed++; } catch { } await page.waitForTimeout(40); if (!(await page.locator('#sheet.open').count())) break; }
    await close(); await page.waitForTimeout(40); if (restore) await restore();
    // return to the same screen
    if (!(await page.locator('.hud, #app.full').count())) throw new Error('app disappeared after ' + label + ' ' + act);
  }
}
const goTab = async t => { while (await page.locator('.mini [data-cancel]').count()) { await page.click('.mini [data-cancel]'); await page.waitForTimeout(260); } if (await page.locator('[data-tut=skip]').count()) await page.click('[data-tut=skip]', { timeout: 3000 }).catch(() => {}); await page.evaluate(() => document.getElementById('tut')?.remove()); await page.click(`.tabs [data-v=${t}]`); await page.waitForTimeout(80); };
const tabs = { home: async () => goTab('home'), orders: async () => goTab('orders'), bench: async () => { await goTab('bench'); await page.click('[data-act=benchtab][data-v=build]'); } };
if (!process.env.ONLY) for (const t of ['home', 'orders', 'bench']) { await tabs[t](); await crawl(t, tabs[t]); }
const rep = async () => { await goTab("bench"); await page.click("[data-act=benchtab][data-v=repair]"); }; if (!process.env.ONLY) { await rep(); await crawl("repair", rep); }
if (!process.env.ONLY) for (const c of ['cpu', 'mobo', 'ram', 'gpu', 'psu', 'drive', 'cooler', 'case', 'fan', 'net', 'rgb', 'paste', 'os']) { const r = async () => { await goTab('shop'); await page.click('[data-act=shopmode][data-v=new]'); await page.click(`[data-act=cat][data-v=${c}]`); }; await r(); await crawl('shop-' + c, r); }
const ru = async () => { await goTab('shop'); await page.click('[data-act=shopmode][data-v=used]'); }; if (!process.env.ONLY) { await ru(); await crawl("used", ru); }
for (const t of (process.env.ONLY ? process.env.ONLY.split(',') : ['inv', 'up', 'quests', 'hall', 'market', 'stats', 'news', 'inbox', 'settings', 'bank', 'contracts', 'ai', 'black'])) { const r = async () => { for (let k = 0; k < 4 && await page.locator('#app.full').count(); k++) { await page.evaluate(() => document.querySelector('[data-act=subback]')?.click()); await page.waitForTimeout(200); } await goTab('more'); if (await page.locator('.subhead').count()) { await page.evaluate(() => document.querySelector('[data-act=subback]')?.click()); await page.waitForTimeout(200); } await page.evaluate(() => document.getElementById('tut')?.remove()); await page.click(t === 'settings' ? '[data-act=opensettings]' : t === 'inbox' ? '[data-act=openinbox]' : `[data-act=moretab][data-v=${t}]`); }; await r(); await crawl('more-' + t, r); }
console.log('buttons pressed:', pressed); console.log('errors:', errs.length ? [...new Set(errs)] : 'none');
await b.close(); if (errs.length) process.exit(1);
