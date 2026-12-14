// Small dependency-free SVG charts with axes, grid, legend and area fill.
let uid = 0;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = (max) => { const p = Math.pow(10, Math.floor(Math.log10(max || 1))); const f = max / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };

/** series: [{name,color,data:[...],fill?:bool,dash?:bool}], opts: {w,h,min,max,unit,limit:{v,label},xLabel,xTicks:[labels], title, desc} */
export function lineChart(series, o = {}) {
  const w = o.w || 320, h = o.h || 170, L = 34, R = 10, T = 12, B = 30; const pw = w - L - R, ph = h - T - B;
  const all = series.flatMap(s => s.data); const lo = o.min ?? 0; const hi = o.max ?? nice(Math.max(1, ...all) * 1.08);
  const n = Math.max(2, ...series.map(s => s.data.length)); const X = i => L + (i / (n - 1)) * pw, Y = v => T + ph - ((v - lo) / (hi - lo || 1)) * ph;
  const id = 'g' + (uid++); let g = '';
  const ticks = 4; for (let i = 0; i <= ticks; i++) { const v = lo + ((hi - lo) * i) / ticks, y = Y(v); g += `<line x1="${L}" x2="${w - R}" y1="${y}" y2="${y}" class="gl"/><text x="${L - 5}" y="${y + 3.5}" text-anchor="end" class="ax">${Math.round(v)}</text>`; }
  const xt = o.xTicks || []; xt.forEach((t, i) => { const x = L + (i / Math.max(1, xt.length - 1)) * pw; g += `<line x1="${x}" x2="${x}" y1="${T}" y2="${T + ph}" class="gl v"/><text x="${x}" y="${h - 14}" text-anchor="${i === 0 ? 'start' : i === xt.length - 1 ? 'end' : 'middle'}" class="ax">${esc(t)}</text>`; });
  if (o.xLabel) g += `<text x="${L + pw / 2}" y="${h - 2}" text-anchor="middle" class="ax lab">${esc(o.xLabel)}</text>`;
  if (o.unit) g += `<text x="2" y="9" class="ax lab">${esc(o.unit)}</text>`;
  if (o.limit) { const y = Y(o.limit.v); g += `<line x1="${L}" x2="${w - R}" y1="${y}" y2="${y}" class="limit"/><text x="${w - R}" y="${y - 3}" text-anchor="end" class="ax warn">${esc(o.limit.label)}</text>`; }
  let defs = '';
  series.forEach((s, k) => {
    if (!s.data.length) return; const pts = s.data.map((v, i) => [X(i), Y(Math.min(hi, Math.max(lo, v)))]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    if (s.fill !== false) { defs += `<linearGradient id="${id}${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".34"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`; g += `<path d="${d}L${pts[pts.length - 1][0].toFixed(1)} ${T + ph}L${pts[0][0].toFixed(1)} ${T + ph}Z" fill="url(#${id}${k})"/>`; }
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
    const last = pts[pts.length - 1]; g += `<circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="${s.color}" stroke="var(--bg)" stroke-width="1.5"/>`;
  });
  g = `<line x1="${L}" x2="${L}" y1="${T}" y2="${T + ph}" class="axl"/><line x1="${L}" x2="${w - R}" y1="${T + ph}" y2="${T + ph}" class="axl"/>` + g;
  const legend = series.length > 1 || o.legend ? `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}${s.data.length ? ` <b>${Math.round(s.data[s.data.length - 1])}${o.suffix || ''}</b>` : ''}</span>`).join('')}</div>` : '';
  const alt = (o.title || 'Chart') + ': ' + series.map(s => `${s.name} ends at ${Math.round(s.data[s.data.length - 1] || 0)}${o.suffix || ''}`).join(', ');
  return `<figure class="fig"><svg class="chart2" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}"><defs>${defs}</defs>${g}</svg>${legend}</figure>`;
}

/** Horizontal bars: rows [{label,value,color?,note?}], optional marker (e.g. 60 fps). */
export function barChart(rows, o = {}) {
  const max = o.max || nice(Math.max(1, ...rows.map(r => r.value)) * 1.05);
  return `<figure class="fig bars" role="img" aria-label="${esc(o.title || 'Bar chart')}">` + rows.map(r => `<div class="brow"><span class="bl">${esc(r.label)}</span><span class="bt"><i style="width:${Math.max(2, (r.value / max) * 100)}%;background:${r.color || 'var(--accent)'}"></i>${o.marker ? `<u style="left:${(o.marker / max) * 100}%"></u>` : ''}</span><b class="bv">${Math.round(r.value)}${o.suffix || ''}</b></div>`).join('') + (o.marker ? `<div class="bnote">Line = ${o.marker}${o.suffix || ''}</div>` : '') + '</figure>';
}
