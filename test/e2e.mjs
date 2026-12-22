import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
const URL_ = process.env.URL || 'http://127.0.0.1:8099/';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const page = await ctx.newPage(); const errs = [];
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
const shot = n => page.screenshot({ path: `test/shots/${n}.png` });
const money = () => page.evaluate(() => __rigsmith.get().money);
const click = sel => page.locator(sel).first().click();
await page.goto(URL_); await page.waitForSelector('#intro');
await page.waitForTimeout(1800); await shot('00-intro');
assert.equal(await page.locator('.in-start').count(), 0, 'no play button'); await page.mouse.click(200, 300);
await page.waitForSelector('#intro', { state: 'detached' }); await page.waitForSelector('.hud');
assert.ok(await page.evaluate(() => navigator.userActivation.hasBeenActive), 'gesture');
await shot('01-home');
// Shop: buy through UI
await click('.tabs [data-v=shop]'); await page.waitForSelector('.part');
const m0 = await money(); await click('.part [data-act=buy]'); assert.ok((await money()) < m0, 'buying costs money');
await shot('02-shop');
// Orders -> accept a build order by injecting a tier-1 job for determinism
await page.evaluate(() => { const G = __rigsmith, S = G.get(); S.money = 20000; S.jobs.unshift({ id: 9001, kind: 'build', client: 'Test Client', persona: 'student', tier: 1, title: 'Office / school PC', brief: 'x', req: { cpu: 35, gpu: 11, mt: 32, ram: 16, storage: 500, ssd: true }, pay: 650, exp: G.day() + 20, xp: 50 }); G.save(); });
await click('.tabs [data-v=orders]'); await page.waitForSelector('[data-act=accept]'); await shot('03-orders');
await page.locator('[data-act=accept][data-id="9001"]').click(); await page.waitForSelector('svg.rig');
// buy and install via UI picker for a couple, rest via API
await page.evaluate(() => { const G = __rigsmith; for (const id of ['case:budget', 'mobo:b450m', 'cpu:r5-3600', 'cooler:tower', 'ram:d4-16-3200', 'gpu:gtx1650', 'psu:450b', 'drive:sata500', 'os:win-home']) G.buy(id); });
await click('.slot[data-slot=case]'); await page.waitForSelector('[data-act=install]'); await click('[data-act=install]'); await page.waitForSelector('.sheet-card', { state: 'detached' }).catch(() => {});
await page.evaluate(() => { const G = __rigsmith, S = G.get(); for (const [slot, pid] of [['mobo', 'mobo:b450m'], ['cpu', 'cpu:r5-3600'], ['cooler', 'cooler:tower'], ['ram', 'ram:d4-16-3200'], ['gpu', 'gpu:gtx1650'], ['psu', 'psu:450b'], ['drive', 'drive:sata500'], ['os', 'os:win-home']]) { const it = S.inv.find(i => i.pid === pid && !G.isInstalled(i.uid)); if (!G.install(slot, it.uid, true)) throw new Error('install failed ' + pid); } });
await page.waitForTimeout(300); await shot('04-bench-built');
// bad install is rejected
const rejected = await page.evaluate(() => { const G = __rigsmith; const it = G.giveItem('cpu:r5-7600'); return G.install('cpu', it.uid, true); });
assert.equal(rejected, false, 'AM5 CPU rejected on AM4 board');
// power on
await click('[data-act=power]'); await page.waitForSelector('.asmlist'); assert.ok(await page.locator('.mon').count() === 0, 'power is blocked until assembled'); await shot('04b-assembly'); await page.evaluate(() => { const G = window.__rigsmith; for (const s of G.asmPending()) G.doneAsm(s.id, 0.9); }); await click('[data-act=close]'); await page.waitForTimeout(200); await click('[data-act=power]'); await page.waitForSelector('.mon'); await page.waitForTimeout(1200); await shot('05-boot'); await click('#mskip'); await page.waitForSelector('#mclose:not([hidden])', { timeout: 15000 }); await click('#mclose'); await page.waitForSelector('.mon', { state: 'detached' }); assert.ok(await page.evaluate(() => __rigsmith.get().build.powered), 'booted');
// benchmark
await click('[data-act=bench-run]'); await page.waitForSelector('.score', { timeout: 8000 }); await shot('06-bench'); await click('.sheet-card [data-act=close].btn');
// deliver
const m1 = await money(); await click('[data-act=deliver]'); await page.waitForTimeout(300);
assert.ok((await money()) > m1, 'delivery pays'); assert.equal(await page.evaluate(() => __rigsmith.get().stats.built), 1);
// repair job: dead PSU
await page.evaluate(() => { window.__skipMini = true; const G = __rigsmith, S = G.get(); S.up.tool = 1; S.jobs.unshift({ id: 9002, kind: 'repair', client: 'Fix Me', persona: 'student', tier: 1, fault: 'psu_dead', title: 'Completely dead', brief: 'dead', pay: 70, exp: G.day() + 20, xp: 30, rep: { used: {}, clues: [], wrong: 0, actions: 0, dust: 0.1 } }); G.accept(9002); G.save(); });
await click('.tabs [data-v=bench]'); await click('[data-act=benchtab][data-v=repair]'); await page.waitForSelector('.tool');
await click('.tool[data-id=psu]'); await shot('07-repair'); 
await click('.slot[data-id=cmos]'); await page.waitForTimeout(200); // wrong fix
assert.equal(await page.evaluate(() => __rigsmith.get().jobs.find(j => j.id === 9002).rep.wrong), 1);
await click('.slot[data-id=psu]'); await page.waitForSelector('[data-act=usepart]'); await click('[data-act=usepart]'); await page.waitForFunction(() => __rigsmith.activeJob() && __rigsmith.activeJob().rep.fixed); await shot('08-fixed');
await click('[data-act=rpower]'); await page.waitForSelector('.mon #mclose:not([hidden])', { timeout: 25000 }); await click('.mon #mclose'); await page.waitForSelector('[data-act=rreturn]');
await click('[data-act=rreturn]'); await page.waitForSelector('.result.good'); await click('.sheet-card [data-act=close].btn');
assert.equal(await page.evaluate(() => __rigsmith.get().stats.repaired), 1);

