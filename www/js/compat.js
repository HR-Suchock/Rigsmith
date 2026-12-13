// Compatibility engine. A "view" is {case,mobo,cpu,cooler,gpu,psu,ram:[],drives:[]} of part objects.
export const emptyView = () => ({ case: null, mobo: null, cpu: null, cooler: null, gpu: null, psu: null, ram: [], drives: [], fans: [], net: null, rgb: null, os: null });
const count = (arr, f) => arr.filter(f).length;

/** Why `part` cannot be installed into `slot` given the rest of the view (null = fits). */
export function fitReason(v, slot, part) {
  const c = slot === 'case' ? part : v.case;
  const mb = slot === 'mobo' ? part : v.mobo;
  const cpu = slot === 'cpu' ? part : v.cpu;
  const cooler = slot === 'cooler' ? part : v.cooler;
  switch (slot) {
    case 'case':
      if (v.mobo && !part.forms.includes(v.mobo.form)) return `Won't hold a ${v.mobo.form} board`;
      if (v.gpu && v.gpu.len > part.maxGpu) return `GPU too long (${v.gpu.len} > ${part.maxGpu} mm)`;
      if (v.cooler) {
        if (v.cooler.type === 'air' && v.cooler.size > part.maxCooler) return `Cooler too tall (${v.cooler.size} > ${part.maxCooler} mm)`;
        if (v.cooler.type === 'aio' && !part.rads.includes(v.cooler.size)) return `No ${v.cooler.size} mm radiator mount`;
      }
      if (v.psu && v.psu.form === 'ATX' && part.psuForm === 'SFX') return 'Only fits SFX power supplies';
      if (v.fans && v.fans.length > part.fans) return `Only ${part.fans} fan mounts`;
      return null;
    case 'mobo':
      if (c && !c.forms.includes(part.form)) return `Case can't hold ${part.form}`;
      if (cpu && cpu.socket !== part.socket) return `Socket ${part.socket}, CPU is ${cpu.socket}`;
      if (v.ram.length && v.ram[0].type !== part.ram) return `Uses ${part.ram}, RAM is ${v.ram[0].type}`;
      if (v.ram.reduce((n, r) => n + r.sticks, 0) > part.slots) return `Only ${part.slots} RAM slots`;
      if (count(v.drives, d => d.kind === 'NVME') > part.m2) return `Only ${part.m2} M.2 slot(s)`;
      if (count(v.drives, d => d.kind !== 'NVME') > part.sata) return `Only ${part.sata} SATA ports`;
      return null;
    case 'cpu':
      if (mb && mb.socket !== part.socket) return `Needs ${part.socket}, board is ${mb.socket}`;
      if (cooler && !cooler.sockets.includes(part.socket)) return `Cooler has no ${part.socket} bracket`;
      return null;
    case 'cooler':
      if (cpu && !part.sockets.includes(cpu.socket)) return `No ${cpu.socket} bracket`;
      if (c && part.type === 'air' && part.size > c.maxCooler) return `Too tall (${part.size} > ${c.maxCooler} mm)`;
      if (c && part.type === 'aio' && !c.rads.includes(part.size)) return `Case has no ${part.size} mm radiator mount`;
      return null;
    case 'ram': {
      if (!mb) return 'Install a motherboard first';
      if (part.type !== mb.ram) return `Board needs ${mb.ram}`;
      if (v.ram.reduce((n, r) => n + r.sticks, 0) + part.sticks > mb.slots) return 'No free RAM slots';
      return null;
    }
    case 'gpu':
      if (!mb) return 'Install a motherboard first';
      if (c && part.len > c.maxGpu) return `Too long (${part.len} > ${c.maxGpu} mm)`;
      return null;
    case 'psu':
      if (c && part.form === 'ATX' && c.psuForm === 'SFX') return 'Case only fits SFX';
      return null;
    case 'drive':
      if (!mb) return 'Install a motherboard first';
      if (part.kind === 'NVME' && count(v.drives, d => d.kind === 'NVME') >= mb.m2) return 'No free M.2 slot';
      if (part.kind !== 'NVME' && count(v.drives, d => d.kind !== 'NVME') >= mb.sata) return 'No free SATA port';
      return null;
    case 'fan':
      if (!c) return 'Install a case first';
      if ((v.fans || []).length >= c.fans) return `Case has only ${c.fans} fan mounts`;
      return null;
    case 'net':
      if (!mb) return 'Install a motherboard first';
      return null;
    case 'os':
      if (!v.drives || !v.drives.length) return 'Install a drive first';
      return null;
    case 'rgb':
      if (!c) return 'Install a case first';
      return null;
  }
  return null;
}

/** Every slot that is currently invalid (used after a swap to eject parts that no longer fit). */
export function invalidSlots(v) {
  const bad = [];
  const test = (slot, part, rest) => { if (part && fitReason(rest, slot, part)) bad.push([slot, part]); };
  for (const slot of ['cpu', 'cooler', 'gpu', 'psu', 'net', 'rgb', 'os']) { if (v[slot]) test(slot, v[slot], { ...v, [slot]: null }); }
  (v.fans || []).forEach((f, i) => test('fan', f, { ...v, fans: v.fans.filter((_, j) => j !== i) }));
  v.ram.forEach((r, i) => test('ram', r, { ...v, ram: v.ram.filter((_, j) => j !== i) }));
  v.drives.forEach((d, i) => test('drive', d, { ...v, drives: v.drives.filter((_, j) => j !== i) }));
  return bad;
}

export const igpuOk = v => !!(v.cpu && v.cpu.igpu);
export function powerDraw(v, oc = { cpu: 0, gpu: 0 }) {
  const cp = v.cpu ? v.cpu.tdp * Math.pow(1 + oc.cpu, 2.6) : 0;
  const gp = v.gpu ? v.gpu.power * Math.pow(1 + oc.gpu, 2.4) : 0;
  return Math.round(cp + gp + 55 + v.ram.length * 4 + v.drives.length * 6 + (v.fans || []).length * 3 + (v.rgb ? 8 : 0));
}
export const totalRam = v => v.ram.reduce((n, r) => n + r.gb, 0);
export const totalStorage = v => v.drives.reduce((n, d) => n + d.gb, 0);
export const hasSSD = v => v.drives.some(d => d.kind !== 'HDD');

/** Effective airflow factor (lower is cooler). Fans help, tidy cables help a little. */
export function airflow(v, tidy = 0) {
  const base = v.case ? v.case.airflow : 1.1;
  const fans = (v.fans || []).reduce((n, f) => n + f.bonus, 0);
  return Math.max(0.6, base - fans - tidy * 0.04);
}
export const styleScore = v => (v.rgb ? v.rgb.level : 0) + (v.fans || []).filter(f => f.rgb).length * 0.5 + (v.case && v.case.glass ? 1 : 0);
export const hasWifi = v => !!(v.net || (v.mobo && v.mobo.wifi));
export const allParts = v => [v.case, v.mobo, v.cpu, v.cooler, v.gpu, v.psu, v.net, v.rgb, v.os, ...(v.ram || []), ...(v.drives || []), ...(v.fans || [])].filter(Boolean);
