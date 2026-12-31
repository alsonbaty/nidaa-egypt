// يجمع src/ في index.html واحد من غير أي طلبات شبكة: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const src = new URL('./src/', import.meta.url), read = p => readFileSync(new URL(p, src), 'utf8');
const icons = Object.fromEntries(readdirSync(new URL('icons/', src)).filter(f => f.endsWith('.svg')).map(f => [f.slice(0, -4), read('icons/' + f).trim().replace('<svg ', '<svg class="i" aria-hidden="true" ')]));
const html = read('index.html').replace('/*FONTS*/', () => read('fonts.css')).replace('/*QR*/', () => read('qrcode.js')).replace('/*ICONS*/{}', () => JSON.stringify(icons));
if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/data:font[^)]*/g, ''))) throw new Error('network URL left in the page');
writeFileSync(new URL('./index.html', import.meta.url), html);
