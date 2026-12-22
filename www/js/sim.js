import { powerDraw, totalRam, igpuOk, hasSSD, totalStorage, airflow, styleScore, allParts } from './compat.js';

export const GAMES = [
  { id: 'gta5', name: 'GTA V', gk: 4.0, ck: 3.4, vram: { 1080: 2, 1440: 3, 2160: 4 } },
  { id: 'gta6', name: 'GTA VI (estimate)', gk: 1.25, ck: 1.5, vram: { 1080: 8, 1440: 10, 2160: 14 } },
  { id: 'cp77', name: 'Cyberpunk 2077', gk: 1.7, ck: 2.0, vram: { 1080: 8, 1440: 10, 2160: 12 } },
  { id: 'rdr2', name: 'Red Dead Redemption 2', gk: 2.1, ck: 2.4, vram: { 1080: 6, 1440: 8, 2160: 10 } },
  { id: 'elden', name: 'Elden Ring', gk: 2.8, ck: 3.0, vram: { 1080: 4, 1440: 6, 2160: 8 } },
  { id: 'bg3', name: "Baldur's Gate 3", gk: 2.4, ck: 2.2, vram: { 1080: 4, 1440: 6, 2160: 8 } },
  { id: 'fort', name: 'Fortnite', gk: 3.4, ck: 3.6, vram: { 1080: 4, 1440: 6, 2160: 8 } },
  { id: 'cs2', name: 'Counter-Strike 2', gk: 5.0, ck: 4.2, vram: { 1080: 2, 1440: 3, 2160: 4 } },
  { id: 'val', name: 'Valorant', gk: 8.0, ck: 6.0, vram: { 1080: 1, 1440: 2, 2160: 3 } },
  { id: 'mc', name: 'Minecraft with shaders', gk: 2.9, ck: 3.2, vram: { 1080: 3, 1440: 4, 2160: 6 } },
];
export const RES = { 1080: 1, 1440: 0.68, 2160: 0.38 };

/** Temperatures in C under full load. extra: {pasteQ, dust, oc}. */
export function thermals(v, extra = {}) {
  const oc = extra.oc || { cpu: 0, gpu: 0 };
  const air = airflow(v, extra.tidy || 0);
  const dust = 1 + (extra.dust || 0) * 0.45;
  const paste = 1 + (1 - (extra.pasteQ ?? 0.85)) * 0.9;
  const fan = extra.fanDead ? 3.2 : 1;
  const cpu = v.cpu && v.cooler ? 30 + 70 * ((v.cpu.tdp * Math.pow(1 + oc.cpu, 2.6)) / v.cooler.rating) * air * dust * paste * fan : v.cpu ? 130 : 0;
  const gpu = v.gpu ? 34 + v.gpu.power * Math.pow(1 + oc.gpu, 2.4) * 0.085 * air * dust : 0;
  const cT = extra.curveT || 0;
  return { cpu: Math.round(cpu + (v.cpu ? cT : 0)), gpu: Math.round(gpu + (v.gpu ? cT : 0)) };
}

/** Power-on self test: returns steps and the first failure. */
export function boot(v, extra = {}) {
  const steps = [];
  const step = (label, ok, fail, soft) => { steps.push({ label, ok, fail, soft }); return ok || !!soft; };
  const draw = powerDraw(v, extra.oc);
  if (!step('Power supply', !!v.psu, { code: 'NOPSU', title: 'Nothing happens', hint: 'No power supply installed.' })) return res();
  if (!step('Motherboard', !!v.mobo, { code: 'NOMB', title: 'Nothing happens', hint: 'No motherboard installed.' })) return res();
  if (!step('Processor', !!v.cpu, { code: 'NOCPU', title: 'No POST', hint: 'The board has no CPU.' })) return res();
  if (!step('Cooling', !!v.cooler, { code: 'NOCOOL', title: 'Thermal shutdown', hint: 'CPU hit 100 °C in two seconds. Install a cooler.' })) return res();
  if (!step('Memory', v.ram.length > 0, { code: 'NORAM', title: 'Three long beeps', hint: 'No memory installed.' })) return res();
  if (!step('Display', !!v.gpu || igpuOk(v), { code: 'NOGPU', title: 'No signal', hint: 'This CPU has no built-in graphics. Add a graphics card.' })) return res();
  if (!step('Boot drive', v.drives.length > 0, { code: 'NODRIVE', title: 'No boot device', hint: 'Install a drive.' })) return res();
  if (!step('Operating system', !!v.os, { code: 'NOOS', title: 'Operating system not found', hint: 'Power on and choose an operating system to install.' }, true)) return res();
  const dead = allParts(v).find(p => p.bad);
  if (!step('Component check', !dead, { code: 'DEAD', title: 'Component failure', hint: dead ? `${dead.name} is dead. It was a bad used part. Replace it (it still sells for scrap).` : '' })) return res();
  if (!step('Power budget', !v.psu || v.psu.watts >= draw * 0.6, { code: 'PSUWEAK', title: 'Powers off at once', hint: `Needs about ${draw} W under load, PSU is ${v.psu.watts} W.` })) return res();
  function res() { const hard = steps.filter(s => !s.ok && !s.soft); return { ok: hard.length === 0, steps, failure: (hard[0] || {}).fail || null, draw, needOS: !v.os }; }
  return res();
}

