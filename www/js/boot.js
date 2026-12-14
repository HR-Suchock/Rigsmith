// Full-screen monitor: BIOS POST, failure screens, operating-system setup, then the desktop.
import * as audio from './audio.js';
let cur = null;
export const bootOpen = () => !!cur;
export function cancelBoot() { if (cur) { cur.stop(); return true; } return false; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BEEPS = { NORAM: [3, 'Three long beeps: memory not detected'], NOGPU: [1, 'One long, two short beeps: no video output'], NOCPU: [0, ''], NOCOOL: [0, ''] };

export async function bootScreen({ v, r, install, speed = 500, fast = false }) {
  const root = document.createElement('div'); root.className = 'mon'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Monitor');
  root.innerHTML = '<div class="mon-bezel"><div class="mon-screen" id="ms"></div><div class="mon-led"></div></div><div class="mon-bar"><button class="btn sm ghost" id="mskip">Skip</button><button class="btn sm primary" id="mclose" hidden>Close</button></div>';
  document.body.appendChild(root); const scr = root.querySelector('#ms'); let stopped = false, skip = false, finished = false; const esc_ = e => { if (e.key === 'Escape') stop(); };
  const closeB = root.querySelector('#mclose'), skipB = root.querySelector('#mskip');
  const finish = () => { if (finished) return; finished = true; cur = null; document.removeEventListener('keydown', esc_); root.classList.add('out'); setTimeout(() => root.remove(), 260); res(); };
  let res; const done = new Promise(r => (res = r));
  const stop = () => { stopped = true; finish(); };
  document.addEventListener('keydown', esc_);
  cur = { stop }; closeB.onclick = finish; skipB.onclick = () => { skip = true; };
  const w = async ms => { if (stopped) throw 0; if (skip) return; await sleep(fast ? ms / 3 : ms); if (stopped) throw 0; };
  const line = (t, c = '') => { const d = document.createElement('div'); d.className = 'tl ' + c; d.innerHTML = t; scr.appendChild(d); scr.scrollTop = 1e6; return d; };
  const end = (ok) => { skipB.hidden = true; closeB.hidden = false; closeB.textContent = ok ? 'Done' : 'Close'; closeB.focus({ preventScroll: true }); };
  (async () => {
    try {
      scr.className = 'mon-screen dark'; await w(500);
      const ramGB = v.ram.reduce((n, p) => n + p.gb, 0), failure = !r.ok ? r.failure : null;
      // dead before anything shows
      if (failure && ['NOPSU', 'NOMB'].includes(failure.code)) { scr.innerHTML = '<div class="nosig">No signal</div>'; audio.play('err'); await w(900); line(`<b>${esc(failure.title)}</b><br>${esc(failure.hint)}`, 'msg'); end(false); return; }
      scr.className = 'mon-screen bios';
      const vendor = (v.mobo.name.split(' ')[0] || 'BIOS').toUpperCase();
      scr.innerHTML = `<div class="bhead"><b>${esc(vendor)}</b><span>UEFI firmware 2.${(v.mobo.name.length % 9) + 1}</span></div>`;
      audio.play('beep'); line(`${esc(v.mobo.name)}`); await w(300);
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
      if (failure && failure.code === 'NODRIVE') { audio.play('err'); await w(500); line('No boot device found', 'err'); line('Insert a drive and press any key', 'dim'); end(false); return; }
      if (failure && failure.code === 'NOOS') { audio.play('err'); await w(600); line('Boot device found but contains no operating system', 'err'); line('Install a Windows or Linux licence, then try again', 'dim'); end(false); return; }
      if (failure && failure.code === 'DEAD') { audio.play('crash'); await w(700); scr.className = 'mon-screen dark'; scr.innerHTML = '<div class="nosig">No signal</div>'; await w(900); line(`<b>${esc(failure.title)}</b><br>${esc(failure.hint)}`, 'msg'); end(false); return; }
      if (failure && failure.code === 'PSUWEAK') { audio.play('crash'); await w(300); scr.className = 'mon-screen dark'; scr.innerHTML = ''; await w(900); line(`<b>${esc(failure.title)}</b><br>${esc(failure.hint)}`, 'msg'); end(false); return; }
      line('All tests passed', 'ok'); audio.play('success'); await w(700);
      // operating system setup
      if (install) {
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
      scr.className = 'mon-screen splash'; scr.innerHTML = `<div class="sw"><div class="dots big"><i></i><i></i><i></i><i></i><i></i></div><small>${esc(v.os.name)}</small></div>`; await w(1500);
      const t = new Date(); const clock = t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      scr.className = 'mon-screen desk'; audio.play('level');
      scr.innerHTML = `<div class="wall"></div><div class="icons"><span><i></i>Recycle</span><span><i></i>Files</span><span><i></i>Browser</span><span><i></i>Games</span></div><div class="welcome"><b>Welcome</b><small>${esc(v.cpu.name)} · ${ramGB} GB · ${esc(v.gpu ? v.gpu.name : 'Integrated graphics')}</small></div><div class="task"><i></i><span>${esc(v.os.name)}</span><em>${clock}</em></div>`;
      end(true);
    } catch (e) { if (e !== 0) { console.error(e); finish(); } }
  })();
  return done;
}
