import assert from 'node:assert/strict';
import { PARTS, BY_ID, TIERS } from '../www/js/parts.js';
import { fitReason, invalidSlots } from '../www/js/compat.js';
import { benchmark, boot } from '../www/js/sim.js';
const g = id => (id ? BY_ID[id] : null);
const view = t => ({ case: g(t.case), mobo: g(t.mobo), cpu: g(t.cpu), cooler: g(t.cooler), gpu: g(t.gpu), psu: g(t.psu), ram: t.ram.map(g), drives: t.drives.map(g), fans: (t.fans || []).map(g), net: g(t.net), rgb: g(t.rgb), os: g(t.os) });
for (let i = 1; i < TIERS.length; i++) { const v = view(TIERS[i]); assert.equal(invalidSlots(v).length, 0, 'tier ' + i + ' valid'); assert.equal(benchmark(v, { pasteQ: 0.9 }).outcome, 'stable', 'tier ' + i + ' stable'); }
for (const p of PARTS) assert.ok(p.price >= 0 && p.id.startsWith(p.cat + ':'), p.id);
const v = view(TIERS[2]);
assert.ok(fitReason(v, 'cpu', BY_ID['cpu:r5-7600']), 'AM5 CPU on AM4 board must be rejected');
assert.ok(fitReason(v, 'ram', BY_ID['ram:d5-32-6000']), 'DDR5 on DDR4 board must be rejected');
assert.ok(fitReason({ ...v, case: BY_ID['case:itx'] }, 'gpu', BY_ID['gpu:rtx4090']), '4090 does not fit ITX');
assert.ok(fitReason({ ...v, mobo: null }, 'gpu', BY_ID['gpu:rtx4060']), 'needs motherboard first');
const weak = { ...v, psu: BY_ID['psu:450b'], gpu: BY_ID['gpu:rtx4090'], case: BY_ID['case:tower'] };
assert.equal(benchmark(weak, {}).outcome === 'psu' || !benchmark(weak, {}).ok, true, 'weak PSU fails');
assert.equal(boot({ ...v, cooler: null }).failure.code, 'NOCOOL');
assert.equal(boot({ ...v, gpu: null }).failure.code, 'NOGPU');
assert.equal(benchmark(v, { oc: { cpu: 0.15, gpu: 0 }, lotCpu: 0, pasteQ: 1 }).outcome, 'burnout');
assert.equal(benchmark(v, { oc: { cpu: 0.05, gpu: 0 }, lotCpu: 0, pasteQ: 1 }).outcome, 'crash');
// v1.1: OS, dead parts, fans, wifi, style
assert.equal(boot({ ...v, os: null }).failure.code, 'NOOS');
assert.equal(boot({ ...v, drives: v.drives.map(d => ({ ...d, bad: true })) }).failure.code, 'DEAD');
assert.ok(fitReason({ ...v, case: BY_ID['case:itx'] }, 'fan', PARTS.find(p => p.cat === 'fan')) !== undefined);
assert.ok(fitReason({ ...v, fans: Array(20).fill(PARTS.find(p => p.cat === 'fan')) }, 'fan', PARTS.find(p => p.cat === 'fan')), 'no free fan mounts');
assert.ok(fitReason({ ...v, mobo: null }, 'net', PARTS.find(p => p.cat === 'net')), 'wifi card needs a board');
const linux = PARTS.find(p => p.cat === 'os' && !p.win), win = PARTS.find(p => p.cat === 'os' && p.win);
const fpsOf = o => { const r = benchmark({ ...v, os: o }, { pasteQ: 0.9 }); const k = Object.keys(r.fps)[0]; return r.fps[k][1080]; };
assert.ok(fpsOf(linux) < fpsOf(win), 'Linux runs Windows-only games slower');
console.log('unit tests passed:', PARTS.length, 'parts,', TIERS.length - 1, 'tiers');
// market: deterministic, bounded, launches hide until released
import * as MK from '../www/js/market.js';
import { PARTS as _P, released as _rel, setClock as _sc } from '../www/js/parts.js';
MK.setSeed(7); const gpu = _P.find(p => p.cat === 'gpu' && !p.future);
for (let d = 0; d < 400; d += 7) { const m = MK.mult(gpu.id, d); assert.ok(m > 0.6 && m < 1.9, 'mult in range ' + m); assert.equal(m, MK.mult(gpu.id, d), 'deterministic'); }
assert.ok(MK.newsFeed(120, 30).length > 5, 'news exists');
const fut = _P.filter(p => p.future); assert.ok(fut.length >= 25, 'future products');
_sc(() => 0); assert.ok(fut.every(p => !_rel(p)), 'future parts hidden at day 0'); _sc(() => 999); assert.ok(fut.every(p => _rel(p)), 'all launched by day 999');
console.log('market ok', fut.length, 'future parts,', _P.length, 'total');
