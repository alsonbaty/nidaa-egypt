// Replays the SYNTHETIC daily stock file with and without suggested transfers.
// Run: node replay-transfers.mjs [from] [to]      (default: the 26 test weeks no model was trained on)
// Demand, donations and expiry are taken as recorded; only the transfers change the stock.
import { readFileSync, writeFileSync } from 'node:fs';
import { suggestTransfers } from './transfers.mjs';
import { GROUPS } from './nidaa-models.mjs';

const [from = '2026-06-01', to = '2026-11-30'] = process.argv.slice(2);
const DIR = new URL('../data/synthetic/', import.meta.url);
const csv = (f) => {
  const [head, ...rows] = readFileSync(new URL(f, DIR), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((l) => l.split(','));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const banks = csv('SYNTHETIC_blood_banks.csv');
const cell = {};
for (const r of csv('SYNTHETIC_daily_stock_demand.csv')) (cell[`${r.bank_id} ${r.blood_group}`] ??= []).push(r);
const dates = Object.values(cell)[0].map((r) => r.date);
const start = dates.indexOf(from);
const end = dates.indexOf(to);
if (start < 1 || end < start) throw new Error('dates outside the file');

export function replay({ everyDays = 7, maxKm } = {}) { // everyDays 0 = no transfers
  const stock = Object.fromEntries(Object.entries(cell).map(([k, rows]) => [k, Number(rows[start - 1].stock_end)]));
  const total = { requested: 0, unmet: 0, moved: 0, shipments: 0, unit_km: 0 };
  for (let d = start; d <= end; d++) {
    if (everyDays && (d - start) % everyDays === 0) {
      const { transfers } = suggestTransfers({
        date: dates[d - 1], ...(maxKm && { maxKm }),
        banks: banks.map((b) => ({ bank_id: b.bank_id, lat: +b.lat, lon: +b.lon, groups: Object.fromEntries(GROUPS.map((g) => {
          const k = `${b.bank_id} ${g}`;
          return [g, { stock: stock[k], history: cell[k].slice(Math.max(0, d - 91), d).map((r) => +r.units_requested) }];
        })) })),
      });
      for (const t of transfers) {
        stock[`${t.from} ${t.blood_group}`] -= t.units;
        stock[`${t.to} ${t.blood_group}`] += t.units;
        total.moved += t.units; total.shipments++; total.unit_km += t.units * t.distance_km;
      }
    }
    for (const [k, rows] of Object.entries(cell)) {
      const r = rows[d];
      const have = Math.max(0, stock[k] - r.units_expired) + +r.units_received_routine + +r.units_received_calls;
      const issued = Math.min(have, +r.units_requested);
      total.requested += +r.units_requested;
      total.unmet += r.units_requested - issued;
      stock[k] = have - issued;
    }
  }
  return total;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const recorded = Object.values(cell).reduce((n, rows) => n + rows.slice(start, end + 1).reduce((m, r) => m + +r.units_unmet, 0), 0);
  const none = replay({ everyDays: 0 });
  if (none.unmet !== recorded) console.warn(`note: replay without transfers gives ${none.unmet} unmet units, the file records ${recorded}`);
  const weekly = replay({ everyDays: 7 });
  const daily = replay({ everyDays: 1 });
  const result = { data: 'SYNTHETIC', from, to, no_transfers: none, weekly, daily };
  console.log(JSON.stringify(result, null, 1));
  if (process.argv.length === 2) writeFileSync(new URL('transfers-metrics.json', import.meta.url), JSON.stringify(result, null, 1) + '\n');
}
