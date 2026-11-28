// Renders the Sanchari mark and the default link-preview image from SVG to PNG with Playwright's Chromium.
// Run: node scripts/make-web-assets.js   (writes public/og.png, public/icon-*.png, public/favicon.png)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const INK = '#111110', PAPER = '#F7F5F3', ACCENT = '#17694F';
const mark = (size, pad = 0) => {
  const r = (size - pad * 2) / 2, c = size / 2, s = (size - pad * 2) / 32;
  const t = (x, y) => `${pad + x * s},${pad + y * s}`;
  return `<circle cx="${c}" cy="${c}" r="${r}" fill="${INK}"/>
  <path d="M${t(9, 25)} C${t(9, 18)} ${t(23, 19)} ${t(22, 13)} C${t(21.4, 9.5)} ${t(14, 10)} ${t(14, 6.5)}" stroke="#fff" stroke-width="${3 * s}" fill="none" stroke-linecap="round"/>
  <circle cx="${pad + 14 * s}" cy="${pad + 6.5 * s}" r="${2.2 * s}" fill="#fff"/>`;
};
const icon = (size, maskable) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${maskable ? `<rect width="${size}" height="${size}" fill="${PAPER}"/>${mark(size, size * 0.18)}` : mark(size)}</svg>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${PAPER}"/>
  <g transform="translate(640,0)">
    <rect width="560" height="630" fill="#DCE3D6"/>
    <circle cx="380" cy="150" r="70" fill="#F3EEDC"/>
    <path d="M0,330 C90,270 170,300 260,250 S430,210 560,260 L560,630 L0,630Z" fill="#A9BBA6"/>
    <path d="M0,420 C110,360 220,400 320,350 S480,330 560,370 L560,630 L0,630Z" fill="#6F8F70"/>
    <path d="M0,510 C120,470 240,500 360,460 S500,450 560,470 L560,630 L0,630Z" fill="#36573F"/>
    <path d="M120,630 C140,560 300,560 290,500 C284,465 220,470 225,430" stroke="#F3EEDC" stroke-width="14" fill="none" stroke-linecap="round"/>
  </g>
  <g transform="translate(72,74)">${mark(64)}</g>
  <text x="152" y="120" font-family="Plus Jakarta Sans, Helvetica, Arial, sans-serif" font-weight="800" font-size="44" letter-spacing="-2" fill="${INK}">Sanchari</text>
  <text font-family="Plus Jakarta Sans, Helvetica, Arial, sans-serif" font-weight="800" font-size="70" letter-spacing="-3.5" fill="${INK}">
    <tspan x="72" y="290">Travel with people</tspan><tspan x="72" y="368">who travel like you.</tspan></text>
  <text x="72" y="452" font-family="Plus Jakarta Sans, Helvetica, Arial, sans-serif" font-weight="500" font-size="28" fill="#3B3936">Weekend group trips from Bengaluru.</text>
  <rect x="72" y="500" width="300" height="52" rx="26" fill="${ACCENT}"/>
  <text x="222" y="534" text-anchor="middle" font-family="Plus Jakarta Sans, Helvetica, Arial, sans-serif" font-weight="700" font-size="22" fill="#fff">Verified hosts · 18+</text>
</svg>`;

(async () => {
  const out = path.join(__dirname, '..', 'public');
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const render = async (svg, w, h, file) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&display=swap" rel="stylesheet"><style>html,body{margin:0;background:transparent}</style></head><body>${svg}</body></html>`);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, file), omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  };
  await render(og, 1200, 630, 'og.png');
  await render(icon(512), 512, 512, 'icon-512.png');
  await render(icon(192), 192, 192, 'icon-192.png');
  await render(icon(512, true), 512, 512, 'icon-maskable-512.png');
  await render(icon(48), 48, 48, 'favicon.png');
  fs.writeFileSync(path.join(out, 'og.svg'), og);
  await browser.close();
})();
