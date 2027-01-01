// Tests the regional shortage forecast on the 26 SYNTHETIC weeks that no model was trained on,
// then writes shortage-metrics.json and regions-demo.json (the latest forecast, shown on the website).
// Run: node evaluate-shortage.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { forecastRegions } from './shortage.mjs';
import { GROUPS } from './nidaa-models.mjs';

const MIN = 5;
const DIR = new URL('../data/synthetic/', import.meta.url);
const csv = (f) => {
  const [head, ...rows] = readFileSync(new URL(f, DIR), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((l) => l.split(','));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const banks = csv('SYNTHETIC_blood_banks.csv'); // one demo bank per governorate
const cell = {};
for (const r of csv('SYNTHETIC_daily_stock_demand.csv')) (cell[`${r.bank_id} ${r.blood_group}`] ??= []).push(r);
const dates = Object.values(cell)[0].map((r) => r.date);
const sum = (a) => a.reduce((x, y) => x + y, 0);

const predict = (t) => forecastRegions({ minUnits: MIN, date: dates[t], banks: banks.map((b) => ({ bank_id: b.bank_id, region: b.governorate,
  groups: Object.fromEntries(GROUPS.map((g) => {
    const past = cell[`${b.bank_id} ${g}`].slice(t - 90, t + 1);
    return [g, { stock: +past.at(-1).stock_end, demand: past.map((r) => +r.units_requested), donations: past.map((r) => +r.units_received_routine + +r.units_received_calls) }];
  })) })) }).regions;
const missing = (b, from, to) => sum(GROUPS.map((g) => sum(cell[`${b.bank_id} ${g}`].slice(from, to).map((r) => +r.units_unmet))));

const weeks = [];
for (let t = dates.indexOf('2026-05-31'); t + 7 < dates.length; t += 7) {
  const p = new Map(predict(t).map((r) => [r.region, r]));
  weeks.push(banks.map((b) => {
    const days = [1, 2, 3, 4, 5, 6, 7].map((k) => missing(b, t + 1, t + 1 + k));
    const first = days.findIndex((x) => x >= MIN);
    const r = p.get(b.governorate);
    return { actual: days[6], model: r.shortage_units, simple: missing(b, t - 27, t + 1) / 4, // simple: average week of the last 28 days
      day: first < 0 ? 8 : first + 1, day_model: r.days_to_shortage ?? 8 };
  }));
}
const wape = (w, k) => sum(w.flat().map((r) => Math.abs(r.actual - r[k]))) / sum(w.flat().map((r) => r.actual));
const top5 = (k) => sum(weeks.map((w) => sum([...w].sort((a, b) => b[k] - a[k]).slice(0, 5).map((r) => r.actual)))) / sum(weeks.map((w) => sum(w.map((r) => r.actual).sort((a, b) => b - a).slice(0, 5))));
let seed = 1; // mulberry32, so the interval is the same on every run
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32; };
const gains = Array.from({ length: 2000 }, () => { const s = weeks.map(() => weeks[Math.floor(rnd() * weeks.length)]); return wape(s, 'simple') - wape(s, 'model'); }).sort((a, b) => a - b);
const r4 = (x) => Math.round(x * 1e4) / 1e4;
const all = weeks.flat();
const hit = all.filter((r) => r.day_model < 8);
const result = {
  data: 'SYNTHETIC', regions: banks.length, test_weeks: weeks.length, min_units: MIN,
  missing_units: { actual: sum(all.map((r) => r.actual)), model: Math.round(sum(all.map((r) => r.model))) },
  wape: { mean_28_days: r4(wape(weeks, 'simple')), model: r4(wape(weeks, 'model')) },
  gain_ci95: [r4(gains[50]), r4(gains[1949])],
  top5_regions_share_of_best: { mean_28_days: r4(top5('simple')), model: r4(top5('model')) },
  warning: { region_weeks: all.length, short: all.filter((r) => r.day < 8).length, warned: hit.length, warned_and_short: hit.filter((r) => r.day < 8).length },
  day_mean_abs_error: r4(sum(all.map((r) => Math.abs(r.day - r.day_model))) / all.length), // 8 = not within 7 days
};
console.log(JSON.stringify(result, null, 1));
writeFileSync(new URL('shortage-metrics.json', import.meta.url), JSON.stringify(result, null, 1) + '\n');
const t = dates.length - 1;
writeFileSync(new URL('regions-demo.json', import.meta.url), JSON.stringify({ data: 'SYNTHETIC. Not a real shortage in any governorate.', date: dates[t], min_units: MIN,
  regions: predict(t).map((r) => ({ region: r.region, days_to_shortage: r.days_to_shortage, by_day: r.by_day.map((x) => Math.round(x * 10) / 10), groups: Object.fromEntries(Object.entries(r.groups).map(([g, x]) => [g, Math.round(x * 10) / 10])) })) }, null, 1) + '\n');
