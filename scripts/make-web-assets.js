// Renders the Sanchari mark and the default link-preview image from SVG to PNG with Playwright's Chromium.
// Run: node scripts/make-web-assets.js   (writes public/og.png, public/icon-*.png, public/favicon.png)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const INK = '#111110';
const B = { night: '#1C1A3A', plum: '#5A3466', coral: '#E8735A', marigold: '#F4B544', sun: '#FFD27A', cream: '#FFF4DE', ridge: '#4A2E5C', ghat: '#17694F' };
// Same paths as src/components/Brand.tsx (64-unit grid).
const FAR = 'M0 38 C10 33 18 35 26 31 C34 27 44 31 52 28 C57 26 61 27 64 28 V64 H0 Z';
const NEAR = 'M0 47 C10 42 20 46 30 42 C40 38 50 42 64 39 V64 H0 Z';
const ROAD = 'M18 64 C17 56 40 56 40 50 C40 45 28 46 30 40';
const sky = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.night}"/><stop offset="0.45" stop-color="${B.plum}"/><stop offset="0.78" stop-color="${B.coral}"/><stop offset="1" stop-color="${B.marigold}"/></linearGradient>`;
// The mark at `size` px, drawn at x,y. rx 0 for full-bleed (maskable) icons.
const mark = (size, x = 0, y = 0, rx = 18, id = 'm') => `<g transform="translate(${x},${y}) scale(${size / 64})"><defs>${sky(id)}<clipPath id="${id}c"><rect width="64" height="64" rx="${rx}"/></clipPath></defs>
  <g clip-path="url(#${id}c)"><rect width="64" height="64" fill="url(#${id})"/>
  <circle cx="12" cy="11" r="1.1" fill="${B.cream}" opacity="0.8"/><circle cx="21" cy="7" r="0.8" fill="${B.cream}" opacity="0.6"/><circle cx="8" cy="20" r="0.7" fill="${B.cream}" opacity="0.5"/>
  <circle cx="42" cy="27" r="14" fill="${B.sun}" opacity="0.22"/><circle cx="42" cy="27" r="9" fill="${B.sun}"/>
  <path d="${FAR}" fill="${B.ridge}"/><path d="${NEAR}" fill="${B.ghat}"/>
  <path d="${ROAD}" stroke="${B.cream}" stroke-width="4.2" fill="none" stroke-linecap="round"/></g></g>`;
const icon = (size, maskable) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${maskable ? mark(size, 0, 0, 0) : mark(size)}</svg>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.night}"/><stop offset="0.5" stop-color="${B.plum}"/><stop offset="0.82" stop-color="${B.coral}"/><stop offset="1" stop-color="${B.marigold}"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="900" cy="420" r="230" fill="${B.sun}" opacity="0.16"/><circle cx="900" cy="420" r="140" fill="${B.sun}"/>
  <path d="M0,430 C190,350 340,390 500,330 S860,300 1200,350 L1200,630 L0,630Z" fill="${B.ridge}"/>
  <path d="M0,500 C200,440 400,490 600,445 S960,420 1200,450 L1200,630 L0,630Z" fill="${B.ghat}"/>
  <path d="M330,630 C320,560 760,560 760,500 C760,455 560,465 590,420" stroke="${B.cream}" stroke-width="18" fill="none" stroke-linecap="round" opacity="0.95"/>
  ${mark(112, 72, 64, 18, 'o')}
  <text x="206" y="146" font-family="Plus Jakarta Sans, Helvetica, Arial, sans-serif" font-weight="800" font-size="84" letter-spacing="-4" fill="${B.cream}">Sanchari</text>
  <text font-family="Plus Jakarta Sans, Helvetica, Arial, sans-serif" font-weight="800" font-size="56" letter-spacing="-2.5" fill="#fff">
    <tspan x="72" y="262">Travel with people</tspan><tspan x="72" y="326">who travel like you.</tspan></text>
  <text x="72" y="382" font-family="Plus Jakarta Sans, Helvetica, Arial, sans-serif" font-weight="500" font-size="26" fill="${B.cream}">Weekend group trips from Bengaluru · verified hosts · 18+</text>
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
