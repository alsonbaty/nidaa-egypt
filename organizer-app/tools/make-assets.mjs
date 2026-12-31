// Run once: node tools/make-assets.mjs <node_modules> <donor index.html>. Fills web/vendor, web/icons.js, web/base.css, web/fonts.css, web/style.json
import fs from 'node:fs';
const [nm, donor] = process.argv.slice(2), web = new URL('../web/', import.meta.url).pathname;
const cp = (a, b) => fs.copyFileSync(nm + '/' + a, web + 'vendor/' + b);
cp('maplibre-gl/dist/maplibre-gl.js', 'maplibre-gl.js'); cp('maplibre-gl/dist/maplibre-gl.css', 'maplibre-gl.css'); cp('maplibre-gl/dist/LICENSE.txt', 'LICENSE-maplibre.txt');
cp('jsqr/dist/jsQR.js', 'jsQR.js'); cp('jsqr/LICENSE', 'LICENSE-jsQR.txt');
const q = ['dist/qrcode.js', 'qrcode.js'].find((f) => fs.existsSync(`${nm}/qrcode-generator/${f}`)); cp('qrcode-generator/' + q, 'qrcode.js');
const r = ['dist/mapbox-gl-rtl-text.js', 'mapbox-gl-rtl-text.min.js', 'mapbox-gl-rtl-text.js'].find((f) => fs.existsSync(`${nm}/@mapbox/mapbox-gl-rtl-text/${f}`)); cp('@mapbox/mapbox-gl-rtl-text/' + r, 'rtl-text.js');
const names = 'add remove navigate chevron-back checkmark calendar calendar-outline people people-outline map map-outline person-circle person-circle-outline qr-code scan share-social ribbon flag time school medkit business information-circle-outline flash flash-off close stop-circle person-add key card people-circle people-circle-outline scan-outline flask heart construct earth'.split(' ');
const icons = Object.fromEntries(names.map((n) => [n, fs.readFileSync(`${nm}/ionicons/dist/svg/${n}.svg`, 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  .replace(/class="([^"]*)"/g, (_, c) => (c.includes('fill-none') ? 'fill="none" stroke="currentColor"' : '') + (c.includes('stroke-width') ? ' stroke-width="32"' : ''))]));
fs.writeFileSync(web + 'icons.js', 'const ICON=' + JSON.stringify(icons) + ';\n');
const css = fs.readFileSync(donor, 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1], i = css.indexOf(':root');
fs.writeFileSync(web + 'fonts.css', css.slice(0, i)); fs.writeFileSync(web + 'base.css', css.slice(i));
const s = await (await fetch('https://tiles.openfreemap.org/styles/bright')).json();
s.layers = s.layers.filter((l) => !/^poi|shield|housenumber|aeroway|one_way|oneway|ferry/.test(l.id));
for (const l of s.layers) { const t = l.layout?.['text-field']; if (t) l.layout['text-field'] = ['coalesce', ['get', 'name:ar'], ['get', 'name']]; }
fs.writeFileSync(web + 'style.json', JSON.stringify(s));
