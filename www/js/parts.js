// Rigsmith parts catalogue. Prices are USD base prices; the live feed overrides them.
export const CATS = [
  { id: 'case', label: 'Cases', icon: '▣' },
  { id: 'mobo', label: 'Motherboards', icon: '◫' },
  { id: 'cpu', label: 'Processors', icon: '◼' },
  { id: 'cooler', label: 'Coolers', icon: '✺' },
  { id: 'ram', label: 'Memory', icon: '▮▮' },
  { id: 'gpu', label: 'Graphics', icon: '▰' },
  { id: 'psu', label: 'Power', icon: '⚡' },
  { id: 'drive', label: 'Storage', icon: '▤' },
  { id: 'fan', label: 'Case fans', icon: '✺' },
  { id: 'net', label: 'Wi-Fi', icon: '◉' },
  { id: 'rgb', label: 'Lighting', icon: '✦' },
  { id: 'paste', label: 'Thermal paste', icon: '●' },
  { id: 'os', label: 'Software', icon: '▢' },
];
const ALLSOCK = ['AM4', 'AM5', 'LGA1700', 'LGA1851'];
const list = [];
const P = (cat, id, name, price, s) => list.push({ cat, id: cat + ':' + id, name, price, ...s });

// ---- CPUs: perf = gaming index (0-100), mt = multi-thread index
const C = (id, name, price, socket, cores, threads, tdp, perf, mt, extra = {}) =>
  P('cpu', id, name, price, { socket, cores, threads, tdp, perf, mt, igpu: true, locked: false, ...extra });
C('r5-3600', 'AMD Ryzen 5 3600', 95, 'AM4', 6, 12, 65, 38, 36, { igpu: false });
C('r5-5600', 'AMD Ryzen 5 5600', 120, 'AM4', 6, 12, 65, 52, 42, { igpu: false });
C('r7-5700x', 'AMD Ryzen 7 5700X', 150, 'AM4', 8, 16, 76, 55, 55, { igpu: false });
C('r7-5800x3d', 'AMD Ryzen 7 5800X3D', 300, 'AM4', 8, 16, 105, 72, 56, { igpu: false });
C('r5-7600', 'AMD Ryzen 5 7600', 190, 'AM5', 6, 12, 88, 66, 50);
C('r5-9600x', 'AMD Ryzen 5 9600X', 230, 'AM5', 6, 12, 90, 72, 52);
C('r7-7800x3d', 'AMD Ryzen 7 7800X3D', 400, 'AM5', 8, 16, 120, 88, 62);
C('r7-9800x3d', 'AMD Ryzen 7 9800X3D', 480, 'AM5', 8, 16, 120, 100, 65);
C('r9-7950x', 'AMD Ryzen 9 7950X', 480, 'AM5', 16, 32, 170, 80, 100);
C('i3-12100f', 'Intel Core i3-12100F', 100, 'LGA1700', 4, 8, 89, 42, 28, { igpu: false, locked: true });
C('i5-12400f', 'Intel Core i5-12400F', 130, 'LGA1700', 6, 12, 117, 52, 40, { igpu: false, locked: true });
C('i5-13600k', 'Intel Core i5-13600K', 280, 'LGA1700', 14, 20, 181, 70, 78);
C('i7-14700k', 'Intel Core i7-14700K', 380, 'LGA1700', 20, 28, 253, 80, 90);
C('i9-14900k', 'Intel Core i9-14900K', 520, 'LGA1700', 24, 32, 253, 86, 98);
C('u5-245k', 'Intel Core Ultra 5 245K', 300, 'LGA1851', 14, 14, 159, 72, 72);
C('u7-265k', 'Intel Core Ultra 7 265K', 390, 'LGA1851', 20, 20, 250, 82, 88);

// ---- Motherboards
const M = (id, name, price, socket, ram, form, m2, sata, slots, oc) =>
  P('mobo', id, name, price, { socket, ram, form, m2, sata, slots, oc });
M('b450m', 'MSI B450M Pro-VDH Max', 70, 'AM4', 'DDR4', 'mATX', 1, 4, 2, true);
M('b550', 'Gigabyte B550 AORUS Elite', 110, 'AM4', 'DDR4', 'ATX', 2, 6, 4, true);
M('a620m', 'ASRock A620M-HDV', 90, 'AM5', 'DDR5', 'mATX', 1, 4, 2, false);
M('b650', 'MSI MAG B650 Tomahawk', 150, 'AM5', 'DDR5', 'ATX', 2, 6, 4, true);
M('b650i', 'ASUS ROG Strix B650E-I', 190, 'AM5', 'DDR5', 'ITX', 2, 4, 2, true);
M('x870e', 'ASUS ROG Crosshair X870E Hero', 380, 'AM5', 'DDR5', 'ATX', 4, 6, 4, true);
M('h610m', 'ASUS Prime H610M-K', 75, 'LGA1700', 'DDR4', 'mATX', 1, 4, 2, false);
M('b660', 'MSI PRO B660-A DDR4', 120, 'LGA1700', 'DDR4', 'ATX', 2, 6, 4, false);
M('b760', 'Gigabyte B760 Gaming X', 150, 'LGA1700', 'DDR5', 'ATX', 2, 6, 4, false);
M('z790', 'ASUS ROG Strix Z790-E', 230, 'LGA1700', 'DDR5', 'ATX', 3, 6, 4, true);
M('z790i', 'ASUS ROG Strix Z790-I', 260, 'LGA1700', 'DDR5', 'ITX', 2, 4, 2, true);
M('z890', 'MSI MAG Z890 Tomahawk', 260, 'LGA1851', 'DDR5', 'ATX', 3, 6, 4, true);

// ---- Memory kits (sticks = slots used)
const R = (id, name, price, type, gb, sticks, mhz) => P('ram', id, name, price, { type, gb, sticks, mhz });
R('d4-16-3200', 'Corsair Vengeance LPX 16GB (2x8) DDR4-3200', 35, 'DDR4', 16, 2, 3200);
R('d4-32-3600', 'G.Skill Ripjaws V 32GB (2x16) DDR4-3600', 65, 'DDR4', 32, 2, 3600);
R('d5-16-5200', 'Crucial 16GB (2x8) DDR5-5200', 45, 'DDR5', 16, 2, 5200);
R('d5-32-6000', 'Kingston Fury Beast 32GB (2x16) DDR5-6000', 90, 'DDR5', 32, 2, 6000);
R('d5-32-7200', 'G.Skill Trident Z5 32GB (2x16) DDR5-7200', 125, 'DDR5', 32, 2, 7200);
R('d5-64-6000', 'Corsair Vengeance 64GB (2x32) DDR5-6000', 170, 'DDR5', 64, 2, 6000);

// ---- Graphics cards
const G = (id, name, price, len, power, perf, vram) => P('gpu', id, name, price, { len, power, perf, vram });
G('gtx1650', 'NVIDIA GeForce GTX 1650 4GB', 140, 200, 75, 12, 4);
G('rx6600', 'AMD Radeon RX 6600 8GB', 190, 240, 132, 26, 8);
G('rtx3060', 'NVIDIA GeForce RTX 3060 12GB', 280, 242, 170, 30, 12);
G('rtx4060', 'NVIDIA GeForce RTX 4060 8GB', 300, 240, 115, 34, 8);
G('rx7600xt', 'AMD Radeon RX 7600 XT 16GB', 320, 280, 190, 36, 16);
G('rtx4060ti', 'NVIDIA GeForce RTX 4060 Ti 16GB', 430, 250, 165, 41, 16);
G('rx7800xt', 'AMD Radeon RX 7800 XT 16GB', 480, 267, 263, 55, 16);
G('rtx4070s', 'NVIDIA GeForce RTX 4070 Super 12GB', 600, 285, 220, 60, 12);
G('rx7900xtx', 'AMD Radeon RX 7900 XTX 24GB', 900, 287, 355, 82, 24);
G('rtx4080s', 'NVIDIA GeForce RTX 4080 Super 16GB', 1000, 304, 320, 88, 16);
G('rtx4090', 'NVIDIA GeForce RTX 4090 24GB', 1800, 336, 450, 100, 24);
G('rtx5090', 'NVIDIA GeForce RTX 5090 32GB', 2000, 357, 575, 122, 32);