export function benchmark(v, extra = {}) {
  const oc = extra.oc || { cpu: 0, gpu: 0 };
  const b = boot(v, extra);
  if (!b.ok) return { ok: false, boot: b };
  if (b.needOS) return { ok: false, boot: { ...b, ok: false, failure: { code: 'NOOS', title: 'No operating system', hint: 'Power the PC on and install one at boot first.' } } };
  const t = thermals(v, extra);
  const draw = b.draw;
  const throttle = temp => (temp > 92 ? Math.max(0.55, 1 - (temp - 92) * 0.02) : 1);
  const cpuF = throttle(t.cpu), gpuF = throttle(t.gpu);
  const cpuPerf = v.cpu.perf * (1 + oc.cpu * 0.8) * cpuF;
  const mt = v.cpu.mt * (1 + oc.cpu * 0.9) * cpuF;
  const gpuPerf = v.gpu ? v.gpu.perf * (1 + oc.gpu * 0.7) * gpuF : 2.5;
  const ramGB = totalRam(v);
  const ramF = (extra.ramMul || 1) * (ramGB < 8 ? 0.7 : ramGB < 16 ? 0.86 : ramGB < 32 ? 1 : 1.02) * (v.ram.reduce((n, r) => n + r.sticks, 0) >= 2 ? 1 : 0.88) * (1 + (Math.max(...v.ram.map(r => r.mhz)) - 3200) / 40000);
  const vram = v.gpu ? v.gpu.vram : 1;
  const fastest = Math.max(...v.drives.map(d => d.speed));
  const loadSec = Math.round(Math.max(6, 70 - Math.min(fastest, 6000) / 100)) ;
  const psuOverload = v.psu.watts < draw;
  const osF = v.os && !v.os.win ? 0.93 : 1;
  const fps = {};
  for (const g of GAMES) {
    fps[g.id] = {};
    for (const r of [1080, 1440, 2160]) {
      const gp = gpuPerf * g.gk * RES[r] * (vram < g.vram[r] ? 0.45 : 1);
      const cp = cpuPerf * g.ck * (r === 2160 ? 1.05 : 1);
      fps[g.id][r] = Math.max(1, Math.round(Math.min(gp, cp) * ramF * osF * (extra.fpsMul || 1) * (v.gpu ? 1 : 0.5)));
    }
  }
  const score = Math.round((gpuPerf * 0.6 + cpuPerf * 0.25 + mt * 0.15) * ramF * 100);
  // Overclock stability
  const limitCpu = 0.04 + 0.08 * (extra.lotCpu ?? 0.5);
  const limitGpu = 0.05 + 0.08 * (extra.lotGpu ?? 0.5);
  const over = Math.max(oc.cpu - limitCpu, oc.gpu - limitGpu);
  let outcome = 'stable';
  if (psuOverload) outcome = 'psu';
  else if (t.cpu >= 100 || t.gpu >= 100) outcome = 'overheat';
  else if (over > 0.05) outcome = 'burnout';
  else if (over > 0) outcome = 'crash';
  return { ok: true, style: styleScore(v), outcome, temps: t, draw, score, fps, ramF, cpuPerf, gpuPerf, mt, loadSec, throttled: cpuF < 1 || gpuF < 1, boot: b, limitCpu, limitGpu, culprit: oc.cpu - limitCpu > oc.gpu - limitGpu ? 'cpu' : 'gpu' };
}

export const rating = score => (score > 9000 ? 'Legendary' : score > 6000 ? 'Elite' : score > 3500 ? 'Great' : score > 1800 ? 'Solid' : score > 800 ? 'Modest' : 'Potato');
export const summarize = v => ({ ramGB: totalRam(v), storage: totalStorage(v), ssd: hasSSD(v) });

/** Debug LEDs like a real board: they light in order and stop (red) at the part that failed. */
export function ledState(r, v) {
  const L = { cpu: 'off', ram: 'off', vga: 'off', boot: 'off' }; if (!r) return L; if (r.ok) return { cpu: 'ok', ram: 'ok', vga: 'ok', boot: 'ok' };
  const f = r.failure && r.failure.code; if (['NOPSU', 'NOMB', 'PSUWEAK'].includes(f)) return L;
  let bad = { NOCPU: 'cpu', NOCOOL: 'cpu', NORAM: 'ram', NOGPU: 'vga', NODRIVE: 'boot', POSTERR: 'boot' }[f];
  if (f === 'DEAD') { const d = allParts(v).find(p => p.bad); bad = { cpu: 'cpu', cooler: 'cpu', ram: 'ram', gpu: 'vga' }[d && d.cat] || 'boot'; }
  for (const k of ['cpu', 'ram', 'vga', 'boot']) { if (k === bad) { L[k] = 'bad'; break; } L[k] = 'ok'; }
  return L;
}
