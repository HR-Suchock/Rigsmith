import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8099/'); await p.waitForTimeout(800);
await p.evaluate(() => { const S = __rigsmith.get(); S.settings.intro = false; S.tutDone = true; S.money = 900000; S.xp = 90000; document.getElementById('tut')?.remove(); });
await p.click('.tabs [data-v=shop]'); await p.waitForTimeout(500);
assert.ok(await p.locator('.part svg.art text').count() > 3, 'brand art');
await p.screenshot({ path: 'test/shots/v181_shop.png' });
// scroll keeps position after repaint
await p.evaluate(() => { document.querySelector('main').scrollTop = 500; });
await p.waitForTimeout(100);
await p.evaluate(() => document.querySelector('[data-act=showmore]')?.click()); await p.waitForTimeout(300);
const st = await p.evaluate(() => document.querySelector('main').scrollTop); assert.ok(st >= 450, 'scroll kept ' + st);
// paste game compact
await p.evaluate(async () => { const m = await import('./js/minigames.js'); window.__pp = m.playPaste({ have: false, options: [{ pid: 'paste:mx4', name: 'Arctic MX-4', price: '$7' }, { pid: 'paste:nth2', name: 'Noctua NT-H2', price: '$9' }], buy: () => true }); });
await p.waitForTimeout(400);
const box = await p.locator('.mini-card').boundingBox(); console.log('card', box.height); assert.ok(box.height <= 844 - 20, 'paste card fits');
assert.equal(await p.locator('#psel').count(), 1, 'buy dropdown');
await p.screenshot({ path: 'test/shots/v181_paste.png' });
// sell sheet for bench pc
await p.evaluate(() => document.querySelector('.mini [data-close], .mini .btn')?.click());
console.log('errors', errs.length ? errs : 'none'); assert.equal(errs.length, 0);
await b.close(); console.log('v181 passed');