// ---- Power supplies
const U = (id, name, price, watts, eff, type = 'ATX') => P('psu', id, name, price, { watts, eff, form: type });
U('450b', 'EVGA 450 BR 450W 80+ Bronze', 40, 450, 'Bronze');
U('550b', 'Corsair CV550 550W 80+ Bronze', 50, 550, 'Bronze');
U('650g', 'Corsair RM650e 650W 80+ Gold', 75, 650, 'Gold');
U('750g', 'Seasonic Focus GX-750 750W 80+ Gold', 95, 750, 'Gold');
U('850g', 'Corsair RM850x 850W 80+ Gold', 120, 850, 'Gold');
U('1000p', 'Seasonic Prime TX-1000 1000W 80+ Titanium', 190, 1000, 'Titanium');
U('1200p', 'be quiet! Dark Power 13 1200W 80+ Titanium', 260, 1200, 'Titanium');
U('sfx650', 'Corsair SF650 650W SFX 80+ Platinum', 120, 650, 'Platinum', 'SFX');

// ---- Storage
const D = (id, name, price, kind, gb, speed) => P('drive', id, name, price, { kind, gb, speed });
D('hdd1', 'Seagate Barracuda 1TB HDD', 45, 'HDD', 1000, 150);
D('hdd2', 'WD Blue 2TB HDD', 60, 'HDD', 2000, 180);
D('sata500', 'Crucial MX500 500GB SATA SSD', 35, 'SATA', 500, 550);
D('sata1', 'Samsung 870 EVO 1TB SATA SSD', 60, 'SATA', 1000, 560);
D('nvme500', 'WD Blue SN570 500GB NVMe', 40, 'NVME', 500, 3000);
D('nvme1', 'Samsung 980 Pro 1TB NVMe', 65, 'NVME', 1000, 5000);
D('nvme2', 'WD Black SN850X 2TB NVMe', 120, 'NVME', 2000, 7000);
D('nvme2g5', 'Crucial T705 2TB NVMe Gen5', 250, 'NVME', 2000, 12000);

// ---- Coolers (rating = watts it can hold at ~88C)
const K = (id, name, price, type, rating, size, sockets, db) => P('cooler', id, name, price, { type, rating, size, sockets, db });
K('legacy', 'Cooler Master Hyper H410R (AM4/LGA1700)', 18, 'air', 100, 136, ['AM4', 'LGA1700'], 30);
K('lp', 'Noctua NH-L9 Low Profile', 50, 'air', 90, 37, ALLSOCK, 20);
K('tower', 'Thermalright Assassin X 120', 25, 'air', 150, 148, ALLSOCK, 26);
K('dual', 'Noctua NH-D15', 110, 'air', 240, 165, ALLSOCK, 24);
K('aio240', 'Arctic Liquid Freezer III 240', 85, 'aio', 270, 240, ALLSOCK, 28);
K('aio360', 'Arctic Liquid Freezer III 360', 130, 'aio', 380, 360, ALLSOCK, 30);

// ---- Cases (size: airflow factor lower = cooler)
const CS = (id, name, price, forms, maxGpu, maxCooler, rads, psu, airflow, color, x = {}) =>
  P('case', id, name, price, { forms, maxGpu, maxCooler, rads, psuForm: psu, airflow, color, fans: 4, glass: false, ...x });
CS('itx', 'Cooler Master NR200 (Mini-ITX)', 110, ['ITX'], 330, 76, [240], 'SFX', 1.12, '#3a4350', { fans: 2 });
CS('compact', 'Fractal Pop Mini Air (mATX)', 70, ['ITX', 'mATX'], 300, 160, [240], 'ATX', 1.04, '#2d3a45', { fans: 3 });
CS('budget', 'Deepcool CC560 Mid Tower', 55, ['ITX', 'mATX', 'ATX'], 330, 165, [240], 'ATX', 1.0, '#2a2f38');
CS('airflow', 'Lian Li Lancool 216 Mid Tower', 110, ['ITX', 'mATX', 'ATX'], 392, 180, [240, 280, 360], 'ATX', 0.88, '#33404d', { fans: 6 });
CS('tower', 'Corsair 7000D Airflow Full Tower', 240, ['ITX', 'mATX', 'ATX'], 450, 190, [240, 280, 360], 'ATX', 0.8, '#3b3a4a', { fans: 8 });


// ================= v1.1 expansion =================
C('r5-5500', 'AMD Ryzen 5 5500', 85, 'AM4', 6, 12, 65, 47, 38, { igpu: false });
C('r7-7700', 'AMD Ryzen 7 7700', 280, 'AM5', 8, 16, 88, 76, 56);
C('r9-9950x3d', 'AMD Ryzen 9 9950X3D', 700, 'AM5', 16, 32, 170, 104, 106);
C('i5-14400f', 'Intel Core i5-14400F', 170, 'LGA1700', 10, 16, 148, 58, 52, { igpu: false, locked: true });
C('i5-14600k', 'Intel Core i5-14600K', 320, 'LGA1700', 14, 20, 181, 74, 80);
C('u9-285k', 'Intel Core Ultra 9 285K', 590, 'LGA1851', 24, 24, 250, 88, 110);
M('a520m', 'ASRock A520M-HVS', 55, 'AM4', 'DDR4', 'mATX', 1, 4, 2, false);
M('b550m', 'MSI MAG B550M Mortar WiFi', 120, 'AM4', 'DDR4', 'mATX', 2, 4, 4, true);
M('b850m', 'Gigabyte B850M Aorus Elite WiFi', 170, 'AM5', 'DDR5', 'mATX', 2, 4, 4, true);
M('x670e', 'MSI MPG X670E Carbon WiFi', 300, 'AM5', 'DDR5', 'ATX', 4, 6, 4, true);
M('b760m', 'MSI MAG B760M Mortar', 130, 'LGA1700', 'DDR5', 'mATX', 2, 4, 4, false);
M('z890i', 'ASUS ROG Strix Z890-I Gaming WiFi', 330, 'LGA1851', 'DDR5', 'ITX', 2, 4, 2, true);
R('d4-8-2666', 'Crucial 8GB (1x8) DDR4-2666', 20, 'DDR4', 8, 1, 2666);
R('d4-64-3200', 'Corsair Vengeance 64GB (2x32) DDR4-3200', 110, 'DDR4', 64, 2, 3200);
R('d5-16-6000', 'G.Skill Flare X5 16GB (2x8) DDR5-6000', 50, 'DDR5', 16, 2, 6000);
R('d5-96-6400', 'G.Skill Trident Z5 96GB (2x48) DDR5-6400', 300, 'DDR5', 96, 2, 6400);
G('arc-a380', 'Intel Arc A380 6GB', 110, 222, 75, 10, 6);
G('rx6700xt', 'AMD Radeon RX 6700 XT 12GB', 280, 267, 230, 38, 12);
G('rtx5060', 'NVIDIA GeForce RTX 5060 8GB', 300, 242, 145, 40, 8);
G('rx9060xt', 'AMD Radeon RX 9060 XT 16GB', 330, 270, 160, 46, 16);
G('rtx5070', 'NVIDIA GeForce RTX 5070 12GB', 550, 300, 250, 58, 12);
G('rx9070xt', 'AMD Radeon RX 9070 XT 16GB', 600, 320, 304, 66, 16);
G('rtx5070ti', 'NVIDIA GeForce RTX 5070 Ti 16GB', 750, 304, 300, 75, 16);
G('rtx5080', 'NVIDIA GeForce RTX 5080 16GB', 1000, 304, 360, 94, 16);
U('350b', 'Thermaltake Smart 350W 80+', 30, 350, 'White');
U('sfx850', 'Corsair SF850 850W SFX 80+ Platinum', 190, 850, 'Platinum', 'SFX');
U('1600p', 'Corsair AX1600i 1600W 80+ Titanium', 450, 1600, 'Titanium');
D('nvme250', 'Kingston NV3 250GB NVMe', 25, 'NVME', 250, 2500);
D('hdd4', 'Seagate IronWolf 4TB HDD', 90, 'HDD', 4000, 190);
D('nvme1g5', 'Crucial T705 1TB NVMe Gen5', 140, 'NVME', 1000, 11000);
D('nvme4', 'Samsung 990 Pro 4TB NVMe', 300, 'NVME', 4000, 7200);
K('wraith', 'AMD Wraith Stealth (AM4/AM5)', 15, 'air', 85, 54, ['AM4', 'AM5'], 30);
K('intelstock', 'Intel Laminar RM1 (LGA1700/1851)', 15, 'air', 95, 60, ['LGA1700', 'LGA1851'], 30);
K('peerless', 'Thermalright Peerless Assassin 120 SE', 35, 'air', 200, 155, ALLSOCK, 25);
K('aio280', 'Corsair iCUE H115i Elite 280', 150, 'aio', 330, 280, ALLSOCK, 28);
CS('micro', 'Cooler Master Q300L V2 (mATX)', 50, ['ITX', 'mATX'], 360, 158, [240], 'ATX', 0.98, '#2b2f3a', { fans: 3 });
CS('flow', 'NZXT H5 Flow Mid Tower', 95, ['ITX', 'mATX', 'ATX'], 365, 165, [240, 280], 'ATX', 0.9, '#3a424c', { fans: 5 });
CS('glass', 'Lian Li O11 Dynamic Evo', 170, ['ITX', 'mATX', 'ATX'], 426, 167, [240, 280, 360], 'ATX', 0.9, '#2a3a44', { fans: 8, glass: true });