// v1.3: bank, black market, AI lab, contracts, BIOS, boot screen
await page.evaluate(() => { const G = __rigsmith; G.get().money = 9000; G.get().xp = 3000; G.save(); });
for (const [t, ok] of [['bank', '.bcard'], ['contracts', '.card'], ['ai', '.smith, .card'], ['black', '.part, .card']]) { await click('.tabs [data-v=more]'); await click(`[data-act=moretab][data-v=${t}]`); await page.waitForSelector(ok); await shot('10-' + t); }
await click('.tabs [data-v=more]'); await click('[data-act=moretab][data-v=bank]'); await click('[data-act=cardapply][data-id=volt]'); await click('[data-act=loan][data-id=micro]'); await click('.sheet-card [data-act=yes]');
const bk = await page.evaluate(() => { const b = __rigsmith.get().bank; return [b.cards.length, b.loans.length]; }); assert.deepEqual(bk, [1, 1], 'card + loan');
await click('[data-act=repay]'); await page.waitForSelector('#amtin'); await page.click('[data-act=amtmax]'); await click('[data-act=amtok]'); assert.equal(await page.evaluate(() => __rigsmith.get().bank.loans.length), 0, 'loan repaid');
await click('.tabs [data-v=more]'); await click('[data-act=moretab][data-v=black]'); const mb0 = await money(); await click("[data-act=bmbuy]"); assert.ok(await money() < mb0, 'black market purchase');
await click('.tabs [data-v=bench]'); await click('[data-act=benchtab][data-v=build]'); await click('[data-act=biossheet]'); await page.waitForSelector('[data-bios=xmp]'); await page.locator('[data-bios=xmp]').check(); await click('.sheet-card [data-act=close].btn');
assert.ok(await page.evaluate(() => __rigsmith.get().build.bios.xmp), 'xmp on');
await click('[data-act=power]'); await page.waitForSelector('.mon'); await page.waitForTimeout(1500); await shot('11-boot'); await page.waitForSelector('#mclose:not([hidden])', { timeout: 15000 }); await shot('12-boot-end'); await click('#mclose'); await page.waitForSelector('.mon', { state: 'detached' });
// mini-games render
const mg = await page.evaluate(async () => { const m = await import('./js/minigames.js'); const out = []; for (const k of ['playCables', 'playPaste', 'playScrews', 'playDust']) { const p = m[k](); await new Promise(r => setTimeout(r, 150)); out.push(m.miniOpen()); m.cancelMini(); await p; } return out; });
assert.deepEqual(mg, [true, true, true, true], 'mini-games open');
// tabs render
for (const [t, s] of [['more', 'inv'], ['more', 'up'], ['more', 'market'], ['more', 'stats'], ['more', 'news']]) { await click(`.tabs [data-v=${t}]`); await click(`[data-act=moretab][data-v=${s}]`); await page.waitForTimeout(100); await shot('09-more-' + s); }
// settings: currency
await click('[data-act=opensettings]'); await click('[data-act=cur][data-v=BDT]'); await page.waitForFunction(() => __rigsmith.get().settings.cur === 'BDT');
await page.waitForTimeout(300); assert.ok(!(await page.locator('.sheet-card, #app').first().innerText()).toLowerCase().includes('github'), 'no github link in settings');
assert.equal(await page.locator('.tabs, .hud').count(), 0, 'settings is a full page');
await page.evaluate(() => { document.querySelector('[data-act=subback]')?.click(); });
await page.waitForSelector('.tabs');
// v1.2: zoomable workbench and tap-a-part details
await page.evaluate(() => { const G = __rigsmith; G.get().money = 50000; for (const [slot, pid] of [['case', 'case:budget'], ['mobo', 'mobo:b450m'], ['cpu', 'cpu:r5-3600']]) { G.buy(pid); const it = G.get().inv.find(i => i.pid === pid && !G.isInstalled(i.uid)); if (!G.install(slot, it.uid, true)) throw new Error('setup ' + pid); } });
await click('.tabs [data-v=bench]'); await click('[data-act=benchtab][data-v=build]'); await page.waitForSelector('#rigwrap');
assert.equal((await page.textContent('#zlab')).trim(), '100%');
await click('[data-act=zin]'); await click('[data-act=zin]'); const zl = parseInt(await page.textContent('#zlab')); assert.ok(zl > 150, 'zoom in works ' + zl);
await page.mouse.move(150, 300); await page.mouse.wheel(0, 400); await page.waitForTimeout(100); assert.ok(parseInt(await page.textContent('#zlab')) < zl, 'wheel zooms out');
await click('[data-act=zfit]'); assert.equal((await page.textContent('#zlab')).trim(), '100%');
await page.locator('#rigwrap [data-slot=cpu]').first().click({ force: true }); await page.waitForSelector('.pd', { timeout: 4000 }).catch(async e => { await shot('99-fail'); console.log(await page.evaluate(() => document.getElementById('sheet').className + ' z=' + document.getElementById('zlab').textContent)); throw e; }); assert.ok((await page.locator('.pd').first().innerText()).includes('Socket'), 'part sheet shows facts');
await click('.pd [data-act=unslot2]'); await page.waitForSelector('.pd', { state: 'detached' }); assert.equal(await page.evaluate(() => __rigsmith.get().build.cpu), null, 'remove from part sheet');
await page.evaluate(() => __rigsmith.doneAsm('screws', 1)); await page.waitForTimeout(400); await page.locator('#rigwrap [data-slot=cpu]').first().click({ force: true }); await page.waitForSelector('[data-act=install]:not([disabled])'); await click('[data-act=install]:not([disabled])'); await page.waitForTimeout(150);
assert.ok(await page.evaluate(() => !!__rigsmith.get().build.cpu), 'reinstall from the empty slot picker');
// back button: sheet closes first, then tab history, then home, then double-press exit
const back = () => page.evaluate(() => window.history.back());
await click('.tabs [data-v=shop]'); await click('.tabs [data-v=orders]');
await page.evaluate(() => document.querySelector('[data-act=info]') || 0);
await click('.tabs [data-v=shop]'); await page.locator('[data-act=info]').first().click(); await page.waitForSelector('.sheet-card');
await back(); await page.waitForSelector('.sheet-card', { state: 'detached' });
assert.equal(await page.evaluate(() => document.querySelector('.tabs .on span').textContent), 'Shop', 'back closed the sheet only');
await back(); await page.waitForFunction(() => document.querySelector('.tabs .on span').textContent === 'Orders');
await back(); await page.waitForFunction(() => document.querySelector('.tabs .on span').textContent === 'Shop');
for (let i = 0; i < 45; i++) { await page.waitForTimeout(120); if (await page.evaluate(() => document.querySelector('.tabs .on span').textContent) === 'Home') break; await back(); }
await page.waitForFunction(() => document.querySelector('.tabs .on span').textContent === 'Home');
await back(); await page.waitForSelector('.toast:has-text("again to exit")', { timeout: 3000 });
assert.ok(page.url().startsWith('http://127.0.0.1'), 'still in the app');
// settings: accent, volume, toggles
await click('[data-act=opensettings]');
assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()), '#22d3ee');
await click('[data-act=toggle][data-v=music]'); assert.equal(await page.evaluate(() => __rigsmith.get().settings.music), false);
await page.evaluate(() => { const r = document.querySelector('[data-set=musicVol]'); r.value = 20; r.dispatchEvent(new Event('input', { bubbles: true })); });
assert.equal(await page.evaluate(() => __rigsmith.get().settings.musicVol), 0.2);
await shot('10-settings'); await page.evaluate(() => { document.querySelector('[data-act=subback]')?.click(); }); await page.waitForSelector('.tabs');
// new features render: quests, hall, used market, tune sheet
for (const t of ['quests', 'hall', 'up']) { await click('.tabs [data-v=more]'); await click(`[data-act=moretab][data-v=${t}]`); await page.waitForTimeout(100); }
await click('.tabs [data-v=shop]'); await click('[data-act=shopmode][data-v=used]'); await page.waitForSelector('[data-act=buyused]'); await shot('11-used');
await click('.tabs [data-v=bench]'); await click('[data-act=benchtab][data-v=build]'); await click('[data-act=finish]'); await page.waitForSelector('[data-act=tune]'); await shot('12-finish'); await click('.sheet-card [data-act=close]');
// minigame cancels with back
await page.evaluate(() => { const G = __rigsmith; G.giveItem('paste:mx4'); });
// persistence
await page.reload(); await page.waitForSelector('.hud'); assert.equal(await page.evaluate(() => __rigsmith.get().stats.built), 1, 'save persists');
// minigames
await page.evaluate(() => { const G = __rigsmith; G.get().settings.cur = 'USD'; });
console.log('console errors:', errs.length ? errs : 'none');
await b.close(); assert.equal(errs.length, 0, 'no console errors'); console.log('e2e passed');
