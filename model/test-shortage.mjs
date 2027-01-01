// Run: node --test test-shortage.mjs
import test from 'node:test';
import assert from 'node:assert';
import { expectedShortage, forecastRegions } from './shortage.mjs';
import { forecastDemand } from './nidaa-models.mjs';

const date = '2026-11-30';
const h = (n, days = 91) => Array(days).fill(n);
const cell = (o = {}) => ({ demand: h(5), donations: h(3), stock: 4, date, ...o });
const end = (o) => expectedShortage(cell(o))[6];

test('more stock or donations lower the shortage, more demand raises it', () => {
  assert.ok(end({ stock: 20 }) < end());
  assert.ok(end({ donations: h(4) }) < end());
  assert.ok(end({ demand: h(7) }) > end());
});
test('large stock means almost none, empty bank means the whole demand', () => {
  assert.ok(end({ stock: 500 }) < 1e-6);
  const need = forecastDemand({ history: h(5), date }).expected_units;
  assert.ok(Math.abs(end({ stock: 0, donations: h(0) }) - need) < 0.01);
});
test('never falls from one day to the next', () => {
  for (const stock of [0, 3, 10, 30]) for (const d of [0, 3, 9]) {
    const days = expectedShortage(cell({ stock, donations: h(d) }));
    assert.equal(days.length, 7);
    days.forEach((x, i) => assert.ok(Number.isFinite(x) && x >= (days[i - 1] ?? 0)));
  }
});
test('matches a simulation with the same mean and spread', () => {
  const donations = Array.from({ length: 91 }, (_, i) => (Math.floor(i / 7) % 2 ? 5 : 1));
  const f = forecastDemand({ history: h(5), date });
  const weeks = Array.from({ length: 13 }, (_, i) => (i % 2 ? 35 : 7));
  const m = weeks.reduce((a, b) => a + b) / 13;
  const sd = Math.hypot((f.upper_90 - f.expected_units) / 1.2816, Math.sqrt(weeks.reduce((a, w) => a + (w - m) ** 2, 0) / 12));
  let total = 0;
  const n = 20000; // evenly spaced quantiles of a normal, by bisection on a fine sum
  const pdf = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
  for (let i = 0; i < n; i++) { const z = -8 + (16 * (i + 0.5)) / n; total += Math.max(0, f.expected_units - m - 10 + sd * z) * pdf(z) * (16 / n); }
  assert.ok(Math.abs(expectedShortage(cell({ donations, stock: 10 }))[6] - total) < 0.001);
});
test('regions add up their banks, largest first, with the first short day', () => {
  const bank = (bank_id, region, o) => ({ bank_id, region, groups: { 'O+': cell(o), 'B-': cell({ demand: h(1), donations: h(1), stock: 50 }) } });
  const { regions, skipped } = forecastRegions({ date, banks: [bank('a', 'safe', { stock: 500 }), bank('b', 'short'), bank('c', 'short'), bank('d', 'new', { demand: h(5, 20) })] });
  assert.deepEqual(regions.map((r) => r.region).slice(0, 1), ['short']);
  assert.ok(Math.abs(regions[0].groups['O+'] - 2 * end()) < 1e-9);
  const k = regions[0].days_to_shortage;
  assert.ok(regions[0].by_day[k - 1] >= 5 && (k === 1 || regions[0].by_day[k - 2] < 5));
  assert.equal(regions.find((r) => r.region === 'safe').days_to_shortage, null);
  assert.deepEqual(skipped, [{ bank_id: 'd', blood_group: 'O+' }]);
});
test('bad input', () => {
  assert.equal(expectedShortage(cell({ donations: h(1, 30) })), null);
  assert.throws(() => end({ stock: -1 }));
  assert.throws(() => end({ demand: [NaN] }));
  assert.throws(() => forecastRegions({ date, banks: [{ bank_id: 'x', groups: {} }] }));
});