// ---- Case fans (bonus = airflow factor removed per fan)
const F = (id, name, price, bonus, rgb, db) => P('fan', id, name, price, { bonus, rgb, db });
F('p12', 'Arctic P12 120 mm', 9, 0.035, false, 22);
F('nfa12', 'Noctua NF-A12x25 PWM', 32, 0.05, false, 18);
F('p12argb', 'Arctic P12 ARGB 120 mm', 14, 0.035, true, 22);
F('unisl', 'Lian Li UNI FAN SL-INF 120 RGB', 30, 0.045, true, 24);
// ---- Wi-Fi cards
const N = (id, name, price, gen) => P('net', id, name, price, { gen });
N('ax200', 'TP-Link Archer TX20E Wi-Fi 6', 30, 'Wi-Fi 6');
N('axe', 'ASUS PCE-AXE59BT Wi-Fi 6E', 55, 'Wi-Fi 6E');
N('be200', 'Gigabyte GC-WIFI7 Wi-Fi 7', 75, 'Wi-Fi 7');
// ---- RGB lighting kits (level adds style score)
const L = (id, name, price, level) => P('rgb', id, name, price, { level });
L('strip', 'Corsair iCUE LS100 LED Strip', 25, 1);
L('hue', 'NZXT HUE 2 RGB Lighting Kit', 60, 2);
L('aurora', 'Phanteks Neon Digital-RGB Kit', 95, 3);
// ---- Thermal paste (consumable; grade caps paste quality)
const T = (id, name, price, grade) => P('paste', id, name, price, { grade });
T('mx4', 'Arctic MX-4 4g', 8, 0.9);
T('nth2', 'Noctua NT-H2 3.5g', 10, 0.96);
T('kryo', 'Thermal Grizzly Kryonaut 1g', 14, 1);
// ---- Operating systems (licences; price 0 = free)
const O = (id, name, price, win) => P('os', id, name, price, { win, free: price === 0 });
O('mint', 'Linux Mint 22 (free)', 0, false);
O('win-home', 'Windows 11 Home', 120, true);
O('win-pro', 'Windows 11 Pro', 160, true);

// ---- v1.3 catalogue expansion: more famous parts across every category
C('r5-1600', 'AMD Ryzen 5 1600', 60, 'AM4', 6, 12, 65, 26, 28, { igpu: false });
C('r5-2600', 'AMD Ryzen 5 2600', 65, 'AM4', 6, 12, 65, 30, 30, { igpu: false });
C('r7-3700x', 'AMD Ryzen 7 3700X', 130, 'AM4', 8, 16, 65, 42, 46, { igpu: false });
C('r9-5900x', 'AMD Ryzen 9 5900X', 220, 'AM4', 12, 24, 105, 58, 78, { igpu: false });
C('r9-5950x', 'AMD Ryzen 9 5950X', 300, 'AM4', 16, 32, 105, 60, 92, { igpu: false });
C('r5-5600g', 'AMD Ryzen 5 5600G', 110, 'AM4', 6, 12, 65, 48, 40);
C('r5-8600g', 'AMD Ryzen 5 8600G', 200, 'AM5', 6, 12, 65, 58, 46);
C('r7-7700x', 'AMD Ryzen 7 7700X', 260, 'AM5', 8, 16, 105, 74, 60);
C('r9-7900x', 'AMD Ryzen 9 7900X', 340, 'AM5', 12, 24, 170, 76, 84);
C('r9-7950x3d', 'AMD Ryzen 9 7950X3D', 560, 'AM5', 16, 32, 120, 90, 98);
C('r7-9700x', 'AMD Ryzen 7 9700X', 310, 'AM5', 8, 16, 65, 76, 62);
C('r9-9900x', 'AMD Ryzen 9 9900X', 390, 'AM5', 12, 24, 120, 78, 88);
C('i5-12600k', 'Intel Core i5-12600K', 190, 'LGA1700', 10, 16, 150, 62, 62);
C('i7-12700k', 'Intel Core i7-12700K', 250, 'LGA1700', 12, 20, 190, 68, 74);
C('i9-12900k', 'Intel Core i9-12900K', 330, 'LGA1700', 16, 24, 241, 72, 86);
C('i5-13400f', 'Intel Core i5-13400F', 170, 'LGA1700', 10, 16, 148, 60, 56, { igpu: false, locked: true });
C('i7-13700k', 'Intel Core i7-13700K', 340, 'LGA1700', 16, 24, 253, 77, 86);
C('i9-13900k', 'Intel Core i9-13900K', 480, 'LGA1700', 24, 32, 253, 84, 96);
C('u5-225f', 'Intel Core Ultra 5 225F', 220, 'LGA1851', 10, 10, 121, 62, 54, { igpu: false, locked: true });
C('u7-265kf', 'Intel Core Ultra 7 265KF', 370, 'LGA1851', 20, 20, 250, 82, 88, { igpu: false });

