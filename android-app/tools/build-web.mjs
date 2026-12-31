// يجمع web/ في ملف HTML واحد من غير أي طلبات شبكة: node tools/build-web.mjs <output.html>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const web = new URL('../web/', import.meta.url), read = p => readFileSync(new URL(p, web), 'utf8');
const RANGE = {
  arabic: 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+2012-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
};
const fonts = readdirSync(new URL('fonts/', web)).filter(f => f.endsWith('.woff2')).map(f => {
  const [, fam, set, w] = f.match(/^(alexandria|ibm-plex-sans-arabic)-(arabic|latin)-(\d+)-/);
  const name = fam === 'alexandria' ? 'Alexandria' : 'IBM Plex Sans Arabic';
  return `@font-face{font-family:"${name}";font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(new URL('fonts/' + f, web)).toString('base64')}) format("woff2");unicode-range:${RANGE[set]}}`;
}).join('\n');
// الموديل ES module؛ ملفات file:// مش بتحمّل modules، فبنحوّله لسكريبت عادي
const mjs = read('model/nidaa-models.mjs');
const body = mjs.replace(/^import W from .*$/m, `const W=${JSON.stringify(JSON.parse(read('model/weights.json')))};`).replace(/^export \{(.*)\};\s*$/m, 'return {$1};');
if (/^(import|export) /m.test(body)) throw new Error('model file format changed');
const model = `const NIDAA_MODEL=(()=>{\n${body}\n})();\nconst NIDAA_CENTERS=${JSON.stringify(JSON.parse(read('model/centers.json')))};`;
const html = read('index.html').replace('/*FONTS*/', () => fonts).replace('/*MODEL*/', () => model);
if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/data:[^)]*/g, ''))) throw new Error('network URL left in the page');
writeFileSync(process.argv[2], html);
