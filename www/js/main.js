import * as G from './state.js';
import { render, toast, applySettings, onBackPressed, refreshHud, startTutorial } from './ui.js';
import * as audio from './audio.js';
import { runIntro } from './intro.js';

G.load();
applySettings();
audio.unlock(); // starts sound at once where the WebView allows it; the first touch retries otherwise
G.on(render);
G.ensureJobs();
const S = () => G.get().settings;

// ---- audio unlock on the first touch (browsers block sound before a gesture) ----
const unlockOnce = () => { audio.unlock(); ['pointerdown', 'keydown'].forEach(t => document.removeEventListener(t, unlockOnce, true)); };
['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, unlockOnce, true));

// ---- back button ----
// Native app: Capacitor's App plugin. Browser: a history sentinel so the browser back arrow also steps back inside the game.
const cap = window.Capacitor;
const appPlugin = cap && cap.Plugins && cap.Plugins.App;
if (appPlugin && appPlugin.addListener) {
  appPlugin.addListener('backButton', () => onBackPressed(() => appPlugin.exitApp()));
} else {
  history.replaceState({ rs: 0 }, '');
  history.pushState({ rs: 1 }, '');
  window.addEventListener('popstate', () => {
    // Re-arm the sentinel, then let the game decide what back means.
    history.pushState({ rs: 1 }, '');
    onBackPressed(() => { history.go(-2); });
  });
}

// ---- pause sound when the app is hidden ----
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.suspend();
  else { audio.resume(); const o = G.offlineEarnings(); if (o) toast(`Your techs earned ${G.fmt(o.gain)} while you were away`, 'good'); G.ensureJobs(); render(); }
});

import * as X from './extras.js';
import * as IB from './inbox.js';
G.hooks.charge = X.charge; G.hooks.prefer = X.preferCard; G.hooks.cashback = X.cashback; G.hooks.extraIncome = X.aiIncome; X.X(); X.tickDays();
IB.tick();
setInterval(() => { X.tickDays(); if (IB.tick()) { /* new mail */ } }, 5000);
// ---- start ----
const begin = async () => {
  if (S().intro) await runIntro({ ready: Promise.resolve(), reduce: S().reduceMotion });
  render();
  const off = G.offlineEarnings();
  if (off) setTimeout(() => toast(`Your techs earned ${G.fmt(off.gain)} while you were away`, 'good'), 500);
  if (!G.get().tutDone && !navigator.webdriver) setTimeout(startTutorial, 700);
  const un = G.unreadNews(); if (un) setTimeout(() => toast(`${un} new market news`, 'info'), 900);
};
render();
begin();
setInterval(() => { G.tick(1); G.get().lastSeen = Date.now(); refreshHud(); }, 1000);
setInterval(() => { G.ensureJobs(); G.save(false); }, 30000);
window.__rigsmith = G; // handy for debugging and tests