M('x570', 'ASUS ROG Strix X570-E', 200, 'AM4', 'DDR4', 'ATX', 3, 8, 4, true);
M('b550i', 'ASUS ROG Strix B550-I Gaming', 150, 'AM4', 'DDR4', 'ITX', 2, 4, 2, true);
M('x470', 'MSI X470 Gaming Plus', 110, 'AM4', 'DDR4', 'ATX', 2, 6, 4, true);
M('x670', 'Gigabyte X670 AORUS Elite', 260, 'AM5', 'DDR5', 'ATX', 3, 6, 4, true);
M('b650m', 'ASRock B650M Pro RS', 130, 'AM5', 'DDR5', 'mATX', 2, 4, 4, true);
M('h670', 'ASUS Prime H670-Plus', 150, 'LGA1700', 'DDR4', 'ATX', 2, 6, 4, false);
M('z690', 'MSI MPG Z690 Edge', 210, 'LGA1700', 'DDR5', 'ATX', 3, 6, 4, true);
M('b860', 'Gigabyte B860 Eagle', 190, 'LGA1851', 'DDR5', 'ATX', 2, 6, 4, false);

R('d4-16-3600', 'Kingston Fury Beast 16GB (2x8) DDR4-3600', 38, 'DDR4', 16, 2, 3600);
R('d4-32-3200', 'Crucial 32GB (2x16) DDR4-3200', 60, 'DDR4', 32, 2, 3200);
R('d5-32-5600', 'Corsair Vengeance 32GB (2x16) DDR5-5600', 90, 'DDR5', 32, 2, 5600);
R('d5-64-5600', 'Kingston Fury Beast 64GB (2x32) DDR5-5600', 170, 'DDR5', 64, 2, 5600);
R('d5-32-8000', 'G.Skill Trident Z5 RGB 32GB DDR5-8000', 190, 'DDR5', 32, 2, 8000);
R('d5-128-5600', 'Crucial 128GB (4x32) DDR5-5600', 360, 'DDR5', 128, 4, 5600);
R('d4-128-3200', 'Corsair 128GB (4x32) DDR4-3200', 280, 'DDR4', 128, 4, 3200);

G('gtx1050ti', 'NVIDIA GeForce GTX 1050 Ti 4GB', 90, 230, 75, 8, 4);
G('gtx1060', 'NVIDIA GeForce GTX 1060 6GB', 110, 250, 120, 12, 6);
G('rx580', 'AMD Radeon RX 580 8GB', 100, 240, 185, 11, 8);
G('gtx1660s', 'NVIDIA GeForce GTX 1660 Super 6GB', 150, 230, 125, 18, 6);
G('rx5700xt', 'AMD Radeon RX 5700 XT 8GB', 170, 270, 225, 24, 8);
G('rtx2060', 'NVIDIA GeForce RTX 2060 6GB', 160, 230, 160, 22, 6);
G('rtx2080ti', 'NVIDIA GeForce RTX 2080 Ti 11GB', 330, 285, 250, 38, 11);
G('rtx3050', 'NVIDIA GeForce RTX 3050 8GB', 200, 240, 130, 20, 8);
G('rtx3060ti', 'NVIDIA GeForce RTX 3060 Ti 8GB', 290, 242, 200, 38, 8);
G('rtx3070', 'NVIDIA GeForce RTX 3070 8GB', 340, 242, 220, 44, 8);
G('rtx3080', 'NVIDIA GeForce RTX 3080 10GB', 480, 285, 320, 56, 10);
G('rtx3090', 'NVIDIA GeForce RTX 3090 24GB', 800, 313, 350, 68, 24);
G('rx6800xt', 'AMD Radeon RX 6800 XT 16GB', 420, 267, 300, 58, 16);
G('rx6900xt', 'AMD Radeon RX 6900 XT 16GB', 520, 267, 300, 64, 16);
G('rtx4070', 'NVIDIA GeForce RTX 4070 12GB', 530, 244, 200, 52, 12);
G('rtx4070tis', 'NVIDIA GeForce RTX 4070 Ti Super 16GB', 800, 285, 285, 70, 16);
G('rx7700xt', 'AMD Radeon RX 7700 XT 12GB', 420, 280, 245, 46, 12);
G('rx7900gre', 'AMD Radeon RX 7900 GRE 16GB', 550, 287, 260, 64, 16);
G('arc-b580', 'Intel Arc B580 12GB', 250, 272, 190, 36, 12);
G('arc-a770', 'Intel Arc A770 16GB', 280, 290, 225, 34, 16);
G('rtx-a6000', 'NVIDIA RTX 6000 Ada Workstation 48GB', 6800, 267, 300, 96, 48);

U('500b', 'EVGA 500 W1 500W', 35, 500, 'Bronze');
U('600b', 'Cooler Master MWE 600 Bronze', 55, 600, 'Bronze');
U('700g', 'Corsair RM750e 750W Gold', 100, 750, 'Gold');
U('1000g', 'MSI MAG A1000GL PCIE5 1000W', 160, 1000, 'Gold');
U('1300t', 'Seasonic Prime TX-1300 Titanium', 380, 1300, 'Titanium');
U('sfx750', 'Corsair SF750 Platinum SFX', 170, 750, 'Platinum', 'SFX');

D('hdd8', 'Seagate IronWolf 8TB HDD', 170, 'HDD', 8000, 210);
D('sata2', 'Samsung 870 EVO 2TB SATA', 120, 'SATA', 2000, 550);
D('sata4', 'Crucial MX500 4TB SATA', 260, 'SATA', 4000, 550);
D('nvme500g4', 'WD Blue SN580 500GB NVMe', 40, 'NVME', 500, 4000);
D('nvme1g4', 'Samsung 990 Pro 1TB NVMe', 110, 'NVME', 1000, 7400);
D('nvme2g4', 'Crucial T500 2TB NVMe', 150, 'NVME', 2000, 7200);
D('nvme8', 'Sabrent Rocket 4 Plus 8TB NVMe', 900, 'NVME', 8000, 7100);
D('nvme2g5b', 'Samsung 9100 Pro 2TB NVMe Gen5', 260, 'NVME', 2000, 14000);

K('hyper212', 'Cooler Master Hyper 212 Black', 35, 'air', 150, 159, ALLSOCK, 27);
K('ak620', 'DeepCool AK620', 65, 'air', 220, 160, ALLSOCK, 26);
K('nhu12a', 'Noctua NH-U12A', 120, 'air', 200, 158, ALLSOCK, 20);
K('aio120', 'Corsair H60 120 mm AIO', 60, 'aio', 170, 120, ALLSOCK, 30);
K('kraken360', 'NZXT Kraken Elite 360', 280, 'aio', 400, 360, ALLSOCK, 31);
K('aio420', 'Arctic Liquid Freezer III 420', 150, 'aio', 420, 420, ALLSOCK, 31);

CS('mesh', 'Fractal Design Meshify 2', 150, ['mATX', 'ATX'], 491, 185, [240, 280, 360], 'ATX', 0.8, '#2b2f33', { fans: 5 });
CS('north', 'Fractal Design North', 140, ['mATX', 'ATX'], 355, 170, [240, 280, 360], 'ATX', 0.85, '#3b2f27', { fans: 4 });
CS('h5', 'NZXT H5 Flow', 95, ['mATX', 'ATX'], 365, 165, [240, 280], 'ATX', 0.85, '#d9dde1', { fans: 3 });
CS('c70', 'Corsair 4000D Airflow', 105, ['mATX', 'ATX'], 360, 170, [240, 280, 360], 'ATX', 0.82, '#1b1d20', { fans: 3 });
CS('a4', 'Lian Li A4-H2O', 140, ['ITX'], 322, 55, [240], 'SFX', 1.2, '#c7ccd1', { fans: 2 });
CS('full', 'Corsair 7000D Airflow', 260, ['ITX', 'mATX', 'ATX'], 450, 190, [280, 360, 420], 'ATX', 0.75, '#1a1c20', { fans: 6 });

