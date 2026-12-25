import * as G from './state.js';
import { CATS, BY_ID, byCat, released, SLOTS, MULTI } from './parts.js';
import { fitReason, totalRam, styleScore } from './compat.js';
import { boot, benchmark, thermals, GAMES, rating, ledState } from './sim.js';
import { renderRig } from './rig.js';
import * as audio from './audio.js';
import { setHaptics, buzz } from './haptics.js';
import { playCard, playDust, playPaste, playScrews, playCables, playRam, playCmos, playFlash, playSocket, cancelMini, miniOpen } from './minigames.js';
import { introActive, skipIntro } from './intro.js';
import { APP_VERSION } from './config.js';
import { markSvg } from './logo.js';
import { bootScreen, cancelBoot } from './boot.js';
import { lineChart, barChart } from './charts.js';
import { init as initScreens } from './screens.js';
import * as IB from './inbox.js';
import * as TUT from './tutorial.js';
TUT.setNav(t => { if (!t) return; ui.tab = t; ui.more = null; sheet = null; render(); });
export const startTutorial = TUT.start;

const app = document.getElementById('app');
const curText = t => String(t == null ? '' : t).replace(/([$৳])\s?(\d[\d,]*(?:\.\d+)?)/g, (_, c, n) => { const v = parseFloat(n.replace(/,/g, '')); const usd = c === '৳' ? v / G.get().feed.fx : v; return G.fmt0(usd); });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ui = { tab: 'home', bench: 'build', more: null, shop: 'new', cat: 'gpu', q: '', sort: 'price', fit: false };
const navStack = [];
let sheet = null, pendingYes = null, lastBench = null;
const snap = () => ({ tab: ui.tab, bench: ui.bench, more: ui.more, shop: ui.shop });

const IC = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  power: '<path d="M12 3v8"/><path d="M7.5 6.5a7.5 7.5 0 1 0 9 0"/>', gear: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/><path d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.4-2.3 1a7.7 7.7 0 0 0-1.7-1L15 3.5h-4l-.4 2.6a7.7 7.7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7.7 7.7 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.7 7.7 0 0 0 1.7-1l2.3 1 2-3.4z"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21h4"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', news: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>', bank: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>', mask: '<path d="M4 6c5-2 11-2 16 0 0 7-3 12-8 14-5-2-8-7-8-14z"/><path d="M8 11h2M14 11h2"/>', brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 3 5 3 3 0 0 0 5 1V4a3 3 0 0 0-3 0zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-3 5 3 3 0 0 1-5 1"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>', cup: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M9 20h6"/>', chart: '<path d="M4 19V5M4 19h16M8 15l3-4 3 2 4-6"/>', star: '<path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.5 7.1 19.2 8 13.7 4 9.8l5.5-.8z"/>', back: '<path d="M15 5l-7 7 7 7"/>', tool: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9z"/>', contract: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  home: '<path d="M4 11l8-7 8 7v9H5z"/>', orders: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
  bench: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9z"/>', shop: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="10" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  more: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
  case: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="8" r="2"/><path d="M9 16h6"/>', mobo: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8" y="8" width="5" height="5"/><path d="M16 8v8"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>', cooler: '<circle cx="12" cy="12" r="8"/><path d="M12 12l4-4M12 12l-4-4M12 12v6"/>',
  ram: '<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M6 16v2M10 16v2M14 16v2M18 16v2M7 11h2M12 11h2"/>', gpu: '<rect x="2" y="7" width="20" height="9" rx="2"/><circle cx="8" cy="11.5" r="2.5"/><circle cx="15" cy="11.5" r="2.5"/><path d="M5 19h6"/>',
  psu: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M13 8l-3 4h4l-3 4"/>', drive: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="12" cy="12" r="3"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 2-6 5-6 1 4-1 6-5 6zM14 12c4 0 6 2 6 5-4 1-6-1-6-5zM12 14c0 4-2 6-5 6-1-4 1-6 5-6zM10 12c-4 0-6-2-6-5 4-1 6 1 6 5z"/>',
  net: '<path d="M4 9a12 12 0 0 1 16 0M7 12.5a7.5 7.5 0 0 1 10 0M10 16a3 3 0 0 1 4 0"/><circle cx="12" cy="19" r="1"/>', rgb: '<path d="M12 3l2.5 6 6.5.5-5 4.3 1.6 6.4L12 16.7 6.4 20.2 8 13.8 3 9.5l6.5-.5z"/>',
  paste: '<path d="M8 3h8v4l-1 2v10a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V9L8 7z"/>', os: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', check: '<path d="M5 12l5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
};
const ico = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const ART = {"gpu": "<rect x=\"3\" y=\"14\" width=\"50\" height=\"24\" rx=\"3\" fill=\"#1b2027\" stroke=\"#3a4350\"/><rect x=\"5\" y=\"16\" width=\"46\" height=\"20\" rx=\"2\" fill=\"#2a313b\"/><circle cx=\"18\" cy=\"26\" r=\"8.5\" fill=\"#12161c\" stroke=\"#5b6672\"/><circle cx=\"38\" cy=\"26\" r=\"8.5\" fill=\"#12161c\" stroke=\"#5b6672\"/><g stroke=\"#8a96a3\" stroke-width=\"1.2\"><path d=\"M18 18.5v15M10.5 26h15M12.7 20.7l10.6 10.6M23.3 20.7L12.7 31.3\"/><path d=\"M38 18.5v15M30.5 26h15M32.7 20.7l10.6 10.6M43.3 20.7L32.7 31.3\"/></g><circle cx=\"18\" cy=\"26\" r=\"2\" fill=\"#22d3ee\"/><circle cx=\"38\" cy=\"26\" r=\"2\" fill=\"#22d3ee\"/><rect x=\"3\" y=\"38\" width=\"44\" height=\"4\" fill=\"#c9a24a\"/><rect x=\"48\" y=\"12\" width=\"5\" height=\"26\" rx=\"1\" fill=\"#5b6672\"/>", "cpu": "<rect x=\"8\" y=\"8\" width=\"40\" height=\"40\" rx=\"4\" fill=\"#9aa5b1\" stroke=\"#6b7683\"/><rect x=\"14\" y=\"14\" width=\"28\" height=\"28\" rx=\"3\" fill=\"#cfd6de\" stroke=\"#8a96a3\"/><path d=\"M14 14h7l-7 7z\" fill=\"#22d3ee\"/><g fill=\"#c9a24a\"><rect x=\"12\" y=\"3\" width=\"2.4\" height=\"4\"/><rect x=\"12\" y=\"49\" width=\"2.4\" height=\"4\"/><rect x=\"18\" y=\"3\" width=\"2.4\" height=\"4\"/><rect x=\"18\" y=\"49\" width=\"2.4\" height=\"4\"/><rect x=\"24\" y=\"3\" width=\"2.4\" height=\"4\"/><rect x=\"24\" y=\"49\" width=\"2.4\" height=\"4\"/><rect x=\"30\" y=\"3\" width=\"2.4\" height=\"4\"/><rect x=\"30\" y=\"49\" width=\"2.4\" height=\"4\"/><rect x=\"36\" y=\"3\" width=\"2.4\" height=\"4\"/><rect x=\"36\" y=\"49\" width=\"2.4\" height=\"4\"/><rect x=\"42\" y=\"3\" width=\"2.4\" height=\"4\"/><rect x=\"42\" y=\"49\" width=\"2.4\" height=\"4\"/></g><text x=\"28\" y=\"31\" text-anchor=\"middle\" font-size=\"7\" fill=\"#4b5563\" font-weight=\"700\">CPU</text>", "ram": "<rect x=\"3\" y=\"20\" width=\"50\" height=\"16\" rx=\"2\" fill=\"#1d5a3a\" stroke=\"#2f6a49\"/><rect x=\"3\" y=\"12\" width=\"50\" height=\"10\" rx=\"2\" fill=\"#aeb8c4\" stroke=\"#6b7683\"/><g fill=\"#20262e\"><rect x=\"6.0\" y=\"25\" width=\"8\" height=\"7\" rx=\"1\"/><rect x=\"17.5\" y=\"25\" width=\"8\" height=\"7\" rx=\"1\"/><rect x=\"29.0\" y=\"25\" width=\"8\" height=\"7\" rx=\"1\"/><rect x=\"40.5\" y=\"25\" width=\"8\" height=\"7\" rx=\"1\"/></g><rect x=\"3\" y=\"36\" width=\"50\" height=\"3\" fill=\"#c9a24a\"/><rect x=\"12\" y=\"8\" width=\"32\" height=\"3\" rx=\"1.5\" fill=\"#00e5ff\" opacity=\".8\"/>", "mobo": "<rect x=\"6\" y=\"5\" width=\"44\" height=\"46\" rx=\"3\" fill=\"#1d5a3a\" stroke=\"#2f6a49\"/><rect x=\"14\" y=\"12\" width=\"16\" height=\"16\" rx=\"2\" fill=\"#aeb8c4\" stroke=\"#6b7683\"/><rect x=\"35\" y=\"10\" width=\"3\" height=\"18\" fill=\"#20262e\"/><rect x=\"40\" y=\"10\" width=\"3\" height=\"18\" fill=\"#20262e\"/><rect x=\"12\" y=\"36\" width=\"30\" height=\"3\" fill=\"#20262e\"/><rect x=\"14\" y=\"42\" width=\"14\" height=\"4\" rx=\"1\" fill=\"#46515f\"/><rect x=\"32\" y=\"42\" width=\"12\" height=\"4\" rx=\"1\" fill=\"#46515f\"/><rect x=\"46\" y=\"14\" width=\"3\" height=\"20\" fill=\"#f5c518\"/>", "psu": "<rect x=\"6\" y=\"10\" width=\"44\" height=\"36\" rx=\"3\" fill=\"#2a313b\" stroke=\"#46515f\"/><circle cx=\"28\" cy=\"28\" r=\"12\" fill=\"#12161c\" stroke=\"#5b6672\"/><g stroke=\"#8a96a3\"><path d=\"M28 17v22M17 28h22M20 20l16 16M36 20L20 36\"/></g><circle cx=\"28\" cy=\"28\" r=\"2.5\" fill=\"#22d3ee\"/><rect x=\"40\" y=\"38\" width=\"8\" height=\"6\" fill=\"#0d1117\"/>", "cooler": "<rect x=\"12\" y=\"4\" width=\"32\" height=\"42\" rx=\"2\" fill=\"#aeb8c4\" stroke=\"#6b7683\"/><g stroke=\"#6b7683\"><path d=\"M12 8h32\"/><path d=\"M12 13h32\"/><path d=\"M12 18h32\"/><path d=\"M12 23h32\"/><path d=\"M12 28h32\"/><path d=\"M12 33h32\"/><path d=\"M12 38h32\"/><path d=\"M12 43h32\"/></g><rect x=\"14\" y=\"46\" width=\"28\" height=\"6\" fill=\"#b87333\"/><circle cx=\"28\" cy=\"25\" r=\"9\" fill=\"#12161c\" stroke=\"#5b6672\"/><circle cx=\"28\" cy=\"25\" r=\"2\" fill=\"#22d3ee\"/>", "case": "<rect x=\"10\" y=\"3\" width=\"36\" height=\"50\" rx=\"3\" fill=\"#20262e\" stroke=\"#46515f\"/><rect x=\"14\" y=\"8\" width=\"28\" height=\"30\" rx=\"2\" fill=\"#10161d\" stroke=\"#2a323d\"/><circle cx=\"28\" cy=\"22\" r=\"8\" fill=\"none\" stroke=\"#5b6672\"/><circle cx=\"28\" cy=\"22\" r=\"1.8\" fill=\"#22d3ee\"/><rect x=\"14\" y=\"42\" width=\"14\" height=\"3\" rx=\"1\" fill=\"#2a323d\"/><circle cx=\"38\" cy=\"43.5\" r=\"2.4\" fill=\"#3ddc97\"/>", "drive": "<rect x=\"4\" y=\"16\" width=\"48\" height=\"24\" rx=\"3\" fill=\"#2a313b\" stroke=\"#46515f\"/><rect x=\"8\" y=\"20\" width=\"30\" height=\"16\" rx=\"2\" fill=\"#1b2027\"/><text x=\"23\" y=\"31\" text-anchor=\"middle\" font-size=\"7\" fill=\"#8a96a3\" font-weight=\"700\">SSD</text><rect x=\"42\" y=\"22\" width=\"6\" height=\"12\" fill=\"#c9a24a\"/>", "fan": "<rect x=\"5\" y=\"5\" width=\"46\" height=\"46\" rx=\"5\" fill=\"#20262e\" stroke=\"#46515f\"/><circle cx=\"28\" cy=\"28\" r=\"18\" fill=\"#12161c\" stroke=\"#5b6672\"/><g fill=\"#5b6672\"><path d=\"M28 28L45.0 28.0Q34.1 33.2 28 28z\"/><path d=\"M28 28L33.3 44.2Q25.0 35.4 28 28z\"/><path d=\"M28 28L14.2 38.0Q20.0 27.4 28 28z\"/><path d=\"M28 28L14.2 18.0Q26.1 20.2 28 28z\"/><path d=\"M28 28L33.3 11.8Q34.8 23.8 28 28z\"/></g><circle cx=\"28\" cy=\"28\" r=\"4\" fill=\"#22d3ee\"/>", "net": "<rect x=\"8\" y=\"22\" width=\"40\" height=\"16\" rx=\"2\" fill=\"#1d5a3a\" stroke=\"#2f6a49\"/><rect x=\"10\" y=\"38\" width=\"22\" height=\"4\" fill=\"#c9a24a\"/><path d=\"M42 22V8M36 22V12M48 22V12\" stroke=\"#cdd6df\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><rect x=\"14\" y=\"26\" width=\"10\" height=\"8\" rx=\"1\" fill=\"#20262e\"/>", "rgb": "<rect x=\"4\" y=\"22\" width=\"48\" height=\"12\" rx=\"6\" fill=\"#1b2027\" stroke=\"#46515f\"/><rect x=\"8\" y=\"26\" width=\"10\" height=\"4\" rx=\"2\" fill=\"#ff4d6d\"/><rect x=\"20\" y=\"26\" width=\"10\" height=\"4\" rx=\"2\" fill=\"#ffd166\"/><rect x=\"32\" y=\"26\" width=\"10\" height=\"4\" rx=\"2\" fill=\"#06d6a0\"/><rect x=\"44\" y=\"26\" width=\"5\" height=\"4\" rx=\"2\" fill=\"#4cc9f0\"/>", "os": "<circle cx=\"28\" cy=\"28\" r=\"22\" fill=\"#cfd6de\" stroke=\"#8a96a3\"/><circle cx=\"28\" cy=\"28\" r=\"7\" fill=\"#10161d\" stroke=\"#8a96a3\"/><path d=\"M28 6a22 22 0 0 1 20 13\" stroke=\"#4cc9f0\" stroke-width=\"3\" fill=\"none\"/><path d=\"M8 36a22 22 0 0 0 14 14\" stroke=\"#22d3ee\" stroke-width=\"3\" fill=\"none\"/>", "paste": "<rect x=\"20\" y=\"4\" width=\"16\" height=\"12\" rx=\"2\" fill=\"#cdd6df\"/><path d=\"M18 16h20l-3 32h-14z\" fill=\"#8a96a3\" stroke=\"#5b6672\"/><rect x=\"24\" y=\"48\" width=\"8\" height=\"5\" fill=\"#22d3ee\"/>"};
const BRANDS = [[/nvidia|geforce|rtx|gtx/i, '#76b900', 'NV'], [/radeon|\brx \d/i, '#ed1c24', 'RX'], [/ryzen|threadripper/i, '#ff7a00', 'RYZEN'], [/intel core|core ultra|celeron|pentium/i, '#0b7fd6', 'CORE'], [/arc a|intel arc/i, '#3aa0ff', 'ARC'], [/corsair/i, '#f5d000', 'CORSAIR'], [/rog|asus|tuf/i, '#ff2a4d', 'ASUS'], [/\bmsi\b/i, '#ff2d2d', 'MSI'], [/gigabyte|aorus/i, '#ff7a1a', 'GIGABYTE'], [/asrock/i, '#2aa7e8', 'ASROCK'], [/noctua/i, '#c9a26b', 'NOCTUA'], [/be quiet/i, '#e5e5e5', 'bq!'], [/cooler master/i, '#a259ff', 'CM'], [/nzxt/i, '#8b6cff', 'NZXT'], [/seasonic/i, '#e2231a', 'SEASONIC'], [/samsung/i, '#3d5bd9', 'SAMSUNG'], [/crucial/i, '#1f8ae0', 'CRUCIAL'], [/kingston|fury/i, '#e4002b', 'FURY'], [/g\.skill|trident/i, '#ff2a2a', 'G.SKILL'], [/seagate|ironwolf|barracuda/i, '#6ebe44', 'SEAGATE'], [/western digital|\bwd\b/i, '#e0303c', 'WD'], [/fractal/i, '#e8e8e8', 'FRACTAL'], [/lian li/i, '#c0c6cf', 'LIAN LI'], [/thermaltake/i, '#ff3a3a', 'TT'], [/phanteks/i, '#46b6ff', 'PHANTEKS'], [/windows/i, '#2d8cff', 'WIN'], [/ubuntu|linux/i, '#f06a2a', 'LINUX'], [/arctic/i, '#33b5ff', 'ARCTIC'], [/silverstone/i, '#9aa3ad', 'SILVER'], [/evga/i, '#ff4040', 'EVGA'], [/intel/i, '#0b7fd6', 'INTEL'], [/amd/i, '#ff4b3a', 'AMD']];
const TCOL = ['#7d8b9a', '#3ddc97', '#22d3ee', '#ff9f43', '#ff5c8a'];
const artCache = new Map();
function art(c) {
  if (typeof c === 'string') return ART[c] ? `<svg class="art" viewBox="0 0 56 56" aria-hidden="true">${ART[c]}</svg>` : ico(c);
  const k = c.id; if (artCache.has(k)) return artCache.get(k);
  const base = ART[c.cat]; if (!base) return ico(c.cat);
  const b = BRANDS.find(x => x[0].test(c.name)) || [0, '#5b6877', c.cat.toUpperCase().slice(0, 5)];
  const pr = c.price || 0, tier = pr < 60 ? 0 : pr < 200 ? 1 : pr < 450 ? 2 : pr < 900 ? 3 : 4;
  const pips = [0, 1, 2, 3, 4].map(i => `<circle cx="${8 + i * 5}" cy="51" r="1.6" fill="${i <= tier ? TCOL[tier] : '#2b3340'}"/>`).join('');
  const rgb = /rgb|aorus|rog|glass|trident|fury|iCUE/i.test(c.name) ? `<rect x="3" y="2" width="50" height="1.6" rx=".8" fill="${b[1]}" opacity=".9"/>` : '';
  const svg = `<svg class="art" viewBox="0 0 56 56" aria-hidden="true"><g style="filter:drop-shadow(0 0 1px ${b[1]}88)">${base}</g>${rgb}<rect x="2" y="42" width="52" height="7" rx="2" fill="#0b1017" stroke="${b[1]}" stroke-opacity=".8"/><text x="28" y="47.6" text-anchor="middle" font-size="5.2" font-weight="700" font-family="system-ui,sans-serif" fill="${b[1]}">${esc(b[2])}</text>${pips}</svg>`;
  artCache.set(k, svg); return svg;
}

