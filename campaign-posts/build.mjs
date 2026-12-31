// يجمع src/ في index.html واحد من غير أي طلبات شبكة: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = new URL('./src/', import.meta.url), read = p => readFileSync(new URL(p, src), 'utf8');
const html = read('index.html').replace('/*FONTS*/', () => read('fonts.css')).replace('/*TITLES*/', () => read('titles.js')).replace('/*QR*/', () => read('qrcode.js')).replace('/*ICONS*/{}', () => read('icons.json'));
if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/data:font[^)]*/g, ''))) throw new Error('network URL left in the page');
writeFileSync(new URL('./index.html', import.meta.url), html);
