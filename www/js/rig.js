// Original SVG cutaway of a PC. Takes a view of part objects and draws it with fans, RGB and fault cues.
const FORM = { ATX: [236, 262], mATX: [206, 232], ITX: [172, 172] };
const fan = (cx, cy, r, spin, dead, col = '#7d8b9a') => {
  let b = ''; for (let k = 0; k < 7; k++) b += `<ellipse cx="${r * 0.46}" cy="0" rx="${r * 0.42}" ry="${r * 0.16}" transform="rotate(${k * 360 / 7})"/>`;
  return `<g transform="translate(${cx} ${cy})"><circle r="${r}" fill="#0b0f14" stroke="#3a4350" stroke-width="1.5"/><g class="fan ${spin && !dead ? 'spin' : ''}" fill="${col}" opacity=".9">${b}</g><circle r="${r * 0.2}" fill="#1b222b"/></g>`;
};
const ph = (x, y, w, h, label, slot, idx = '') => `<g data-slot="${slot}" data-idx="${idx}" class="ph"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="#5b6877" stroke-dasharray="4 3"/><text x="${x + w / 2}" y="${y + h / 2 + 3}" text-anchor="middle" font-size="9" fill="#7c8997">${label}</text></g>`;

export function renderRig(v, o = {}) {
  const pw = !!o.powered, dust = o.dust || 0;
  const c = v.case, form = v.mobo ? v.mobo.form : 'ATX';
  const [mw, mh] = FORM[form], mx = 30, my = 40;
  let s = `<svg class="rig" viewBox="0 0 360 430" role="img" aria-label="PC build diagram"><defs>
   <linearGradient id="pcb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c3329"/><stop offset="1" stop-color="#12221b"/></linearGradient>
   <filter id="glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  s += `<g data-slot="case" class="${c ? '' : 'ph'}"><rect x="8" y="8" width="344" height="414" rx="18" fill="#0f141a" stroke="${c ? c.color : '#5b6877'}" stroke-width="${c ? 5 : 1.5}" ${c ? '' : 'stroke-dasharray="6 4"'}/>${c ? '' : '<text x="180" y="22" text-anchor="middle" font-size="9" fill="#7c8997">CASE (tap)</text>'}</g>`;
  // motherboard
  if (v.mobo) {
    s += `<g data-slot="mobo"><rect x="${mx}" y="${my}" width="${mw}" height="${mh}" rx="6" fill="url(#pcb)" stroke="#2d4a3b"/>`;
    for (let i = 0; i < 6; i++) s += `<path d="M${mx + 8} ${my + 20 + i * 38} h${mw * 0.5} l12 12 h${mw * 0.3}" fill="none" stroke="#2c4a3a" stroke-width="1"/>`;
    s += `<rect x="${mx + mw * 0.1}" y="${my + mh * 0.5}" width="${mw * 0.35}" height="${mh * 0.12}" rx="3" fill="#25352e"/><text x="${mx + 10}" y="${my + mh - 8}" font-size="8" fill="#6fae93">${v.mobo.socket} · ${v.mobo.ram}</text></g>`;
  } else s += ph(mx, my, mw, mh, 'MOTHERBOARD', 'mobo');
  const cx = mx + mw * 0.12, cy = my + mh * 0.1, cs = 60;
  // big invisible tap areas on the board, drawn first so real parts sit on top of them
  const asm = o.asm || { screws: true, cables: true, paste: true };
  if (v.mobo) {
    const rxz = mx + mw * 0.66;
    s += `<g class="zone"><rect data-slot="cooler" x="${cx - 18}" y="${cy - 18}" width="${cs + 36}" height="${cs + 36}" fill="transparent"/><rect data-slot="ram" x="${rxz - 6}" y="${my + mh * 0.04}" width="${v.mobo.slots * 14 + 8}" height="${mh * 0.44}" fill="transparent"/><rect data-slot="drive" x="${mx + mw * 0.08}" y="${my + mh * 0.48}" width="${mw * 0.4}" height="${mh * 0.2}" fill="transparent"/><rect data-slot="gpu" x="${mx}" y="${my + mh * 0.7}" width="${mw}" height="${mh * 0.28}" fill="transparent"/></g>`;
    // mounting screws
    for (const [sx, sy] of [[mx + 6, my + 6], [mx + mw - 6, my + 6], [mx + 6, my + mh - 6], [mx + mw - 6, my + mh - 6]]) s += `<circle cx="${sx}" cy="${sy}" r="3.4" fill="${asm.screws ? '#9aa7b4' : 'none'}" stroke="${asm.screws ? '#d3dbe3' : '#e0a030'}" stroke-width="1.2" ${asm.screws ? '' : 'stroke-dasharray="2 2"'}/>${asm.screws ? `<path d="M${sx - 2} ${sy}h4" stroke="#4a5666"/>` : ''}`;
    // debug LEDs like a real board: CPU, DRAM, VGA, BOOT
    const okc = !!v.cpu, okr = v.ram.length > 0, okg = !!v.gpu || !!(v.cpu && v.cpu.igpu), okb = okc && okr && !!v.psu && asm.cables && v.drives.length > 0;
    const L = o.leds, st = k => L ? L[k] : (pw ? ({ cpu: okc, ram: okr, vga: okg, boot: okb }[k] ? 'ok' : 'bad') : 'off');
    const led = (x, lab, k) => { const t = st(k), col = t === 'ok' ? '#35e08a' : t === 'bad' ? '#ff4d4d' : '#33413a', tc = t === 'ok' ? '#35e08a' : t === 'bad' ? '#ff6b6b' : '#6fae93';
      return `<circle cx="${x}" cy="${my + mh - 13}" r="3.2" fill="${col}" ${t !== 'off' ? `filter="url(#glow)"` : ''} ${t === 'bad' ? 'class="blink"' : ''}/><text x="${x}" y="${my + mh - 4}" text-anchor="middle" font-size="5.5" font-weight="700" fill="${tc}">${lab}</text>`; };
    s += led(mx + mw - 74, 'CPU', 'cpu') + led(mx + mw - 56, 'RAM', 'ram') + led(mx + mw - 38, 'VGA', 'vga') + led(mx + mw - 20, 'BOOT', 'boot');
  }
  // CPU (an empty cooler slot is drawn behind it so the chip stays tappable)
  s += '<!--CPH-->';
  if (v.mobo) {
    if (v.cpu) s += `<g data-slot="cpu"><rect x="${cx}" y="${cy}" width="${cs}" height="${cs}" rx="5" fill="#8a96a3" stroke="#c3ccd5"/><rect x="${cx + 8}" y="${cy + 8}" width="${cs - 16}" height="${cs - 16}" rx="3" fill="#a9b4bf"/><text x="${cx + cs / 2}" y="${cy + cs / 2 + 3}" text-anchor="middle" font-size="8" font-weight="700" fill="#2a3138">${v.cpu.cores}C</text></g>`;
    else s += ph(cx, cy, cs, cs, 'CPU', 'cpu');
  }
  // RAM
  if (v.mobo) {
    const rx = mx + mw * 0.66;
    for (let i = 0; i < v.mobo.slots; i++) {
      const x = rx + i * 14, y = my + mh * 0.06, h = mh * 0.4; let filled = false;
      for (let k = 0, n = 0; k < v.ram.length; k++) { if (i >= n && i < n + v.ram[k].sticks) filled = true; n += v.ram[k].sticks; }
      s += filled ? `<g data-slot="ram" data-idx="${i}"><rect x="${x}" y="${y}" width="10" height="${h}" rx="2" fill="#2b3340" stroke="#4a5666"/><rect class="rgb" x="${x + 1}" y="${y}" width="8" height="5" rx="1" fill="${pw ? (o.rgbColor || '#00e5ff') : '#4a5666'}"/></g>`
        : `<g data-slot="ram" data-idx="${i}" class="ph"><rect x="${x}" y="${y}" width="10" height="${h}" rx="2" fill="none" stroke="#5b6877" stroke-dasharray="3 3"/></g>`;
    }
  }
  // NVMe on board + GPU
  if (v.mobo) {
    const nv = v.drives.filter(d => d.kind === 'NVME');
    nv.forEach((d, i) => { s += `<g data-slot="drive" data-idx="n${i}"><rect x="${mx + mw * 0.12}" y="${my + mh * 0.52 + i * 15}" width="${mw * 0.32}" height="11" rx="2" fill="#3b2f55" stroke="#7f6bb3"/><text x="${mx + mw * 0.12 + 5}" y="${my + mh * 0.52 + i * 15 + 8}" font-size="7" fill="#d1c4f5">NVMe ${d.gb >= 1000 ? d.gb / 1000 + 'TB' : d.gb + 'GB'}</text></g>`; });
    const gy = my + mh * 0.72, gx = mx + 4;
    if (v.gpu) {
      const gw = Math.min(v.gpu.len * 0.74, 300 - 4), tilt = o.tilt ? ' rotate(4 ' + gx + ' ' + gy + ')' : '';
      const n = v.gpu.len > 300 ? 3 : 2;
      s += `<g data-slot="gpu" transform="${tilt}"><rect x="${gx}" y="${gy}" width="${gw}" height="38" rx="5" fill="#1a1f27" stroke="${pw ? '#ff4fd8' : '#4a5666'}" stroke-width="2" ${pw ? 'filter="url(#glow)"' : ''}/>`;
      for (let i = 0; i < n; i++) s += fan(gx + 24 + i * ((gw - 60) / (n - 1)), gy + 19, 14, pw, false);
      s += `<text x="${gx + gw - 6}" y="${gy + 11}" text-anchor="end" font-size="8" fill="#9aa7b4">${v.gpu.vram}GB</text></g>`;
    } else s += ph(gx, gy, 150, 38, 'GRAPHICS CARD', 'gpu');
  }
  // cooler on CPU
  if (v.cooler && v.cpu) {
    const k = v.cooler;
    if (k.type === 'air') {
      s += `<g data-slot="cooler"><rect x="${cx - 12}" y="${cy - 12}" width="${cs + 24}" height="${cs + 24}" rx="6" fill="#2b323c" stroke="#566273"/>`;
      for (let i = 0; i < 8; i++) s += `<line x1="${cx - 8}" y1="${cy - 8 + i * 9.5}" x2="${cx + cs + 8}" y2="${cy - 8 + i * 9.5}" stroke="#46515f"/>`;
      s += fan(cx + cs / 2, cy + cs / 2, 24, pw, o.fanDead) + '</g>';
    } else {
      const rw = k.size === 360 ? 250 : k.size === 280 ? 200 : 172;
      s += `<g data-slot="cooler"><path d="M${cx + cs / 2} ${cy + cs / 2} C ${cx + cs / 2} 28, ${cx + 90} 30, ${mx + rw * 0.5} 30" fill="none" stroke="#111" stroke-width="5"/><rect x="${mx}" y="16" width="${rw}" height="18" rx="4" fill="#2b323c" stroke="#566273"/>`;
      const nf = k.size / 120; for (let i = 0; i < nf; i++) s += fan(mx + 22 + i * (rw - 44) / (nf - 1), 25, 9, pw, o.fanDead);
      s += `<circle cx="${cx + cs / 2}" cy="${cy + cs / 2}" r="22" fill="#222a33" stroke="${pw ? '#22d3ee' : '#566273'}" stroke-width="2"/><text x="${cx + cs / 2}" y="${cy + cs / 2 + 3}" text-anchor="middle" font-size="7" fill="#9aa7b4">PUMP</text></g>`;
    }
  } else if (v.mobo && v.cpu) s = s.replace('<!--CPH-->', ph(cx - 12, cy - 12, cs + 24, cs + 24, 'COOLER', 'cooler'));
  // PSU
  const sfx = c && c.psuForm === 'SFX';
  const pw_ = sfx ? 96 : 170, py = 352;
  if (v.psu) s += `<g data-slot="psu"><rect x="24" y="${py}" width="${pw_}" height="62" rx="5" fill="#1d232b" stroke="${o.deadPsu ? '#ff7b7b' : '#4a5666'}"/>${fan(24 + 31, py + 31, 22, pw, o.deadPsu)}<text x="${24 + pw_ - 8}" y="${py + 22}" text-anchor="end" font-size="13" font-weight="800" fill="#22d3ee">${v.psu.watts}W</text><text x="${24 + pw_ - 8}" y="${py + 38}" text-anchor="end" font-size="8" fill="#9aa7b4">${v.psu.eff}</text></g>`;
  else s += ph(24, py, pw_, 62, 'POWER SUPPLY', 'psu');
  // SATA / HDD trays
  const sata = v.drives.filter(d => d.kind !== 'NVME');
  sata.forEach((d, i) => { s += `<g data-slot="drive" data-idx="s${i}"><rect x="${mx + mw + 12}" y="${54 + i * 44}" width="60" height="36" rx="4" fill="${d.kind === 'HDD' ? '#303842' : '#26323f'}" stroke="#566273"/><text x="${mx + mw + 20}" y="${54 + i * 44 + 15}" font-size="8" fill="#cdd6df">${d.kind === 'HDD' ? 'HDD' : 'SSD'}</text><text x="${mx + mw + 20}" y="${54 + i * 44 + 28}" font-size="8" fill="#9aa7b4">${d.gb >= 1000 ? d.gb / 1000 + 'TB' : d.gb + 'GB'}</text></g>`; });
  if (v.mobo && sata.length < v.mobo.sata && (mx + mw + 12 + 60 < 350)) s += ph(mx + mw + 12, 54 + sata.length * 44, 60, 36, 'SATA', 'drive', 'new');
  if (v.mobo && v.drives.filter(d => d.kind === 'NVME').length < v.mobo.m2) s += ph(mx + mw * 0.12, my + mh * 0.52 + v.drives.filter(d => d.kind === 'NVME').length * 15, mw * 0.32, 11, 'M.2', 'drive', 'newm');
  // cables from the PSU. Each one ends in a real plug that sits in a socket on the part.
  // Until the cable step is done the plugs hover next to their sockets and the sockets pulse.
  if (v.psu && v.mobo) {
    const ok = !!asm.cables, off = ok ? 0 : 16, X = f => 24 + pw_ * f, K = { cpu: '#3aa0e8', atx: '#e8b23a', gpu: '#e85a5a', sata: '#3ae0a0' };
    const tube = (d, c, w) => `<path d="${d}" fill="none" stroke="#080b0f" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round" opacity="${ok ? 0.9 : 0.45}"/><path d="${d}" fill="none" stroke="${ok ? c : '#6b7683'}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ok ? '' : 'stroke-dasharray="5 5"'} opacity="${ok ? 1 : 0.8}"/>${ok ? `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="${Math.max(1, w * 0.3)}" stroke-linecap="round" transform="translate(-${w * 0.18} -${w * 0.18})"/>` : ''}`;
    const pins = (x, y, w, h, col) => { let o = ''; const hor = w >= h, n = Math.max(2, Math.floor((hor ? w : h) / 4.2)), rows = (hor ? h : w) >= 10 ? 2 : 1; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const px = hor ? x + (i + 0.5) * w / n : x + (rows === 1 ? w / 2 : (r + 0.5) * w / rows), py2 = hor ? y + (rows === 1 ? h / 2 : (r + 0.5) * h / rows) : y + (i + 0.5) * h / n; o += `<circle cx="${px.toFixed(1)}" cy="${py2.toFixed(1)}" r="0.95" fill="${col}"/>`; } return o; };
    const sock = (x, y, w, h) => `<g pointer-events="none"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#090d11" stroke="${ok ? '#3b4d44' : '#e0a030'}" ${ok ? '' : 'class="pulse"'}/>${pins(x + 1, y + 1, w - 2, h - 2, '#4b5b53')}</g>`;
    const plug = (x, y, w, h, c) => `<g pointer-events="none"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.4" fill="${ok ? c : '#59636f'}" stroke="#05080b" stroke-width="1.2"/><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${Math.max(1.5, h * 0.22)}" rx="1" fill="#fff" opacity=".22"/>${pins(x + 1.5, y + 1.5, w - 3, h - 3, '#05080b')}</g>`;
    const mod = (x, c) => `<rect x="${x - 6}" y="${py - 3}" width="12" height="6" rx="1.6" fill="#080b0f" stroke="${ok ? c : '#6b7683'}" pointer-events="none"/>`;
    const fx = { cpu: X(0.2), gpu: X(0.42), atx: X(0.68), sata: X(0.9) };
    let t = '', e = '';
    // 8-pin CPU power: up the left side of the case, across the top, into the socket beside the CPU
    { const sx = cx + cs + 16, yr = my - 4 - off, pY = my + 0.5 - off;
      t += tube(`M${fx.cpu} ${py} C ${fx.cpu} ${py - 14}, 21 ${py - 8}, 21 ${py - 34} L 21 ${yr + 14} Q 21 ${yr}, 36 ${yr} H ${sx + 14} V ${pY + 3}`, K.cpu, 3.4);
      e += sock(sx, my + 2, 28, 8) + plug(sx - 1.5, pY, 31, 10, K.cpu) + mod(fx.cpu, K.cpu); }
    // 24-pin board power: up the right edge of the board
    { const bx = mx + mw - 10, y0 = my + mh * 0.34, pY = y0 - 1 + off;
      t += tube(`M${fx.atx} ${py} C ${fx.atx} ${py - 16}, ${bx} ${py - 12}, ${bx} ${py - 34} L ${bx} ${pY + 41}`, K.atx, 5.5);
      e += sock(bx - 6, y0, 12, 40) + plug(bx - 7, pY, 14, 42, K.atx) + mod(fx.atx, K.atx); }
    // PCIe power into the bottom edge of the graphics card
    if (v.gpu) { const gy2 = my + mh * 0.72, gw2 = Math.min(v.gpu.len * 0.74, 296), gpx = 34 + gw2 * 0.55 - 11, pY = gy2 + 35 + off;
      t += tube(`M${fx.gpu} ${py} C ${fx.gpu} ${py - 20}, ${gpx + 11} ${py - 14}, ${gpx + 11} ${py - 46} L ${gpx + 11} ${pY + 8}`, K.gpu, 3.6);
      e += sock(gpx, gy2 + 35, 22, 9) + plug(gpx, pY, 22, 9, K.gpu) + mod(fx.gpu, K.gpu); }
    // SATA power: one daisy-chained cable with a plug on every drive tray
    { const sd = v.drives.filter(d => d.kind !== 'NVME'); if (sd.length) { const bx = mx + mw + 4.5, y1 = 54 + 18;
      t += tube(`M${fx.sata} ${py} C ${fx.sata} ${py - 22}, ${bx} ${py - 16}, ${bx} ${py - 50} L ${bx} ${y1}`, K.sata, 3);
      sd.forEach((d, i) => { const yi = 54 + i * 44 + 18, pxx = mx + mw + 6.5 - off * 0.7; t += tube(`M${bx} ${yi} H ${pxx + 4}`, K.sata, 2.6); e += sock(mx + mw + 7, yi - 7, 7, 14) + plug(pxx, yi - 7, 7.5, 14, K.sata); });
      e += mod(fx.sata, K.sata); } }
    s += t + e;
  }
  // rear case fans
  const rgbc = o.rgbColor || '#00e5ff';
  if (c) {
    const ys = [215, 258, 301, 344, 387, 172], nf = (v.fans || []).length, show = Math.min(6, Math.max(2, nf));
    for (let i = 0; i < show; i++) {
      const f = (v.fans || [])[i];
      s += `<g data-slot="fan" data-idx="${i}" class="${f ? '' : 'ph'}">${f ? fan(322, ys[i], 16, pw, o.deadFan, f.rgb && pw ? rgbc : '#7d8b9a') : (i < 2 ? fan(322, ys[i + 3], 16, pw, o.deadFan) : '')}<circle cx="322" cy="${f || i >= 2 ? ys[i] : ys[i + 3]}" r="19" fill="transparent"/></g>`;
    }
  }
  // tappable chips for software and lighting, so every part of the build can be inspected on the rig
  if (c) {
    const chip = (x, w, label, on, slot) => `<g data-slot="${slot}" class="${on ? '' : 'ph'}"><rect x="${x}" y="360" width="${w}" height="26" rx="6" fill="${on ? '#1d232b' : 'none'}" stroke="${on ? '#4a5666' : '#5b6877'}" ${on ? '' : 'stroke-dasharray="4 3"'}/><text x="${x + w / 2}" y="377" text-anchor="middle" font-size="10" font-weight="700" fill="${on ? '#cdd6df' : '#7d8b9a'}">${label}</text></g>`;
    s += chip(254, 42, 'RGB', !!v.rgb, 'rgb');
  }
  if (v.mobo && !v.net) s += ph(mx + mw * 0.55, my + mh * 0.5, mw * 0.38, 14, 'WI-FI', 'net');
  if (v.net && v.mobo) s += `<g data-slot="net"><rect x="${mx + mw * 0.55}" y="${my + mh * 0.5}" width="${mw * 0.38}" height="14" rx="3" fill="#1e2b3a" stroke="#4d7fb3"/><text x="${mx + mw * 0.55 + 6}" y="${my + mh * 0.5 + 10}" font-size="7" fill="#9cc6ef">${v.net.gen}</text></g>`;
  if (v.rgb && c) s += `<g pointer-events="none" class="${pw ? 'rgbline' : ''}"><rect x="12" y="12" width="336" height="406" rx="16" fill="none" stroke="${pw ? rgbc : '#4a5666'}" stroke-width="3" opacity="${pw ? 0.9 : 0.4}" ${pw ? 'filter="url(#glow)"' : ''}/></g>`;
  // dust overlay
  if (dust > 0.05) {
    let d = ''; for (let i = 0; i < Math.round(dust * 60); i++) { const a = (i * 97) % 300, b = (i * 53) % 380; d += `<circle cx="${30 + a}" cy="${30 + b}" r="${2 + (i % 5)}" fill="#8b8579" opacity="${0.12 + dust * 0.25}"/>`; }
    s += `<g pointer-events="none">${d}</g>`;
  }
  if (pw) s += `<rect x="8" y="8" width="344" height="414" rx="18" fill="none" stroke="#22d3ee" stroke-opacity=".35" stroke-width="2" class="pulse" pointer-events="none"/>`;
  return s + '</svg>';
}