const LABEL = { case: 'Case', mobo: 'Motherboard', cpu: 'Processor', cooler: 'CPU cooler', ram: 'Memory', gpu: 'Graphics card', psu: 'Power supply', drive: 'Storage', fan: 'Case fans', net: 'Wi-Fi card', rgb: 'Lighting', os: 'Operating system', paste: 'Thermal paste' };
const gb = n => (n >= 1000 ? n / 1000 + ' TB' : n + ' GB');
export function spec(p) {
  switch (p.cat) {
    case 'cpu': return `${p.socket} · ${p.cores}C/${p.threads}T · ${p.tdp} W`;
    case 'mobo': return `${p.socket} · ${p.ram} · ${p.form} · ${p.m2}× M.2${p.wifi ? ' · Wi-Fi' : ''}`;
    case 'ram': return `${p.type} · ${p.gb} GB · ${p.mhz} MHz`;
    case 'gpu': return `${p.vram} GB · ${p.len} mm · ${p.power} W`;
    case 'psu': return `${p.watts} W · ${p.eff} · ${p.form}`;
    case 'drive': return `${p.kind === 'NVME' ? 'NVMe' : p.kind} · ${gb(p.gb)} · ${p.speed} MB/s`;
    case 'cooler': return `${p.type === 'aio' ? p.size + ' mm liquid' : 'Air · ' + p.size + ' mm tall'} · ${p.rating} W`;
    case 'case': return `${p.forms.join('/')} · GPU ≤ ${p.maxGpu} mm · ${p.fans} fans`;
    case 'fan': return `120 mm · −${Math.round(p.bonus * 100)}% case heat${p.rgb ? ' · RGB' : ''}`;
    case 'net': return p.gen;
    case 'rgb': return `Style +${p.level}`;
    case 'paste': return `Quality ×${p.grade}`;
    case 'os': return p.win ? 'Runs Windows games' : 'Free · some games run slower';
  }
}

// ---------- settings application ----------
const ACCENTS = { amber: ['#22d3ee', '#021a22'], cyan: ['#35d0ff', '#02161c'], green: ['#3ddc97', '#04170d'], pink: ['#ff6fb5', '#25061a'], violet: ['#a78bfa', '#120a2a'] };
export function applySettings() {
  const s = G.get().settings, r = document.documentElement; s.accent = 'amber'; s.track = 'lofi'; s.intro = true; s.scale = 100; s.reduceMotion = false; const a = ACCENTS.amber;
  r.style.setProperty('--accent', a[0]); r.style.setProperty('--on-accent', a[1]); r.classList.toggle('rm', !!s.reduceMotion);
  document.body.style.zoom = String((s.scale || 100) / 100);
  setHaptics(s.haptics); audio.configure({ sound: s.sound, music: s.music, master: s.master, musicVol: s.musicVol, sfxVol: s.sfxVol, track: s.track });
}
let miniQ = Promise.resolve();
G.hooks.installed = (slot, ctx) => {
  if (window.__skipMini || TUT.active && TUT.active()) return;
  const run = [];
  if (slot === 'mobo' || slot === 'case') run.push('screws');
  if (slot === 'cpu') run.push('paste');
  if ((slot === 'psu' || slot === 'mobo') && ctx.wasCables) run.push('cables');
  const extra = slot === 'gpu' ? 'gpu' : slot === 'net' ? 'wifi' : (slot === 'drive' && ctx.part && ctx.part.kind === 'NVME') ? 'm2' : null;
  if (extra) miniQ = miniQ.then(async () => { await new Promise(r => setTimeout(r, 450)); const q = extra === 'gpu' ? await playRam('graphics card') : await playCard(extra === 'wifi' ? 'wifi' : 'm2'); if (q >= 0) { G.setMini(extra, q); G.sfx('success'); G.toast(extra === 'gpu' ? 'Graphics card seated' : extra === 'wifi' ? 'Wi-Fi card fitted' : 'M.2 drive fitted', 'good'); } });
  for (const id of run) miniQ = miniQ.then(async () => { await new Promise(r => setTimeout(r, 500)); if (!G.asmPending().some(x => x.id === id)) return; await asmFlow(id, true); });
};
G.hooks.sfx = n => audio.play(n);
export function toast(msg, kind = 'info') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.setAttribute('role', 'status');
  const mark = { good: 'check', bad: 'x', warn: 'x', info: 'check' }[kind] || 'check'; t.innerHTML = `<span class="tico">${ico(mark)}</span><span class="tmsg"></span>`; t.querySelector('.tmsg').textContent = msg;
  const box = document.getElementById('toasts'); while (box.children.length >= 2) box.firstChild.remove(); box.appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000);
}
G.hooks.toast = toast;


