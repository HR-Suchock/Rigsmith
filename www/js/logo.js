// The Rigsmith mark. One drawing used by the app icon, the opening animation and the top bar,
// so they always match: a chip with twelve pins and a bolt-shaped R cut into it.
const PINS = ['M176 56v40', 'M256 56v40', 'M336 56v40', 'M176 416v40', 'M256 416v40', 'M336 416v40', 'M56 176h40', 'M56 256h40', 'M56 336h40', 'M416 176h40', 'M416 256h40', 'M416 336h40'];
const GLYPH = 'M170 330h172l-18-40h-54v-30h46l-16-36H226v-26h-56z';
export function markSvg({ cls = 'mark', animate = false, label = 'Rigsmith' } = {}) {
  const a = (i, extra = '') => (animate ? ` class="lg-pin" style="--i:${i}"` : extra);
  return `<svg class="${cls}" viewBox="0 0 512 512" role="img" aria-label="${label}">
  <defs><linearGradient id="lgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#67e8f9"/><stop offset="1" stop-color="#2563eb"/></linearGradient>
  <linearGradient id="lgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12233d"/><stop offset="1" stop-color="#0a1426"/></linearGradient></defs>
  <rect class="lg-body" x="96" y="96" width="320" height="320" rx="52" fill="url(#lgb)" stroke="url(#lgg)" stroke-width="14"/>
  <rect x="124" y="124" width="264" height="264" rx="34" fill="none" stroke="#22d3ee" stroke-opacity=".22" stroke-width="3"/>
  <g stroke="url(#lgg)" stroke-width="14" stroke-linecap="round" fill="none">${PINS.map((d, i) => `<path${a(i)} d="${d}"/>`).join('')}</g>
  <path class="lg-glyph" d="M190 346V168h86a52 52 0 0 1 0 104h-86M276 272l66 74" fill="none" stroke="url(#lgg)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
  <g fill="#e6fbff"><circle cx="190" cy="346" r="11"/><circle cx="342" cy="346" r="11"/><circle cx="328" cy="220" r="9"/></g></svg>`;
}
