import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.goto('http://localhost:8099/'); await p.waitForTimeout(600);
await p.evaluate(() => { const G = __rigsmith, S = G.get(); S.settings.intro = false; S.money = 90000; S.xp = 20000; S.tutDone = true;
  for (const [slot, pid] of [['case', 'case:tower'], ['mobo', 'mobo:b650'], ['cpu', 'cpu:r5-7600'], ['ram', 'ram:d5-32-6000'], ['psu', 'psu:650g'], ['drive', 'drive:nvme1']]) { G.buy(pid); G.install(slot, S.inv[S.inv.length - 1].uid, true); } G.save(false); });
await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(1200); await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
await p.locator('#rigwrap').screenshot({ path: 'test/shots/rig_a.png' });
await p.evaluate(() => { const G = __rigsmith; for (const s of G.asmPending()) G.doneAsm(s.id, 0.9); __rigsmith.get().build.powered = true; __rigsmith.save(false); }); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(1000); await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
await p.locator('#rigwrap').screenshot({ path: 'test/shots/rig_b.png' }); await b.close();