// ---------- zoomable workbench ----------
const Z = { k: 1, x: 0, y: 0 }, MAXK = 4, ptrs = new Map();
let gz = null, dirty = false, dragEnd = 0;
const clampN = (n, a, b) => Math.min(b, Math.max(a, n));
// Never rebuild the screen while a finger is down: the button under it would be replaced before the tap completes
// and the tap would be lost. That was the cause of buttons that sometimes did nothing on phones.
let pressDown = 0, lastPress = 0;
document.addEventListener('pointerdown', () => { pressDown++; lastPress = Date.now(); }, true);
const pressEnd = () => { pressDown = Math.max(0, pressDown - 1); if (!pressDown && dirty) setTimeout(() => { if (!pressDown && dirty) { dirty = false; render(); } }, 30); };
document.addEventListener('pointerup', pressEnd, true); document.addEventListener('pointercancel', pressEnd, true);
const gestureBusy = () => { if (pressDown > 0 && Date.now() - lastPress > 2500) pressDown = 0; return pressDown > 0; };
function zoomControls() {
  return `<div class="zctl" role="group" aria-label="Zoom"><button data-act="zin" aria-label="Zoom in">+</button><button data-act="zout" aria-label="Zoom out">−</button><button data-act="zfit" aria-label="Fit to screen">${ico('fit')}</button></div><div class="zlab" id="zlab">${Math.round(Z.k * 100)}%</div>`;
}
function applyZ() {
  const w = document.getElementById('rigwrap'), st = document.getElementById('stage'); if (!w || !st) return;
  const W = w.clientWidth, H = w.clientHeight;
  Z.k = clampN(Z.k, 1, MAXK); Z.x = clampN(Z.x, W - W * Z.k, 0); Z.y = clampN(Z.y, H - H * Z.k, 0);
  st.style.transform = Z.k === 1 ? 'none' : `translate(${Z.x}px,${Z.y}px) scale(${Z.k})`;
  w.classList.toggle('zoomed', Z.k > 1.01);
  const l = document.getElementById('zlab'); if (l) l.textContent = Math.round(Z.k * 100) + '%';
}
function zoomAt(cx, cy, nk) { nk = clampN(nk, 1, MAXK); Z.x = cx - (cx - Z.x) * nk / Z.k; Z.y = cy - (cy - Z.y) * nk / Z.k; Z.k = nk; applyZ(); }
function zoomCenter(f) { const w = document.getElementById('rigwrap'); if (w) zoomAt(w.clientWidth / 2, w.clientHeight / 2, Z.k * f); }
const rel = (w, e) => { const r = w.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
document.addEventListener('pointerdown', e => {
  const w = e.target.closest && e.target.closest('#rigwrap'); if (!w || e.target.closest('.zctl')) return;
  ptrs.set(e.pointerId, rel(w, e));
  if (ptrs.size === 1) gz = { moved: false, sx: ptrs.get(e.pointerId)[0], sy: ptrs.get(e.pointerId)[1] };
  if (ptrs.size === 2) { gz.moved = true; gz.d0 = dist(); gz.k0 = Z.k; }
});
document.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; const w = document.getElementById('rigwrap'); if (!w) return;
  const prev = ptrs.get(e.pointerId), cur = rel(w, e); ptrs.set(e.pointerId, cur);
  if (ptrs.size === 1) {
    if (!gz.moved && Math.hypot(cur[0] - gz.sx, cur[1] - gz.sy) < 8) return;
    gz.moved = true; if (Z.k > 1.01) { Z.x += cur[0] - prev[0]; Z.y += cur[1] - prev[1]; applyZ(); }
  } else if (ptrs.size === 2 && gz.d0) {
    const [a, b] = [...ptrs.values()]; zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, gz.k0 * dist() / gz.d0);
  }
});
const endPtr = e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if (ptrs.size === 1 && gz) { const [p] = [...ptrs.values()]; gz.sx = p[0]; gz.sy = p[1]; gz.d0 = 0; }
  if (!ptrs.size) { if (gz && gz.moved) dragEnd = Date.now(); gz = null; if (dirty) { dirty = false; render(); } }
};
document.addEventListener('pointerup', endPtr); document.addEventListener('pointercancel', endPtr);
// a drag must never count as a tap on a part
document.addEventListener('click', e => { if (Date.now() - dragEnd < 350 && e.target.closest && e.target.closest('#rigwrap') && !e.target.closest('.zctl')) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('wheel', e => { const w = e.target.closest && e.target.closest('#rigwrap'); if (!w) return; e.preventDefault(); const [x, y] = rel(w, e); zoomAt(x, y, Z.k * Math.exp(-e.deltaY * 0.0016)); }, { passive: false });

// ---------- navigation (also drives the Android back button) ----------
let fresh = false;
function go(patch) { if ('tab' in patch || 'more' in patch) fresh = true; navStack.push(snap()); if (navStack.length > 30) navStack.shift(); Object.assign(ui, patch); render(); }
export function back() {
  if (TUT.active()) { TUT.finish(true); return true; }
  if (introActive()) { skipIntro(); return true; }
  if (cancelBoot()) return true;
  if (miniOpen()) { cancelMini(); return true; }
  if (sheet) { closeSheet(); return true; }
  if (navStack.length) { Object.assign(ui, navStack.pop()); render(); return true; }
  if (ui.tab !== 'home') { ui.tab = 'home'; render(); return true; }
  return false;
}
let lastBack = 0;
export function onBackPressed(exitApp) {
  if (back()) return;
  if (Date.now() - lastBack < 2200) { exitApp(); return; }
  lastBack = Date.now(); toast('Press back again to exit', 'warn');
}

const openSheet = (title, render) => { sheet = { title, render }; paintSheet(); };
const closeSheet = () => { sheet = null; pendingYes = null; paintSheet(); };
function ask(title, text, yes, label = 'Yes') { pendingYes = yes; openSheet(title, () => `<p>${esc(text)}</p><div class="btns"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="yes">${esc(label)}</button></div>`); }
function paintSheet() {
  const el = document.getElementById('sheet');
  if (!sheet) { el.innerHTML = ''; el.classList.remove('open'); document.body.classList.remove('noscroll'); return; }
  const was = el.classList.contains('open'); el.classList.add('open'); document.body.classList.add('noscroll');
  const keep = el.querySelector('.sheet-body'); const st = keep ? keep.scrollTop : 0;
  el.innerHTML = `<div class="scrim" data-act="close"></div><section class="sheet-card${was ? ' still' : ''}" role="dialog" aria-modal="true" aria-label="${esc(sheet.title)}"><header><h2>${esc(sheet.title)}</h2><button class="icon-btn" data-act="close" aria-label="Close">${ico('x')}</button></header><div class="sheet-body">${sheet.render()}</div></section>`;
  const nb = el.querySelector('.sheet-body'); if (nb) nb.scrollTop = st;
}
let rafPending = false;
export function render() { if (rafPending) return; rafPending = true; requestAnimationFrame(() => { rafPending = false; paint(); }); }
const moneyHtml = () => { const inc = G.incomePerMin(); return `${esc(G.fmt0(G.get().money))}${inc ? `<small>+${esc(G.fmtRate(inc))}/min</small>` : ''}`; };
export function refreshHud() { const m = document.querySelector('.hud .money'); if (!m) return; const h = moneyHtml(); if (m.dataset.h !== h) { m.innerHTML = h; m.dataset.h = h; } const d = document.querySelector('.hud .hday'); if (d) d.textContent = `${G.dateText(G.day())} · ${G.clockText()}`; }
const HS = '.chips, .seg.scroll, .hscroll';
function paint() {
  if (gestureBusy()) { dirty = true; return; }
  const S = G.get(); G.ensureQuests();
  const main = app.querySelector('main'); const st = fresh ? 0 : (main ? main.scrollTop : 0); fresh = false;
  const hs = [...app.querySelectorAll(HS)].map(e => e.scrollLeft);
  const vs = [...app.querySelectorAll('main *')].filter(e => e.scrollTop > 0).map(e => [e.className, e.scrollTop]);
  const [xp, xn] = G.xpInto(), inc = G.incomePerMin(), qd = G.questsDone();
  const full = ui.tab === 'more' && ui.more === 'settings'; app.classList.toggle('full', full);
  app.innerHTML = full ? `<main id="main" tabindex="-1">${views[ui.tab]()}</main>` : `<header class="hud"><div class="lvlring" style="--p:${Math.round(xp / xn * 100)}" title="Level ${G.level()}" aria-label="Level ${G.level()}"><b>${G.level()}</b></div><div class="hmoney"><div class="money" aria-label="Cash">${moneyHtml()}</div><small class="hday">${esc(G.dateText(G.day()))} · ${esc(G.clockText())}</small></div><span class="hgrow"></span><button class="icon-btn hbtn" data-act="openinbox" aria-label="Inbox">${ico('mail')}${IB.unread() ? `<i class="badge">${Math.min(9, IB.unread())}</i>` : ''}</button><button class="icon-btn hbtn" data-act="opensettings" aria-label="Settings">${ico('gear')}</button></header>
  <main id="main" tabindex="-1">${views[ui.tab]()}</main>
  <nav class="tabs" aria-label="Main">${[['home', 'Home'], ['orders', 'Orders'], ['bench', 'Bench'], ['shop', 'Shop'], ['more', 'More']].map(([k, l]) => `<button data-act="tab" data-v="${k}" class="${ui.tab === k ? 'on' : ''}" aria-current="${ui.tab === k}">${ico(k)}<span>${l}</span>${(k === 'orders' && S.activeId) || (k === 'more' && qd) ? '<em></em>' : ''}</button>`).join('')}</nav>`;
  const nm = app.querySelector('main'); if (nm) { nm.scrollTop = st; if (st) requestAnimationFrame(() => { if (nm.isConnected && Math.abs(nm.scrollTop - st) > 1 && !fresh) nm.scrollTop = st; }); }
  for (const [c, t] of vs) { const e = c && nm?.querySelector('.' + String(c).trim().split(/\s+/).join('.')); if (e) e.scrollTop = t; }
  app.querySelectorAll(HS).forEach((e, i) => { if (hs[i]) e.scrollLeft = hs[i]; });
  if (sheet) paintSheet();
  applyZ();
}
const card = (h, cls = '') => `<section class="card ${cls}">${h}</section>`;
const chip = (t, k = '') => `<span class="chip ${k}">${t}</span>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;

// ---------- HOME ----------
function homeHero() {
  const d = G.day(), S = G.get(), n = G.news(1)[0];
  const tr = [['M20 150h60l20-20h60', 0], ['M20 110h50l16 16h70', 0.4], ['M300 40h-70l-20 20h-60', 0.8], ['M300 90h-50l-14-14h-60', 1.2], ['M20 60h40l20 20h50', 1.6], ['M300 140h-60l-18-18h-50', 2]];
  return `<section class="hero"><svg class="heroboard" viewBox="0 0 320 180" aria-hidden="true"><defs><linearGradient id="hb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c2540"/><stop offset="1" stop-color="#08121f"/></linearGradient></defs>
    <rect x="6" y="6" width="308" height="168" rx="14" fill="url(#hb)" stroke="#1c4a6e"/>
    ${tr.map(([p, dl]) => `<path d="${p}" class="trace" fill="none"/><path d="${p}" class="pulsetr" style="animation-delay:${dl}s" fill="none"/>`).join('')}
    <g transform="translate(58 -14) scale(1.12)"><rect x="124" y="58" width="72" height="64" rx="8" fill="#0d1b2e" stroke="#22d3ee" stroke-opacity=".6"/>${[0,1,2,3,4].map(i => `<path d="M${134 + i * 13} 58v-8M${134 + i * 13} 122v8" stroke="#22d3ee" stroke-opacity=".7" stroke-width="2.5" stroke-linecap="round"/>`).join('')}<rect x="136" y="70" width="48" height="40" rx="5" fill="#cfd9e4" class="chipglow"/><text x="160" y="95" text-anchor="middle" font-size="14" font-weight="800" fill="#16273b">RS</text></g>
    ${[0, 1, 2, 3].map(i => `<rect x="${236 + i * 12}" y="24" width="7" height="46" rx="2" fill="#2b3340" stroke="#4a5666"/><rect x="${237 + i * 12}" y="24" width="5" height="4" rx="1" fill="#00e5ff" class="ramled" style="animation-delay:${i * 0.25}s"/>`).join('')}
    <rect x="30" y="128" width="110" height="22" rx="4" fill="#1a1f27" stroke="#4a5666"/><circle cx="48" cy="139" r="7" fill="none" stroke="#5b6877" class="hfan"/><circle cx="82" cy="139" r="7" fill="none" stroke="#5b6877" class="hfan"/><circle cx="116" cy="139" r="7" fill="none" stroke="#5b6877" class="hfan"/>
    <circle cx="274" cy="150" r="4" fill="#22d3ee" class="blink"/><circle cx="258" cy="150" r="4" fill="#22d3ee"/>
    <g class="cores" transform="translate(58 -14) scale(1.12)">${[0,1,2,3,4,5,6,7].map(i => `<rect x="${140 + (i % 4) * 11}" y="${76 + Math.floor(i / 4) * 14}" width="8" height="10" rx="1.5" fill="#22d3ee" class="core" style="animation-delay:${(i * 0.18).toFixed(2)}s"/>`).join('')}</g>
    
    <g class="vrm">${[0,1,2,3,4].map(i => `<rect x="${24 + i * 10}" y="40" width="7" height="14" rx="2" fill="#0d1b2e" stroke="#2e6d8f"/><rect x="${25 + i * 10}" y="41" width="5" height="3" rx="1" fill="#3ddc97" class="ramled" style="animation-delay:${i * 0.3}s"/>`).join('')}</g>
    <g transform="translate(176 140)"><rect width="84" height="22" rx="4" fill="#101a29" stroke="#2e6d8f"/><circle cx="20" cy="11" r="7" fill="none" stroke="#22d3ee" stroke-dasharray="5 3" class="hfan"/><circle cx="64" cy="11" r="7" fill="none" stroke="#22d3ee" stroke-dasharray="5 3" class="hfan"/><text x="42" y="14" text-anchor="middle" font-size="7" fill="#7fb1c8">GPU</text></g>
    ${[0,1,2,3].map(i => `<circle r="2.6" fill="#fff" class="pkt pkt${i}"/>`).join('')}
    <g fill="#7fb1c8" font-size="5" font-family="monospace" opacity=".55"><text x="26" y="72" class="hex">3F A2 91 0C</text><text x="26" y="80" class="hex" style="animation-delay:.7s">7B 00 E4 5D</text></g></svg>
    <div class="herodate"><b>${esc(G.dateText(d))}</b><span>${G.weekday(d)} · ${esc(G.clockText())}</span></div><div class="herotxt">${n ? `<button class="heronews" data-act="moretab" data-v="news"><span class="ntag">${esc(n.tag)}</span><span>${esc(n.title)}</span></button>` : ''}</div></section>`;
}
function homeView() {
  const S = G.get(), j = G.activeJob(), ev = G.marketEvent(), steps = G.guideSteps(), doneN = steps.filter(x => x[1]).length;
  let h = homeHero();
  if (S.settings.hints && doneN < steps.length) h += card(`<div class="row"><h3>Getting started</h3><small>${doneN}/${steps.length}</small></div>${bar(doneN / steps.length * 100)}<ul class="check">${steps.map(([l, ok]) => `<li class="${ok ? 'ok' : ''}">${ico(ok ? 'check' : 'x')}${esc(l)}</li>`).join('')}</ul>`, 'hero');
  if (j) h += card(`<div class="row"><div><h3>Current order</h3><p><b>${esc(j.title)}</b> for ${esc(j.client)}</p></div>${chip(G.fmt0(j.pay), 'gold')}</div><button class="btn primary wide" data-act="tab" data-v="bench">${j.kind === 'repair' ? 'Open repair desk' : 'Go to the bench'}</button>`);
  else h += card(`<h3>No active order</h3><p class="muted">${S.jobs.length} customers are waiting.</p><button class="btn primary wide" data-act="tab" data-v="orders">Browse orders</button>`);
  if (G.dailyReady()) h += card(`<div class="row"><div><h3>Daily bonus ready</h3><p class="muted">Streak: day ${Math.min(7, S.daily.streak + 1)}</p></div><button class="btn gold" data-act="daily">Claim</button></div>`);
  const qd = G.questsDone(); h += card(`<div class="row"><div><h3>Daily quests</h3><p class="muted small">${S.quests.list.filter(q => q.claimed).length}/3 claimed${qd ? ' · ' + qd + ' ready!' : ''}</p></div><button class="btn" data-act="goquests">Open</button></div>`);
  h += card(`<div class="row"><div><h3>Reputation</h3><p class="muted small">${G.repName()} · ${Math.round(S.rep)}/100</p></div>${chip(ico('star') + ' ' + Math.round(S.rep))}</div>${bar(S.rep)}<p class="muted small">Higher reputation brings VIP customers who pay more.</p>`);
  h += card(`<h3>Market news</h3>${(() => { const n = G.news(1)[0]; return n ? `<p><b>${esc(n.title)}</b></p><p class="muted small">${esc(n.body)}</p>` : '<p>Prices are calm.</p>'; })()}<button class="btn sm" data-act="moretab" data-v="news">Open news</button>`);
  h += card(`<h3>Your shop</h3><div class="grid3"><div><b>${S.stats.built}</b><small>PCs built</small></div><div><b>${S.stats.repaired}</b><small>Repairs</small></div><div><b>${S.stats.best || '–'}</b><small>Best score</small></div></div>`);
  return h;
}

// ---------- ORDERS ----------
function orderCard(j, active) {
  const S = G.get(), left = Math.max(0, j.exp - G.day());
  let reqs;
  if (j.kind === 'build') { const r = j.req; reqs = `<ul class="reqs"><li>CPU ≥ ${r.cpu}</li><li>GPU ≥ ${r.gpu}</li><li>${r.ram} GB RAM</li><li>${gb(r.storage)} SSD</li>${r.win ? '<li>Windows</li>' : ''}${r.wifi ? '<li>Wi-Fi</li>' : ''}${r.style ? '<li>Style ≥ ' + r.style + '</li>' : ''}</ul>`; }
  else reqs = `<p class="muted">Symptom: ${esc(j.brief)}</p>`;
  const tags = (j.vip ? chip('VIP', 'gold') : '') + (j.urgent ? chip('Hurry', 'warn') : '');
  return card(`<div class="row"><div><h3>${esc(j.title)} ${tags}</h3><p class="muted small">${esc(j.client)} · ${esc(j.persona)}</p></div><div class="right">${chip(G.fmt0(j.pay), 'gold')}<small class="muted">${j.kind === 'repair' ? 'Repair' : 'Build'} · T${j.tier}</small>${G.isBig(j) ? '<small class="good">Part paid upfront</small>' : ''}</div></div>${reqs}<div class="row"><small class="muted">${active ? 'In progress' : left + ' day' + (left === 1 ? '' : 's') + ' left'} · +${j.xp} XP</small>${active ? `<button class="btn" data-act="drop">Drop</button>` : `<button class="btn primary" data-act="accept" data-id="${j.id}" ${S.activeId ? 'disabled' : ''}>Accept</button>`}</div>`, active ? 'active' : '');
}
function ordersView() {
  const S = G.get(), a = G.activeJob(); G.ensureJobs();
  let h = '<h2 class="sec">Orders</h2>'; if (a) h += orderCard(a, true);
  const open = S.jobs.filter(j => j.id !== S.activeId);
  h += `<p class="muted small">Board slots: ${open.length}/${3 + S.up.bench} · A game day is 15 minutes · Dropping an order costs reputation.</p>`;
  h += open.map(j => orderCard(j, false)).join('') || card('<p class="muted">No customers right now. Check back soon.</p>');
  return h;
}

// ---------- BENCH ----------
function slotRows(b) {
  const g = u => G.invPart(u), key = { drive: 'drives', fan: 'fans' };
  return SLOTS.filter(s => s !== 'os').map(s => {
    const arr = MULTI.includes(s) ? b[key[s] || s].map(g).filter(Boolean) : b[s] ? [g(b[s])] : [];
    const opt = s === 'fan' || s === 'net' || s === 'rgb';
    const chips = arr.length ? arr.map(p => `<span class="pchip">${esc(p.name)}</span>`).join('') : `<span class="muted small">${opt ? 'Optional' : 'Empty'}</span>`;
    return `<div class="slot ${arr.length ? 'on' : ''}" data-act="slot" data-slot="${s}" tabindex="0" role="button">${ico(s, 'sico')}<div class="sbody"><b>${LABEL[s]}${arr.length > 1 ? ` <em>x${arr.length}</em>` : ''}</b><div class="chips2">${chips}</div></div><span class="sact">${ico(arr.length ? 'check' : 'plus')}</span></div>`;
  }).join('');
}
function asmCard(v) {
  const st = G.asmPending(); if (!st.length) return '';
  return card(st.map(x => `<div class="asmrow"><span class="asmic">${ico('tool')}</span><div class="asmtx"><b>${x.label}</b><small>${x.hint}</small></div><button class="btn sm primary" data-act="asm" data-v="${x.id}">Start</button></div>`).join(''), 'asmcard');
}
function benchView() {
  const seg = `<div class="seg">${[['build', 'Build'], ['repair', 'Repair desk']].map(([k, l]) => `<button data-act="benchtab" data-v="${k}" class="${ui.bench === k ? 'on' : ''}">${l}${k === 'repair' && G.activeJob() && G.activeJob().kind === 'repair' ? ' •' : ''}</button>`).join('')}</div>`;
  return seg + (ui.bench === 'repair' ? repairView() : buildView());
}
function budgetBar(j, v) {
  const c = G.buildCost(v), pay = j.pay, pct = Math.min(100, c / pay * 100), over = c > pay, cls = over ? 'bad' : pct > 85 ? 'warn' : '';
  return `<div class="budget ${cls}"><div class="row"><small class="muted">Parts budget</small><b>${esc(G.fmt0(c))} <span class="muted">of ${esc(G.fmt0(pay))}</span></b></div><div class="bbar" role="progressbar" aria-valuemin="0" aria-valuemax="${pay}" aria-valuenow="${Math.round(c)}"><i style="width:${pct}%"></i></div><div class="row"><small class="${over ? 'bad' : 'muted'}">${over ? esc(G.fmt0(c - pay)) + ' over budget' : esc(G.fmt0(pay - c)) + ' left'}</small><small class="muted">${j.advance ? 'Paid upfront ' + esc(G.fmt0(j.advance)) : ''}</small></div>${!j.advance && !j.asked ? '<button class="btn sm wide" data-act="advance">Ask for money upfront</button>' : ''}</div>`;
}
function buildView() {
  const S = G.get(), b = S.build, v = G.view(), j = G.activeJob();
  const ex = G.benchExtra(), t = thermals(v, ex), draw = G.buildDraw();
  let h = '';
  if (j && j.kind === 'build') {
    const bm = benchmark(v, ex), c = G.checkReq(j, v, bm);
    const met = c.rows.filter(r => r[1]).length, tot = c.rows.length;
    h += card(`<div class="row"><div><h3>${esc(j.title)}</h3><p class="muted small">for ${esc(j.client)}</p></div>${chip(G.fmt0(j.pay), 'gold')}</div><div class="reqhead"><span>${met} of ${tot} requirements met</span><div class="segbar">${c.rows.map(r => `<i class="${r[1] ? 'on' : ''}"></i>`).join('')}</div><button class="icon-btn reqtog ${ui.reqHide ? 'shut' : ''}" data-act="reqtog" aria-expanded="${!ui.reqHide}" aria-label="${ui.reqHide ? 'Show' : 'Hide'} order details">${ico('back')}</button></div><ul class="reqgrid" ${ui.reqHide ? 'hidden' : ''}>${c.rows.map(([l, ok]) => `<li class="${ok ? 'ok' : ''}"><span class="dot">${ico(ok ? 'check' : 'x')}</span><span>${esc(l)}</span></li>`).join('')}</ul>${budgetBar(j, v)}`, 'active reqcard');
  }
  h += `<div class="rigwrap ${Z.k > 1.01 ? 'zoomed' : ''}" id="rigwrap"><div class="stage" id="stage">${renderRig(v, { powered: b.powered, dust: b.dust, rgbColor: b.look.rgb, asm: G.asmOf(b), leds: b.leds })}</div>${zoomControls()}</div><p class="hint">Tap any part to inspect it. Pinch or use + / − to zoom, drag to move.</p>`;
  h += `<div class="stats"><div><small>Draw</small><b>${draw} W</b></div><div><small>PSU</small><b class="${v.psu && v.psu.watts < draw ? 'bad' : ''}">${v.psu ? v.psu.watts + ' W' : '–'}</b></div><div><small>Temp °C</small><b class="${t.cpu > 90 || t.gpu > 90 ? 'bad' : ''}">${v.cpu ? t.cpu : '–'} / ${v.gpu ? t.gpu : '–'}</b></div><div><small>RAM</small><b>${totalRam(v) || '–'} GB</b></div><div><small>Style</small><b>${styleScore(v).toFixed(1)}</b></div></div>`;
  h += asmCard(v) + `<div class="powerrow"><button class="pwr ${b.powered ? 'on' : ''}" data-act="power" aria-label="${b.powered ? 'Restart' : 'Power on'}"><span class="pring"></span>${ico('power')}</button><div><b>${b.powered ? 'Running' : 'Press to power on'}</b><small class="muted">${b.powered ? 'Tap to restart the PC' : 'Runs the boot sequence'}</small></div></div><div class="btns"><button class="btn" data-act="bench-run">Benchmark</button><button class="btn" data-act="biossheet">BIOS</button><button class="btn" data-act="finish">Tune &amp; finish</button><button class="btn" data-act="shopfor" data-v="${firstMissing(v)}">Buy parts</button></div>`;
  if (j && j.kind === 'build') h += `<button class="btn gold wide" data-act="deliver">Deliver to ${esc(j.client)}</button>`;
  return h + `<h3 class="sec">Parts</h3><div class="slots">${slotRows(b)}</div>`;
}
const firstMissing = v => ['case', 'mobo', 'cpu', 'cooler', 'ram', 'gpu', 'psu', 'drive', 'os'].find(s => (s === 'ram' ? !v.ram.length : s === 'drive' ? !v.drives.length : !v[s])) || 'case';

const TOOL_MINI = { cmos: 'Mini-game', flash: 'Mini-game', ram: 'Mini-game', screws: 'Mini-game', dust: 'Mini-game', paste: 'Mini-game', cables: 'Mini-game' };
function repairView() {
  const j = G.activeJob();
  if (!j || j.kind !== 'repair') return card('<h3>No repair job</h3><p class="muted">Accept a repair order, then bring the PC here to diagnose it.</p><button class="btn primary wide" data-act="tab" data-v="orders">Browse orders</button>');
  const S = G.get(), v = G.repairPC(j), L = S.up.tool, fx = !!j.rep.fixed;
  const o = { dust: !fx && j.fault === 'dust' ? 1 : 0.08, tilt: !fx && j.fault === 'gpu_unseated', deadFan: !fx && j.fault === 'fan_dead', deadPsu: !fx && j.fault === 'psu_dead', powered: fx && !!j.rep.tested, asm: { screws: true, cables: !(!fx && j.fault === 'loose_cables'), paste: true } };
  let h = card(`<div class="row"><div><h3>${esc(j.client)}'s PC ${j.urgent ? chip('Hurry', 'warn') : ''}</h3><p class="muted small">${esc(j.persona)} · repair</p></div>${chip(G.fmt0(j.pay), 'gold')}</div><p>${esc(j.brief)}</p>`, 'active');
  h += `<div class="rigwrap ${Z.k > 1.01 ? 'zoomed' : ''}" id="rigwrap" data-repair="1"><div class="stage" id="stage">${renderRig(v, o)}</div>${zoomControls()}</div><p class="hint">Tap a part to work on it. Pinch or use + / − to zoom.</p>`;
  h += `<div class="powerrow"><button class="pwr ${o.powered ? 'on' : ''}" data-act="rpower" aria-label="Power on to test"><span class="pring"></span>${ico('power')}</button><div><b>${fx ? (j.rep.tested ? 'Checked and running' : 'Repaired. Power on to check') : 'Power on to test'}</b><small class="muted">${fx ? 'Make sure it works before you hand it back' : 'See how the PC behaves right now'}</small></div></div>`;
  if (fx && j.rep.tested) h += `<button class="btn gold wide" data-act="rreturn">Return the PC to ${esc(j.client)}</button>`;
  h += `<h3 class="sec">Diagnose <small class="muted">${j.rep.clues.length} test(s) · ${j.rep.wrong} wrong fix(es)</small></h3><p class="muted small">Fewer tests and no wrong fixes earn more stars.</p><div class="tools">`;
  h += G.TOOLS.map(t => { const lock = t.lvl > L, used = j.rep.used[t.id]; const clue = j.rep.clues.find(c => c.tool === t.id); return `<button class="tool ${used ? 'used' : ''}" data-act="tool" data-id="${t.id}" ${lock || used ? 'disabled' : ''}>${lock ? ico('lock') : ''}<b>${t.name}</b><small>${lock ? 'Needs toolkit upgrade ' + t.lvl : used ? esc(clue.text) : esc(t.desc)}</small></button>`; }).join('') + '</div>';
  h += `<h3 class="sec">Fix it</h3><div class="slots">${G.REPAIR_ACTIONS.map(a => `<div class="slot on" data-act="fix" data-id="${a.id}" tabindex="0" role="button"><div><b>${esc(a.label)}</b><small>${a.cat ? 'Uses a part' : a.mini ? TOOL_MINI[a.mini] : 'Free'}</small></div><span>›</span></div>`).join('')}</div>`;
  return h;
}
// Tap a part on the repair rig: see it and pick what to do with it. Uses the same fixes as the list below.
const SLOT_FIX = { gpu: ['reseat'], cpu: ['paste'], cooler: ['paste', 'cooler'], mobo: ['cmos', 'bios'], psu: ['psu', 'cables'], ram: ['ram'], drive: ['drive', 'os', 'cables'], net: ['net'], case: ['clean', 'cables'], fan: ['clean'], os: ['os'], rgb: [] };
function repairPartSheet(slot) {
  const j = G.activeJob(); if (!j || j.kind !== 'repair') return;
  openSheet(LABEL[slot] || 'Part', () => {
    const v = G.repairPC(j), p = slot === 'ram' ? v.ram[0] : slot === 'drive' ? v.drives[0] : slot === 'fan' ? (v.fans || [])[0] : v[slot];
    const acts = (SLOT_FIX[slot] || []).map(id => G.REPAIR_ACTIONS.find(a => a.id === id)).filter(Boolean);
    let h = p ? `<article class="pd"><div class="pd-head"><div class="pimg">${art(p)}</div><div class="pd-title"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div></div></article>` : `<p class="muted">Nothing is fitted here.</p>`;
    h += j.rep.fixed ? '<p class="muted small">This PC is already repaired. Power it on to check it.</p>' : '<h4>What do you want to do?</h4>';
    if (!j.rep.fixed) h += acts.length ? `<div class="slots">${acts.map(a => `<div class="slot on" data-act="fix" data-id="${a.id}" tabindex="0" role="button"><div><b>${esc(a.label)}</b><small>${a.cat ? 'Buy new or use a part from your rack' : a.mini ? 'Mini-game' : 'Free'}</small></div><span>›</span></div>`).join('')}</div>` : '<p class="muted small">Nothing to fix on this part.</p>';
    if (p) h += `<button class="btn wide" data-act="info" data-id="${p.id}">Market &amp; specs</button>`;
    return h;
  });
}
const FAULT_BOOT = {
  gpu_unseated: { patch: v => ({ ...v, gpu: null, cpu: { ...v.cpu, igpu: false } }) }, ram_fault: { patch: v => ({ ...v, ram: [] }) },
  psu_dead: { f: { code: 'NOPSU', title: 'Completely dead', hint: 'No lights and no fan. The power supply gives no power.' } },
  ssd_fail: { f: { code: 'NODRIVE', title: 'No boot device', hint: 'The drive is not detected.' } },
  os_corrupt: { f: { code: 'DEAD', title: 'Blue screen loop', hint: 'It reaches the logo, then blue-screens again and again.' } },
  dust: { f: { code: 'POSTERR', title: 'CPU over temperature', hint: 'The fans roar at full speed and the CPU hits 96 °C. Dust traps the heat.' } },
  dry_paste: { f: { code: 'POSTERR', title: 'CPU over temperature', hint: 'The CPU reaches 99 °C within a minute. The cooler has poor contact.' } },
  fan_dead: { f: { code: 'POSTERR', title: 'CPU fan error', hint: 'The cooler fan is not spinning. Shutting down to protect the chip.' } },
  cmos: { f: { code: 'POSTERR', title: 'CMOS checksum error', hint: 'BIOS settings were lost and the clock was reset.' } },
  loose_cables: { f: { code: 'POSTERR', title: 'Drive link lost', hint: 'A SATA cable is loose. The drive drops out when the case is bumped.' } },
  bios_old: { f: { code: 'POSTERR', title: 'CPU not recognised', hint: 'The BIOS is too old for this processor.' } },
  net_dead: { f: { code: 'POSTERR', title: 'Wi-Fi adapter not found', hint: 'The PC starts, but the wireless card is dead.' } },
};
async function runRepairBoot() {
  const j = G.activeJob(); if (!j || j.kind !== 'repair') return;
  let v = G.repairPC(j), r = { ok: true }; audio.play('pcstart');
  if (!j.rep.fixed) { const fb = FAULT_BOOT[j.fault] || {}; if (fb.patch) { v = fb.patch(v); r = { ok: false, failure: { code: 'NOGPU', title: 'Fault', hint: '' } }; } if (fb.f) r = { ok: false, failure: fb.f }; if (fb.patch && j.fault === 'ram_fault') r.failure.code = 'NORAM'; }
  await bootScreen({ v, r, install: false, speed: 500 });
  if (r.ok) { G.testRepair(); G.sfx('success'); } else G.sfx('crash');
  render();
}

// ---------- SHOP ----------
function shopList() {
  const S = G.get(), v = G.view();
  let items = byCat(ui.cat).filter(p => !ui.q || p.name.toLowerCase().includes(ui.q.toLowerCase()));
  const wc = new Map(); const why0 = p => (MULTI.includes(ui.cat) || ['case', 'mobo', 'cpu', 'cooler', 'gpu', 'psu', 'net', 'rgb', 'os'].includes(ui.cat) ? fitReason(v, ui.cat, p) : null); const why = p => { if (!wc.has(p.id)) wc.set(p.id, why0(p)); return wc.get(p.id); };
  const anyBuild = SLOTS.some(s => (MULTI.includes(s) ? v[{ drive: 'drives', fan: 'fans' }[s] || s].length : v[s]));
  if (ui.fit && anyBuild) items = items.filter(p => !why(p));
  const key = { price: p => G.priceUSD(p.id), name: p => p.name, perf: p => -(p.perf || p.gb || p.watts || p.rating || p.maxGpu || p.bonus || p.level || p.grade || 0) }[ui.sort];
  items.sort((a, b) => (key(a) > key(b) ? 1 : -1));
  const total = items.length, lim = ui.lim || 24; items = items.slice(0, lim);
  const more = total > lim ? `<button class="btn wide" data-act="showmore">Show more (${total - lim} left)</button>` : '';
  return items.map(p => {
    const own = S.inv.filter(i => i.pid === p.id).length, tr = G.trend(p.id), r = anyBuild && ui.cat !== 'paste' ? why(p) : null;
    return `<article class="part"><div class="pimg">${art(p)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small>${anyBuild && ui.cat !== 'paste' ? `<small class="${r ? 'bad' : 'good'}">${r ? esc(r) : 'Fits your build'}</small>` : ''}${own ? `<small class="muted">You own ${own}</small>` : ''}</div><div class="pbuy"><b>${esc(G.fmt(G.priceUSD(p.id)))}</b>${tr ? `<small class="${tr > 0 ? 'bad' : 'good'}">${tr > 0 ? 'Up' : 'Down'} ${Math.abs(tr).toFixed(0)}</small>` : ''}<div class="mini-row"><button class="icon-btn sm" data-act="info" data-id="${p.id}" aria-label="Details">${ico('info')}</button><button class="btn buy sm" data-act="buy" data-id="${p.id}">Buy</button></div></div></article>`;
  }).join('') + more || '<p class="muted">Nothing matches.</p>';
}
function usedView() {
  const list = G.usedList(), S = G.get();
  return `<p class="muted small">Second-hand parts at a discount. About 1 in 5 is dead. Pay ${G.fmt0(12)} to test a part before you buy. New listings appear every game day.</p>` + (list.map(l => {
    const p = BY_ID[l.pid], tested = S.used.tested[l.id];
    return `<article class="part"><div class="pimg">${art(p)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small><small class="muted">Condition ${l.cond}%</small>${tested ? `<small class="${l.bad ? 'bad' : 'good'}">${l.bad ? '✗ Tested: defective' : '✓ Tested: works'}</small>` : ''}</div><div class="pbuy"><b>${esc(G.fmt(l.price))}</b><div class="mini-row">${tested ? '' : `<button class="btn sm" data-act="testused" data-id="${l.id}">Test ${G.fmt0(12)}</button>`}<button class="btn buy sm" data-act="buyused" data-id="${l.id}">Buy</button></div></div></article>`;
  }).join('') || '<p class="muted">Sold out. Check back soon.</p>');
}
function shopView() {
  const seg = `<div class="seg">${[['new', 'New parts'], ['used', 'Used market']].map(([k, l]) => `<button data-act="shopmode" data-v="${k}" class="${ui.shop === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (ui.shop === 'used') return seg + usedView();
  return seg + `<div class="chips" role="tablist">${CATS.map(c => `<button class="cat ${ui.cat === c.id ? 'on' : ''}" data-act="cat" data-v="${c.id}">${ico(c.id)}${c.label}</button>`).join('')}</div>
  <div class="tools-row"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search parts" value="${esc(ui.q)}" aria-label="Search parts"><select id="sort" aria-label="Sort"><option value="price" ${ui.sort === 'price' ? 'selected' : ''}>Price</option><option value="perf" ${ui.sort === 'perf' ? 'selected' : ''}>Power</option><option value="name" ${ui.sort === 'name' ? 'selected' : ''}>Name</option></select></div>
  <label class="check-row"><input type="checkbox" id="fit" ${ui.fit ? 'checked' : ''}> Only parts that fit my current build</label><div id="plist">${shopList()}</div><p class="muted small">Prices move with the in-game market. Check News for why.</p>`;
}

// ---------- MORE ----------
const MORE_GROUPS = [
  ['Your shop', [['inv', 'Inventory', 'box'], ['garage', 'PC storage', 'cpu'], ['story', 'Story', 'star'], ['up', 'Workshop', 'tool'], ['quests', 'Quests', 'star'], ['hall', 'Hall of fame', 'cup'], ['stats', 'Progress', 'chart']]],
  ['Market', [['news', 'News', 'news'], ['market', 'Market desk', 'chart'], ['black', 'Black market', 'mask']]],
  ['Money', [['bank', 'Bank', 'bank'], ['contracts', 'Contracts', 'contract'], ['mine', 'Mining room', 'cpu'], ['ai', 'AI Lab', 'brain']]],
  ['App', [['settings', 'Settings', 'gear']]],
];
const MORE_TITLE = Object.fromEntries([...MORE_GROUPS.flatMap(g => g[1]).map(([k, l]) => [k, l]), ['settings', 'Settings'], ['inbox', 'Inbox']]);
function moreView() {
  if (!ui.more) {
    return MORE_GROUPS.map(([g, items]) => `<h3 class="sec">${g}</h3><div class="tiles">${items.map(([k, l, i]) => `<button class="tile" data-act="moretab" data-v="${k}">${ico(i)}<span>${l}</span>${(k === 'quests' && G.questsDone()) ? '<em class="dotb"></em>' : ''}</button>`).join('')}</div>`).join('') + `<p class="hint"></p>`;
  }
  const views = { garage: garageView, inv: invView, up: upView, mine: mineView, quests: questsView, hall: hallView, market: marketView, stats: statsView, settings: settingsView, news: newsView, inbox: inboxView, ...SC.views };
  return `<div class="subhead"><button class="icon-btn" data-act="subback" aria-label="Back">${ico('back')}</button><h2>${esc(MORE_TITLE[ui.more] || '')}</h2></div>` + (views[ui.more] || (() => ''))();
}
function invView() {
  const S = G.get();
  if (!S.inv.length) return card('<h3>Your rack is empty</h3><p class="muted">Buy parts in the shop. Parts you own show up here and can be installed on the bench.</p>');
  let h = `<p class="muted small">Rack ${S.inv.length}/${G.rackCap()}</p>`;
  for (const c of CATS) {
    const its = S.inv.filter(i => BY_ID[i.pid].cat === c.id); if (!its.length) continue;
    h += `<h3 class="sec">${c.label}</h3>` + its.map(i => { const p = BY_ID[i.pid], inst = G.isInstalled(i.uid); return `<article class="part"><div class="pimg">${art(p)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small><small class="muted">Condition ${Math.round(i.cond)}%${inst ? ' · installed' : ''}</small></div><div class="pbuy"><b>${esc(G.fmt(G.sellUSD(i)))}</b><button class="btn sm" data-act="sell" data-id="${i.uid}" ${inst ? 'disabled' : ''}>Sell</button></div></article>`; }).join('');
  }
  return h;
}
function upView() {
  const S = G.get(); let h = '<h3 class="sec">Workshop</h3>';
  for (const [k, u] of Object.entries(G.UPG)) {
    if (k === 'mine') continue;
    const lv = S.up[k], maxed = lv >= u.max;
    h += card(`<div class="row"><div><h3>${u.name} <small class="muted">Lv ${lv}/${u.max}</small></h3><p class="muted small">${u.desc}</p></div><button class="btn buy" data-act="upgrade" data-id="${k}" ${maxed ? 'disabled' : ''}>${maxed ? 'Maxed' : esc(G.fmt0(u.costs[lv]))}</button></div>`);
  }
  h += `<h3 class="sec">Staff <small class="muted">earn while you're away (up to 6 h)</small></h3>`;
  h += G.TECHS.map((t, i) => card(`<div class="row"><div><h3>${t.name} <small class="muted">×${S.techs[i]}</small></h3><p class="muted small">+${esc(G.fmt0(t.rate))}/min each · needs level ${t.lvl}</p></div><button class="btn buy" data-act="hire" data-id="${i}" ${G.level() < t.lvl || S.techs[i] >= 8 ? 'disabled' : ''}>${esc(G.fmt0(G.techCost(i)))}</button></div>`)).join('');
  h += `<h3 class="sec">Decor</h3>` + G.DECOR.map(d => card(`<div class="row"><div><h3>${d.name}</h3><p class="muted small">${d.bonus}</p></div>${S.decor[d.id] ? chip('Owned') : `<button class="btn buy" data-act="decor" data-id="${d.id}">${esc(G.fmt0(d.cost))}</button>`}</div>`)).join('');
  return h;
}

// ---------- PC storage + PC picker ----------
let pickCtx = null;
function pcRow(info, j, id, label, extra = '') {
  const req = j ? `<div class="reqhead"><span>${info.met} of ${info.tot} requirements met</span></div>` : '';
  const state = !info.stable ? chip('Not stable', 'warn') : info.pending ? chip('Assembly pending', 'warn') : chip('Ready', 'good');
  return card(`<div class="row"><div><h3>${esc(label)}</h3><p class="muted small">${esc(info.name)}</p></div>${state}</div>
    <p class="muted small">${info.ram} GB RAM · ${info.sto >= 1000 ? (info.sto / 1000) + ' TB' : info.sto + ' GB'} storage · ${esc(info.os)}${info.score ? ' · score ' + info.score : ''}</p>
    <div class="row"><small class="muted">Parts ${esc(G.fmt(info.cost))}</small><b>${info.stable ? 'Worth ' + esc(G.fmt(info.val)) : 'No value yet'}</b></div>${req}${extra}`, 'pccard');
}
function pcList(j) {
  const S = G.get(), out = [];
  if (G.buildUids().length) out.push({ id: 'bench', label: 'On your bench', info: G.pcInfo({ build: S.build, items: [] }, j) });
  for (const g of S.garage) out.push({ id: String(g.id), label: g.name, info: G.pcInfo(g, j) });
  return out;
}
/** Ask which PC to use: the bench PC or one from storage. */
function pickPC(title, verb, job, run, opts = {}) {
  const list = pcList(job);
  if (!list.length) return G.toast('No PC on the bench or in storage', 'bad');
  if (list.length === 1 && !opts.always) return run(list[0].id);
  pickCtx = { run, list };
  openSheet(title, () => `<p class="muted small">${esc(opts.hint || 'Choose which PC to use.')}</p>` + list.map(p => pcRow(p.info, job, p.id, p.label, `<button class="btn ${job && !p.info.ok ? '' : 'primary'} wide" data-act="pcpick" data-id="${p.id}">${esc(verb)}</button>`)).join(''));
}
function runOn(id, fn) { return id === 'bench' ? fn() : G.runStored(+id, fn); }

function scrapChoice(what, hasPC, run) {
  const cap = G.get().garage.length >= G.garageCap();
  openSheet(`Remove this ${what}?`, () => `<p class="muted small">${hasPC ? 'Choose what happens to the PC inside.' : 'This older ' + what + ' has no saved parts, so it can only be scrapped.'}</p><div class="slots">
    ${hasPC ? `<div class="slot on" data-act="scrap" data-v="dismantle" tabindex="0" role="button"><div><b>Dismantle</b><small>Every part goes back to your rack</small></div><span>›</span></div>
    <div class="slot ${cap ? '' : 'on'}" data-act="scrap" data-v="store" tabindex="0" role="button"><div><b>Store the PC</b><small>${cap ? 'PC storage is full' : 'Keep it whole in PC storage'}</small></div><span>›</span></div>` : ''}
    <div class="slot on" data-act="scrap" data-v="scrap" tabindex="0" role="button"><div><b>Scrap for good</b><small>The parts are lost</small></div><span>›</span></div></div>`);
  pickCtx = { run: how => run(how) };
}
function garageView() {
  const S = G.get(), j = G.activeJob(), jb = j && j.kind === 'build' ? j : null;
  let h = card(`<div class="row"><div><h3>PC storage <small class="muted">${S.garage.length}/${G.garageCap()} PCs</small></h3><p class="muted small">Keep finished PCs here so the bench stays free. Sell them, deliver them to an order, lease them to the AI Lab or put them in the mining room whenever you like. More rack upgrades give more room.</p></div></div>`);
  if (G.buildUids().length) h += card(`<p class="muted small">Your bench PC can be moved here from Tune &amp; finish, or right now:</p><button class="btn primary wide" data-act="gstore">Store the bench PC</button>`);
  h += S.garage.length ? S.garage.map(g => { const info = G.pcInfo(g, jb); return pcRow(info, jb, g.id, g.name, `<div class="btns wrap"><button class="btn" data-act="gbench" data-id="${g.id}">To bench</button><button class="btn" data-act="gsell" data-id="${g.id}" ${info.stable ? '' : 'disabled'}>Sell</button>${jb ? `<button class="btn gold" data-act="gdeliver" data-id="${g.id}">Deliver</button>` : ''}<button class="btn danger" data-act="gtake" data-id="${g.id}">Take apart</button></div>`); }).join('') : '<p class="muted">Nothing stored yet.</p>';
  return h;
}
function mineView() {
  const S = G.get(), u = G.UPG.mine, lv = S.up.mine, mood = G.cryptoMood(), tot = G.mineIncome();
  const state = mood > 1.2 ? 'Booming' : mood < 1 ? 'Slumping' : 'Steady';
  let h = card(`<div class="mineHead"><div><span class="ntag">Crypto market</span><h2>${state}</h2><p class="muted small">Coin price factor x${mood.toFixed(2)}. Rigs earn more when it booms and can lose money when power costs more than coins.</p></div><div class="mineStat"><b class="${tot > 0 ? 'good' : ''}">+${esc(G.fmt0(tot))}</b><small class="muted">per minute</small></div></div>`, 'minecard');
  h += card(`<div class="row"><div><h3>Room capacity <small class="muted">${S.miners.length}/${lv} rigs</small></h3><p class="muted small">${u.desc}. ${lv ? '' : 'Buy the room first.'}</p></div><button class="btn buy" data-act="upgrade" data-id="mine" ${lv >= u.max ? 'disabled' : ''}>${lv >= u.max ? 'Maxed' : esc(G.fmt0(u.costs[lv]))}</button></div><div class="mineSlots">${Array.from({ length: u.max }, (_, i) => `<i class="${i < S.miners.length ? 'run' : i < lv ? 'free' : 'lock'}"></i>`).join('')}</div>`);
  h += '<h3 class="sec">Running rigs</h3>';
  h += S.miners.length ? S.miners.map((m, i) => card(`<div class="row"><div><h3>${esc(m.name)}</h3><p class="muted small">${m.hash} hash · ${m.draw} W</p></div><div class="right"><b class="${G.minerIncome(m) > 0 ? 'good' : 'bad'}">+${esc(G.fmtRate(G.minerIncome(m)))}/min</b><button class="btn sm danger" data-act="stopmine" data-id="${i}">Remove</button></div></div>`)).join('') : '<p class="muted">No rigs yet.</p>';
  const ok = G.get().build && G.get().build.powered !== undefined;
  h += card(`<h3>Add a rig</h3><p class="muted small">Pick a PC from your bench or PC storage that has a graphics card. It stays inside the rig and earns passive income.</p><button class="btn primary" data-act="mine" ${S.miners.length >= lv ? 'disabled' : ''}>Add a PC to the mining room</button>`);
  return h;
}
function questsView() {
  const S = G.get(); G.ensureQuests();
  return `<p class="muted small">New quests every day. Rewards are cash and XP.</p>` + S.quests.list.map((q, i) => card(`<div class="row"><div><h3>${esc(q.text)}</h3><p class="muted small">Reward ${esc(G.fmt0(q.reward))} + 40 XP</p></div>${q.claimed ? chip('Done') : `<button class="btn ${q.prog >= q.goal ? 'gold' : ''}" data-act="quest" data-id="${i}" ${q.prog >= q.goal ? '' : 'disabled'}>Claim</button>`}</div>${bar(q.prog / q.goal * 100)}<small class="muted">${q.type === 'bench' || q.type === 'earn' ? Math.round(q.prog).toLocaleString() + ' / ' + q.goal.toLocaleString() : q.prog + ' / ' + q.goal}</small>`)).join('');
}
function hallView() {
  const S = G.get();
  return `<p class="muted small">Your best benchmarked builds. Save one from the benchmark results screen.</p>` + (S.hall.length ? S.hall.map((h, i) => card(`<div class="row"><div><h3>#${i + 1} ${esc(h.name)}</h3><p class="muted small">${esc(h.cpu || '')}<br>${esc(h.gpu || 'Integrated graphics')}</p></div><div class="score sm"><b>${h.score.toLocaleString()}</b><span>${rating(h.score)}</span></div></div>`)).join('') : card('<p class="muted">Nothing here yet. Benchmark a PC and save it.</p>'));
}
function spark(vals, w = 90, h = 26) {
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="${vals.map((x, i) => `${(i / (vals.length - 1)) * w},${h - 2 - ((x - mn) / r) * (h - 4)}`).join(' ')}"/></svg>`;
}

const DAYLBL = d => G.dateText(d);
function newsView() {
  G.markNewsSeen(); const d = G.day(), seen = d;
  const ev = G.marketEvents();
  let h = card(`<h3>Market now</h3>${ev.length ? ev.slice(0, 4).map(e => `<div class="nrow ${e.kind}"><span class="ndot"></span><div><b>${esc(e.title)}</b><small class="muted">${e.kind === 'up' ? 'Prices rising' : 'Prices falling'} · ends in about ${Math.max(1, e.end - d)} days</small></div></div>`).join('') : '<p class="muted">No big events. Prices are calm.</p>'}`);
  const up = G.upcoming().slice(0, 4);
  if (up.length) h += card(`<h3>Coming soon</h3>${up.map(p => `<div class="nrow launch"><span class="ndot"></span><div><b>${esc(p.name)}</b><small class="muted">${p.ann <= d ? `Launches in about ${p.launch - d} days` : `Rumoured · announcement in ${p.ann - d} days`}</small></div></div>`).join('')}`);
  h += '<h3 class="sec">Latest news</h3>' + G.news(40).map(n => `<article class="news ${n.tone}"><div class="nhead"><span class="ntag">${esc(n.tag)}</span><small class="muted">${DAYLBL(n.d)}</small></div><b>${esc(n.title)}</b><p class="muted small">${esc(n.body)}</p></article>`).join('');
  return h;
}
function inboxView() {
  IB.tick(); IB.markSeen(); const ms = IB.messages();
  if (!ms.length) return card('<h3>Inbox</h3><p class="muted">No messages yet. Customers write to you as your reputation grows. Check back in a few game days.</p>');
  return ms.map(m => {
    const head = `<div class="mhead"><b>${esc(m.from)}</b><small class="muted">${DAYLBL(m.d)}${m.done || m.type === 'sms' ? '' : ' · expires in ' + Math.max(0, m.exp - G.day()) + 'd'}</small></div>`;
    const tag = { want: 'Part request', advice: 'Advice', custom: 'Custom order', sms: 'Bank SMS' }[m.type];
    if (m.type === 'sms') return card(`${head}<span class="ntag ${/ALERT/.test(m.from) ? 'bad' : ''}">${tag}</span><p>${esc(curText(m.text))}</p>`, 'msg sms');
    if (m.done) return card(`${head}<span class="ntag">${tag}</span><p class="muted small">${esc(curText(m.result ? m.result.text : ''))}</p>`, 'msg done');
    let body = `<span class="ntag">${tag}</span><p>${esc(curText(m.text))}</p>`;
    if (m.type === 'want') {
      const mine = IB.matching(m);
      body += `<p class="muted small">Market price ${esc(G.fmt0(IB.marketPrice(m)))}. ${mine.length ? `You have ${mine.length} on your rack.` : 'You have none on your rack. Buy one in the Shop first.'}</p>`;
      if (mine.length) { const it = mine[0]; body += m.counter ? `<div class="btns"><button class="btn primary" data-act="ibtake" data-v="${m.id}" data-u="${it.uid}">Accept ${esc(G.fmt0(m.counter))}</button></div>` : ''; body += `<div class="btns"><button class="btn" data-act="iboffer" data-v="${m.id}" data-u="${it.uid}" data-m="1">Fair price</button><button class="btn" data-act="iboffer" data-v="${m.id}" data-u="${it.uid}" data-m="1.15">+15%</button><button class="btn" data-act="iboffer" data-v="${m.id}" data-u="${it.uid}" data-m="1.3">+30%</button></div>`; }
      else body += `<div class="btns"><button class="btn" data-act="shopfor" data-v="${m.cat}">Open shop</button></div>`;
      body += `<div class="btns"><button class="btn ghost" data-act="ibno" data-v="${m.id}">Decline</button></div>`;
    } else if (m.type === 'advice') {
      body += IB.options(m.id).map(o => `<div class="opt"><div><b>${esc(o.p.name)}</b><small class="muted">${o.tag} · ${esc(G.fmt0(G.priceUSD(o.p.id)))}</small></div><button class="btn sm primary" data-act="ibrec" data-v="${m.id}" data-p="${o.p.id}">Recommend</button></div>`).join('') + `<div class="btns"><button class="btn ghost" data-act="ibno" data-v="${m.id}">Skip</button></div>`;
    } else {
      body += `<div class="btns"><button class="btn primary" data-act="ibcustom" data-v="${m.id}">Accept order</button><button class="btn ghost" data-act="ibno" data-v="${m.id}">Decline</button></div>`;
    }
    return card(head + body, 'msg');
  }).join('');
}
function marketView() {
  const S = G.get(), d = G.day(), ev = G.marketEvent();
  const mk = ui.mk || 'movers', tabs = [['movers', 'Movers'], ['sellrack', 'Sell parts'], ['watch', 'Price watch']];
  let h = card(`<h3>Trading desk</h3><p>${ev ? esc(ev.text) : 'Calm market.'}</p><div class="btns wrap"><button class="btn" data-act="shopfor" data-v="${esc(ui.cat)}">Open the shop</button><button class="btn" data-act="usedgo">Used deals (${G.usedList().length})</button></div>`);
  h += `<div class="seg">${tabs.map(([k, l]) => `<button class="${mk === k ? 'on' : ''}" data-act="mktab" data-v="${k}">${l}</button>`).join('')}</div>`;
  const row = (p, hist, extra) => { const ch = hist[hist.length - 1] - hist[0], pc = hist[0] ? ch / hist[0] * 100 : 0; return `<article class="part"><div class="pinfo"><b>${esc(p.name)}</b><small class="${ch > 0 ? 'bad' : 'good'}">${ch >= 0 ? 'Up' : 'Down'} ${Math.abs(pc).toFixed(1)}% in ${hist.length - 1} days</small></div><div class="pbuy">${spark(hist)}<b>${esc(G.fmt(hist[hist.length - 1]))}</b>${extra}</div></article>`; };
  const hist = (p, n) => { const o = []; for (let i = n; i >= 0; i--) o.push(G.priceUSD(p.id, Math.max(0, d - i))); return o; };
  if (mk === 'movers') {
    const all = CATS.filter(c => !['os', 'paste', 'rgb'].includes(c.id)).flatMap(c => byCat(c.id)).filter(p => p.price >= 20 && released(p));
    const mv = all.map(p => { const o = G.priceUSD(p.id, Math.max(0, d - 7)), n = G.priceUSD(p.id); return { p, pc: o ? (n - o) / o : 0 }; }).sort((x, y) => x.pc - y.pc);
    const falls = mv.slice(0, 6), rises = mv.slice(-6).reverse();
    h += `<h3 class="sec">Falling prices <small class="muted">good time to buy</small></h3>` + falls.map(({ p }) => row(p, hist(p, 7), `<div class="mini-row"><button class="icon-btn sm" data-act="info" data-id="${p.id}" aria-label="Details">${ico('info')}</button><button class="btn sm buy" data-act="buy" data-id="${p.id}">Buy</button></div>`)).join('');
    h += `<h3 class="sec">Rising prices <small class="muted">good time to sell</small></h3>` + rises.map(({ p }) => { const mine = S.inv.filter(i => i.pid === p.id && !G.isInstalled(i.uid)); return row(p, hist(p, 7), mine.length ? `<div class="mini-row"><button class="icon-btn sm" data-act="info" data-id="${p.id}" aria-label="Details">${ico('info')}</button><button class="btn sm" data-act="sell" data-id="${mine[0].uid}">Sell mine</button></div>` : `<button class="icon-btn sm" data-act="info" data-id="${p.id}" aria-label="Details">${ico('info')}</button>`); }).join('');
  } else if (mk === 'sellrack') {
    const mine = S.inv.filter(i => !G.isInstalled(i.uid)).map(i => ({ i, p: BY_ID[i.pid], v: G.sellUSD(i) })).filter(x => x.p).sort((a, b) => b.v - a.v);
    h += mine.length ? `<p class="muted small">Parts in your rack, with what the market pays today. Condition and faults change the price.</p>` + mine.map(({ i, p, v }) => `<article class="part"><div class="pimg">${art(p)}</div><div class="pinfo"><b>${esc(p.name)}</b><small class="muted">${i.cond}% condition${i.bad ? ' · faulty' : ''}${i.hot ? ' · flagged' : ''}</small><small class="muted">New price ${esc(G.fmt(G.priceUSD(p.id)))}</small></div><div class="pbuy"><b>${esc(G.fmt(v))}</b><div class="mini-row"><button class="icon-btn sm" data-act="info" data-id="${p.id}" aria-label="Details">${ico('info')}</button><button class="btn sm" data-act="sell" data-id="${i.uid}">Sell</button></div></div></article>`).join('') : card('<p class="muted">Your rack has no loose parts to sell.</p>');
  } else {
    h += `<div class="chips">${CATS.filter(c => c.id !== 'os').map(c => `<button class="cat ${ui.cat === c.id ? 'on' : ''}" data-act="cat" data-v="${c.id}">${ico(c.id)}${c.label}</button>`).join('')}</div>`;
    h += byCat(ui.cat === 'os' ? 'gpu' : ui.cat).filter(p => released(p)).map(p => row(p, hist(p, 14), `<div class="mini-row"><button class="icon-btn sm" data-act="info" data-id="${p.id}" aria-label="Details">${ico('info')}</button><button class="btn sm buy" data-act="buy" data-id="${p.id}">Buy</button></div>`)).join('');
  }
  return h;
}
function statsView() {
  const S = G.get(), st = S.stats;
  return card(`<div class="grid3"><div><b>${st.built}</b><small>PCs built</small></div><div><b>${st.repaired}</b><small>Repairs</small></div><div><b>${st.best || '–'}</b><small>Best score</small></div><div><b>${esc(G.fmt0(st.earned))}</b><small>Earned</small></div><div><b>${st.pcsSold}</b><small>PCs sold</small></div><div><b>${st.burned}</b><small>Parts burned</small></div></div>`)
    + `<h3 class="sec">Achievements</h3>` + G.ACH.map(a => `<div class="ach ${S.ach[a.id] ? 'got' : ''}">${ico(S.ach[a.id] ? 'check' : 'lock')}<div><b>${a.name}</b><small>${a.desc}</small></div></div>`).join('');
}
const rangeRow = (label, key, val, extra = '') => `<label class="field">${label}: <b id="v-${key}">${Math.round(val * (key === 'scale' ? 1 : 100))}${key === 'scale' ? '%' : '%'}</b><input type="range" data-set="${key}" min="${key === 'scale' ? 85 : 0}" max="${key === 'scale' ? 125 : 100}" step="${key === 'scale' ? 5 : 5}" value="${Math.round(val * (key === 'scale' ? 1 : 100))}" ${extra}></label>`;
const toggle = (label, key, on, hint = '') => `<div class="row tg"><div><span>${label}</span>${hint ? `<small class="muted">${hint}</small>` : ''}</div><button class="btn sm ${on ? 'primary' : ''}" role="switch" aria-checked="${on}" data-act="toggle" data-v="${key}">${on ? 'On' : 'Off'}</button></div>`;
function settingsView() {
  const S = G.get(), s = S.settings;
  const sec = (ic, title, sub, body) => `<section class="card setsec"><header class="sethead"><span class="seti">${ico(ic)}</span><div><h3>${title}</h3><small class="muted">${sub}</small></div></header>${body}</section>`;
  const seg = (act, cur, opts) => `<div class="seg tight">${opts.map(([v, l]) => `<button data-act="${act}" data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  return `<div class="setprofile"><div class="lvlring" style="--p:${Math.round(G.xpInto()[0] / G.xpInto()[1] * 100)}"><b>${G.level()}</b></div><div><b>Rigsmith workshop</b><small class="muted">Level ${G.level()} · ${G.dateText(G.day())} · Version ${APP_VERSION}</small></div></div>`
    + sec('bell', 'Sound', 'Volume for effects and the built-in music', `${toggle('Sound effects', 'sound', s.sound)}${rangeRow('Effects volume', 'sfxVol', s.sfxVol)}${toggle('Music', 'music', s.music)}${rangeRow('Music volume', 'musicVol', s.musicVol)}${rangeRow('Master volume', 'master', s.master)}${toggle('Vibration', 'haptics', s.haptics, 'Haptic feedback on supported phones')}`)
    + sec('cash', 'Display', 'Currency', `<div class="row"><span>Currency</span>${seg('cur', s.cur, [['USD', 'USD $'], ['BDT', 'BDT ৳']])}</div>`)
    + sec('star', 'Gameplay', 'Prompts and help', `${toggle('Ask before dangerous actions', 'confirm', s.confirm, 'Take apart, scrap, reset')}${toggle('Show hints', 'hints', s.hints, 'Getting-started checklist')}<div class="btns"><button class="btn" data-act="howto">How to play</button><button class="btn" data-act="tutorial">Replay tutorial</button></div>`)
    + sec('box', 'Save data', 'Your progress lives on this phone. Export a compact code to back it up, then paste it on another phone.', `<div class="btns"><button class="btn" data-act="export">Export code</button><button class="btn" data-act="import">Import code</button></div><div class="btns"><button class="btn danger" data-act="reset">Reset game</button></div>`)
    + sec('chart', 'About', 'Rigsmith', `<p class="muted small">An original PC building and repair game. No ads. No purchases. Works offline.</p>`);
}
const views = { home: homeView, orders: ordersView, bench: benchView, shop: shopView, more: moreView };

// ---------- sheets / flows ----------
function pickerSheet(slot) {
  const S = G.get(), b = S.build, label = LABEL[slot], key = { drive: 'drives', fan: 'fans' };
  openSheet(label, () => {
    const v = G.view();
    const inst = MULTI.includes(slot) ? b[key[slot] || slot] : b[slot] ? [b[slot]] : [];
    let h = inst.length ? '<h4>Installed</h4>' + inst.map(u => { const p = G.invPart(u); return `<article class="part"><div class="pimg">${art(p)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div><div class="pbuy"><button class="btn sm danger" data-act="unslot" data-slot="${slot}" data-id="${u}">Remove</button></div></article>`; }).join('') : '';
    const own = S.inv.filter(i => BY_ID[i.pid].cat === slot && !G.isInstalled(i.uid));
    h += '<h4>In your rack</h4>';
    h += own.length ? own.map(i => { const p = G.partOf(i), r = fitReason(v, slot, p); return `<article class="part"><div class="pimg">${art(p)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small><small class="muted">Condition ${Math.round(i.cond)}%</small>${r ? `<small class="bad">${esc(r)}</small>` : '<small class="good">Fits</small>'}</div><div class="pbuy"><button class="btn primary sm" data-act="install" data-slot="${slot}" data-id="${i.uid}" ${r ? 'disabled' : ''}>Install</button></div></article>`; }).join('')
      : `<p class="muted">You don't own any ${label.toLowerCase()} parts.</p><button class="btn primary wide" data-act="shopfor" data-v="${slot}">Open the shop</button>`;
    const all = byCat(slot).map(p => ({ p, r: fitReason(v, slot, p) })).sort((x, y) => (!!x.r - !!y.r) || G.priceUSD(x.p.id) - G.priceUSD(y.p.id));
    const q = (ui.qb && ui.qb.slot === slot ? ui.qb.q : '').toLowerCase(); const list = (q ? all.filter(x => x.p.name.toLowerCase().includes(q)) : all).slice(0, 12);
    h += `<h4>Buy new</h4><input class="fld" id="qbq" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search ${esc(label.toLowerCase())}" value="${esc(q)}" data-slot="${slot}">`;
    h += list.length ? list.map(({ p, r }) => `<article class="part"><div class="pimg">${art(p)}</div><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small>${r ? `<small class="bad">${esc(r)}</small>` : '<small class="good">Fits your build</small>'}</div><div class="pbuy"><b>${esc(G.fmt(G.priceUSD(p.id)))}</b>${r ? `<button class="btn sm" data-act="buy" data-id="${p.id}">Buy</button>` : `<button class="btn primary sm" data-act="buyinst" data-slot="${slot}" data-id="${p.id}">Buy &amp; fit</button>`}</div></article>`).join('') : '<p class="muted small">Nothing matches.</p>';
    h += `<button class="btn wide" data-act="shopfor" data-v="${slot}">Open full shop</button>`;
    return h;
  });
}
// ---------- part detail sheet (tap a part on the rig) ----------
const KEYS = { drive: 'drives', fan: 'fans' };
const installedOf = slot => { const b = G.get().build; return MULTI.includes(slot) ? b[KEYS[slot] || slot].slice() : (b[slot] ? [b[slot]] : []); };
function facts(p, slot, v, t, draw) {
  const b = G.get().build, rows = [], add = (k, val) => { if (val !== undefined && val !== null && val !== '') rows.push([k, val]); };
  switch (slot) {
    case 'cpu': add('Socket', p.socket); add('Cores / threads', `${p.cores} / ${p.threads}`); add('Power (TDP)', p.tdp + ' W'); add('Gaming index', p.perf); add('Temperature', v.cooler ? t.cpu + ' °C' : 'No cooler'); add('Overclock', p.locked ? 'Locked' : '+' + Math.round(b.oc.cpu * 100) + '%'); break;
    case 'gpu': add('Memory', p.vram + ' GB'); add('Board power', p.power + ' W'); add('Length', p.len + ' mm' + (v.case ? ` (case allows ${v.case.maxGpu})` : '')); add('Graphics index', p.perf); add('Temperature', t.gpu + ' °C'); add('Overclock', '+' + Math.round(b.oc.gpu * 100) + '%'); break;
    case 'mobo': add('Socket', p.socket); add('Memory type', p.ram); add('Size', p.form); add('M.2 slots', p.m2); add('SATA ports', p.sata); add('Wi-Fi built in', p.wifi ? 'Yes' : 'No'); add('Overclocking', p.oc ? 'Yes' : 'No'); break;
    case 'ram': add('Type', p.type); add('Capacity', p.gb + ' GB'); add('Speed', p.mhz + ' MHz'); add('Total in this PC', totalRam(v) + ' GB'); break;
    case 'psu': add('Output', p.watts + ' W'); add('Efficiency', p.eff); add('Size', p.form); add('Current load', `${draw} W (${Math.round(draw / p.watts * 100)}%)`); break;
    case 'drive': add('Type', p.kind === 'NVME' ? 'NVMe SSD' : p.kind); add('Capacity', gb(p.gb)); add('Speed', p.speed + ' MB/s'); break;
    case 'cooler': add('Type', p.type === 'aio' ? 'Liquid (' + p.size + ' mm radiator)' : 'Air (' + p.size + ' mm tall)'); add('Cooling power', p.rating + ' W'); if (v.cpu) add('Your CPU produces', v.cpu.tdp + ' W'); break;
    case 'case': add('Fits boards', p.forms.join(', ')); add('Max graphics card', p.maxGpu + ' mm'); add('Fan mounts', p.fans); add('Fans fitted', (v.fans || []).length); add('Side panel', p.glass ? 'Glass' : 'Solid'); break;
    case 'fan': add('Size', '120 mm'); add('Heat removed', Math.round(p.bonus * 100) + '%'); add('Lighting', p.rgb ? 'RGB' : 'None'); add('Fans fitted', `${(v.fans || []).length} / ${v.case ? v.case.fans : '?'}`); break;
    case 'net': add('Standard', p.gen); break;
    case 'rgb': add('Style bonus', '+' + p.level); add('Colour', b.look.rgb); break;
    case 'os': add('Runs Windows games', p.win ? 'Yes' : 'Some run slower'); add('Licence', p.free ? 'Free' : 'Paid'); break;
  }
  return rows;
}
function warnings(p, slot, v, t, draw) {
  const w = [];
  if (slot === 'psu' && draw / p.watts > 0.85) w.push('Almost no headroom. A stronger PSU is safer.');
  if (slot === 'cpu' && v.cooler && t.cpu > 85) w.push('Running hot. Re-apply paste or fit a better cooler.');
  if (slot === 'gpu' && t.gpu > 85) w.push('Running hot. Add case fans or improve airflow.');
  if (slot === 'cooler' && v.cpu && p.rating < v.cpu.tdp) w.push('Weaker than the CPU needs. Expect throttling.');
  if (slot === 'gpu' && v.case && p.len > v.case.maxGpu - 15) w.push('Tight fit inside this case.');
  if (slot === 'case' && (v.fans || []).length < 2) w.push('Add case fans to help airflow.');
  return w;
}
const EXTRA = { cpu: [['tune', 'Overclock'], ['paste', 'Apply paste']], gpu: [['tune', 'Overclock']], cooler: [['paste', 'Apply paste']], case: [['cables', 'Cable management']], rgb: [['rgbpick', 'Change colour']], fan: [['rgbpick', 'Change colour']] };
function partItemCard(slot, uid) {
  const v = G.view(), t = thermals(v, G.benchExtra()), draw = G.buildDraw(), it = G.invItem(uid), p = G.invPart(uid); if (!p || !it) return '';
  const rows = facts(p, slot, v, t, draw), warn = warnings(p, slot, v, t, draw);
  const noPaste = slot === 'cpu' && !G.asmOf(G.get().build).paste; if (noPaste) warn.unshift('No thermal paste yet. Apply paste before you power on.');
  const extras = (EXTRA[slot] || []).filter(([a]) => !(a === 'rgbpick' && slot === 'fan' && !p.rgb));
  return `<article class="pd">
    <div class="pd-head"><div class="pimg">${art(p)}</div><div class="pd-title"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div><div class="pd-val"><b>${esc(G.fmt(G.sellUSD(it)))}</b><small>resale</small></div></div>
    <div class="pd-cond"><small>Condition</small>${bar(it.cond)}<small>${Math.round(it.cond)}%</small></div>
    <dl class="pd-facts">${rows.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
    ${warn.map(x => `<p class="pd-warn">${ico('info')}<span>${esc(x)}</span></p>`).join('')}
    <div class="pd-act">
      <button class="btn" data-act="replace" data-slot="${slot}">Replace</button>
      <button class="btn" data-act="unslot2" data-slot="${slot}" data-id="${uid}">Remove</button>
      <button class="btn" data-act="upgradeshop" data-slot="${slot}">Upgrades</button>
      <button class="btn" data-act="info" data-id="${p.id}">Market &amp; specs</button>
      ${extras.map(([a, l]) => a === 'paste' ? `<button class="btn ${G.asmOf(G.get().build).paste ? '' : 'primary'}" data-act="paste">${G.asmOf(G.get().build).paste ? 'Re-apply paste' : 'Apply paste'}</button>` : `<button class="btn" data-act="${a}">${l}</button>`).join('')}
      <button class="btn danger" data-act="sellinst" data-slot="${slot}" data-id="${uid}">Sell</button>
    </div></article>`;
}
function partSheet(slot) {
  if (!installedOf(slot).length) return pickerSheet(slot);
  openSheet(LABEL[slot], () => {
    const ups = installedOf(slot); if (!ups.length) return `<p class="muted">Nothing installed.</p><button class="btn primary wide" data-act="replace" data-slot="${slot}">Install one</button>`;
    return ups.map(u => partItemCard(slot, u)).join('') + (MULTI.includes(slot) ? `<button class="btn primary wide" data-act="replace" data-slot="${slot}">Add another</button>` : '');
  });
}

function infoSheet(pid) {
  const p = BY_ID[pid], v = G.view(), d = G.day();
  const rows = []; const add = (k, val) => rows.push([k, val]);
  Object.entries(p).forEach(([k, val]) => { if (['id', 'cat', 'name', 'price', 'color'].includes(k)) return; add(k, Array.isArray(val) ? val.join(', ') : typeof val === 'boolean' ? (val ? 'Yes' : 'No') : val); });
  const METRIC = { cpu: ['perf', 'Gaming index'], gpu: ['perf', 'Graphics index'], ram: ['gb', 'GB'], psu: ['watts', 'Watts'], drive: ['speed', 'MB/s'], cooler: ['rating', 'Watts held'], fan: ['bonus', 'Airflow'], case: ['airflow', 'Airflow (lower is better)'], mobo: ['m2', 'M.2 slots'] };
  let cmp = ''; const m = METRIC[p.cat];
  if (m) { const cur = MULTI.includes(p.cat) ? null : v[p.cat]; if (cur && cur.id !== p.id && cur[m[0]]) { const diff = (p[m[0]] - cur[m[0]]) / cur[m[0]] * 100; cmp = `<p class="${(p.cat === 'case' ? diff < 0 : diff > 0) ? 'good' : 'bad'}">${diff > 0 ? '+' : ''}${diff.toFixed(0)}% ${m[1]} vs your ${esc(cur.name)}</p>`; } }
  const hist = []; for (let i = 14; i >= 0; i--) hist.push(G.priceUSD(pid, Math.max(0, d - i)));
  openSheet(p.name, () => `<div class="row"><div><h3>${esc(G.fmt(G.priceUSD(pid)))}</h3><small class="muted">15-day price trend</small></div>${spark(hist, 120, 34)}</div>${cmp}<table class="fps">${rows.map(([k, x]) => `<tr><td>${esc(k)}</td><td>${esc(x)}</td></tr>`).join('')}</table><button class="btn primary wide" data-act="buy" data-id="${pid}">Buy</button>`);
}
async function runBoot() {
  const S = G.get(), v = G.view(), ex = G.benchExtra(), r = boot(v, ex); S.build.powered = false; audio.play('pcstart');
  G.setLeds(ledState(r, v)); render();
  const speed = v.drives.length ? Math.max(...v.drives.map(d => d.speed)) : 100;
  const osApi = { owned: G.osOwned, shop: G.osShop, fmt: G.fmt, buy: pid => { if (!G.buy(pid)) return null; const it = S.inv[S.inv.length - 1]; return it && it.pid === pid ? it.uid : null; }, set: uid => G.setOS(uid) };
  const install = r.ok && !!v.os && S.build.osOk !== v.os.id;
  await bootScreen({ v, r, install, speed, bios: S.build.bios, osApi });
  const v2 = G.view(); const ok = r.ok && !!v2.os;
  S.build.powered = ok; if (!ok) G.setLeds(ledState(r.ok ? { ok: false, failure: { code: 'POSTERR' } } : r, v2));
  if (ok) { S.build.osOk = v2.os.id; G.noteBoot(); G.sfx('success'); } else G.sfx('crash');
  G.save(); render();
}
const chart = (a, b) => lineChart([{ name: 'CPU', color: '#22d3ee', data: a }, { name: 'GPU', color: '#ff9f43', dash: true, data: b }], { max: 110, unit: '°C', suffix: '°', limit: { v: 90, label: 'Throttle 90°' }, xTicks: ['0s', '', 'Test time'], title: 'Temperatures' });
function runBench() {
  if (G.asmPending().length) { G.sfx('err'); asmSheet(); return; }
  const S = G.get(), v = G.view(), ex = G.benchExtra(); const pre = boot(v, ex);
  if (!pre.ok) { G.toast(pre.failure.title + ': ' + pre.failure.hint, 'bad'); G.sfx('err'); return; }
  let p = 0, res = null; const tc = [], tg = [], target = thermals(v, ex);
  const phases = ['Warming up', 'Stressing CPU', 'Rendering test scene', 'Running game suite', 'Collecting results'];
  openSheet('Benchmark', () => res ? benchResult(res) : `<p>${phases[Math.min(phases.length - 1, Math.floor(p / 20))]}…</p>${bar(p)}${chart(tc, tg)}`);
  const iv = setInterval(() => {
    if (!sheet) return clearInterval(iv);
    p += 4; G.sfx('post'); const k = 1 - Math.exp(-p / 30);
    tc.push(Math.min(105, 28 + (target.cpu - 28) * k + Math.random() * 1.5)); tg.push(Math.min(105, 30 + (target.gpu - 30) * k + Math.random() * 1.5));
    if (p >= 100) {
      clearInterval(iv); res = benchmark(v, ex); res.hist = { tc: tc.slice(), tg: tg.slice() }; S.build.powered = res.outcome === 'stable'; lastBench = { res, v };
      if (res.outcome === 'stable') { S.stats.best = Math.max(S.stats.best, res.score); G.questEvent('bench', res.score); G.sfx('cash'); }
      else if (res.outcome === 'burnout') { G.sfx('pop'); S.stats.burned++; const slot = res.culprit; const uid = S.build[slot]; if (uid) { G.remove(slot, uid); S.inv = S.inv.filter(i => i.uid !== uid); } }
      else { G.sfx('crash'); S.stats.crashes++; }
      G.check(); G.save();
    }
    paintSheet();
  }, 90);
}
function benchResult(r) {
  if (r.outcome !== 'stable') {
    const m = { crash: ['Blue screen', `The overclock was unstable. Lower the ${r.culprit.toUpperCase()} offset.`], overheat: ['Thermal shutdown', 'Something hit 100 °C. Add fans, improve the cooler, re-apply paste, or lower the overclock.'], psu: ['Power supply tripped', `The load needs about ${r.draw} W. Fit a stronger PSU.`], burnout: ['Smoke! A part burned out', `Your ${r.culprit.toUpperCase()} was pushed far past its limit and died. It has been removed from your rack.`] }[r.outcome];
    return `<div class="result bad"><h3>${m[0]}</h3><p>${m[1]}</p></div><button class="btn primary wide" data-act="close">OK</button>`;
  }
  const rows = GAMES.map(g => `<tr><td>${g.name}</td>${[1080, 1440, 2160].map(x => `<td class="${r.fps[g.id][x] >= 60 ? 'good' : r.fps[g.id][x] < 30 ? 'bad' : ''}">${r.fps[g.id][x]}</td>`).join('')}</tr>`).join('');
  return `<div class="score"><small>Rigmark score</small><b>${r.score.toLocaleString()}</b><span>${rating(r.score)}</span></div><div class="stats"><div><small>CPU temp</small><b>${r.temps.cpu}°</b></div><div><small>GPU temp</small><b>${r.temps.gpu}°</b></div><div><small>Draw</small><b>${r.draw} W</b></div><div><small>Boot</small><b>${r.loadSec}s</b></div></div>${r.throttled ? '<p class="bad">Thermal throttling cost you performance.</p>' : ''}${r.hist ? '<h3 class="sec">Temperatures during the test</h3>' + lineChart([{ name: 'CPU', color: '#22d3ee', data: r.hist.tc }, { name: 'GPU', color: '#ff9f43', data: r.hist.tg, dash: true }], { max: 110, unit: '°C', suffix: '°', limit: { v: 90, label: 'Throttle 90°' }, xTicks: ['Start', '', 'End'], title: 'Temperatures' }) : ''}<h3 class="sec">Average frame rate at 1440p</h3>${barChart(GAMES.map(g => ({ label: g.name, value: r.fps[g.id][1440], color: r.fps[g.id][1440] >= 60 ? 'var(--success)' : r.fps[g.id][1440] < 30 ? 'var(--danger)' : 'var(--accent)' })), { marker: 60, suffix: ' fps', title: 'Frame rate at 1440p' })}<h3 class="sec">Frame times</h3>${barChart(GAMES.map(g => ({ label: g.name, value: Math.round(1000 / Math.max(1, r.fps[g.id][1440]) * 10) / 10, color: 'var(--muted)' })), { suffix: ' ms', title: 'Frame time in milliseconds' })}<table class="fps"><thead><tr><th>Game</th><th>1080p</th><th>1440p</th><th>4K</th></tr></thead><tbody>${rows}</tbody></table><div class="btns"><button class="btn" data-act="halls">Save to Hall</button><button class="btn primary" data-act="close">Done</button></div>`;
}
function tuneSheet() {
  const S = G.get(), b = S.build;
  openSheet('Overclock', () => {
    const v = G.view(); const cpuOk = v.cpu && !v.cpu.locked && v.mobo && v.mobo.oc;
    const why = !v.cpu ? 'Install a CPU first.' : v.cpu.locked ? 'This CPU is locked.' : !v.mobo.oc ? 'This motherboard cannot overclock.' : '';
    const t = thermals(v, G.benchExtra());
    return `<p class="muted small">Every chip is different. Push too far and it crashes. Push much too far and it burns out for good.</p>
    <label class="field">CPU offset: <b id="ocv-c">+${Math.round(b.oc.cpu * 100)}%</b><input type="range" min="0" max="15" step="1" value="${Math.round(b.oc.cpu * 100)}" data-oc="cpu" ${cpuOk ? '' : 'disabled'}></label>${cpuOk ? '' : `<p class="bad small">${why}</p>`}
    <label class="field">GPU offset: <b id="ocv-g">+${Math.round(b.oc.gpu * 100)}%</b><input type="range" min="0" max="15" step="1" value="${Math.round(b.oc.gpu * 100)}" data-oc="gpu" ${v.gpu ? '' : 'disabled'}></label>
    <div class="stats"><div><small>Draw</small><b>${G.buildDraw()} W</b></div><div><small>CPU °C</small><b>${v.cpu ? t.cpu : '–'}</b></div><div><small>GPU °C</small><b>${v.gpu ? t.gpu : '–'}</b></div></div><button class="btn primary wide" data-act="bench-run">Stress test</button>`;
  });
}
function finishSheet() {
  openSheet('Tune & finish', () => { const b = G.get().build; return `<div class="slots">
    <div class="slot on" data-act="tune" tabindex="0" role="button"><div><b>Overclock</b><small>CPU and GPU offsets, stress test</small></div><span>›</span></div>
    <div class="slot on" data-act="rgbpick" tabindex="0" role="button"><div><b>Lighting colour</b><small>Needs RGB fans or a lighting kit</small></div><span>›</span></div>
    <div class="slot on" data-act="sellpc" tabindex="0" role="button"><div><b>Sell this PC</b><small>Needs a stable benchmark</small></div><span>›</span></div>
    <div class="slot on" data-act="gstore" tabindex="0" role="button"><div><b>Store this PC</b><small>Keep it in PC storage to sell or deliver later</small></div><span>›</span></div>
    <div class="slot on" data-act="mine" tabindex="0" role="button"><div><b>Move to mining room</b><small>Passive income, needs a graphics card</small></div><span>›</span></div>
    <div class="slot on" data-act="teardown" tabindex="0" role="button"><div><b>Take everything apart</b><small>Parts return to your rack</small></div><span>›</span></div></div>`; });
}
function rgbSheet() {
  const cols = ['#00e5ff', '#ff4fd8', '#22d3ee', '#3ddc97', '#ff4d4d', '#a78bfa', '#ffffff', '#5b8cff'];
  openSheet('Lighting colour', () => `<div class="swatches big">${cols.map(c => `<button class="swatch ${G.get().build.look.rgb === c ? 'on' : ''}" style="background:${c}" data-act="rgbset" data-v="${c}" aria-label="colour ${c}"></button>`).join('')}</div><label class="field">Custom<input type="color" id="rgbc" value="${G.get().build.look.rgb}"></label><p class="muted small">RGB fans and lighting kits glow in this colour when the PC is on.</p>`);
}
const cableSet = () => { const v = G.view(); return { gpu: !!v.gpu, sata: v.drives.some(d => d.kind !== 'NVME') }; };
async function pasteFlow() {
  const S = G.get(); closeSheet(); if (!S.build.cpu) return G.toast('Install a CPU first', 'warn');
  const opts = { have: G.hasPaste(), options: G.pasteShop().map(o => ({ pid: o.pid, name: o.name, price: G.fmt(o.price) })), buy: pid => G.buy(pid) };
  const q = await playPaste(opts); if (q < 0) return; const had = true, r = G.applyPaste(q); if (!r) return render(); G.sfx('success');
  G.toast(r > 0.95 ? 'Perfect paste job' : had ? 'Premium paste applied' : 'Paste applied', 'good'); render();
}
async function asmFlow(id) {
  closeSheet(); let q = -1;
  if (id === 'paste') return pasteFlow();
  if (id === 'screws') q = await playScrews(); else if (id === 'cables') q = await playCables(cableSet());
  if (q < 0) return; G.doneAsm(id, q); G.sfx('success');
  const left = G.asmPending().length; G.toast(left ? `Done. ${left} step${left > 1 ? 's' : ''} left` : 'Assembly complete', 'good'); render();
}
function asmSheet() { openSheet('Finish the assembly', () => `<p class="muted small">A PC will not start until it is put together properly.</p><ul class="asmlist">${G.asmPending().map(x => `<li><span class="dot">${ico('tool')}</span><div><b>${x.label}</b><small class="muted">${x.hint}</small></div><button class="btn sm primary" data-act="asm" data-v="${x.id}">Start</button></li>`).join('')}</ul>`); }
async function cablesFlow() { closeSheet(); const q = await playCables(cableSet()); if (q < 0) return; G.setTidy(q); G.toast(q > 0.8 ? 'Beautifully tidy' : 'Cables tidied', 'good'); }
function repairPick(actionId) {
  const a = G.REPAIR_ACTIONS.find(x => x.id === actionId), S = G.get(); const cands = G.repairCandidates(a.cat);
  openSheet(a.label, () => {
    const own = S.inv.filter(i => BY_ID[i.pid].cat === a.cat && cands.some(c => c.id === i.pid) && !G.isInstalled(i.uid));
    let h = '<p class="muted small">The customer pays your parts back plus 15% if this is the real fault. Otherwise the part is on you.</p><h4>From your rack</h4>';
    h += own.length ? own.map(i => { const p = BY_ID[i.pid]; return `<article class="part"><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div><div class="pbuy"><button class="btn primary sm" data-act="usepart" data-id="${actionId}" data-uid="${i.uid}">Use</button></div></article>`; }).join('') : '<p class="muted">Nothing suitable in your rack.</p>';
    h += '<h4>Buy new</h4>' + cands.slice().sort((x, y) => G.priceUSD(x.id) - G.priceUSD(y.id)).slice(0, 6).map(p => `<article class="part"><div class="pinfo"><b>${esc(p.name)}</b><small>${esc(spec(p))}</small></div><div class="pbuy"><b>${esc(G.fmt(G.priceUSD(p.id)))}</b><button class="btn sm" data-act="usepart" data-id="${actionId}" data-pid="${p.id}">Buy &amp; fit</button></div></article>`).join('');
    return h;
  });
}
async function doFix(id, ref) {
  const a = G.REPAIR_ACTIONS.find(x => x.id === id), j = G.activeJob();
  closeSheet();
  const MINI = { dust: () => playDust(j.fault === 'dust' ? 1 : 0.4), paste: playPaste, screws: playScrews, cables: playCables, cmos: playCmos, flash: playFlash, socket: playSocket, ram: () => playRam('graphics card') };
  const BYID = { ram: () => playRam('memory stick'), net: () => playRam('Wi-Fi card'), drive: () => playRam('drive'), psu: playCables, cooler: playSocket, reseat: () => playRam('graphics card') };
  const run = a.mini ? MINI[a.mini] : BYID[a.id];
  if (run && !window.__skipMini) {
    const q = await run();
    if (q < 0) return; if (a.mini === 'dust' && q < 0.6) return G.toast('Still dusty. Give it another go', 'warn'); if (a.mini === 'paste' && q < 0.6) return G.toast('Bad paste job. Try again', 'warn');
  }
  const r = G.doRepair(id, ref || {});
  if (!r) return;
  if (!r.right) G.toast('That was not the fault. Keep investigating.', 'bad');
  else { G.toast('That did it. Power the PC on to check', 'good'); G.sfx('success'); }
  render();
}
const textSheet = (title, body, actionHtml = '') => openSheet(title, () => body + actionHtml);

// ---------- compact save codes: "RS1:" + deflate + base64url ----------
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const pipe = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
async function packSave(json) { if (typeof CompressionStream === 'undefined') throw new Error('no compression'); return 'RS1:' + b64(await pipe(new TextEncoder().encode(json), CompressionStream)); }
async function unpackSave(txt) {
  const t = String(txt || '').trim().replace(/\s+/g, ''); if (!t) throw new Error('Paste a code first');
  if (t.startsWith('{')) return String(txt).trim();
  if (!t.startsWith('RS1:')) throw new Error('Not a Rigsmith code');
  if (typeof DecompressionStream === 'undefined') throw new Error('This phone cannot read compressed codes');
  return new TextDecoder().decode(await pipe(unb64(t.slice(4)), DecompressionStream));
}
function howto() {
  textSheet('How to play', `<ol class="steps"><li><b>Orders:</b> accept a customer. The price they quote is your parts budget, and a bar on the bench shows what is left. Big deals can pay part of the money first. <b>Contracts</b> with companies need several PCs by a date.</li><li><b>Shop and Market desk:</b> buy parts, tap the <b>i</b> button for details. Prices rise and fall with the news (war, AI demand, economy, launches). The Market desk lists falling and rising prices and lets you sell loose parts. The news keeps the last two months.</li><li><b>Bench:</b> tap a slot or a board area to install. Compatibility matters: socket, RAM type, case size, GPU length, cooler height, PSU power. Fitting the motherboard or case opens the screw game, fitting a CPU opens thermal paste, and the cable game is done from the Assembly card. Replace those parts later and the step comes back.</li><li><b>Power on, then Benchmark.</b> Tune fans and RGB, overclock for speed (risk of crashes), and watch temperatures in the BIOS.</li><li><b>Deliver or keep:</b> deliver to the active order, sell for a market offer, or store the PC in <b>PC storage</b> (More). Delivery, selling, AI leasing and mining all let you pick the PC from the bench or storage.</li><li><b>Repair desk:</b> use diagnostics, then fix the real fault. Fixes open mini-games: dust, cables, RAM, CMOS battery, BIOS flash and CPU socket.</li><li><b>Money:</b> bank loans and cards (monthly statements, interest and fees), the <b>black market</b> (cheap and risky, hot parts bring heat and fines), <b>AI Lab</b> leasing (income = tokens per second x demand - power) and the <b>mining room</b>. Removing a node or rig can dismantle, store or scrap the PC.</li><li><b>Progress:</b> level up, daily quests, upgrades and staff. Settings has save export and import with a short compressed code.</li></ol><p class="muted small">Tip: the back button closes windows and steps back. On the home screen press it twice to exit.</p>`, '<button class="btn primary wide" data-act="close">Got it</button>');
}

// ---------- events ----------
const settingFlip = { sound: 1, music: 1, haptics: 1, reduceMotion: 1, intro: 1, confirm: 1, hints: 1 };
const SC = initScreens({ curText, art, card, chip, bar, esc, ico, openSheet, ask, closeSheet, render, pickPC, scrapChoice, runOn });
const acts = {
  ...SC.acts, bios_: SC.biosSheet, biossheet: () => SC.biosSheet(),
  close: () => closeSheet(), yes: () => { const f = pendingYes; closeSheet(); if (f) f(); },
  tab: e => go(e.v === 'more' ? { tab: 'more', more: null } : { tab: e.v }), benchtab: e => go({ bench: e.v }), moretab: e => go({ tab: 'more', more: e.v || null }), tutorial: () => { go({ tab: 'home', more: null }); setTimeout(TUT.start, 200); }, opensettings: () => go({ tab: 'more', more: 'settings' }), openinbox: () => go({ tab: 'more', more: 'inbox' }), shopmode: e => go({ shop: e.v }),
  ibtake: e => { IB.takeCounter(+e.v, e.u); render(); }, iboffer: e => { IB.offer(+e.v, e.u, +e.m); render(); }, ibno: e => { IB.decline(+e.v); render(); }, ibrec: e => { IB.recommend(+e.v, e.p); render(); }, ibcustom: e => { IB.acceptCustom(+e.v); render(); },
  goquests: () => go({ tab: 'more', more: 'quests' }),
  cat: e => { ui.cat = e.v; ui.lim = 24; render(); }, showmore: () => { ui.lim = (ui.lim || 24) + 24; render(); },
  shopfor: e => { closeSheet(); go({ tab: 'shop', shop: 'new', cat: e.v }); },
  buyinst: e => { const n0 = G.get().inv.length; if (!G.buy(e.id)) return; const it = G.get().inv[G.get().inv.length - 1]; if (it && G.install(e.slot, it.uid) !== false) G.toast('Bought and installed', 'good'); else G.toast('Bought. It is in your rack', 'info'); if (G.get().build && MULTI.includes(e.slot)) paintSheet(); else closeSheet(); render(); },
  buy: e => { if (G.buy(e.id)) G.toast('Bought ' + BY_ID[e.id].name, 'good'); },
  info: e => infoSheet(e.id),
  buyused: e => { if (G.buyUsed(e.id)) G.toast('Bought used part', 'good'); },
  testused: e => G.testUsed(e.id),
  sell: e => { G.sell(e.id); },
  accept: e => { if (G.accept(+e.id)) { const j = G.activeJob(); go({ tab: 'bench', bench: j.kind === 'repair' ? 'repair' : 'build' }); } },
  drop: () => ask('Drop this order?', (G.activeJob() && G.activeJob().advance) ? 'The customer leaves, you refund the advance and your reputation drops by 5.' : 'The customer leaves and your reputation drops by 3.', () => G.drop(), 'Drop it'),
  daily: () => { const n = G.claimDaily(); if (n) G.toast('Daily bonus: ' + G.fmt0(n), 'good'); },
  quest: e => G.claimQuest(+e.id),
  slot: e => partSheet(e.slot),
  replace: e => pickerSheet(e.slot),
  unslot2: e => { G.remove(e.slot, e.id); G.toast('Removed. It is back in your rack', 'info'); closeSheet(); },
  sellinst: e => { const it = G.invItem(e.id); if (!it) return; ask('Sell this part?', `You get ${G.fmt(G.sellUSD(it))} and it leaves your PC.`, () => { G.remove(e.slot, e.id); G.sell(e.id); closeSheet(); }, 'Sell'); },
  upgradeshop: e => { closeSheet(); go({ tab: 'shop', shop: 'new', cat: e.slot, sort: 'perf', q: '' }); },
  zin: () => zoomCenter(1.4), zout: () => zoomCenter(1 / 1.4), zfit: () => { Z.k = 1; Z.x = 0; Z.y = 0; applyZ(); },
  install: e => { if (G.install(e.slot, e.id)) closeSheet(); },
  unslot: e => { G.remove(e.slot, e.id); paintSheet(); },
  asm: e => asmFlow(e.v),
  reqtog: () => { ui.reqHide = !ui.reqHide; render(); },
  power: () => { if (G.asmPending().length) { G.sfx('err'); asmSheet(); return; } runBoot(); }, 'bench-run': () => runBench(), tune: () => tuneSheet(), finish: () => finishSheet(), paste: () => pasteFlow(), cables: () => cablesFlow(), rgbpick: () => rgbSheet(),
  rgbset: e => { G.setRgb(e.v); paintSheet(); },
  sellpc: () => { const v0 = G.get(); const info = G.pcInfo({ build: v0.build, items: [] }, null); if (!info.stable) return G.toast('Make the PC boot and pass a benchmark first', 'bad'); openSheet('Sell this PC', () => `<p><b>${esc(info.name)}</b></p><p class="muted small">Benchmark ${info.score} pts · ${esc(info.os)}</p><div class="card"><h3>Estimated value ${esc(G.fmt(info.val))}</h3></div>
    <button class="slot on" data-act="sellgo" data-m="quick"><div><b>Quick sale · ${esc(G.fmt(Math.round(info.val * 0.85)))}</b><small>Instant cash, fixed lower price</small></div><span>›</span></button>
    <button class="slot on" data-act="sellgo" data-m="std"><div><b>Standard offer · ${esc(G.fmt(info.val))}</b><small>Fair price, buyer may haggle a little</small></div><span>›</span></button>
    <button class="slot on" data-act="sellgo" data-m="top"><div><b>Enthusiast buyer · up to ${esc(G.fmt(Math.round(info.val * 1.12)))}</b><small>Best price, bigger chance of haggling</small></div><span>›</span></button>`); },
  sellgo: e => { const m = e.m || 'std'; closeSheet(); G.sellBuild(m); render(); },
  mine: () => pickPC('Mining room', 'Move here', null, id => ask('Move to mining room?', 'The PC stays inside the rig and earns passive income. You can take it back out later.', () => runOn(id, () => G.startMining()), 'Move it'), { always: true, hint: 'Pick the PC to put to work. It needs a graphics card and a stable benchmark.' }),
  stopmine: e => { const m = G.get().miners[+e.id]; if (!m) return; scrapChoice('rig', !!m.pc, how => G.stopMining(+e.id, how)); },
  subback: () => { if (!back()) go({ tab: 'more', more: null }); },
  mktab: e => { ui.mk = e.v; render(); },
  usedgo: () => go({ tab: 'shop', shop: 'used' }),
  scrap: e => { const c = pickCtx; closeSheet(); if (c) c.run(e.v); },
  pcpick: e => { const c = pickCtx; if (!c) return; closeSheet(); const id = e.id; c.run(id); },
  halls: () => { if (!lastBench || !lastBench.res || lastBench.res.outcome !== 'stable') return; const { res, v } = lastBench; if (lastBench.saved) { G.toast('Already in the Hall of fame', 'info'); return; } lastBench.saved = true; G.addHall(G.pcName(v), res.score, v); G.toast('Saved to the Hall of fame', 'good'); G.sfx('success'); closeSheet(); },
  gstore: () => { closeSheet(); G.storePC(); },
  gbench: e => G.unstorePC(+e.id) && go({ tab: 'bench' }),
  gsell: e => { const g = G.get().garage.find(x => x.id === +e.id); if (!g) return; const info = G.pcInfo(g, null); ask('Sell this PC?', `Estimated offer: ${G.fmt(info.val)}. All its parts go with it.`, () => G.runStored(g.id, () => G.sellBuild()), 'Sell'); },
  gdeliver: e => { if (G.runStored(+e.id, () => G.deliverBuild())) ui.tab = 'orders'; },
  gtake: e => ask('Take this PC apart?', 'Every part goes back to your rack.', () => G.dismantleStored(+e.id), 'Take apart'),
  teardown: () => { const f = () => G.teardown(); if (G.get().settings.confirm) ask('Take it apart?', 'Parts stay in your rack.', f, 'Take apart'); else f(); },
  deliver: () => { const j = G.activeJob(); if (!j || j.kind !== 'build') return; if (G.deliverBuild()) ui.bench = 'build'; },
  tool: e => G.useTool(e.id), advance: () => { G.askAdvance(); render(); },
  rpower: () => runRepairBoot(), rreturn: () => { const r = G.returnRepair(); if (r) { ui.bench = 'build'; openSheet('Customer is happy', () => `<div class="result good"><h3>${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</h3><p>Customer paid ${esc(G.fmt(r.pay))}.</p></div><button class="btn primary wide" data-act="close">Nice</button>`); } },
  fix: e => { const a = G.REPAIR_ACTIONS.find(x => x.id === e.id); if (a.cat) repairPick(e.id); else doFix(e.id); },
  usepart: e => doFix(e.id, e.uid ? { uid: e.uid } : { pid: e.pid }),
  upgrade: e => G.upgrade(e.id), hire: e => G.hire(+e.id), decor: e => G.buyDecor(e.id),
  cur: e => { G.get().settings.cur = e.v; G.save(); },
  accent: e => { G.get().settings.accent = e.v; applySettings(); G.save(); },
  toggle: e => { const s = G.get().settings; s[e.v] = !s[e.v]; applySettings(); G.save(); if (e.v === 'haptics' && s.haptics) buzz('level'); },
  howto: () => howto(),
  export: async () => { let code = G.exportSave(), packed = false; try { code = await packSave(code); packed = true; } catch {} textSheet('Export save', `<p class="muted small">${packed ? 'This code is compressed. Copy it and paste it in Import on any phone.' : 'Copy this text and keep it safe.'} ${Math.round(code.length / 1024)} KB.</p><textarea readonly rows="6" class="ta" id="exp">${esc(code)}</textarea>`, '<div class="btns"><button class="btn primary" data-act="copy">Copy code</button><button class="btn" data-act="shareSave">Share</button></div>'); },
  copy: async () => { const t = document.getElementById('exp'); try { await navigator.clipboard.writeText(t.value); G.toast('Code copied', 'good'); } catch { t.select(); G.toast('Select and copy the text', 'info'); } },
  shareSave: async () => { const t = document.getElementById('exp'), text = t.value; const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try { if (P) { await P.share({ title: 'Rigsmith save', text, dialogTitle: 'Share your save code' }); return; } if (navigator.share) { await navigator.share({ title: 'Rigsmith save', text }); return; } } catch (err) { if (err && /cancel|abort|dismiss/i.test(String(err.name || err.message || err))) return; }
    try { await navigator.clipboard.writeText(text); G.toast('Sharing is not available here. Code copied', 'info'); } catch { t.select(); G.toast('Select and copy the text', 'info'); } },
  import: () => textSheet('Import save', '<p class="muted small">Paste a Rigsmith code. This replaces your current progress.</p><textarea rows="6" class="ta" id="imp" placeholder="RS1:..."></textarea>', '<div class="btns"><button class="btn" data-act="pastesave">Paste</button><button class="btn primary" data-act="doimport">Import</button></div>'),
  pastesave: async () => { try { document.getElementById('imp').value = await navigator.clipboard.readText(); } catch { G.toast('Long-press the box and paste', 'info'); } },
  doimport: async () => { try { const raw = await unpackSave(document.getElementById('imp').value); G.importSave(raw); closeSheet(); applySettings(); G.toast('Save imported', 'good'); } catch (err) { G.toast(err.message || 'Invalid save', 'bad'); } },
  reset: () => ask('Erase all progress?', 'Your money, parts, orders and upgrades will be deleted. Settings are kept.', () => { G.reset(); G.toast('Fresh start'); }, 'Erase'),
};
const lastTap = new Map();
const ONCE = new Set(['coaccept', 'codeliver', 'codrop', 'buy', 'buyinst', 'buyused', 'bmbuy', 'sell', 'fence', 'sellinst', 'install', 'usepart', 'accept', 'deliver', 'daily', 'quest', 'conclaim', 'loan', 'repay', 'cardapply', 'cardpay', 'upgrade', 'hire', 'decor', 'ibtake', 'iboffer', 'ibno', 'ibrec', 'ibcustom', 'asm', 'rreturn', 'advance', 'launder', 'nodestart', 'nodestop', 'bmjob', 'amtok', 'testused', 'sellpc', 'mine', 'pcpick', 'gstore', 'gbench', 'gsell', 'gdeliver', 'gtake', 'scrap', 'yes', 'doimport', 'driver']);
document.addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-slot]'); if (!t) return;
  if (t.dataset.act) {
    const f = acts[t.dataset.act]; if (!f) return;
    // one tap, one action: a slow screen must never turn a second tap into a second purchase
    const d = t.dataset, key = [d.act, d.id, d.v, d.slot, d.u, d.p, d.uid, d.pid].join('|'), now = Date.now(), gap = ONCE.has(d.act) ? 900 : 0;
    if (gap && now - (lastTap.get(key) || 0) < gap) { e.preventDefault(); return; }
    lastTap.set(key, now); if (lastTap.size > 60) lastTap.delete(lastTap.keys().next().value);
    if (ONCE.has(d.act) && t.classList) { t.classList.add('busy'); setTimeout(() => t.classList && t.classList.remove('busy'), 700); }
    try { f({ ...d }); } catch (err) { console.error(err); G.toast('Something went wrong. Try again', 'bad'); render(); }
    setTimeout(() => G.sfx('tap'), 0);
    return;
  }
  if (t.dataset.slot && t.closest('.rig')) { if (t.closest('[data-repair]')) repairPartSheet(t.dataset.slot); else partSheet(t.dataset.slot); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.slot')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape') back();
  if (e.key === 'Enter' && e.target.matches && e.target.matches('#q, #qbq')) {
    e.preventDefault(); const t = e.target;
    if (t.id === 'qbq') { ui.qb = { slot: t.dataset.slot, q: t.value }; t.blur(); paintSheet(); } else { ui.q = t.value; document.getElementById('plist').innerHTML = shopList(); t.blur(); }
  } });
