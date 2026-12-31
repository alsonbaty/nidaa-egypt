import { readFileSync } from 'node:fs';
import { cairoDate, isDue } from './bot.js';
import { rankDonors } from './model/nidaa-models.mjs';
// مراكز المحافظات تقريبية (من الداتا الاصطناعية)، لأن المتبرع بيقول محافظته بس
export const CENTERS = JSON.parse(readFileSync(new URL('./centers.json', import.meta.url), 'utf8'));
const MAX_WAVE = 60;

// donors: [{id, status, profile, lastCall, contacts, accepts, donations, busy}]
// القواعد (توافق، ميعاد، مسافة، 7 أيام راحة) بتستبعد الأول، وبعدين الموديل بيرتب باحتمال الموافقة
export function selectDonors({ request: r, donors, now }) {
  const [lat, lon] = CENTERS[r.gov], today = cairoDate(now);
  const pool = donors.filter(d => d.status === 'active' && d.profile?.consentAt && !d.busy && isDue(d.profile, now));
  const feat = new Map(pool.map(d => [d.id, {
    donor_id: d.id, consent: true, blood_group: d.profile.type, sex: d.profile.sex, lat: CENTERS[d.profile.gov][0], lon: CENTERS[d.profile.gov][1],
    last_donation_date: d.profile.last, previous_donations: d.profile.last ? Math.max(1, d.donations ?? 0) : 0,
    last_contact_date: d.lastCall ? cairoDate(d.lastCall) : null, contacts_count: d.contacts, accepts_count: d.accepts }]));
  const { ranked, suggested_contacts } = rankDonors({ today, donors: [...feat.values()], request: { blood_group: r.type, units_needed: r.units, urgency_hours: r.urgency, lat, lon } });
  return ranked.slice(0, Math.min(suggested_contacts ?? ranked.length, MAX_WAVE)).map(x => {
    const f = feat.get(x.donor_id);
    return { ...pool.find(d => d.id === x.donor_id), score: x.accept_probability, km: x.distance_km, prev: f.previous_donations, since: f.last_donation_date ? Math.round((Date.parse(today) - Date.parse(f.last_donation_date)) / 864e5) : null };
  });
}
