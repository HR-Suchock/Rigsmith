// Full-screen monitor: BIOS POST, failure screens, operating-system setup, then the desktop.
import * as audio from './audio.js';
let cur = null;
export const bootOpen = () => !!cur;
export function cancelBoot() { if (cur) { cur.stop(); return true; } return false; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BEEPS = { NORAM: [3, 'Three long beeps: memory not detected'], NOGPU: [1, 'One long, two short beeps: no video output'], NOCPU: [0, ''], NOCOOL: [0, ''] };

export async function bootScreen({ v, r, install, speed = 500, fast = false, bios = {}, osApi = null }) {
  const root = document.createElement('div'); root.className = 'mon'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Monitor');
  root.innerHTML = '<div class="mon-bezel"><div class="mon-screen" id="ms"></div><div class="mon-led"></div></div><div class="mon-bar"><button class="btn sm ghost" id="mbios" hidden>BIOS setup (DEL)</button><button class="btn sm ghost" id="mskip">Skip</button><button class="btn sm primary" id="mclose" hidden>Close</button></div>';
  document.body.appendChild(root); const scr = root.querySelector('#ms'); let stopped = false, skip = false, finished = false; const esc_ = e => { if (e.key === 'Escape') stop(); };
  const closeB = root.querySelector('#mclose'), skipB = root.querySelector('#mskip');
  const finish = () => { if (finished) return; finished = true; cur = null; res.os = v.os; document.removeEventListener('keydown', esc_); root.classList.add('out'); setTimeout(() => root.remove(), 260); res(v.os ? v.os.id : null); };
  let res; const done = new Promise(r => (res = r)); let reinstall = false;
  const stop = () => { stopped = true; finish(); };
  document.addEventListener('keydown', esc_);
  cur = { stop }; closeB.onclick = finish; skipB.onclick = () => { skip = true; root.classList.add('ffwd'); skipB.hidden = true; };
  const w = async ms => { if (stopped) throw 0; if (skip) return; await sleep(fast ? ms / 3 : ms); if (stopped) throw 0; };
  const line = (t, c = '') => { const d = document.createElement('div'); d.className = 'tl ' + c; d.innerHTML = t; scr.appendChild(d); scr.scrollTop = 1e6; return d; };
  const end = (ok) => { skipB.hidden = true; closeB.hidden = false; closeB.textContent = ok ? 'Done' : 'Close'; closeB.focus({ preventScroll: true }); };
  (async () => {
    try {
      scr.className = 'mon-screen dark'; audio.play('powerup'); await w(500); audio.play('fanspin');
      const ramGB = v.ram.reduce((n, p) => n + p.gb, 0), failure = !r.ok ? r.failure : null;
      // dead before anything shows
      if (failure && ['NOPSU', 'NOMB'].includes(failure.code)) { scr.innerHTML = '<div class="nosig">No signal</div>'; audio.play('err'); await w(900); line(`<b>${esc(failure.title)}</b><br>${esc(failure.hint)}`, 'msg'); end(false); return; }
      scr.className = 'mon-screen bios';
      const vendor = (v.mobo.name.split(' ')[0] || 'BIOS').toUpperCase();
      scr.innerHTML = `<div class="bhead"><b>${esc(vendor)}</b><span>UEFI firmware 2.${(v.mobo.name.length % 9) + 1}</span></div>`;
      audio.play('beep'); audio.play('hdd'); line(`${esc(v.mobo.name)}`); await w(300);
      if (failure && ['NOCPU', 'NOCOOL'].includes(failure.code)) { audio.play('err'); await w(500); line(failure.code === 'NOCPU' ? 'CPU not detected' : 'CPU over temperature: system halted', 'err'); line(esc(failure.hint), 'dim'); end(false); return; }
      line(`CPU: ${esc(v.cpu.name)} @ ${(2.6 + v.cpu.perf / 40).toFixed(1)} GHz`); await w(350);
      // memory test counting up
      if (!v.ram.length) { audio.play('err'); await w(400); line('No memory detected', 'err'); line('Three long beeps', 'dim'); end(false); return; }
      const mt = line('Memory test: 0 MB'); const total = ramGB * 1024, step = Math.max(256, total / 22);
      for (let m = 0; m < total; m += step) { mt.textContent = `Memory test: ${Math.round(m)} MB`; if (!skip && Math.round(m / step) % 3 === 0) audio.play('post'); await w(40); }
      mt.textContent = `Memory test: ${total} MB OK`; mt.classList.add('ok'); await w(220);
      line(`Memory: ${v.ram.map(p => esc(p.name.replace(/^[A-Za-z]+ /, ''))).join(' + ')}`, 'dim'); await w(180);
      if (!v.gpu && !v.cpu.igpu) { audio.play('err'); await w(500); line('No video output detected', 'err'); line('One long, two short beeps', 'dim'); end(false); return; }
      line(`Video: ${esc(v.gpu ? v.gpu.name : 'Integrated graphics')}`); await w(260);
      line('Detecting storage…', 'dim'); await w(500);
      for (const d of v.drives) { line(`Drive: ${esc(d.name)}`); await w(180); }
      if (v.net) { line(`Network: ${esc(v.net.name)}`, 'dim'); await w(150); }
      if (failure && failure.code === 'POSTERR') { audio.play('err'); await w(500); line(esc(failure.title), 'err'); line(esc(failure.hint), 'dim'); end(false); return; }
      if (failure && failure.code === 'NODRIVE') { audio.play('err'); await w(500); line('No boot device found', 'err'); line('Insert a drive and press any key', 'dim'); end(false); return; }
      if (failure && failure.code === 'NOOS') { audio.play('err'); await w(600); line('Boot device found but contains no operating system', 'err'); line('Install a Windows or Linux licence, then try again', 'dim'); end(false); return; }
      if (failure && failure.code === 'DEAD') { audio.play('crash'); await w(700); scr.className = 'mon-screen dark'; scr.innerHTML = '<div class="nosig">No signal</div>'; await w(900); line(`<b>${esc(failure.title)}</b><br>${esc(failure.hint)}`, 'msg'); end(false); return; }
      if (failure && failure.code === 'PSUWEAK') { audio.play('crash'); await w(300); scr.className = 'mon-screen dark'; scr.innerHTML = ''; await w(900); line(`<b>${esc(failure.title)}</b><br>${esc(failure.hint)}`, 'msg'); end(false); return; }
      line('All tests passed', 'ok'); audio.play('success');
      { const bb = root.querySelector('#mbios'); line('Press DEL for setup', 'dim'); bb.hidden = false; let want = false; bb.onclick = () => { want = true; };
        for (let i = 0; i < (fast ? 8 : 24) && !want && !skip; i++) await sleep(100); bb.hidden = true; if (want) { const ch = await biosSetup(scr, v, bios, () => stopped, root, osApi); if (ch) { v.os = ch; reinstall = true; } scr.className = 'mon-screen bios'; } else await w(300); }
      // no operating system yet: the installer asks which one to put on the drive
      if (!v.os && osApi) {
        const part = await osPicker(scr, osApi, 'first', () => stopped);
        if (!part) { scr.className = 'mon-screen bios'; line('No operating system installed', 'err'); line('Power the PC on again and pick one to install', 'dim'); end(false); return; }
        v.os = part; reinstall = true;
      } else if (!v.os) { line('No operating system installed', 'err'); end(false); return; }
      // operating system setup
      if (install || reinstall) {
        scr.className = 'mon-screen setup'; const os = v.os.name;
        scr.innerHTML = `<div class="sw"><div class="dots"><i></i><i></i><i></i><i></i><i></i></div><h2>Setting up ${esc(os)}</h2><p id="sst">Preparing your drive</p><div class="bar"><i id="sbar"></i></div><small id="spc">0%</small><small class="muted">This takes a few minutes on a real machine. Faster drives finish sooner.</small></div>`;
        const steps = ['Preparing your drive', 'Copying system files', 'Installing features', 'Installing drivers', 'Applying updates', 'Finishing up'];
        const dur = Math.min(9000, Math.max(3500, 14000 - Math.min(speed, 6000) * 1.5)); const t0 = performance.now();
        while (true) {
          if (stopped) throw 0; const p = skip ? 1 : Math.min(1, (performance.now() - t0) / (fast ? dur / 3 : dur)); const eased = 1 - Math.pow(1 - p, 1.6) * 0.0 - 0; // linear with steps
          scr.querySelector('#sbar').style.width = (p * 100) + '%'; scr.querySelector('#spc').textContent = Math.floor(p * 100) + '%'; scr.querySelector('#sst').textContent = steps[Math.min(steps.length - 1, Math.floor(p * steps.length))];
          if (p >= 1) break; await sleep(60);
        }
        audio.play('success'); await w(500); scr.innerHTML = '<div class="sw"><h2>Restarting</h2><div class="dots"><i></i><i></i><i></i><i></i><i></i></div></div>'; await w(1400);
      }
      // OS splash and desktop
      scr.className = 'mon-screen splash'; scr.innerHTML = `<div class="sw"><div class="dots big"><i></i><i></i><i></i><i></i><i></i></div><small>${esc(v.os.name)}</small></div>`; audio.play('hdd'); await w(900); audio.play('hdd'); await w(600);
      const t = new Date(); const clock = t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      scr.className = 'mon-screen desk'; audio.play('chime');
      scr.innerHTML = desktopHtml(v, ramGB, clock); wireDesktop(scr);
      end(true);
    } catch (e) { if (e !== 0) { console.error(e); finish(); } }
  })();
  return done;
}

const ICON = {
  pc: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M9 20h6M12 16v4"/>', folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', pad: '<rect x="3" y="8" width="18" height="9" rx="4"/><path d="M8 11v3M6.5 12.5h3M16 12h.01M18 13.5h.01"/>',
  bin: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2"/>',
};
const di = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
function desktopHtml(v, ramGB, clock) {
  const win = !!v.os.win, name = esc(v.os.name);
  const icons = [['pc', win ? 'This PC' : 'Computer', 'sys'], ['folder', 'Files', ''], ['globe', 'Browser', ''], ['pad', 'Games', ''], ['bin', win ? 'Recycle Bin' : 'Trash', '']].map(([k, l, w]) => `<span class="dico" ${w ? `data-w="${w}"` : ''}>${di(k)}<em>${l}</em></span>`).join('');
  const storage = v.drives.map(d => `<li><b>${esc(d.name)}</b><small>${d.gb >= 1000 ? d.gb / 1000 + ' TB' : d.gb + ' GB'} ${d.kind}</small></li>`).join('') || '<li>No drives</li>';
  const sys = `<div class="dwin" id="dwin" hidden><header><b>${win ? 'System' : 'About this computer'}</b><button data-w="close" aria-label="Close">x</button></header><div class="dbody"><div class="dbig">${name}</div><dl><dt>Processor</dt><dd>${esc(v.cpu.name)}</dd><dt>Memory</dt><dd>${ramGB} GB ${v.ram[0] ? esc(v.ram[0].type) : ''}</dd><dt>Graphics</dt><dd>${esc(v.gpu ? v.gpu.name : 'Integrated graphics')}</dd><dt>Board</dt><dd>${esc(v.mobo.name)}</dd><dt>Power</dt><dd>${v.psu ? v.psu.watts + ' W' : '-'}</dd></dl><h5>Storage</h5><ul>${storage}</ul></div></div>`;
  const start = win
    ? `<div class="smenu" id="smenu" hidden><b>Pinned</b><div class="sgrid"><span>${di('folder')}Files</span><span>${di('globe')}Browser</span><span>${di('pad')}Games</span><span data-w="sys">${di('pc')}System</span><span>${di('gear')}Settings</span></div><footer><span>Rigsmith user</span><i>${di('gear')}</i></footer></div>`
    : `<div class="smenu lin" id="smenu" hidden><b>Applications</b><div class="sgrid"><span>${di('folder')}Files</span><span>${di('globe')}Browser</span><span>${di('pad')}Games</span><span data-w="sys">${di('pc')}About</span><span>${di('gear')}Settings</span></div></div>`;
  const bar = win
    ? `<div class="task win"><button class="tstart" data-w="start" aria-label="Start"><svg viewBox="0 0 16 16"><path d="M1 2.5l6-.8v5.5H1zM8 1.6l7-1v6.6H8zM1 8h6v5.5l-6-.8zM8 8h7v6.5l-7-1z" fill="#5cc8ff"/></svg></button><span class="tsearch">Search</span><span class="tgrow"></span><span class="ttray">${v.net ? 'Wi-Fi · ' : ''}${clock}</span></div>`
    : `<div class="ptop"><button data-w="start">Activities</button><span class="tgrow"></span><span>${clock}</span><span>${v.net ? 'Wi-Fi' : ''}</span></div><div class="dock">${['folder', 'globe', 'pad', 'gear'].map(k => `<i>${di(k)}</i>`).join('')}</div>`;
  return `<div class="wall ${win ? 'w' : 'l'}"></div><div class="icons">${icons}</div><div class="welcome"><b>Welcome</b><small>${esc(v.cpu.name)} · ${ramGB} GB · ${esc(v.gpu ? v.gpu.name : 'Integrated graphics')}</small></div>${sys}${start}${bar}`;
}
function wireDesktop(scr) {
  scr.onclick = e => { const t = e.target.closest('[data-w]'); const win = scr.querySelector('#dwin'), sm = scr.querySelector('#smenu'); if (!t) { if (sm) sm.hidden = true; return; }
    const k = t.dataset.w; if (k === 'sys') { win.hidden = false; sm.hidden = true; } else if (k === 'close') win.hidden = true; else if (k === 'start') sm.hidden = !sm.hidden; };
}
function biosSetup(scr, v, bios, isStopped, root, osApi) {
  return new Promise(res => {
    let chosen = null;
    const ramGB = v.ram.reduce((n, p) => n + p.gb, 0), tabs = ['Main', 'Advanced', 'Monitor', 'Boot', 'Exit']; let tab = 0;
    const seed = v.cpu.name.length;
    const rows = () => ({
      Main: [['BIOS version', '2.' + ((v.mobo.name.length % 9) + 1) + '.0'], ['Processor', v.cpu.name], ['Total memory', ramGB + ' GB'], ['Graphics', v.gpu ? v.gpu.name : 'Integrated'], ['Board', v.mobo.name], ['System date', new Date().toLocaleDateString()]],
      Advanced: [['Memory profile (XMP)', bios.xmp ? 'Enabled' : 'Disabled'], ['Resizable BAR', bios.rebar ? 'Enabled' : 'Disabled'], ['Fan curve', bios.curve || 'balanced'], ['Virtualization', 'Enabled'], ['Secure boot', 'Enabled'], ['Boot mode', 'UEFI']],
      Monitor: [['CPU temperature', (34 + seed % 8) + ' C'], ['Chassis fans', (v.fans || []).length + ' connected'], ['CPU fan', (1180 + seed * 7) + ' RPM'], ['CPU core voltage', '1.' + (10 + seed % 6) + ' V'], ['+12 V rail', '12.0' + (seed % 4) + ' V'], ['+5 V rail', '5.0' + (seed % 3) + ' V']],
      Boot: v.drives.map((d, i) => [`Boot option ${i + 1}`, d.name]).concat(v.drives.length ? [] : [['Boot option 1', 'None']]).concat([['Installed system', v.os ? v.os.name : 'None']]),
    });
    const draw = () => {
      scr.className = 'mon-screen bset';
      const r = rows(), body = tab === 4 ? '<p>Leave setup and continue starting the PC.</p><button class="bx" data-bx="exit">Save and exit</button>' : `<table>${r[tabs[tab]].map(([k, val]) => `<tr><td>${esc(k)}</td><td>${esc(val)}</td></tr>`).join('')}</table>${tab === 3 && osApi ? '<button class="bx" data-bx="os">Install or change operating system</button>' : ''}`;
      scr.innerHTML = `<div class="bsh"><b>UEFI setup utility</b><span>${esc(v.mobo.name)}</span></div><div class="btabs">${tabs.map((t, i) => `<button data-bt="${i}" class="${i === tab ? 'on' : ''}">${t}</button>`).join('')}</div><div class="bbody">${body}</div><div class="bfoot">Tap a tab to browse. Pick a different system in Boot. XMP and fan curves are in the Tune sheet.</div>`;
    };
    scr.onclick = e => { const bt = e.target.closest('[data-bt]'), bx = e.target.closest('[data-bx]'); if (bt) { tab = +bt.dataset.bt; draw(); } if (bx && bx.dataset.bx === 'os') { scr.onclick = null; osPicker(scr, osApi, 'bios', isStopped).then(part => { if (part) { chosen = part; v = { ...v, os: part }; } wire(); draw(); }); } else if (bx) { scr.onclick = null; res(chosen); } };
    const wire = () => { scr.onclick = clickH; }; const clickH = scr.onclick;
    draw();
  });
}

/** Installer inside the monitor: choose a licence from the rack or buy one on the spot. Resolves with the part or null. */
function osPicker(scr, api, mode, isStopped) {
  return new Promise(res => {
    const draw = () => {
      scr.className = 'mon-screen osp';
      const own = api.owned(), shop = api.shop();
      scr.innerHTML = `<div class="ospH"><b>${mode === 'first' ? 'No operating system found' : 'Change operating system'}</b><small>${mode === 'first' ? 'Choose what to install on the drive.' : 'The old system is wiped from this drive. The licence stays in your rack.'}</small></div>`
        + `<div class="ospL"><h4>Your licences</h4>${own.length ? own.map(o => `<button class="ospR" data-use="${o.uid}"><i>${o.win ? 'W' : 'L'}</i><span>${esc(o.name)}</span><em>Install</em></button>`).join('') : '<p class="dim">No licence in your rack.</p>'}`
        + `<h4>Buy a licence</h4>${shop.map(o => `<button class="ospR" data-buy="${o.pid}"><i>${o.win ? 'W' : 'L'}</i><span>${esc(o.name)}</span><em>${o.price ? esc(api.fmt(o.price)) : 'Free'}</em></button>`).join('')}</div><button class="bx" data-cancel>${mode === 'first' ? 'Power off' : 'Back'}</button>`;
    };
    draw();
    scr.onclick = e => {
      if (isStopped()) return res(null);
      const u = e.target.closest('[data-use]'), b = e.target.closest('[data-buy]'), c = e.target.closest('[data-cancel]');
      if (u) { scr.onclick = null; res(api.set(u.dataset.use)); } else if (b) { const uid = api.buy(b.dataset.buy); if (uid) { audio.play('buy'); draw(); } else audio.play('err'); } else if (c) { scr.onclick = null; res(null); }
    };
  });
}