F('nf-a14', 'Noctua NF-A14 PWM 140 mm', 28, 0.055, false, 19);
F('lc120', 'Corsair LL120 RGB 120 mm', 28, 0.04, true, 25);
F('kaze', 'Scythe Kaze Flex 120 mm', 11, 0.04, false, 23);
F('sl-v2', 'Lian Li UNI FAN SL V2 140 mm', 34, 0.055, true, 23);

N('ax210', 'Intel AX210 Wi-Fi 6E PCIe', 30, 'Wi-Fi 6E');
N('eth25', 'TP-Link TX201 2.5G Ethernet', 25, 'Wi-Fi 6');

L('lcd', 'Corsair iCUE Link Lighting Kit', 130, 3);
T('mx6', 'Arctic MX-6 4g', 9, 0.95);
T('liquid', 'Conductonaut Liquid Metal 1g', 14, 1);
O('win-ent', 'Windows 11 Enterprise LTSC', 220, true);
O('ubuntu', 'Ubuntu 24.04 LTS (free)', 0, false);
O('fedora', 'Fedora Workstation (free)', 0, false);
O('steamos', 'SteamOS (free)', 0, false);

// ---- v1.4 procedural catalogue: board-partner cards, memory kits, drives, PSUs, coolers, cases, fans, boards.
// Deterministic, so ids never change between sessions. Every generated part follows the same compatibility rules as the hand-written ones.
const hs = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };
const pick = (arr, ...k) => arr[hs(...k) % arr.length];
const base = list.slice();
// 1) board-partner graphics cards
const AIB = { NVIDIA: [['ASUS', 'TUF Gaming', 1.1], ['ASUS', 'ROG Strix', 1.18], ['MSI', 'Ventus', 1.04], ['MSI', 'Gaming X', 1.12], ['Gigabyte', 'Eagle', 1.03], ['Gigabyte', 'Gaming OC', 1.1], ['Zotac', 'Twin Edge', 1.02], ['Palit', 'Dual', 1.0], ['PNY', 'Verto', 1.01], ['Inno3D', 'iChill', 1.09]],
  AMD: [['Sapphire', 'Pulse', 1.04], ['Sapphire', 'Nitro+', 1.14], ['PowerColor', 'Fighter', 1.01], ['PowerColor', 'Hellhound', 1.07], ['XFX', 'Speedster', 1.05], ['ASRock', 'Challenger', 1.02], ['ASUS', 'TUF Gaming', 1.1], ['MSI', 'Gaming X Trio', 1.12]],
  Intel: [['ASRock', 'Challenger', 1.0], ['Sparkle', 'Titan', 1.04], ['Acer', 'Predator BiFrost', 1.08]] };
for (const b of base.filter(p => p.cat === 'gpu' && p.price < 5000)) {
  const vendor = b.name.startsWith('NVIDIA') ? 'NVIDIA' : b.name.startsWith('AMD') ? 'AMD' : 'Intel', short = b.name.replace(/^(NVIDIA GeForce |NVIDIA |AMD Radeon |Intel )/, ''), pool = AIB[vendor];
  const n = b.price > 500 ? 6 : 5;
  for (let i = 0; i < n; i++) { const [brand, line, pm] = pool[(hs(b.id) + i * 3) % pool.length]; const id = `${b.id.slice(4)}-${brand.toLowerCase()}-${line.toLowerCase().replace(/[^a-z0-9]+/g, '')}`; if (list.some(p => p.id === 'gpu:' + id)) continue;
    const oc = pm >= 1.1; G(id, `${brand} ${line} ${vendor === 'NVIDIA' ? 'GeForce ' : vendor === 'AMD' ? 'Radeon ' : ''}${short}${oc ? ' OC' : ''}`, Math.round(b.price * pm), b.len + (pm > 1.05 ? 12 + (hs(id) % 20) : (hs(id) % 8) - 4), b.power + (oc ? 12 : 0), +(b.perf * (oc ? 1.03 : 1)).toFixed(1), b.vram); }
}
// 2) memory kits
const RB = ['Corsair Vengeance', 'G.Skill Ripjaws', 'Kingston Fury Beast', 'TeamGroup T-Force Vulcan', 'Patriot Viper Steel', 'Crucial', 'ADATA XPG Lancer', 'Lexar Thor', 'Silicon Power Xpower', 'Mushkin Redline'];
for (const [type, caps, speeds, per] of [['DDR4', [8, 16, 32, 64], [2666, 3000, 3200, 3600, 4000], 2.3], ['DDR5', [16, 32, 48, 64, 96], [4800, 5200, 5600, 6000, 6400, 7200, 8000], 3.7]])
  for (const br of RB) for (const gb of caps) for (const mhz of speeds) { if (hs(br, type, gb, mhz) % 100 > 38) continue; const sticks = gb >= 64 ? 2 : gb === 8 ? 1 : 2; const dv = type === 'DDR4' ? 3200 : 5600; const price = Math.round(gb * per * (1 + (mhz - dv) / (dv * 1.6)) * (0.92 + (hs(br) % 17) / 100)); R(`${type.toLowerCase()}-${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${gb}-${mhz}`, `${br} ${gb}GB (${sticks}x${gb / sticks}) ${type}-${mhz}`, Math.max(12, price), type, gb, sticks, mhz); }
