// Bank, black market, AI lab, contracts and BIOS screens.
import * as G from './state.js';
import * as X from './extras.js';
import { BY_ID } from './parts.js';
import { barChart } from './charts.js';

export function init(h) {
  const { card, chip, bar, esc, ico, openSheet, ask, closeSheet } = h; const f = G.fmt0; let advice = null;
  const row = (l, r) => `<div class="row"><span class="muted small">${l}</span><b>${r}</b></div>`;
  let amt = null; // amount sheet context
  const amountSheet = (title, hint, max, cta, cb) => { amt = { cb, max }; openSheet(title, () => `<p class="muted small">${hint}</p><label class="fld"><span>Amount</span><input id="amtin" type="number" inputmode="decimal" min="0" step="any" placeholder="0" autocomplete="off"></label><div class="btns"><button class="btn sm" data-act="amtmax">Max ${f(Math.floor(max))}</button><button class="btn sm" data-act="amtpart" data-v="0.5">Half</button></div><button class="btn primary wide" data-act="amtok">${cta}</button>`); setTimeout(() => document.getElementById('amtin')?.focus(), 250); };
  const bankView = () => {
    const s = X.X(), b = s.bank, lim = X.creditLimit(), used = X.creditUsed(), hasCredit = b.cards.some(c => X.CARDS.find(k => k.id === c.id).limit > 0), hasAny = b.cards.length > 0;
    let o = card(`<div class="row"><div><small class="muted">Credit score</small><h2 class="big">${b.score}</h2><span class="${b.score >= 700 ? 'good' : b.score < 580 ? 'bad' : ''}">${X.scoreBand(b.score)}</span></div><div class="right"><small class="muted">Next statement</small><h3>${X.nextStatement()} days</h3><small class="muted">Interest, fees and installments are charged once a month</small></div></div>${bar((b.score - 300) / 5.5)}`);
    o += card(`<div class="row"><div><h3>Savings</h3><p class="muted small">Earns ${(X.SAVINGS_RATE * 100).toFixed(1)}% a month on up to ${f(X.SAVINGS_CAP)}</p></div><h2 class="big sm">${f(b.savings)}</h2></div><div class="btns"><button class="btn primary" data-act="bankdep">Deposit</button><button class="btn" data-act="bankwd" ${b.savings < 0.01 ? 'disabled' : ''}>Withdraw</button></div>`);
    o += `<details class="how"><summary>How cards work</summary><ol><li>Apply for a card below. A better credit score unlocks better cards.</li><li>Choose <b>Pay with</b>: cash first, or card first. Card purchases earn cashback.</li><li>Anything you buy on credit is added to the card balance.</li><li>Pay it back with <b>Pay card</b>. Each month a minimum payment is taken automatically and unpaid balance is charged interest.</li><li>Paying on time raises your credit score. Missing payments lowers it.</li></ol></details>`;
    o += `<h3 class="sec">Pay with</h3><div class="seg"><button data-act="paymode" data-v="cash" class="${b.mode === 'cash' ? 'on' : ''}">Cash first</button><button data-act="paymode" data-v="card" class="${b.mode === 'card' ? 'on' : ''}" ${hasAny ? '' : 'disabled'}>Card first</button><button data-act="paymode" data-v="never" class="${b.mode === 'never' ? 'on' : ''}">Cash only</button></div><p class="muted small">${b.mode === 'card' ? 'Every purchase is charged to your first card with room, and earns cashback.' : b.mode === 'never' ? 'Cards are never used automatically.' : 'Your cash is used first. If you are short, a credit card covers the rest.'}</p>`;
    o += '<h3 class="sec">Cards</h3>';
    o += X.CARDS.map(c => { const own = b.cards.find(k => k.id === c.id); return `<div class="bcard ${c.id}"><div class="bc-top"><b>${c.name}</b><span>${own ? '•••• ' + own.n : 'Not owned'}</span></div><div class="bc-chip"></div><div class="bc-bot"><small>${esc(c.perk)}</small>${own && c.limit ? `<span>${f(own.used)} / ${f(c.limit)}</span>` : ''}</div></div>` + (own ? (c.limit && own.used > 0.5 ? `<div class="btns"><button class="btn sm primary" data-act="cardpay" data-id="${c.id}">Pay card</button></div>` : '') : `<button class="btn wide ${b.score >= c.score ? 'buy' : ''}" data-act="cardapply" data-id="${c.id}" ${b.score < c.score ? 'disabled' : ''}>${b.score < c.score ? `Needs credit score ${c.score}` : 'Apply'}</button>`); }).join('');
    o += `<h3 class="sec">Loans <small class="muted">${b.loans.length}/2 open · debt ${f(X.debt())}</small></h3>`;
    o += b.loans.map((l, i) => card(`<div class="row"><div><h3>${esc(l.name)}</h3><p class="muted small">${l.paid}/${l.months} installments paid · next ${f(X.loanInstallment(l))} · ${(l.rate * 100).toFixed(1)}% a month${l.missed ? ' · <b class="bad">missed ' + l.missed + '</b>' : ''}</p></div><div class="right"><b>${f(l.owed)}</b></div></div><div class="btns"><button class="btn sm primary" data-act="repay" data-id="${i}">Repay</button></div>`)).join('') || '<p class="muted small">No open loans.</p>';
    o += X.LOANS.map(l => `<div class="row loanrow"><div><b>${l.name}</b><small class="muted"> ${f(l.amount)} · ${(l.rate * 100).toFixed(1)}%/month · ${l.months} months</small></div><button class="btn sm buy" data-act="loan" data-id="${l.id}" ${b.score < l.score || b.loans.length >= 2 ? 'disabled' : ''}>${b.score < l.score ? 'Score ' + l.score : 'Borrow'}</button></div>`).join('');
    o += '<p class="muted small">Missing installments adds a late fee and hurts your score. Three misses and collections take cash and a part. Game bank with made-up cards.</p><h3 class="sec">Statement</h3>';
    o += b.tx.length ? `<table class="fps">${b.tx.slice(0, 14).map(t => `<tr><td>Day ${t.d}</td><td>${esc(t.t)}</td><td class="${t.amt >= 0 ? 'good' : ''}">${t.amt >= 0 ? '+' : ''}${f(t.amt)}</td></tr>`).join('')}</table>` : '<p class="muted small">No transactions yet.</p>';
    return o;
  };
  const blackView = () => {
    const s = X.X(), lv = G.level(); if (lv < X.BM_MIN_LEVEL) return card(`<h3>Back-alley market</h3><p class="muted">Locked. Reach level ${X.BM_MIN_LEVEL} and someone will find you.</p>${bar(lv / X.BM_MIN_LEVEL * 100)}`);
    const hot = s.bm.heat; let o = card(`<div class="row"><div><h3>Heat</h3><p class="muted small">${hot > 60 ? 'Raids are likely. Lay low.' : hot > 30 ? 'People are asking questions.' : 'Quiet for now.'} Falls 4 per game day.</p></div><b class="${hot > 60 ? 'bad' : ''}">${Math.round(hot)}</b></div>${bar(hot)}<div class="btns"><button class="btn sm" data-act="bmjob">Cash-in-hand job</button></div>`);
    o += '<h3 class="sec">Tonight\'s stock <small class="muted">changes every 2 game days</small></h3>';
    o += X.bmListings().map(l => { const p = BY_ID[l.pid], k = X.bmInfo(l.kind); return `<article class="part"><div class="pimg">${ico(p.cat)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${chip(k.tag, l.kind === 'grey' ? '' : 'gold')} ${esc(k.risk)}</small><small class="muted">Shop price ${f(G.priceUSD(l.pid))}</small></div><button class="btn buy" data-act="bmbuy" data-id="${l.id}">${f(l.price)}</button></article>`; }).join('') || '<p class="muted">Sold out. Check back soon.</p>';
    const mine = s.inv.filter(i => !G.isInstalled(i.uid)).slice(0, 14);
    o += '<h3 class="sec">Fence <small class="muted">sell anything, no questions</small></h3>';
    o += mine.map(i => `<div class="row loanrow"><div><b>${esc(BY_ID[i.pid].name)}</b>${i.hot ? ' ' + chip('Hot', 'gold') : ''}<small class="muted"> pays ${f(Math.round(G.sellUSD(i) * 1.25))}</small></div><span>${i.hot ? `<button class="btn sm" data-act="launder" data-id="${i.uid}">Clean</button> ` : ''}<button class="btn sm" data-act="fence" data-id="${i.uid}">Sell</button></span></div>`).join('') || '<p class="muted small">Nothing in your rack to sell.</p>';
    return o + '<p class="muted small">Parts here can be fake, dead or hot. Hot parts get seized in raids unless you clean them. Pure game fiction.</p>';
  };
  const aiView = () => {
    const s = X.X(), v = G.view(); let o = '';
    const rows = X.MODELS.map(m => { const t = X.tokensPerSec(v, m); return { label: m.name, value: t.tps, color: t.mode === 'GPU' ? 'var(--success)' : t.tps ? 'var(--accent)' : 'var(--danger)', mode: t.mode }; });
    o += card(`<h3>Local AI benchmark</h3><p class="muted small">Tokens per second running open models on your current bench build. VRAM decides if a model fits, memory bandwidth decides the speed.</p>${v.cpu ? barChart(rows, { suffix: ' t/s', title: 'Tokens per second by model' }) : '<p class="muted">Build a PC first.</p>'}${v.cpu ? `<table class="fps">${rows.map(r => `<tr><td>${r.label}</td><td>${r.value ? r.value + ' t/s' : 'no fit'}</td><td class="muted">${r.mode}</td></tr>`).join('')}</table>` : ''}`);
    o += card(`<div class="row"><div><h3>Smith, your build advisor</h3><p class="muted small">Runs on your device. No account needed.</p></div></div><div class="btns"><button class="btn sm" data-act="smith" data-v="review">Review my build</button><button class="btn sm" data-act="smith" data-v="upgrade">What to upgrade?</button><button class="btn sm" data-act="smith" data-v="ai">AI readiness</button></div>${advice ? `<div class="smith">${advice.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}`);
    o += `<h3 class="sec">AI compute leasing <small class="muted">demand ×${X.aiDemand().toFixed(2)}</small></h3>`;
    o += s.ai.nodes.map((n, i) => card(`<div class="row"><div><h3>${esc(n.name)}</h3><p class="muted small">${n.tps} tokens/s · ${n.draw} W</p></div><div class="right"><b class="good">+${f(X.nodeIncome(n))}/min</b><button class="btn sm danger" data-act="nodestop" data-id="${i}">Scrap</button></div></div>`)).join('');
    o += card(`<p class="muted small">Turn your finished bench PC into a rented inference node. It leaves the bench and pays every minute, even while you are away. Slots ${s.ai.nodes.length}/${X.nodeCap()}.</p><button class="btn primary wide" data-act="nodestart">Lease this PC</button>`);
    return o;
  };
  const conView = () => {
    const c = X.X().con, list = X.contracts(); let o = card(`<div class="row"><div><h3>Certification contracts</h3><p class="muted small">Make your current bench PC meet the brief. It stays yours. New briefs every 3 game days.</p></div><div class="right"><b>×${c.streak}</b><small class="muted">streak</small></div></div>`);
    o += list.map((k, i) => card(`<div class="row"><div><b>${esc(k.title)}</b></div><button class="btn buy" data-act="conclaim" data-id="${i}" ${k.claimed ? 'disabled' : ''}>${k.claimed ? 'Done' : f(k.pay)}</button></div>`)).join('');
    return o + `<p class="muted small">Streak bonus adds 5% per contract, up to 50%. Completed: ${c.done}.</p>`;
  };
  const biosSheet = () => openSheet('BIOS and drivers', () => {
    const b = X.X().build.bios, v = G.view(); const seg = Object.entries(X.CURVES).map(([k, c]) => `<button data-act="bios" data-k="curve" data-v="${k}" class="${b.curve === k ? 'on' : ''}">${c.name}</button>`).join('');
    return `<p class="muted small">Changes need a restart.</p><h3 class="sec">Fan curve</h3><div class="seg">${seg}</div><p class="muted small">Silent runs ${X.CURVES.silent.temp}° hotter and ${-X.CURVES.silent.db} dB quieter. Turbo runs ${-X.CURVES.turbo.temp}° cooler and ${X.CURVES.turbo.db} dB louder.</p>` +
      `<label class="check-row"><input type="checkbox" data-bios="xmp" ${b.xmp ? 'checked' : ''}> XMP / EXPO memory profile (+4% memory speed)</label><label class="check-row"><input type="checkbox" data-bios="rebar" ${b.rebar ? 'checked' : ''}> Resizable BAR (+3% graphics)</label>` +
      `<h3 class="sec">Drivers</h3><div class="row"><span>Graphics driver v${b.drv}${b.bad ? ' <b class="bad">(faulty)</b>' : ''}</span><button class="btn sm primary" data-act="driver">${b.bad ? 'Roll back' : b.drv >= 3 ? 'Up to date' : 'Update'}</button></div><p class="muted small">Newer drivers add 2% each, but now and then one is bad.</p>` +
      `<h3 class="sec">Noise</h3><p><b>${X.noise(v) || '-'} dB</b> <span class="muted small">estimated while gaming</span></p><button class="btn primary wide" data-act="close">Done</button>`;
  });
  const ok = (r) => r;
  const acts = {
    cardapply: e => X.applyCard(e.id), loan: e => ask('Take the loan?', 'You repay it in monthly installments with interest. Paying on time raises your credit score.', () => X.takeLoan(e.id), 'Borrow'),
    repay: e => { const l = X.X().bank.loans[+e.id]; if (l) amountSheet('Repay ' + l.name, `You owe ${f(l.owed)}.`, Math.min(l.owed, G.get().money), 'Repay', v => X.repayLoan(+e.id, v)); },
    cardpay: e => { const c = X.X().bank.cards.find(k => k.id === e.id); if (c) amountSheet('Pay card', `Balance ${f(c.used)}.`, Math.min(c.used, G.get().money), 'Pay', v => X.payCard(e.id, v)); },
    bankdep: () => amountSheet('Deposit', `Cash ${f(G.get().money)}.`, G.get().money, 'Deposit', v => X.deposit(v)),
    bankwd: () => amountSheet('Withdraw', `Savings ${f(X.X().bank.savings)}.`, X.X().bank.savings, 'Withdraw', v => X.withdraw(v)),
    amtmax: () => { const i = document.getElementById('amtin'); if (i && amt) i.value = Math.floor(amt.max * 100) / 100; },
    amtpart: e => { const i = document.getElementById('amtin'); if (i && amt) i.value = Math.floor(amt.max * +e.v * 100) / 100; },
    amtok: () => { const i = document.getElementById('amtin'); const v = i ? parseFloat(i.value) : 0; if (amt && amt.cb(v)) { amt = null; closeSheet(); } },
    paymode: e => { X.setMode(e.v); },
    bmbuy: e => X.buyBM(e.id), fence: e => X.fence(e.id), launder: e => X.launder(e.id), bmjob: () => X.nightJob(),
    nodestart: () => X.startNode(), nodestop: e => ask('Scrap this node?', 'The PC is gone for good.', () => { X.stopNode(+e.id); closeSheet(); }, 'Scrap'),
    smith: e => { advice = X.advise(e.v); h.render(); }, conclaim: e => X.checkContract(+e.id),
    bios: e => { X.setBios(e.k, e.v); }, driver: () => X.updateDriver(),
  };
  return { views: { bank: bankView, black: blackView, ai: aiView, contracts: conView }, acts, biosSheet, tabs: [['bank', 'Bank'], ['contracts', 'Contracts'], ['ai', 'AI Lab'], ['black', 'Black market']] };
}
