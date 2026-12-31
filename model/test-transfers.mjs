// Run: node --test test-transfers.mjs
import test from 'node:test';
import assert from 'node:assert';
import { suggestTransfers, minCostFlow } from './transfers.mjs';
import { forecastDemand } from './nidaa-models.mjs';

const date = '2026-12-24';
const flat = (n) => Array(91).fill(n);
const bank = (bank_id, lon, stock, perDay = 2, group = 'O+') => ({ bank_id, lat: 30, lon, groups: { [group]: { stock, history: flat(perDay) } } });
const need = forecastDemand({ history: flat(2), date });
const keep = Math.ceil(need.upper_90);
const goal = Math.ceil(need.expected_units);
const run = (banks, o) => suggestTransfers({ banks, date, ...o });

test('giver keeps its upper need, receiver stops at its expected need', () => {
  const plenty = run([bank('A', 31, 500), bank('B', 31.5, 0)]);
  assert.deepEqual(plenty.transfers.map((t) => [t.from, t.to, t.units]), [['A', 'B', goal]]);
  assert.deepEqual(plenty.still_missing, []);
  const little = run([bank('A', 31, keep + 3), bank('B', 31.5, 0)]);
  assert.equal(little.transfers[0].units, 3);
  assert.equal(little.still_missing[0].units, goal - 3);
  assert.deepEqual(run([bank('A', 31, keep), bank('B', 31.5, 0)]).transfers, []);
});

test('nearest spare is used first', () => {
  const r = run([bank('FAR', 32.5, 500), bank('NEAR', 31.2, 500), bank('B', 31, 0)]);
  assert.deepEqual(r.transfers.map((t) => t.from), ['NEAR']);
});

test('no transfer across blood groups, beyond maxKm, or without history', () => {
  assert.deepEqual(run([bank('A', 31, 500, 2, 'O-'), bank('B', 31.5, 0)]).transfers, []);
  assert.deepEqual(run([bank('A', 31, 500), bank('B', 34, 0)]).transfers, []);
  assert.equal(run([bank('A', 31, 500), bank('B', 34, 0)], { maxKm: 400 }).transfers.length, 1);
  const young = bank('B', 31.5, 0); young.groups['O+'].history = flat(2).slice(0, 10);
  assert.deepEqual(run([bank('A', 31, 500), young]), { transfers: [], still_missing: [] });
});

test('bad input is refused', () => {
  assert.throws(() => run([bank('A', 31, 5), bank('A', 31, 5)]), /unique/);
  assert.throws(() => run([bank('A', 31, -1)]), /stock/);
  assert.throws(() => run([bank('A', undefined, 5)]), /location/);
});

test('plan is optimal: same units and distance as trying every plan', () => {
  let seed = 7;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let k = 0; k < 300; k++) {
    const G = Array.from({ length: 1 + rnd(3) }, (_, i) => ({ i, units: 1 + rnd(3) }));
    const T = Array.from({ length: 1 + rnd(3) }, (_, i) => ({ i, units: 1 + rnd(3) }));
    const c = G.map(() => T.map(() => (rnd(4) ? 1 + rnd(9) : null)));
    let best = [0, 0];
    const walk = (cellNo, g, t, units, cost) => {
      if (cellNo === G.length * T.length) { if (units > best[0] || (units === best[0] && cost < best[1])) best = [units, cost]; return; }
      const i = Math.floor(cellNo / T.length), j = cellNo % T.length;
      for (let u = 0; u <= (c[i][j] === null ? 0 : Math.min(g[i], t[j])); u++) {
        g[i] -= u; t[j] -= u; walk(cellNo + 1, g, t, units + u, cost + u * (c[i][j] ?? 0)); g[i] += u; t[j] += u;
      }
    };
    walk(0, G.map((x) => x.units), T.map((x) => x.units), 0, 0);
    const plan = minCostFlow(G, T, (g, t) => c[g.i][t.i]);
    assert.deepEqual([plan.reduce((n, x) => n + x.units, 0), plan.reduce((n, x) => n + x.units * x.km, 0)], best);
    for (const g of G) assert.ok(plan.filter((x) => x.g === g).reduce((n, x) => n + x.units, 0) <= g.units);
    for (const t of T) assert.ok(plan.filter((x) => x.t === t).reduce((n, x) => n + x.units, 0) <= t.units);
  }
});