// 3) storage
const DB = ['Samsung', 'WD', 'Crucial', 'Kingston', 'Seagate', 'SK hynix', 'Sabrent', 'Corsair', 'Lexar', 'ADATA', 'Toshiba', 'SanDisk', 'Solidigm', 'Teamgroup'];
const DM = { NVME: [['Gen3', 3200, 0.075], ['Gen4', 5000, 0.085], ['Gen4 Pro', 7200, 0.1], ['Gen5', 12000, 0.14]], SATA: [['SATA SSD', 540, 0.065]], HDD: [['7200rpm HDD', 190, 0.022]] };
for (const br of DB) for (const [kind, models] of Object.entries(DM)) for (const [mn, spd, ppg] of models) for (const gb of (kind === 'HDD' ? [1000, 2000, 4000, 8000, 12000, 16000] : [250, 500, 1000, 2000, 4000])) { if (hs(br, kind, mn, gb) % 100 > 34) continue; if (br === 'Seagate' && kind !== 'HDD' && mn !== 'SATA SSD' && gb < 1000) continue; D(`${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${kind.toLowerCase()}-${mn.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${gb}`, `${br} ${kind === 'HDD' ? 'Barracuda' : kind === 'NVME' ? 'NVMe ' + mn : 'SATA'} ${gb >= 1000 ? gb / 1000 + 'TB' : gb + 'GB'}${kind === 'HDD' ? ' HDD' : ''}`, Math.max(14, Math.round((gb * ppg * (kind === 'HDD' ? 1 : 1) ) * 0.1 * (kind === 'HDD' ? 3.2 : 1) + (kind === 'HDD' ? 28 : 12))), kind, gb, spd); }
// 4) power supplies
const PB = ['Corsair', 'Seasonic', 'EVGA', 'MSI', 'be quiet!', 'Cooler Master', 'Thermaltake', 'NZXT', 'Antec', 'FSP', 'Gigabyte', 'ASUS', 'Super Flower', 'Fractal'];
const EFF = [['Bronze', 1], ['Gold', 1.35], ['Platinum', 1.75], ['Titanium', 2.4]];
for (const br of PB) for (const w of [450, 550, 650, 750, 850, 1000, 1200, 1500]) for (const [e, f] of EFF) { if (hs(br, w, e) % 100 > 17) continue; if (w < 650 && e === 'Titanium') continue; U(`${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${w}-${e.toLowerCase()}`, `${br} ${w}W 80+ ${e}`, Math.round(20 + w * 0.085 * f), w, e); }
for (const br of ['Corsair', 'Cooler Master', 'Silverstone', 'Lian Li', 'NZXT']) for (const w of [550, 650, 750, 850, 1000]) U(`sfx-${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${w}`, `${br} SFX ${w}W 80+ Gold`, Math.round(60 + w * 0.13), w, 'Gold', 'SFX');
// 5) coolers
const KB = [['Noctua', 'NH-U'], ['DeepCool', 'AK'], ['Thermalright', 'Peerless'], ['be quiet!', 'Dark Rock'], ['Arctic', 'Freezer'], ['Cooler Master', 'Hyper'], ['Scythe', 'Fuma'], ['ID-Cooling', 'SE'], ['Phanteks', 'PH-TC']];
KB.forEach(([br, ln], bi) => [[120, 150, 148, 28], [170, 190, 155, 26], [210, 230, 160, 25], [250, 270, 168, 24]].forEach(([tdp, rt, h, db], i) => K(`air-${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${i}`, `${br} ${ln}${[10, 12, 14, 15][i]} Air Cooler`, 22 + i * 28 + (bi % 3) * 6, 'air', rt, h, ALLSOCK, db)));
for (const [br, ln] of [['Corsair', 'iCUE H'], ['NZXT', 'Kraken'], ['Arctic', 'Liquid Freezer'], ['MSI', 'MAG CoreLiquid'], ['Lian Li', 'Galahad'], ['DeepCool', 'LS'], ['Thermaltake', 'TH'], ['ASUS', 'ROG Ryujin'], ['Cooler Master', 'MasterLiquid'], ['be quiet!', 'Pure Loop']])
  [120, 240, 280, 360, 420].forEach(r => K(`aio-${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${r}`, `${br} ${ln} ${r}mm AIO`, Math.round(40 + r * 0.5 + (hs(br) % 40)), 'aio', Math.round(120 + r * 0.95), r, ALLSOCK, 28 + (r > 300 ? 3 : 0)));
// 6) cases
const CB = ['NZXT', 'Corsair', 'Fractal Design', 'Lian Li', 'Phanteks', 'Cooler Master', 'Thermaltake', 'be quiet!', 'Antec', 'Montech', 'DeepCool', 'Hyte', 'SilverStone', 'Cougar'];
const CM = [['Mini', ['ITX'], 330, 70, [240], 'SFX', 1.05, 60], ['Compact', ['ITX', 'mATX'], 340, 160, [240], 'ATX', 1.0, 80], ['Mid Tower', ['ITX', 'mATX', 'ATX'], 380, 170, [240, 280, 360], 'ATX', 0.9, 100], ['Airflow', ['ITX', 'mATX', 'ATX'], 400, 180, [240, 280, 360], 'ATX', 1.05, 110], ['Glass Showcase', ['ITX', 'mATX', 'ATX'], 410, 185, [280, 360], 'ATX', 0.8, 150], ['Full Tower', ['ITX', 'mATX', 'ATX'], 450, 190, [280, 360, 420], 'ATX', 0.85, 200]];
for (const br of CB) for (const [mn, forms, gpu, cooler, rads, psu, air, price] of CM) { if (hs(br, mn) % 100 > 55) continue; const glass = /Glass|Mid/.test(mn); CS(`${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${mn.toLowerCase().replace(/[^a-z0-9]+/g, '')}`, `${br} ${mn}`, price + (hs(br) % 40), forms, gpu + (hs(br, mn) % 25), cooler, rads, psu, +(air + ((hs(br, mn, 'a') % 9) - 4) / 100).toFixed(2), pick(['#1b1d20', '#2b2f33', '#d9dde1', '#33404d', '#3b2f27'], br, mn), { fans: forms.length === 1 ? 2 : 3 + (hs(br, mn) % 3), glass }); }
// 7) fans
for (const [br, ln, pr] of [['Noctua', 'NF-A', 20], ['Arctic', 'P', 8], ['Corsair', 'iCUE SP', 18], ['Lian Li', 'UNI FAN', 28], ['be quiet!', 'Silent Wings', 22], ['Cooler Master', 'SickleFlow', 12], ['Thermaltake', 'Toughfan', 16], ['Phanteks', 'T30', 24], ['DeepCool', 'FC', 14], ['Scythe', 'Kaze Flex', 11]])
  for (const [sz, bonus, db] of [[120, 0.04, 22], [140, 0.055, 20]]) for (const rgb of [false, true]) { if (hs(br, ln, sz, rgb) % 100 > 70) continue; F(`${br.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${ln.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${sz}${rgb ? '-rgb' : ''}`, `${br} ${ln} ${sz}mm${rgb ? ' RGB' : ''}`, Math.round(pr * (sz === 140 ? 1.3 : 1) * (rgb ? 1.4 : 1)), bonus + (br === 'Noctua' ? 0.01 : 0), rgb, db + (hs(br) % 5)); }
// 8) motherboards
const MB = [['ASUS', ['Prime', 'TUF Gaming', 'ROG Strix']], ['MSI', ['Pro', 'MAG', 'MPG']], ['Gigabyte', ['UD', 'Gaming X', 'AORUS Elite']], ['ASRock', ['Pro RS', 'Steel Legend', 'Taichi']]];
const CHIP = [['A520', 'AM4', 'DDR4', 55, false], ['B450', 'AM4', 'DDR4', 65, true], ['B550', 'AM4', 'DDR4', 90, true], ['X570', 'AM4', 'DDR4', 160, true], ['A620', 'AM5', 'DDR5', 85, false], ['B650', 'AM5', 'DDR5', 130, true], ['X670E', 'AM5', 'DDR5', 250, true], ['X870E', 'AM5', 'DDR5', 330, true], ['H610', 'LGA1700', 'DDR4', 70, false], ['B660', 'LGA1700', 'DDR4', 100, false], ['B760', 'LGA1700', 'DDR5', 130, false], ['Z690', 'LGA1700', 'DDR5', 190, true], ['Z790', 'LGA1700', 'DDR5', 240, true], ['B860', 'LGA1851', 'DDR5', 170, false], ['Z890', 'LGA1851', 'DDR5', 280, true]];
for (const [br, lines] of MB) for (const [ch, sock, mem, pr, oc] of CHIP) for (const form of ['mATX', 'ATX', 'ITX']) { if (hs(br, ch, form) % 100 > 28) continue; const ln = pick(lines, br, ch, form); if (form === 'ITX' && /A520|H610|A620/.test(ch)) continue; M(`${br.toLowerCase()}-${ch.toLowerCase()}-${form.toLowerCase()}`, `${br} ${ln} ${ch}${form === 'ITX' ? '-I' : form === 'mATX' ? 'M' : ''}`, Math.round(pr * (form === 'ITX' ? 1.25 : form === 'mATX' ? 0.92 : 1) * (1 + lines.indexOf(ln) * 0.14)), sock, mem, form, form === 'ITX' ? 2 : 2 + (pr > 150 ? 2 : 1), form === 'ITX' ? 2 : 4, form === 'ITX' ? 2 : 4, oc); }
// 9) CPU variants
for (const b of base.filter(p => p.cat === 'cpu' && /Ryzen|Core i/.test(p.name) && p.price > 100 && !/X3D|Ultra/.test(p.name))) { const id = b.id.slice(4) + '-box'; if (/ KF?$| F$|F$/.test(b.name)) continue; C(id, b.name + ' (tray)', Math.round(b.price * 0.93), b.socket, b.cores, b.threads, b.tdp, b.perf, b.mt, { igpu: b.igpu, locked: b.locked }); }

