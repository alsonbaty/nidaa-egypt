/*
 * Nidaa models: donor ranking and 7-day demand forecast. No dependencies.
 * ES module for Node 22+. Dates are 'YYYY-MM-DD' strings.
 * weights.json was trained on SYNTHETIC data; see README.md.
 */
import W from './weights.json' with { type: 'json' };

const DAY = 86400000;
const GROUPS = ['A+', 'A-', 'O+', 'O-', 'B+', 'B-', 'AB+', 'AB-'];
const INTERVAL_DAYS = { m: 84, f: 112 }; // WHO (2012); have a blood bank doctor confirm for Egypt
const DEFAULTS = { maxKm: 60, contactCooldownDays: 7, showUpRate: 0.75, confidence: 0.9 };

const day = (s) => {
  const t = Date.parse(`${String(s).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(t)) throw new Error(`Bad date: ${s}`);
  return t / DAY;
};
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const linear = (m, f) => Object.entries(m.coef).reduce((z, [k, c]) => z + c * f[k], m.intercept);
const RAMADAN = W.ramadan.map(([a, b]) => [day(a), day(b)]);
const ramadanDays = (from, to) => // both ends included
  RAMADAN.reduce((n, [a, b]) => n + Math.max(0, Math.min(to + 1, b) - Math.max(from, a)), 0);

function distanceKm(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Red-cell compatibility: can `donor` give to `patient`? */
function canGive(donor, patient) {
  if (!GROUPS.includes(donor) || !GROUPS.includes(patient)) throw new Error(`Bad blood group: ${donor} / ${patient}`);
  const antigens = (g) => g.slice(0, -1).replace('O', '').split('').concat(g.endsWith('+') ? 'D' : []);
  return antigens(donor).every((x) => antigens(patient).includes(x));
}

/** Probability that this donor accepts this call. */
function acceptProbability({ date, distance_km, previous_donations, days_since_last_donation, contacts_count, accepts_count, urgency_hours }) {
  const m = W.matching;
  const d = day(date);
  const z = linear(m, {
    distance_km,
    prev5: Math.min(previous_donations, 5),
    since_100d: Math.min(days_since_last_donation ?? 0, 700) / 100,
    first_time: previous_donations === 0 ? 1 : 0,
    past_accept: (accepts_count + m.prior_contacts * m.base_accept) / (contacts_count + m.prior_contacts),
    h3: urgency_hours <= 3 ? 1 : 0,
    h24: urgency_hours > 3 && urgency_hours <= 24 ? 1 : 0,
    ramadan: ramadanDays(d, d),
  });
  return 1 / (1 + Math.exp(-z));
}

/** Why a donor cannot be called now, or null if they can. */
function exclusionReason(donor, request, today, opt) {
  if (donor.consent !== true) return 'no_consent';
  if (!donor.blood_group) return 'blood_group_unknown';
  if (!canGive(donor.blood_group, request.blood_group)) return 'incompatible_group';
  if (!Number.isFinite(donor.lat) || !Number.isFinite(donor.lon)) return 'no_location';
  if (distanceKm(request, donor) > opt.maxKm) return 'too_far';
  if (!donor.last_donation_date && (donor.previous_donations ?? 0) > 0) return 'last_donation_date_missing';
  // unknown sex gets the longer interval
  if (donor.last_donation_date && today - day(donor.last_donation_date) < (INTERVAL_DAYS[donor.sex] ?? INTERVAL_DAYS.f)) return 'too_soon_after_donation';
  if (donor.last_contact_date && today - day(donor.last_contact_date) < opt.contactCooldownDays) return 'contacted_recently';
  return null;
}

/**
 * request: { blood_group, units_needed, urgency_hours, lat, lon }
 * donors:  [{ donor_id, consent, blood_group, sex, lat, lon, last_donation_date, previous_donations,
 *             last_contact_date, contacts_count, accepts_count }]
 * lat and lon may be the governorate centre: equal distances are fine. For an approximate
 * last_donation_date pass the latest date it could be.
 * Returns donors in calling order: same group first, then other compatible groups, O- last to protect it.
 * suggested_contacts: how many to message for a `confidence` chance of enough units; null if the list is too short.
 */
function rankDonors({ request, donors, today, ...options }) {
  const opt = { ...DEFAULTS, ...options };
  if (!GROUPS.includes(request.blood_group)) throw new Error(`Bad blood group: ${request.blood_group}`);
  if (!Number.isInteger(request.units_needed) || request.units_needed < 1) throw new Error('units_needed must be a whole number, 1 or more');
  if (![request.urgency_hours, request.lat, request.lon].every(Number.isFinite)) throw new Error('request needs urgency_hours, lat and lon');
  const t = day(today);
  const excluded = {};
  const ranked = [];
  for (const d of donors) {
    const why = exclusionReason(d, request, t, opt);
    if (why) { excluded[why] = (excluded[why] ?? 0) + 1; continue; }
    const km = distanceKm(request, d);
    ranked.push({
      donor_id: d.donor_id,
      blood_group: d.blood_group,
      last_contact: d.last_contact_date ? day(d.last_contact_date) : -Infinity,
      distance_km: Math.round(km * 10) / 10,
      accept_probability: acceptProbability({
        date: today,
        distance_km: km,
        previous_donations: d.previous_donations ?? 0,
        days_since_last_donation: d.last_donation_date ? t - day(d.last_donation_date) : null,
        contacts_count: d.contacts_count ?? 0,
        accepts_count: d.accepts_count ?? 0,
        urgency_hours: request.urgency_hours,
      }),
    });
  }
  const tier = (g) => (g === request.blood_group ? 0 : g === 'O-' ? 2 : 1);
  ranked.sort((a, b) => tier(a.blood_group) - tier(b.blood_group) || b.accept_probability - a.accept_probability ||
    (a.last_contact < b.last_contact ? -1 : a.last_contact > b.last_contact ? 1 : 0)); // equal chance: longest without a call first
  for (const x of ranked) delete x.last_contact;

  // short[j] = chance of exactly j units so far, for j below units_needed
  let short = [1, ...Array(request.units_needed - 1).fill(0)];
  let suggested = null;
  for (let i = 0; i < ranked.length && suggested === null; i++) {
    const p = ranked[i].accept_probability * opt.showUpRate;
    short = short.map((x, j) => x * (1 - p) + (j ? short[j - 1] * p : 0));
    if (1 - short.reduce((a, b) => a + b, 0) >= opt.confidence) suggested = i + 1;
  }
  return { ranked, suggested_contacts: suggested, excluded };
}

/**
 * history: units requested per day for one bank and one blood group, oldest first, ending on `date`.
 *          Days with no request must be 0, not skipped.
 * stock:   units on hand now (optional).
 */
function forecastDemand({ history, date, stock }) {
  if (!Array.isArray(history) || !history.every((x) => Number.isFinite(x) && x >= 0)) throw new Error('history must be numbers, 0 or more');
  const m = W.forecast;
  const H = m.horizon_days;
  const mean = (n) => history.slice(-n).reduce((a, b) => a + b, 0) / Math.min(n, history.length);
  let expected;
  let method;
  if (history.length < 14) return { method: 'not_enough_history', horizon_days: H, expected_units: null, upper_90: null, shortage_risk: null };
  if (history.length < m.min_history_days) {
    method = 'mean_28_days';
    expected = mean(28) * H;
  } else {
    method = 'poisson_regression';
    const t = day(date);
    const year = new Date(t * DAY).getUTCFullYear();
    const angle = (2 * Math.PI * (t - day(`${year}-01-01`) + 1 + H / 2)) / 365.25;
    expected = Math.exp(linear(m, {
      log_m7: Math.log(mean(7) + 0.1),
      log_m28: Math.log(mean(28) + 0.1),
      log_m91: Math.log(mean(91) + 0.1),
      ram_next: ramadanDays(t + 1, t + H) / H,
      ram_last28: ramadanDays(t - 27, t) / 28,
      sin1: Math.sin(angle),
      cos1: Math.cos(angle),
    }));
  }
  const upper = expected + 1.2816 * Math.sqrt(expected + m.dispersion * expected ** 2);
  const risk = !Number.isFinite(stock) ? null : stock < expected ? 'high' : stock < upper ? 'medium' : 'low';
  return { method, horizon_days: H, expected_units: expected, upper_90: upper, shortage_risk: risk };
}

export { rankDonors, forecastDemand, acceptProbability, canGive, distanceKm, GROUPS };
