import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { handle, parseType, slots, cairoHour, GOVS, NOTIFY, cairoDate } from '../src/bot.js';
import { selectDonors, CENTERS } from '../src/match.js';
import { createApp } from '../src/server.js';

const T0 = Date.parse('2026-12-24T12:00:00Z'), H = 36e5, DAY = 24 * H;
// حدود Meta الرسمية لكل رسالة خارجة
function check(p) {
  assert.ok(!!p.to !== !!p.recipient);
  if (p.type === 'text') { assert.ok(p.text.body.length <= 4096); return; }
  if (p.type === 'template') return;
  const a = p.interactive.action;
  if (p.interactive.type === 'button') {
    assert.ok(p.interactive.body.text.length <= 1024); assert.ok(a.buttons.length >= 1 && a.buttons.length <= 3);
    a.buttons.forEach(b => assert.ok(b.reply.title.length <= 20 && b.reply.id.length <= 256, b.reply.title)); assert.equal(new Set(a.buttons.map(b => b.reply.title)).size, a.buttons.length);
  } else { const rows = a.sections.flatMap(s => s.rows); assert.ok(a.button.length <= 20 && rows.length <= 10); rows.forEach(r => assert.ok(r.title.length <= 24 && r.id.length <= 200 && (r.description ?? '').length <= 72, r.title)); }
}
async function rig(extra = {}) {
  let now = T0, n = 0; const calls = [];
  const app = createApp({ env: { WA_APP_SECRET: 's', WA_VERIFY_TOKEN: 'v', ADMIN_TOKEN: 'a'.repeat(16), WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '1', ...extra }, clock: () => now, log() {}, fetchFn: async (u, o) => { const p = JSON.parse(o.body); check(p); calls.push(p); return Response.json({ messages: [{ id: 'w' + calls.length }] }); } });
  await new Promise(r => app.server.listen(0, r)); const base = 'http://localhost:' + app.server.address().port;
  const hook = (body, secret = 's') => { const raw = JSON.stringify(body); return fetch(base + '/webhook', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex') } }); };
  const wrap = m => ({ entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '1' }, messages: [m] } }] }] });
  const msg = (who, x, mid = 'm' + ++n) => ({ id: mid, timestamp: String(now / 1000), ...(who.startsWith('EG.') ? { from_user_id: who } : { from: who }), ...(x[0] === '#' ? { type: 'interactive', interactive: { type: 'button_reply', button_reply: { id: x.slice(1), title: '.' } } } : { type: 'text', text: { body: x } }) });
  const say = async (who, ...xs) => { for (const x of xs) { assert.equal((await hook(wrap(msg(who, x)))).status, 200); await app.idle(); } return calls.at(-1); };
  const api = async (p, b, t = 'a'.repeat(16)) => { const r = await fetch(base + '/api/' + p, { method: b ? 'POST' : 'GET', body: b && JSON.stringify(b), headers: { authorization: 'Bearer ' + t } }); return { status: r.status, ...await r.json() }; };
  return { app, base, calls, hook, wrap, msg, say, api, go: ms => { now += ms; }, now: () => now, end: () => new Promise(r => { app.server.closeAllConnections(); app.server.close(r); }) };
}
const JOIN = (name = 'كريم', gov = 'القاهرة', type = 'O+') => ['عايز أتبرع', '#consent:yes', name, '٢٥', '#sex:m', gov, type, '#last:never', '#review:ok'];
const body = p => p.text?.body ?? p.interactive?.body.text;

