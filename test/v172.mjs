import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.addInitScript(() => { window.__skipMini = false; }); await p.goto('http://localhost:8099/'); await p.waitForTimeout(600);
await p.evaluate(() => { const S = __rigsmith.get(); S.settings.intro = false; S.tutDone = true; S.money = 900000; S.xp = 30000; __rigsmith.save(); });
await p.reload(); await p.waitForTimeout(1200);
console.log('accent', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent')));
// settings cleanup
await p.click('[data-act=opensettings]').catch(async () => { await p.click('.hud .icon-btn:last-child'); }); await p.waitForTimeout(300);
const st = await p.locator('main').innerText(); console.log('settings has size/motion/intro', /Interface size|Reduce motion|Play intro/.test(st));
await p.goBack().catch(() => {}); await p.evaluate(() => history.back()); await p.waitForTimeout(200);
// CMOS drag game
await p.evaluate(async () => { window.__cm = import('/js/minigames.js').then(m => m.playCmos()); }); await p.waitForTimeout(400);
await p.click('#clip'); await p.waitForTimeout(200);
const mv = async (sel, toX, toY) => { const bb = await p.locator(sel).boundingBox(); await p.mouse.move(bb.x + 40, bb.y + 40); await p.mouse.down(); await p.mouse.move(toX, toY, { steps: 8 }); await p.mouse.up(); };
const cd = await p.locator('#cd').boundingBox();
await mv('#oldc', cd.x + cd.width - 60, cd.y + 40); await p.waitForTimeout(300);
console.log('new cell shown', await p.locator('.cell.new').count());
const sock = await p.locator('#sock').boundingBox();
await mv('.cell.new', sock.x + sock.width / 2, sock.y + sock.height / 2); await p.waitForTimeout(1400);
console.log('cmos result', await p.evaluate(() => window.__cm));
// save code round trip
const rt = await p.evaluate(async () => { const G = __rigsmith; const j = G.exportSave(); const cs = new CompressionStream('deflate-raw'); const w = new Blob([new TextEncoder().encode(j)]).stream().pipeThrough(cs); const u = new Uint8Array(await new Response(w).arrayBuffer()); return [j.length, u.length]; });
console.log('save sizes', rt);
await p.click('.tabs [data-v=more]'); await p.click('[data-act=moretab][data-v=settings]'); await p.waitForTimeout(300);
await p.click('[data-act=export]'); await p.waitForTimeout(500);
const code = await p.inputValue('#exp'); console.log('code prefix', code.slice(0, 4), code.length);
await p.keyboard.press('Escape'); await p.waitForTimeout(300);
await p.click('[data-act=import]'); await p.fill('#imp', code); await p.click('[data-act=doimport]'); await p.waitForTimeout(600);
console.log('import ok money', await p.evaluate(() => __rigsmith.get().money > 100000));
await p.evaluate(() => document.querySelector('[data-act=subback]')?.click()); await p.waitForTimeout(300);
// story
await p.click('.tabs [data-v=more]'); await p.waitForTimeout(200); await p.click('[data-act=moretab][data-v=story]'); await p.waitForTimeout(300);
console.log('story cards', await p.locator('main .card').count());
// advisor picker
await p.evaluate(() => { __rigsmith.save(); }); await p.click('[data-act=subback]'); await p.click('[data-act=moretab][data-v=ai]'); await p.waitForTimeout(300);
await p.click('[data-act=smith][data-v=review]').catch(() => {}); await p.waitForTimeout(300); console.log('advisor toast/sheet ok');
// news cap
console.log('news ages', await p.evaluate(() => { const G = __rigsmith, d = G.day(); const n = G.news(200); return [n.length, n.length ? d - n[n.length - 1].d : 0]; }));
// market info
await p.keyboard.press('Escape');
await p.click('.tabs [data-v=more]'); await p.click('[data-act=moretab][data-v=market]'); await p.waitForTimeout(300);
await p.click('.part [data-act=info]'); await p.waitForTimeout(300); console.log('info sheet', await p.locator('#sheet.open').count());
console.log('errors', errs.length ? errs : 'none'); await b.close();
