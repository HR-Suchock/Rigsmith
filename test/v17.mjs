import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.addInitScript(() => { window.__skipMini = false; }); await p.goto('http://localhost:8099/'); await p.waitForTimeout(600);
await p.evaluate(() => { const G = __rigsmith, S = G.get(); S.settings.intro = false; S.money = 90000; S.xp = 20000; S.tutDone = true; S.settings.cur = 'BDT'; G.save(); });
await p.reload(); await p.waitForTimeout(1200);
console.log('hud date', await p.textContent('.hud .hday'));
// assembly gating
const g = await p.evaluate(() => { const G = __rigsmith, S = G.get(); const out = {}; for (const pid of ['case:tower', 'mobo:b650', 'cpu:r5-7600', 'cooler:tower']) G.buy(pid);
  const inst = (slot, pid) => { const it = S.inv.find(i => i.pid === pid && !G.isInstalled(i.uid)); return G.install(slot, it.uid); };
  out.case = inst('case', 'case:tower'); out.mobo = inst('mobo', 'mobo:b650'); out.cpuBlocked = inst('cpu', 'cpu:r5-7600'); out.pend1 = G.asmPending().map(x => x.id);
  G.doneAsm('screws', 1); out.cpu = inst('cpu', 'cpu:r5-7600'); out.coolerBlocked = inst('cooler', 'cooler:tower'); out.pend2 = G.asmPending().map(x => x.id);
  G.doneAsm('paste', 1); out.cooler = inst('cooler', 'cooler:tower'); out.pend3 = G.asmPending().map(x => x.id); return out; });
console.log('gating', JSON.stringify(g));
await p.click('.tabs [data-v=bench]'); await p.waitForTimeout(300);
console.log('asm card shown when done', await p.locator('.asmcard').count());
// hot parts
const h = await p.evaluate(() => { const G = __rigsmith, S = G.get(); const it = G.giveItem('gpu:rx6600', 90); it.hot = true; return [typeof G.hotInBuild, S.inv.some(i => i.hot)]; }); console.log('hot', h);
await p.click('.tabs [data-v=more]').catch(() => {}); await p.evaluate(() => { __rigsmith.get().xp = 99999; }); await p.waitForTimeout(200);
// mini-games open and finish via cancel
const minis = await p.evaluate(async () => { const m = await import('/js/minigames.js'); const r = {}; for (const k of ['playRam', 'playCmos', 'playFlash', 'playSocket', 'playDust', 'playCables']) { const pr = m[k](); await new Promise(x => setTimeout(x, 150)); r[k] = !!document.querySelector('.mini'); m.cancelMini(); await pr; } return r; }); console.log('minis', JSON.stringify(minis));
// company contracts
const c = await p.evaluate(() => import('/js/extras.js').then(X => { const o = X.companyOffers(); const ok = X.acceptCompany(o[0].id); return [o.length, ok, X.companyActive().length]; })); console.log('contracts', c);
// bank TK
await p.evaluate(() => { const G = __rigsmith; }); 
console.log(errs.length ? 'ERRORS ' + errs.join('|') : 'no errors'); await b.close();
