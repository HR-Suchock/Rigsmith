import * as G from './state.js';
import { render, toast } from './ui.js';
import { setSound } from './audio.js';
import { refreshFeed } from './prices.js';

G.load();
setSound(G.get().settings.sound);
G.on(render);
G.ensureJobs();
const off = G.offlineEarnings();
render();
if (off) setTimeout(() => toast(`Your techs earned ${G.fmt(off.gain)} while you were away`, 'good'), 500);
refreshFeed().then(r => { if (r.ok && r.n) toast(`Market prices updated (${r.n})`, 'info'); });
setInterval(() => { G.tick(1); G.get().lastSeen = Date.now(); if (G.incomePerMin() > 0) render(); }, 1000);
setInterval(() => { G.ensureJobs(); G.save(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { const o = G.offlineEarnings(); if (o) toast(`Your techs earned ${G.fmt(o.gain)} while you were away`, 'good'); G.ensureJobs(); render(); } });
window.__rigsmith = G; // handy for debugging and tests