// ---- Next-generation products. They are announced in the news first and go on sale at `launch` (a game day; 4 game days are one hour of play).
// The black market can leak them before launch, at a discount and with a risk.
const futStart = list.length; let launchDay = 5;
const FUTURE = (fn, specs) => { for (const sp of specs) { const n0 = list.length; fn(...sp[0]); const p = list[n0]; launchDay += 3 + (hs("launch", p.id) % 6); p.launch = launchDay; p.ann = launchDay - 5; p.future = true; if (sp[1]) Object.assign(p, sp[1]); } };
FUTURE(G, [
  [['rtx6050', 'NVIDIA GeForce RTX 6050 10GB', 320, 235, 120, 46, 10]], [['rx9060', 'AMD Radeon RX 9060 XT 16GB', 380, 250, 160, 50, 16]],
  [['rtx6060', 'NVIDIA GeForce RTX 6060 12GB', 450, 245, 150, 62, 12]], [['arc-c580', 'Intel Arc C580 16GB', 340, 270, 170, 44, 16]],
  [['rtx6070', 'NVIDIA GeForce RTX 6070 16GB', 720, 280, 230, 82, 16]], [['rx9070', 'AMD Radeon RX 9070 XT 20GB', 700, 290, 280, 86, 20]],
  [['rtx6080', 'NVIDIA GeForce RTX 6080 24GB', 1250, 320, 330, 112, 24]], [['rx9080', 'AMD Radeon RX 9080 XTX 32GB', 1400, 335, 360, 118, 32]],
  [['rtx6090', 'NVIDIA GeForce RTX 6090 48GB', 2600, 365, 600, 145, 48]], [['rtx-pro-8000', 'NVIDIA RTX PRO 8000 96GB Workstation', 9500, 290, 400, 128, 96]],
]);
FUTURE(C, [
  [['r5-10600x', 'AMD Ryzen 5 10600X', 260, 'AM5', 6, 12, 90, 80, 56]], [['u5-325k', 'Intel Core Ultra 5 325K', 280, 'LGA1851', 12, 12, 125, 78, 64, { igpu: true }]],
  [['r7-10800x3d', 'AMD Ryzen 7 10800X3D', 520, 'AM5', 8, 16, 120, 112, 70]], [['u7-365k', 'Intel Core Ultra 7 365K', 420, 'LGA1851', 20, 20, 250, 92, 96]],
  [['r9-10950x3d', 'AMD Ryzen 9 10950X3D', 720, 'AM5', 16, 32, 140, 118, 112]], [['u9-385k', 'Intel Core Ultra 9 385K', 640, 'LGA1851', 24, 24, 250, 104, 120]],
]);
FUTURE(D, [
  [['gen5-4tb-x', 'Samsung 9200 Pro 4TB NVMe Gen5', 520, 'NVME', 4000, 14500]], [['gen6-2tb', 'Sabrent Rocket 6 2TB NVMe Gen6', 480, 'NVME', 2000, 22000]],
  [['gen6-8tb', 'Crucial T800 8TB NVMe Gen6', 1300, 'NVME', 8000, 24000]],
]);
FUTURE(R, [
  [['d5-64-9000', 'G.Skill Trident Z6 64GB (2x32) DDR5-9000', 420, 'DDR5', 64, 2, 9000]], [['d5-96-8400', 'Corsair Dominator Titanium 96GB (2x48) DDR5-8400', 520, 'DDR5', 96, 2, 8400]],
  [['d5-128-8000', 'Kingston Fury Renegade 128GB (2x64) DDR5-8000', 800, 'DDR5', 128, 2, 8000]],
]);
FUTURE(U, [[['1600t', 'Seasonic Prime TX-1600 Titanium', 520, 1600, 'Titanium']], [['1200p-12v', 'Corsair HX1200i Shift 1200W Platinum', 320, 1200, 'Platinum']]]);
FUTURE(K, [[['aio-elite-360', 'NZXT Kraken Elite 360 V2', 330, 'aio', 460, 360, ALLSOCK, 30]], [['air-noctua-nhd20', 'Noctua NH-D20 Chromax', 160, 'air', 270, 170, ALLSOCK, 23]]]);
FUTURE(CS, [[['loft', 'Hyte Y80 Loft Showcase', 330, ['ITX', 'mATX', 'ATX'], 420, 190, [360, 420], 'ATX', 0.95, '#d9dde1', { fans: 4, glass: true }]]]);
FUTURE(N, [[['be200', 'Intel BE200 Wi-Fi 7 PCIe', 45, 'Wi-Fi 7']]]);

// post-hoc board features
for (const id of ['mobo:b550m', 'mobo:b850m', 'mobo:x670e', 'mobo:z890i', 'mobo:x870e', 'mobo:z790', 'mobo:z790i', 'mobo:b650i', 'mobo:z890']) list.find(p => p.id === id).wifi = true;
for (const p of list) if (p.cat === 'mobo' && !p.wifi) p.wifi = false;


// ---- v1.8 expansion: more cases (so big GPUs/coolers/radiators have homes), parts and licences
CS('sff', 'Fractal Terra Small Form Factor', 190, ['ITX'], 322, 77, [240], 'SFX', 1.06, '#4a4036', { fans: 2 });
CS('matxg', 'NZXT H5 Flow Compact', 95, ['ITX', 'mATX', 'ATX'], 365, 165, [240, 280], 'ATX', 0.9, '#2e3540', { fans: 4 });
CS('silent', 'be quiet! Pure Base 500', 100, ['ITX', 'mATX', 'ATX'], 369, 190, [240, 280, 360], 'ATX', 1.08, '#303236', { fans: 3 });
CS('view', 'Corsair 4000D Airflow', 105, ['ITX', 'mATX', 'ATX'], 360, 170, [240, 280, 360], 'ATX', 0.9, '#2c3138', { fans: 5, glass: true });
CS('pro', 'Fractal Torrent Full Tower', 220, ['ITX', 'mATX', 'ATX'], 461, 188, [240, 280, 360], 'ATX', 0.78, '#262a30', { fans: 6 });
CS('xl', 'Cooler Master HAF 700 EVO Full Tower', 500, ['ITX', 'mATX', 'ATX'], 490, 200, [240, 280, 360], 'ATX', 0.76, '#3a3f46', { fans: 9, glass: true });
CS('old', 'Retro Beige Tower (1998)', 20, ['mATX', 'ATX'], 280, 140, [], 'ATX', 1.2, '#c9bfa6', { fans: 1 });

C('r5-4500', 'AMD Ryzen 5 4500', 70, 'AM4', 6, 12, 65, 40, 36, { igpu: false });
C('r7-5700g', 'AMD Ryzen 7 5700G', 170, 'AM4', 8, 16, 65, 54, 52);
C('i3-14100f', 'Intel Core i3-14100F', 110, 'LGA1700', 4, 8, 110, 46, 30, { igpu: false, locked: true });

M('a320m', 'Gigabyte GA-A320M-S2H', 50, 'AM4', 'DDR4', 'mATX', 1, 4, 2, false);
M('b860m', 'MSI PRO B860M-A WiFi', 160, 'LGA1851', 'DDR5', 'mATX', 2, 4, 4, true);

