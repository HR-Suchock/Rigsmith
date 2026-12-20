// Renders the launcher icon and splash screens from www/js/logo.js so they always match the in-game logo.
// Run: node tools/make-icons.mjs   (needs playwright with chromium)
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { markSvg } from '../www/js/logo.js';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('assets', { recursive: true }); mkdirSync('www/img', { recursive: true });
const mark = markSvg({ cls: 'm' });
writeFileSync('www/img/icon.svg', mark.replace('<svg class="m"', '<svg xmlns="http://www.w3.org/2000/svg"'));
const page = async (b, w, h, bg, size, file, pad = 0) => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<body style="margin:0;width:${w}px;height:${h}px;background:${bg};display:grid;place-items:center"><div style="width:${size}px;height:${size}px">${mark.replace('class="m"', 'width="100%" height="100%"')}</div></body>`);
  await p.screenshot({ path: file, omitBackground: bg === 'transparent' }); await p.close();
};
const b = await chromium.launch();
await page(b, 1024, 1024, '#080d18', 900, 'assets/icon-only.png');
await page(b, 1024, 1024, 'transparent', 680, 'assets/icon-foreground.png');
await page(b, 1024, 1024, '#080d18', 1024, 'assets/icon-background.png', 0).then(async () => { const p = await b.newPage({ viewport: { width: 1024, height: 1024 } }); await p.setContent('<body style="margin:0;background:#080d18"></body>'); await p.screenshot({ path: 'assets/icon-background.png' }); await p.close(); });
await page(b, 2732, 2732, '#080d18', 760, 'assets/splash.png');
await page(b, 2732, 2732, '#080d18', 760, 'assets/splash-dark.png');
await b.close(); console.log('icons written');
