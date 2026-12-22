// Haptic feedback. The native Haptics plugin works on every Android phone (it also declares the vibrate
// permission). navigator.vibrate is only a fallback: a Capacitor app does not have that permission by default.
let on = true;
const plug = () => { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics; } catch { return null; } };
export const setHaptics = v => { on = !!v; };
// i = impact, n = notification, v = vibrate for ms, p = pattern fallback
const MAP = {
  tap: ['i', 'LIGHT', 6], click: ['i', 'LIGHT', 8], tick: ['i', 'LIGHT', 4], screw: ['i', 'LIGHT', 6], brush: ['i', 'LIGHT', 4], hiss: ['i', 'LIGHT', 5],
  clack: ['i', 'MEDIUM', 14], buy: ['i', 'MEDIUM', 12], snap: ['i', 'MEDIUM', 14], lever: ['i', 'MEDIUM', 16], seat: ['i', 'HEAVY', 22], airburst: ['i', 'MEDIUM', 14], beep: ['i', 'LIGHT', 8], post: ['i', 'LIGHT', 6],
  cash: ['n', 'SUCCESS', [15, 30, 15]], success: ['n', 'SUCCESS', [15, 30, 15]], level: ['n', 'SUCCESS', [20, 40, 20, 40, 30]], ding: ['n', 'SUCCESS', [12, 24, 12]],
  err: ['n', 'ERROR', [30, 40, 30]], crash: ['v', 90], pop: ['v', 140], power: ['v', 40], pcstart: ['v', 45], powerup: ['v', 60], spark: ['v', 30],
};
export function buzz(name) {
  if (!on) return; const m = MAP[name]; if (!m) return; const P = plug();
  try {
    if (P) {
      if (m[0] === 'i') P.impact({ style: m[1] });
      else if (m[0] === 'n') P.notification({ type: m[1] });
      else P.vibrate({ duration: m[1] });
      return;
    }
    if (navigator.vibrate) navigator.vibrate(m[0] === 'v' ? m[1] : m[2]);
  } catch { /* no haptics on this device */ }
}
/** Held feedback while a finger drags (cleaning, paint): a tiny tick, rate-limited. */
let lastTick = 0;
export function tickHold(ms = 45) { const n = Date.now(); if (n - lastTick < ms) return; lastTick = n; buzz('tick'); }
