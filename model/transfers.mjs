/*
 * Nidaa transfers: suggests moving red cells between blood banks before asking new donors.
 * It only recommends. A blood bank physician decides, and the bank ships under its own rules.
 * One exact min-cost flow per blood group, no dependencies. ES module for Node 22+.
 */
import { forecastDemand, distanceKm, GROUPS } from './nidaa-models.mjs';

const DEFAULTS = { maxKm: 200 }; // straight line; a demo assumption, to be set by the blood banks

/** Most units moved first, then the fewest unit-kilometres among those plans. */
function minCostFlow(givers, takers, cost) {
  const S = givers.length + takers.length;
  const T = S + 1;
  const edges = [];
  const out = Array.from({ length: T + 1 }, () => []);
  const add = (from, to, cap, km) => {
    out[from].push(edges.push({ from, to, cap, km }) - 1);
    out[to].push(edges.push({ from: to, to: from, cap: 0, km: -km }) - 1);
  };
  givers.forEach((g, i) => add(S, i, g.units, 0));
  takers.forEach((t, j) => add(givers.length + j, T, t.units, 0));
  const lanes = [];
  givers.forEach((g, i) => takers.forEach((t, j) => {
    const km = cost(g, t);
    if (km === null) return;
    lanes.push({ g, t, km, id: edges.length });
    add(i, givers.length + j, Math.min(g.units, t.units), km);
  }));
  for (;;) {
    const best = Array(T + 1).fill(Infinity);
    const via = Array(T + 1).fill(-1);
    best[S] = 0;
    const queue = [S];
    while (queue.length) {
      const u = queue.shift();
      for (const id of out[u]) {
        const e = edges[id];
        if (e.cap > 0 && best[u] + e.km < best[e.to] - 1e-9) {
          best[e.to] = best[u] + e.km;
          via[e.to] = id;
          if (!queue.includes(e.to)) queue.push(e.to);
        }
      }
    }
    if (best[T] === Infinity) break;
    let units = Infinity;
    for (let v = T; v !== S; v = edges[via[v]].from) units = Math.min(units, edges[via[v]].cap);
    for (let v = T; v !== S; v = edges[via[v]].from) { edges[via[v]].cap -= units; edges[via[v] ^ 1].cap += units; }
  }
  return lanes.map(({ g, t, km, id }) => ({ g, t, km, units: edges[id ^ 1].cap })).filter((x) => x.units > 0);
}

/**
 * banks: [{ bank_id, lat, lon, groups: { 'O+': { stock, history } } }]
 *        history as in forecastDemand: units requested per day, oldest first, ending on `date`.
 * A bank gives only what it holds above its own upper 90% need for 7 days, and receives only up to
 * its expected need. Same blood group only. Banks with too little history take no part.
 * Returns { transfers: [{ blood_group, from, to, units, distance_km }], still_missing: [{ bank_id, blood_group, units }] }
 * still_missing is what donors should be called for.
 */
export function suggestTransfers({ banks, date, ...options }) {
  const { maxKm } = { ...DEFAULTS, ...options };
  if (new Set(banks.map((b) => b.bank_id)).size !== banks.length) throw new Error('bank_id must be unique');
  const transfers = [];
  const missing = [];
  for (const group of GROUPS) {
    const givers = [];
    const takers = [];
    for (const b of banks) {
      const g = b.groups[group];
      if (!g) continue;
      if (!Number.isInteger(g.stock) || g.stock < 0) throw new Error(`Bad stock: ${b.bank_id} ${group}`);
      if (![b.lat, b.lon].every(Number.isFinite)) throw new Error(`Bad location: ${b.bank_id}`);
      const f = forecastDemand({ history: g.history, date, stock: g.stock });
      if (f.expected_units === null) continue;
      const spare = g.stock - Math.ceil(f.upper_90);
      const short = Math.ceil(f.expected_units) - g.stock;
      if (spare > 0) givers.push({ ...b, units: spare });
      if (short > 0) takers.push({ ...b, units: short });
    }
    const plan = minCostFlow(givers, takers, (g, t) => { const km = distanceKm(g, t); return km <= maxKm ? km : null; });
    for (const x of plan) transfers.push({ blood_group: group, from: x.g.bank_id, to: x.t.bank_id, units: x.units, distance_km: Math.round(x.km) });
    for (const t of takers) {
      const units = t.units - plan.filter((x) => x.t === t).reduce((n, x) => n + x.units, 0);
      if (units > 0) missing.push({ bank_id: t.bank_id, blood_group: group, units });
    }
  }
  return { transfers, still_missing: missing };
}

export { minCostFlow };