document.addEventListener('focusin', e => { const t = e.target; if (t && t.id === 'q' && t.value) { t.value = ''; ui.q = ''; const l = document.getElementById('plist'); if (l) l.innerHTML = shopList(); } });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { ui.q = t.value; document.getElementById('plist').innerHTML = shopList(); }
  if (t.dataset && t.dataset.oc) { const k = t.dataset.oc; G.get().build.oc[k] = t.value / 100; document.getElementById(k === 'cpu' ? 'ocv-c' : 'ocv-g').textContent = '+' + t.value + '%'; }
  if (t.dataset && t.dataset.set) { const k = t.dataset.set, s = G.get().settings; s[k] = k === 'scale' ? +t.value : t.value / 100; const lab = document.getElementById('v-' + k); if (lab) lab.textContent = t.value + '%'; if (k !== 'scale') applySettings(); }
  if (t.id === 'rgbc') { G.setRgb(t.value); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'sort') { ui.sort = t.value; render(); }
  if (t.id === 'fit') { ui.fit = t.checked; render(); }
  if (t.dataset.bios) { SC.acts.bios({ k: t.dataset.bios, v: t.checked }); paintSheet(); }
  if (t.id === 'track') { G.get().settings.track = t.value; applySettings(); G.save(); }
  if (t.dataset && t.dataset.oc) { G.save(false); paintSheet(); render(); }
  if (t.dataset && t.dataset.set) { applySettings(); G.save(); }
});

document.addEventListener('change', e => { const t = e.target; if (t && t.id === 'qbq') { ui.qb = { slot: t.dataset.slot, q: t.value }; paintSheet(); } });
