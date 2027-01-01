/*
 * Nidaa regional shortage forecast: which region runs short, by how many units, and how soon.
 * It learns from past demand, donations and stock. No dependencies. ES module for Node 22+.
 * Demand comes from the trained model in nidaa-models.mjs (weights from SYNTHETIC data; see README.md).
 */
import { forecastDemand, GROUPS } from './nidaa-models.mjs';

const DAYS = 91; // history needed, the same as the demand model
const HORIZON = 7;
const DEFAULTS = { minUnits: 5 }; // a region counts as short from this many missing units; to be set by the blood banks

const phi = (x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
function Phi(x) { // normal CDF, Abramowitz & Stegun 26.2.17, error below 1e-7
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = phi(x) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - tail : tail;
}

/**
 * One blood group in one bank.
 * demand, donations: units per day, oldest first, ending on `date`, at least 91 days. stock: units on hand now.
 * Returns the expected number of missing units by the end of day 1, 2 ... 7, or null if the history is too short.
 */
export function expectedShortage({ demand, donations, stock, date }) {
  if (![demand, donations].every((h) => Array.isArray(h) && h.every((x) => Number.isFinite(x) && x >= 0))) throw new Error('demand and donations must be numbers, 0 or more');
  if (!Number.isFinite(stock) || stock < 0) throw new Error(`Bad stock: ${stock}`);
  if (demand.length < DAYS || donations.length < DAYS) return null;
  const { expected_units: need, upper_90 } = forecastDemand({ history: demand, date });
  const needVar = ((upper_90 - need) / 1.2816) ** 2;
  const past = donations.slice(-DAYS);
  const weeks = Array.from({ length: DAYS / 7 }, (_, i) => past.slice(i * 7, i * 7 + 7).reduce((a, b) => a + b, 0));
  const coming = weeks.reduce((a, b) => a + b, 0) / weeks.length;
  const comingVar = weeks.reduce((a, w) => a + (w - coming) ** 2, 0) / (weeks.length - 1);
  let worst = 0;
  return Array.from({ length: HORIZON }, (_, i) => {
    const f = (i + 1) / HORIZON;
    const gap = (need - coming) * f - stock;
    const sd = Math.sqrt(Math.max(1e-9, (needVar + comingVar) * f));
    worst = Math.max(worst, gap * Phi(gap / sd) + sd * phi(gap / sd)); // mean of max(0, gap)
    return worst;
  });
}

/**
 * banks: [{ bank_id, region, groups: { 'O+': { stock, demand, donations } } }]
 * Returns regions, largest expected shortage first:
 * { region, shortage_units, days_to_shortage, by_day, groups: { 'O+': units } }
 * days_to_shortage: first day with minUnits or more missing; null if that is not expected within 7 days.
 * skipped: bank and group pairs left out because their history is too short.
 */
export function forecastRegions({ banks, date, ...options }) {
  const { minUnits } = { ...DEFAULTS, ...options };
  const regions = new Map();
  const skipped = [];
  for (const b of banks) {
    if (!b.region) throw new Error(`No region: ${b.bank_id}`);
    for (const g of GROUPS) {
      if (!b.groups[g]) continue;
      const days = expectedShortage({ ...b.groups[g], date });
      if (!days) { skipped.push({ bank_id: b.bank_id, blood_group: g }); continue; }
      if (!regions.has(b.region)) regions.set(b.region, { by_day: Array(HORIZON).fill(0), groups: {} });
      const r = regions.get(b.region);
      days.forEach((x, i) => { r.by_day[i] += x; });
      r.groups[g] = (r.groups[g] ?? 0) + days[HORIZON - 1];
    }
  }
  const out = [...regions].map(([region, r]) => {
    const first = r.by_day.findIndex((x) => x >= minUnits);
    return { region, shortage_units: r.by_day[HORIZON - 1], days_to_shortage: first < 0 ? null : first + 1, ...r };
  });
  return { regions: out.sort((a, b) => b.shortage_units - a.shortage_units), skipped };
}