test('قراءة الفصيلة من الكتابة', () => {
  for (const [a, b] of [['o+', 'O+'], ['+O', 'O+'], ['AB -', 'AB-'], ['0-', 'O-'], ['a موجب', 'A+'], ['B سالب', 'B-'], ['\u2066A+\u2069', 'A+'], ['O', null], ['XY+', null], ['', null]]) assert.equal(parseType(a), b, a);
});
test('كل المحافظات الـ 27 موجودة مرة واحدة', () => { assert.equal(GOVS.length, 27); assert.equal(new Set(GOVS).size, 27); });
test('التسجيل بيبني البروفايل، والموافقة قبل أي سؤال', async () => {
  const r = await rig(); await r.say('2010', 'سلام'); assert.match(body(r.calls[0]), /موافق/);
  await r.say('2010', 'كريم'); assert.equal(r.app.store.find({ phone: '2010' }).profile, null);
  await r.say('2010', ...JOIN().slice(1)); const u = r.app.store.find({ phone: '2010' });
  assert.deepEqual([u.profile.name, u.profile.age, u.profile.sex, u.profile.gov, u.profile.type, u.profile.last, u.profile.typeConfirmed, u.status], ['كريم', 25, 'm', 'القاهرة', 'O+', null, false, 'active']); assert.ok(u.profile.consentAt); await r.end();
});
test('الرفض والسن الصغير ما بيسيبوش بيانات', async () => {
  const r = await rig(); await r.say('1', 'اهلا', '#consent:no'); assert.equal(r.app.store.find({ phone: '1' }), undefined);
  await r.say('2', 'اهلا', '#consent:yes', 'علي', '17'); assert.equal(r.app.store.find({ phone: '2' }), undefined); await r.end();
});
test('إدخال غلط بيعيد السؤال، والتعديل بيغير حقل واحد', async () => {
  const r = await rig(); await r.say('1', 'اهلا', '#consent:yes', '12345'); assert.match(body(r.calls.at(-2)), /بالحروف/);
  await r.say('1', 'علي', 'كبير', '30', '#sex:m', 'باريس', '#region:4', '#gov:المنيا', 'مش عارف', '31/2/2026'); assert.match(body(r.calls.at(-2)), /التاريخ/);
  await r.say('1', '1/12/2026', '#review:edit', '#field:type', 'A-', '#review:ok'); const p = r.app.store.find({ phone: '1' }).profile;
  assert.deepEqual([p.gov, p.type, p.last, p.age], ['المنيا', 'A-', '2026-12-01', 30]); await r.end();
});
test('مستخدم من غير رقم موبايل (BSUID) بيسجل وبيتبعت له', async () => {
  const r = await rig(); await r.say('EG.77', ...JOIN()); assert.ok(r.calls.every(c => c.recipient === 'EG.77' && !c.to)); assert.ok(r.app.store.find({ bsuid: 'EG.77' }).profile); await r.end();
});
test('الرحلة كاملة: نداء، موافقة، تأكيد، وصول، تذكير', async () => {
  const r = await rig({ TEMPLATES_APPROVED: '1' }); await r.say('1', ...JOIN()); await r.say('2', ...JOIN('منى', 'الجيزة', 'A+'));
  const q = await r.api('requests', { type: 'O+', units: 1, urgency: 24, gov: 'القاهرة', bank: 'بنك' }); assert.equal(q.sent, 1);
  const c = r.calls.at(-1); assert.equal(c.to, '1'); assert.equal(c.type, 'interactive');
  let s = await r.say('1', '#call:yes:' + q.id); const slot = s.interactive.action.buttons[0].reply.id; await r.say('1', '#' + slot);
  let st = await r.api('state'); const y = st.requests[0].yes[0]; assert.equal(y.name, 'كريم');
  assert.equal((await r.api(`calls/${y.id}/reached`, {})).status, 400);
  assert.deepEqual([r.app.store.calls(q.id)[0].km, r.app.store.calls(q.id)[0].prev_donations, r.app.store.calls(q.id)[0].days_since_last], [0, 0, null]);
  await r.api(`calls/${y.id}/confirm`, { type: 'O+' }); assert.equal((await r.api(`calls/${y.id}/confirm`, {})).status, 400); await r.api(`calls/${y.id}/reached`, {});
  const p = r.app.store.find({ phone: '1' }).profile; assert.deepEqual([p.last, p.typeConfirmed], ['2026-12-24', true]);
  assert.equal(await r.app.reminders(), 0); r.go(84 * DAY); assert.equal(await r.app.reminders(), 1); assert.equal(r.calls.at(-1).template.name, 'nidaa_reminder'); assert.equal(await r.app.reminders(), 0); await r.end();
});
test('بعد 24 ساعة: قالب لو معتمد، ومن غيره مفيش إرسال', async () => {
  for (const [ok, want] of [['1', 1], ['0', 0]]) { const r = await rig({ TEMPLATES_APPROVED: ok }); await r.say('1', ...JOIN()); r.go(2 * DAY); const n = r.calls.length, q = await r.api('requests', { type: 'O+', units: 1, urgency: 24, gov: 'القاهرة', bank: 'بنك' }); assert.equal(q.sent, want); assert.equal(r.calls.length - n, want); if (want) assert.equal(r.calls.at(-1).type, 'template'); else assert.equal(Object.keys(q.skipped).length, 1); await r.end(); }
});
test('نداء مقفول أو مش بتاعه ما بيتحجزش', async () => {
  const r = await rig(); await r.say('1', ...JOIN()); await r.say('9', ...JOIN('سعد', 'أسوان')); const q = await r.api('requests', { type: 'O+', units: 1, urgency: 24, gov: 'القاهرة', bank: 'بنك' });
  assert.match(body(await r.say('9', '#call:yes:' + q.id)), /اتقفل/); await r.api(`requests/${q.id}/close`, {}); assert.match(body(await r.say('1', '#call:yes:' + q.id)), /اتقفل/); await r.end();
});
test('الأمان: توقيع، كلمة دخول، تحقق الـ webhook، وتكرار الرسالة', async () => {
  const r = await rig(); const m = r.wrap(r.msg('1', 'اهلا', 'dup')); assert.equal((await r.hook(m, 'غلط')).status, 401); assert.equal((await r.api('state', null, 'x')).status, 401);
  await r.hook(m); await r.hook(m); await r.app.idle(); assert.equal(r.calls.length, 1);
  const g = t => fetch(`${r.base}/webhook?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=42`); assert.equal((await g('x')).status, 403); assert.equal(await (await g('v')).text(), '42'); await r.end();
});
test('المسح بيشيل البيانات، والإيقاف بيمنع النداء', async () => {
  const r = await rig(); await r.say('1', ...JOIN()); await r.say('1', 'وقف'); let q = await r.api('requests', { type: 'O+', units: 1, urgency: 24, gov: 'القاهرة', bank: 'بنك' }); assert.equal(q.sent, 0);
  await r.say('1', 'رجعني'); q = await r.api('requests', { type: 'O+', units: 1, urgency: 24, gov: 'القاهرة', bank: 'بنك' }); assert.equal(q.sent, 1);
  await r.say('1', 'امسح بياناتي', '#delete:no'); assert.ok(r.app.store.find({ phone: '1' })); await r.say('1', 'امسح بياناتي', '#delete:yes');
  assert.equal(r.app.store.find({ phone: '1' }), undefined); assert.equal(r.app.store.calls(q.id)[0].user_id, null); await r.end();
});
test('الاختيار: توافق، ميعاد، منطقة، وفترة راحة 7 أيام', () => {
  const d = (id, p, x = {}) => ({ id, status: 'active', contacts: 0, accepts: 0, profile: { consentAt: 1, sex: 'm', gov: 'القاهرة', type: 'O+', last: null, ...p }, ...x });
  const got = selectDonors({ request: { type: 'O+', units: 1, urgency: 24, gov: 'القاهرة' }, now: T0, donors: [d(1, {}), d(2, { type: 'O-' }), d(3, { type: 'A+' }), d(4, { last: '2026-12-01' }), d(5, { gov: 'أسوان' }), d(6, {}, { lastCall: T0 - DAY }), d(7, { type: null }), d(8, { sex: 'f', last: '2026-09-20' }), d(9, { sex: 'm', last: '2026-09-20' })] }).map(x => x.id).sort();
  assert.deepEqual(got, [1, 2, 9]); assert.deepEqual(Object.keys(CENTERS).sort(), [...GOVS].sort());
});
test('المواعيد بين 9 الصبح و8 بالليل بتوقيت القاهرة، والقوالب مطابقة للكود', () => {
  for (let h = 0; h < 24; h++) for (const t of slots({ urgency: 24, expires: T0 + (h + 24) * H }, T0 + h * H)) assert.ok(cairoHour(t) >= 9 && cairoHour(t) <= 20);
  const p = { name: 'x', sex: 'm', last: '2026-12-24' }, tpl = JSON.parse(readFileSync(new URL('../templates.json', import.meta.url)));
  for (const m of [NOTIFY.call({ id: '1', bank: 'b', gov: 'g', type: 'O+', urgency: 24 }), NOTIFY.thanks(p), NOTIFY.reached(p), NOTIFY.reminder(p)]) { const b = tpl.find(t => t.name === m.template.name).components[0]; assert.equal(new Set(b.text.match(/{{\d}}/g)).size, m.template.params.length); assert.equal(b.example.body_text[0].length, m.template.params.length); }
});
