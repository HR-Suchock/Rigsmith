// The Rigsmith mark. One drawing used by the app icon, the opening animation and the top bar,
// so they always match: a chip with twelve pins and a bolt-shaped R cut into it.
const PINS = ['M176 56v40', 'M256 56v40', 'M336 56v40', 'M176 416v40', 'M256 416v40', 'M336 416v40', 'M56 176h40', 'M56 256h40', 'M56 336h40', 'M416 176h40', 'M416 256h40', 'M416 336h40'];
const GLYPH = 'M170 330h172l-18-40h-54v-30h46l-16-36H226v-26h-56z';
export function markSvg({ cls = 'mark', animate = false, label = 'Rigsmith' } = {}) {
  const a = (i, extra = '') => (animate ? ` class="lg-pin" style="--i:${i}"` : extra);
  return `<svg class="${cls}" viewBox="0 0 512 512" role="img" aria-label="${label}">
  <rect class="lg-body" x="96" y="96" width="320" height="320" rx="44" fill="#161b22" stroke="#ffb020" stroke-width="14"/>
  <g stroke="#ffb020" stroke-width="14" stroke-linecap="round" fill="none">${PINS.map((d, i) => `<path${a(i)} d="${d}"/>`).join('')}</g>
  <path class="lg-glyph" d="${GLYPH}" fill="#ffb020"/></svg>`;
}
