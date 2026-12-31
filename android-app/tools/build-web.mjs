// يجمع web/ في ملف HTML واحد والشبكة الوحيدة المسموحة هي سيرفر الخريطة وسيرفر الحملات: node tools/build-web.mjs <output.html>
import { copyFileSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
const web = new URL('../web/', import.meta.url), read = p => readFileSync(new URL(p, web), 'utf8');
const RANGE = {
  arabic: 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+2012-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
};
const fonts = readdirSync(new URL('fonts/', web)).filter(f => f.endsWith('.woff2')).map(f => {
  const [, fam, set, w] = f.match(/^(inter|ibm-plex-sans-arabic)-(arabic|latin)-(\d+)-/);
  const name = fam === 'inter' ? 'Inter' : 'IBM Plex Sans Arabic';
  return `@font-face{font-family:"${name}";font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(new URL('fonts/' + f, web)).toString('base64')}) format("woff2");unicode-range:${RANGE[set]}}`;
}).join('\n');
// الموديل ES module؛ ملفات file:// مش بتحمّل modules، فبنحوّله لسكريبت عادي
const mjs = read('model/nidaa-models.mjs');
const body = mjs.replace(/^import W from .*$/m, `const W=${JSON.stringify(JSON.parse(read('model/weights.json')))};`).replace(/^export \{(.*)\};\s*$/m, 'return {$1};');
if (/^(import|export) /m.test(body)) throw new Error('model file format changed');
const model = `const NIDAA_MODEL=(()=>{\n${body}\n})();\nconst NIDAA_CENTERS=${JSON.stringify(JSON.parse(read('model/centers.json')))};`;
const icons = Object.fromEntries(readdirSync(new URL('icons/', web)).filter(f => f.endsWith('.svg')).map(f => [f.slice(0, -4), read('icons/' + f).replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/<metadata>[\s\S]*?<\/metadata>/g, '')]));
const put = (s, tag, text) => { if (s.split(tag).length !== 2) throw new Error('missing ' + tag); return s.replace(tag, () => text); };
let html = read('index.html');
for (const [tag, text] of [['/*CSS*/', read('style.css')], ['/*CORE*/', `const NIDAA_ME='data:image/jpeg;base64,${readFileSync(new URL('media/me.jpg', web)).toString('base64')}';\n` + read('core.js')], ['/*UI*/', `const NIDAA_ICONS=${JSON.stringify(icons)};const NIDAA_MAP=${read('model/map.json')};const NIDAA_PLACES=${read('model/places.json')};const NIDAA_POSTER='data:image/jpeg;base64,${readFileSync(new URL('media/poster.jpg', web)).toString('base64')}';\n${read('ui.js').replace('/*MAP*/',()=>read('map.js')).replace('/*CODE*/',()=>read('code.js')).replace('/*ROUTE*/',()=>read('route.js')).replace('/*CALL*/',()=>read('call.js')).replace('/*COM*/',()=>read('titles.js')+read('com.js'))}`]]) html = put(html, tag, text);
html = html.replace('/*FONTS*/', () => fonts).replace('/*MODEL*/', () => model);
if (/https?:\/\/(?!www\.w3\.org|tiles\.openfreemap\.org|shawky\.arabautomators\.com)/.test(html.replace(/data:[^)]*/g, ''))) throw new Error('network URL left in the page');
html = put(html, '/*GLJS*/', read('vendor/maplibre-gl.js').replace(/\/\/# sourceMappingURL.*/, ''));
html = put(html, '/*QR*/', read('vendor/qrcode.js'));
html = put(html, '/*JSQR*/', read('vendor/jsQR.js'));
html = put(html, '/*RTL*/', read('vendor/mapbox-gl-rtl-text.min.js'));
writeFileSync(process.argv[2], html);
const out = new URL(process.argv[2], `file://${process.cwd()}/`);
copyFileSync(new URL('media/intro.mp4', web), new URL('intro.mp4', out));
copyFileSync(new URL('posts/index.html', web), new URL('posts.html', out)); // من ثريد البوستات: /mnt/project-files/nidaa-posts
