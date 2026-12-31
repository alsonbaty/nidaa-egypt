// Run: node --test test.mjs
import test from 'node:test';
import assert from 'node:assert';
import { rankDonors, forecastDemand, acceptProbability, canGive, GROUPS } from './nidaa-models.mjs';
import fx from './test_fixtures.json' with { type: 'json' };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test('forecast matches Python', () => fx.forecast.forEach((f) => close(forecastDemand(f).expected_units, f.expected)));
test('matching matches Python', () => fx.matching.forEach((f) =>
  close(acceptProbability({ ...f, contacts_count: f.n_before, accepts_count: f.a_before }), f.expected)));

test('compatibility', () => {
  const givers = (p) => GROUPS.filter((d) => canGive(d, p)).sort().join();
  assert.equal(givers('O-'), 'O-');
  assert.equal(givers('A+'), 'A+,A-,O+,O-');
  assert.equal(givers('B-'), 'B-,O-');
  assert.equal(givers('AB+'), [...GROUPS].sort().join());
});

const today = '2026-12-24';
const request = { blood_group: 'A+', units_needed: 2, urgency_hours: 24, lat: 30.04, lon: 31.24 };
const donor = { donor_id: 'x', consent: true, blood_group: 'A+', sex: 'm', lat: 30.05, lon: 31.25, previous_donations: 0 };
const why = (over) => Object.keys(rankDonors({ request, today, donors: [{ ...donor, ...over }] }).excluded)[0];

test('safety filters', () => {
  assert.equal(why({}), undefined);
  assert.equal(why({ consent: undefined }), 'no_consent');
  assert.equal(why({ blood_group: null }), 'blood_group_unknown');
  assert.equal(why({ blood_group: 'B+' }), 'incompatible_group');
  assert.equal(why({ lat: 31.2, lon: 29.92 }), 'too_far');
  assert.equal(why({ lat: null }), 'no_location');
  assert.equal(why({ previous_donations: 2 }), 'last_donation_date_missing');
  const d84 = { previous_donations: 1, last_donation_date: '2026-10-01' };
  assert.equal(why(d84), undefined);
  assert.equal(why({ ...d84, last_donation_date: '2026-10-02' }), 'too_soon_after_donation');
  assert.equal(why({ ...d84, sex: 'f' }), 'too_soon_after_donation');
  assert.equal(why({ ...d84, sex: undefined }), 'too_soon_after_donation');
  assert.equal(why({ last_contact_date: '2026-12-20' }), 'contacted_recently');
});

test('order and suggested contacts', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ ...donor, donor_id: `a${i}` }));
  const r = rankDonors({ request, today, donors: [{ ...donor, donor_id: 'o', blood_group: 'O-' }, { ...donor, donor_id: 'p', blood_group: 'O+' }, ...many] });
  assert.deepEqual(r.ranked.slice(-2).map((x) => x.donor_id), ['p', 'o']);
  assert.ok(r.suggested_contacts > 2 && r.suggested_contacts < 60);
  assert.equal(rankDonors({ request, today, donors: [donor] }).suggested_contacts, null);
});

test('forecast edge cases', () => {
  assert.equal(forecastDemand({ history: Array(5).fill(1), date: today }).method, 'not_enough_history');
  assert.equal(forecastDemand({ history: Array(30).fill(2), date: today }).expected_units, 14);
  const h = Array(91).fill(5);
  assert.equal(forecastDemand({ history: h, date: today, stock: 5 }).shortage_risk, 'high');
  assert.equal(forecastDemand({ history: h, date: today, stock: 500 }).shortage_risk, 'low');
});

test('donors in one governorate, same distance', () => {
  const at = { lat: 30.04, lon: 31.24 };
  const r = rankDonors({ request, today, donors: [
    { ...donor, ...at, donor_id: 'called', last_contact_date: '2026-11-01' },
    { ...donor, ...at, donor_id: 'new' },
    { ...donor, ...at, donor_id: 'accepts', contacts_count: 4, accepts_count: 3 },
  ] });
  assert.deepEqual(r.ranked.map((x) => x.donor_id), ['accepts', 'new', 'called']);
});
