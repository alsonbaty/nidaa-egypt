// node tools/make-icons.cjs : draws the launcher icons with Playwright's Chromium
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../res/');
const art = (s) => `<g transform="translate(54 54) scale(${s})"><circle r="25" fill="none" stroke="#0b57a4" stroke-width="5"/><circle r="34" fill="none" stroke="#0b57a4" stroke-width="3" opacity=".35"/><g transform="translate(-10.5 -15) scale(.96)"><path d="M11 0C14 6 21 12 21 18a10 10 0 0 1-20 0C1 12 8 6 11 0z" fill="#cf1b36"/><path d="M5 18a6 6 0 0 0 5 6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g></g>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (svg, n, f) => { fs.mkdirSync(path.dirname(f), { recursive: true }); await p.setViewportSize({ width: n, height: n }); await p.setContent(`<body style="margin:0">${svg.replace('<svg', `<svg width="${n}" height="${n}" style="display:block"`)}`); await p.screenshot({ path: f, omitBackground: true }); };
  const full = `<svg viewBox="0 0 108 108"><rect x="4" y="4" width="100" height="100" rx="26" fill="#fff"/>${art(1.15)}</svg>`;
  for (const [d, n] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) await shot(full, n, `${R}mipmap-${d}/ic_launcher.png`);
  await shot(`<svg viewBox="0 0 108 108">${art(.86)}</svg>`, 432, R + 'mipmap-xxxhdpi/ic_fg.png');
  await shot(full, 512, path.join(__dirname, '../icon-512.png'));
  await b.close();
})();