R('d4-16-3200-2', 'Corsair Vengeance 16GB (2x8) DDR4-3200', 40, 'DDR4', 16, 2, 3200);
R('d4-64-3600', 'G.Skill Ripjaws V 64GB (2x32) DDR4-3600', 140, 'DDR4', 64, 2, 3600);

G('gt1030', 'NVIDIA GeForce GT 1030 2GB', 80, 145, 30, 5, 2);
G('rx7600', 'AMD Radeon RX 7600 8GB', 250, 204, 165, 36, 8);
G('rtx5060ti', 'NVIDIA GeForce RTX 5060 Ti 16GB', 430, 244, 180, 52, 16);


D('sata1t', 'Crucial MX500 1TB SATA SSD', 70, 'SATA', 1000, 540);
D('nvme4t', 'Samsung 990 Pro 4TB NVMe', 330, 'NVME', 4000, 7450);

K('slim', 'Noctua NH-L9i Low Profile', 50, 'air', 95, 37, ALLSOCK, 23);

F('bq', 'be quiet! Silent Wings 4 120 mm', 18, 0.04, false, 16);
F('f140', 'Noctua NF-A14 PWM 140 mm', 28, 0.055, false, 19);

O('win-edu', 'Windows 11 Education', 60, true);


// ---- v1.8.1: super towers, workstation power and bargain-bin parts
CS('super1000', 'Corsair 1000D Super Tower', 520, ['ITX', 'mATX', 'ATX'], 520, 190, [240, 280, 360, 480], 'ATX', 0.8, '#1d2128', { fans: 6, glass: true });
CS('o11xl', 'Lian Li O11 Dynamic XL Showcase', 280, ['ITX', 'mATX', 'ATX'], 480, 167, [240, 280, 360, 480], 'ATX', 0.82, '#e8e8ec', { fans: 3, glass: true });
CS('coreW', 'Thermaltake Core W200 Twin Tower', 620, ['ITX', 'mATX', 'ATX'], 500, 200, [240, 280, 360, 480], 'ATX', 0.74, '#16191e', { fans: 8, glass: true });
CS('aquarium', 'NZXT H9 Flow Aquarium', 160, ['ITX', 'mATX', 'ATX'], 435, 165, [240, 280, 360], 'ATX', 0.85, '#f0f0f0', { fans: 4, glass: true });
CS('crate', 'Cardboard Test Bench Crate', 8, ['ITX', 'mATX', 'ATX'], 330, 150, [], 'ATX', 1.3, '#a98d62', { fans: 0 });
G('gt710', 'NVIDIA GeForce GT 710 1GB', 45, 145, 19, 2, 1);
G('r5-230', 'AMD Radeon R5 230 1GB', 35, 140, 19, 2, 1);
G('gt730', 'NVIDIA GeForce GT 730 2GB', 55, 145, 25, 3, 2);
G('rtx5090d', 'NVIDIA GeForce RTX 5090 Founders OC 32GB', 2400, 360, 650, 118, 32);
G('rtxtitan', 'NVIDIA Titan Ada Workstation 48GB', 3200, 340, 600, 112, 48);
C('ath3000g', 'AMD Athlon 3000G', 45, 'AM4', 2, 4, 35, 14, 12);
C('cel-g6900', 'Intel Celeron G6900', 50, 'LGA1700', 2, 2, 46, 13, 10);
C('pen-g7400', 'Intel Pentium Gold G7400', 70, 'LGA1700', 2, 4, 46, 19, 15);
C('i9-14900ks', 'Intel Core i9-14900KS', 690, 'LGA1700', 24, 32, 253, 98, 99);
C('tr-7980x', 'AMD Ryzen Threadripper 7980X', 4900, 'AM5', 64, 128, 350, 120, 130);
U('2000t', 'Seasonic Prime PX-2000 2000W 80+ Platinum', 520, 2000, 'Platinum');
U('300b', 'Generic 300W Bronze', 22, 300, 'Bronze');
R('d5-256-5600', 'Kingston Fury Renegade 256GB (4x64) DDR5-5600', 1200, 'DDR5', 256, 4, 5600);
R('d3ish-4-2133', 'Value DDR4 4GB 2133', 12, 'DDR4', 4, 1, 2133);
export const PARTS = list;
export const BY_ID = Object.fromEntries(list.map(p => [p.id, p]));
export let clock = () => Infinity; export const setClock = f => { clock = f; };
export const released = p => !p.launch || p.launch <= clock();
export const byCat = c => list.filter(p => p.cat === c && released(p));
export const byCatAll = c => list.filter(p => p.cat === c);

// Reference builds per tier: used to generate fair customer budgets and requirements.
export const TIERS = [
  null,
  { name: 'Office / school', cpu: 'cpu:r5-3600', mobo: 'mobo:b450m', ram: ['ram:d4-16-3200'], gpu: 'gpu:gtx1650', psu: 'psu:450b', drives: ['drive:sata500'], cooler: 'cooler:tower', case: 'case:budget', os: 'os:mint', fans: [] },
  { name: '1080p starter', cpu: 'cpu:r5-5600', mobo: 'mobo:b550', ram: ['ram:d4-16-3200'], gpu: 'gpu:rx6600', psu: 'psu:550b', drives: ['drive:nvme500'], cooler: 'cooler:tower', case: 'case:budget', os: 'os:win-home', fans: [] },
  { name: '1080p high', cpu: 'cpu:i5-12400f', mobo: 'mobo:b660', ram: ['ram:d4-32-3600'], gpu: 'gpu:rtx4060', psu: 'psu:650g', drives: ['drive:nvme1'], cooler: 'cooler:tower', case: 'case:airflow', os: 'os:win-home', fans: ['fan:p12', 'fan:p12'] },
  { name: '1440p gamer', cpu: 'cpu:r5-7600', mobo: 'mobo:b650', ram: ['ram:d5-32-6000'], gpu: 'gpu:rx7800xt', psu: 'psu:750g', drives: ['drive:nvme1'], cooler: 'cooler:dual', case: 'case:airflow', os: 'os:win-home', fans: ['fan:p12', 'fan:p12'] },
  { name: 'Streamer', cpu: 'cpu:r7-7800x3d', mobo: 'mobo:b650', ram: ['ram:d5-32-6000'], gpu: 'gpu:rtx4070s', psu: 'psu:850g', drives: ['drive:nvme2'], cooler: 'cooler:aio240', case: 'case:airflow', os: 'os:win-home', fans: ['fan:p12argb', 'fan:p12argb', 'fan:p12argb'], rgb: 'rgb:strip' },
  { name: 'Creator workstation', cpu: 'cpu:i7-14700k', mobo: 'mobo:z790', ram: ['ram:d5-64-6000'], gpu: 'gpu:rtx4080s', psu: 'psu:1000p', drives: ['drive:nvme2'], cooler: 'cooler:aio360', case: 'case:tower', os: 'os:win-pro', fans: ['fan:nfa12', 'fan:nfa12', 'fan:nfa12'] },
  { name: 'Dream machine', cpu: 'cpu:r7-9800x3d', mobo: 'mobo:x870e', ram: ['ram:d5-64-6000'], gpu: 'gpu:rtx5090', psu: 'psu:1200p', drives: ['drive:nvme2g5'], cooler: 'cooler:aio360', case: 'case:glass', os: 'os:win-pro', fans: ['fan:unisl', 'fan:unisl', 'fan:unisl', 'fan:unisl'], rgb: 'rgb:hue' },
];
export const SLOTS = ['case', 'mobo', 'cpu', 'cooler', 'ram', 'gpu', 'psu', 'drive', 'fan', 'net', 'rgb', 'os'];
export const MULTI = ['ram', 'drive', 'fan'];
