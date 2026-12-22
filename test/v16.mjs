import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.addInitScript(() => { window.__skipMini = true; }); await p.goto('http://localhost:8099/'); await p.waitForTimeout(600);
await p.evaluate(() => { const G = __rigsmith, S = G.get(); S.settings.intro = false; S.money = 90000; S.xp = 20000; S.tutDone = true;
  for (const [slot, pid] of [['case', 'case:tower'], ['mobo', 'mobo:b650'], ['cpu', 'cpu:r5-7600'], ['ram', 'ram:d5-32-6000'], ['gpu', 'gpu:rx6600'], ['psu', 'psu:650g'], ['drive', 'drive:nvme1'], ['drive', 'drive:sata500']]) { G.buy(pid); G.install(slot, S.inv[S.inv.length - 1].uid, true); } G.save(false); });
await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(1200); await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
await p.waitForTimeout(400); await p.locator('#rigwrap').screenshot({ path: 'test/shots/v16_a.png' }).catch(() => {});
console.log('pending', await p.evaluate(() => __rigsmith.asmPending().map(x => x.id)));
await p.evaluate(() => { const G = __rigsmith; for (const s of G.asmPending()) G.doneAsm(s.id, 0.9); G.save(false); }); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(1000); await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
await p.waitForTimeout(400); await p.locator('#rigwrap').screenshot({ path: 'test/shots/v16_b.png' }).catch(() => {});
// new CPU needs paste again
await p.evaluate(() => { const G = __rigsmith, S = G.get(); G.buy('cpu:r5-7600'); G.remove('cpu', S.build.cpu); G.install('cpu', S.inv[S.inv.length - 1].uid, true); });
console.log('after new cpu pending', await p.evaluate(() => __rigsmith.asmPending().map(x => x.id)));
await p.waitForTimeout(300); await p.click('#rigwrap [data-slot=cpu]'); await p.waitForTimeout(300);
console.log('cpu sheet btn', await p.locator('.sheet-card [data-act=paste]').innerText());
await p.screenshot({ path: 'test/shots/v16_cpu.png' }); await p.keyboard.press('Escape');
// budget + advance
await p.evaluate(() => { const G = __rigsmith, S = G.get(); S.jobs.push({ id: 9001, kind: 'build', client: 'Test', persona: 'x', tier: 2, title: 'T', brief: '', req: { cpu: 1, gpu: 1, mt: 1, ram: 8, storage: 100, ssd: true, os: true }, pay: 1500, exp: 999, xp: 10 }); S.activeId = null; G.accept(9001); });
await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(1000); await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
console.log('budget bar', await p.locator('.budget').count(), 'advance', await p.evaluate(() => __rigsmith.activeJob().advance), 'ask btn', await p.locator('[data-act=advance]').count());
await p.locator('.reqcard').screenshot({ path: 'test/shots/v16_budget.png' });
// repair desk
await p.evaluate(() => { const G = __rigsmith, S = G.get(); G.drop(); S.jobs.push({ id: 9002, kind: 'repair', client: 'Hana', persona: 'student', tier: 1, fault: 'psu_dead', title: 'Dead', brief: 'dead', pay: 80, exp: 999, xp: 10, rep: { used: {}, clues: [], wrong: 0, actions: 0, dust: 0.1 } }); G.accept(9002); });
await p.waitForTimeout(300); await p.click('[data-act=benchtab][data-v=repair]'); await p.waitForTimeout(300);
const before = await p.evaluate(() => JSON.stringify(__rigsmith.get().build.psu));
await p.click('#rigwrap [data-slot=psu]'); await p.waitForTimeout(300); console.log('repair sheet fix btns', await p.locator('.sheet-card [data-act=fix]').count());
await p.click('.sheet-card [data-act=fix][data-id=psu]'); await p.waitForTimeout(300);
await p.locator('.sheet-card [data-act=usepart]').first().click(); await p.waitForTimeout(500);
console.log('fixed', await p.evaluate(() => __rigsmith.activeJob().rep.fixed), 'build psu untouched', before === await p.evaluate(() => JSON.stringify(__rigsmith.get().build.psu)));
await p.click('[data-act=rpower]'); await p.waitForTimeout(800); await p.locator('.mon #mskip').click().catch(() => {});
await p.waitForSelector('.mon #mclose:not([hidden])', { timeout: 25000 }); await p.click('.mon #mclose'); await p.waitForTimeout(500);
console.log('tested', await p.evaluate(() => __rigsmith.activeJob().rep.tested), 'return btn', await p.locator('[data-act=rreturn]').count());
await p.click('[data-act=rreturn]'); await p.waitForTimeout(400); console.log('job done', await p.evaluate(() => __rigsmith.activeJob() === null));
// tutorial lock
await p.evaluate(() => { __rigsmith.get().tutDone = false; }); await p.evaluate(() => document.querySelector('[data-act=tutorial]') || 0);
await p.goto('http://localhost:8099/'); await p.waitForTimeout(500);
await p.evaluate(async () => { const m = await import('./js/tutorial.js'); m.start(); }); await p.waitForTimeout(900);
const tabBefore = await p.evaluate(() => document.querySelector('.tabs .on, .tabs [aria-current]')?.dataset.v);
await p.mouse.click(195, 800); await p.waitForTimeout(300);
console.log('tutorial open after outside tap', await p.locator('#tut').count(), 'tab same', tabBefore === await p.evaluate(() => document.querySelector('.tabs .on, .tabs [aria-current]')?.dataset.v));
await p.click('[data-tut=next]'); await p.waitForTimeout(500); console.log('next works', await p.locator('#tut').count());
await p.click('[data-tut=skip]'); await p.waitForTimeout(300); console.log('skip closes', await p.locator('#tut').count() === 0);
console.log(errs.length ? errs : 'no errors'); await b.close();
