import http from 'node:http';
import { createHmac, createHash, timingSafeEqual, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { handle, NOTIFY, TYPES, GOVS, URGENCY, cairoDate, cairoHour, isDue } from './bot.js';
import { toPayload, parseWebhook, parseStatuses } from './messages.js';
import { selectDonors } from './match.js';
import { openStore } from './store.js';

const same = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
export const validSignature = (raw, header, secret) => !!secret && !!header && same(header, 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex'));

export function createApp({ env, fetchFn = fetch, clock = Date.now, log = console.log }) {
  const store = openStore(env.DB_FILE || ':memory:'), dry = !env.WA_ACCESS_TOKEN, outbox = [];

  async function post(payload) {
    if (dry) { outbox.push(payload); return { ok: true, id: 'dry-' + randomBytes(6).toString('hex') }; }
    try {
      const res = await fetchFn(`https://graph.facebook.com/${env.WA_API_VERSION || 'v26.0'}/${env.WA_PHONE_NUMBER_ID}/messages`, {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${env.WA_ACCESS_TOKEN}` }, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { log(`واتساب رفض رسالة: HTTP ${res.status}، كود ${j.error?.code ?? 'غير معروف'}`); return { ok: false, why: `رفض من واتساب (${j.error?.code ?? res.status})` }; }
      return { ok: true, id: j.messages?.[0]?.id };
    } catch { log('مشكلة شبكة وإحنا بنبعت لواتساب'); return { ok: false, why: 'مشكلة شبكة' }; }
  }
  // رسالة بنبدأها إحنا: عادية جوه الـ 24 ساعة، وقالب معتمد براها
  function notify(user, msg) {
    if (user.last_in && clock() - user.last_in < 864e5 - 6e4) return post(toPayload(msg, user));
    if (env.TEMPLATES_APPROVED === '1' && msg.template) return post(toPayload(msg, user, true));
    return { ok: false, why: 'عدّى 24 ساعة على آخر رسالة منه، ومحتاجين قالب معتمد' };
  }

  const view = (r, uid) => {
    if (!r) return null;
    const calls = store.calls(r.id), mine = calls.find(c => c.user_id === uid), yes = calls.filter(c => c.reply === 'yes').length;
    return { ...r, open: !r.closed && !!mine && (mine.reply === 'yes' || yes <= r.units), mine: mine?.donated_at ? 'donated' : mine?.reply };
  };

  /* ---------- رسايل المتبرعين ---------- */
  const chains = new Map();
  function enqueue(m) {
    const k = m.who.bsuid ?? m.who.phone, p = (chains.get(k) ?? Promise.resolve()).then(() => receive(m)).catch(e => log('خطأ في معالجة رسالة: ' + e.message));
    chains.set(k, p); p.finally(() => chains.get(k) === p && chains.delete(k)); return p;
  }
  async function receive({ who, input }) {
    const now = clock(), u = store.find(who);
    if (!input) return void await post(toPayload({ kind: 'text', body: 'بنقدر نقرا الكتابة والأزرار بس. اكتب ردك أو اختار من الأزرار.' }, who));
    const rid = /^(?:call|slot):[^:]+:(.+)$/.exec(input.id ?? '')?.[1];
    const r = handle({ user: u && { step: u.step, profile: u.profile, draft: u.draft, status: u.status, back: u.back }, input, now, contact: env.HUMAN_CONTACT, request: rid && u ? view(store.request(rid), u.id) : null });
    if (r.user) { const id = store.save(u?.id, who, r.user, now); for (const e of r.events) if (e.type === 'reply') store.reply(e.request, id, e.reply, e.slot, now); }
    else if (u) store.remove(u.id);
    for (const msg of r.out) await post(toPayload(msg, who));
  }

  /* ---------- أفعال بنك الدم ---------- */
  async function wave(r) {
    const picked = selectDonors({ request: r, donors: store.donors(clock()), now: clock() }), res = { sent: 0, skipped: {} };
    for (const d of picked) {
      const s = await notify(d, NOTIFY.call(r));
      if (s.ok) { store.addCall(r.id, d, clock(), s.id ?? null); res.sent++; } else res.skipped[s.why] = (res.skipped[s.why] ?? 0) + 1;
    }
    return res;
  }
  const bad = msg => Object.assign(new Error(msg), { status: 400 });
  async function newRequest(b) {
    const type = b.type, units = +b.units, urgency = +b.urgency, gov = b.gov, bank = String(b.bank ?? '').trim().slice(0, 60);
    if (!TYPES.includes(type) || !Number.isInteger(units) || units < 1 || units > 50 || !URGENCY[urgency] || !GOVS.includes(gov) || !bank) throw bad('راجع بيانات النداء');
    const r = { id: randomBytes(5).toString('hex'), type, units, urgency, gov, bank, created: clock(), expires: clock() + urgency * 36e5 };
    store.addRequest(r); return { id: r.id, ...await wave(r) };
  }
  async function act(callId, action, type) {
    const c = store.callById(+callId), u = c?.user_id && store.user(c.user_id);
    if (!c) throw bad('الرد مش موجود');
    if (action === 'confirm') {
      if (c.reply !== 'yes' || c.donated_at) throw bad('التبرع ده متأكد بالفعل، أو المتبرع ما وافقش');
      if (type && !TYPES.includes(type)) throw bad('فصيلة مش صحيحة');
      store.mark(c.id, 'donated', clock()); if (!u) return {};
      const p = { ...u.profile, last: cairoDate(clock()), lastApprox: false, ...(type ? { type, typeConfirmed: true } : {}) };
      store.save(u.id, {}, { ...u, profile: p }); store.donated(u.id);
      return { message: await notify(u, NOTIFY.thanks(p)) };
    }
    if (action !== 'reached' || !c.donated_at || c.reached_at) throw bad('أكّد التبرع الأول');
    store.mark(c.id, 'reached', clock()); return u ? { message: await notify(u, NOTIFY.reached(u.profile)) } : {};
  }
  async function reminders() {
    const h = cairoHour(clock()); if (h < 10 || h > 19) return 0;
    let n = 0;
    for (const u of store.donors(clock())) if (u.status === 'active' && u.profile.last && isDue(u.profile, clock()) && u.reminded_for !== u.profile.last && (await notify(u, NOTIFY.reminder(u.profile))).ok) { store.reminded(u.id, u.profile.last); n++; }
    return n;
  }
  function state() {
    const now = clock(), ds = store.donors(now);
    return { dry, templates: env.TEMPLATES_APPROVED === '1', types: TYPES, govs: GOVS, urgency: URGENCY,
      donors: { total: ds.length, active: ds.filter(d => d.status === 'active').length, due: ds.filter(d => d.status === 'active' && d.profile.type && isDue(d.profile, now)).length },
      requests: store.requests().map(r => { const cs = store.calls(r.id); return { ...r, open: !r.closed && r.expires > now, sent: cs.length, failed: cs.filter(c => c.status === 'failed').length, no: cs.filter(c => c.reply === 'no').length,
        // الاسم والرقم بيظهروا بعد الموافقة بس
        yes: cs.filter(c => c.reply === 'yes').map(c => { const u = c.user_id && store.user(c.user_id); return { id: c.id, name: u ? u.profile.name : 'متبرع مسح بياناته', phone: u?.phone ?? null, type: u?.profile.type ?? null, slot: c.slot, donated: !!c.donated_at, reached: !!c.reached_at }; }) }; }) };
  }

  /* ---------- HTTP ---------- */
  const read = req => new Promise((ok, no) => { const a = []; let n = 0; req.on('data', c => { n += c.length; if (n > 1e6) { no(Object.assign(new Error('كبير'), { status: 413 })); req.destroy(); } else a.push(c); }); req.on('end', () => ok(Buffer.concat(a))); req.on('error', no); });
  const server = http.createServer(async (req, res) => {
    const send = (code, body, type = 'application/json; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'" }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    try {
      const url = new URL(req.url, 'http://x'), path = url.pathname;
      if (path === '/health') return send(200, { ok: true });
      if (path === '/webhook' && req.method === 'GET') {
        const p = url.searchParams, ok = env.WA_VERIFY_TOKEN && p.get('hub.mode') === 'subscribe' && same(p.get('hub.verify_token') ?? '', env.WA_VERIFY_TOKEN);
        return ok ? send(200, p.get('hub.challenge') ?? '', 'text/plain') : send(403, { error: 'verify token مش مطابق' });
      }
      if (path === '/webhook' && req.method === 'POST') {
        const raw = await read(req);
        if (!validSignature(raw, req.headers['x-hub-signature-256'], env.WA_APP_SECRET)) return send(401, { error: 'توقيع غير صحيح' });
        const body = JSON.parse(raw);
        for (const s of parseStatuses(body)) store.delivery(s.id, s.status);
        const fresh = parseWebhook(body).filter(m => (!env.WA_PHONE_NUMBER_ID || m.number === env.WA_PHONE_NUMBER_ID) && store.firstTime(m.mid, clock()));
        send(200, { ok: true }); fresh.forEach(enqueue); return;
      }
      if (req.method === 'GET' && (path === '/' || path === '/admin')) return send(200, readFileSync(new URL('../public/admin.html', import.meta.url), 'utf8'), 'text/html; charset=utf-8');
      if (req.method === 'GET' && path === '/admin.js') return send(200, readFileSync(new URL('../public/admin.js', import.meta.url), 'utf8'), 'text/javascript; charset=utf-8');
      if (path.startsWith('/api/')) {
        if (!env.ADMIN_TOKEN || !same(req.headers.authorization ?? '', 'Bearer ' + env.ADMIN_TOKEN)) return send(401, { error: 'كلمة الدخول مش صحيحة' });
        if (req.method === 'GET' && path === '/api/state') return send(200, state());
        if (req.method === 'POST') {
          const b = JSON.parse((await read(req)).toString() || '{}'), m = /^\/api\/(requests|calls)\/([^/]+)\/(\w+)$/.exec(path);
          if (path === '/api/requests') return send(200, await newRequest(b));
          if (m?.[1] === 'requests') { const r = store.request(m[2]); if (!r) throw bad('النداء مش موجود'); if (m[3] === 'close') { store.close(r.id); return send(200, {}); } if (m[3] === 'wave') { if (r.closed || r.expires <= clock()) throw bad('النداء مقفول'); return send(200, await wave(r)); } }
          if (m?.[1] === 'calls') return send(200, await act(m[2], m[3], b.type));
        }
      }
      send(404, { error: 'مش موجود' });
    } catch (e) { const code = e.status ?? (e instanceof SyntaxError ? 400 : 500); if (code === 500) log('خطأ: ' + e.message); if (!res.headersSent) send(code, { error: code === 500 ? 'حصل خطأ في السيرفر' : e.message }); }
  });
  return { server, store, outbox, reminders, idle: () => Promise.all(chains.values()) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env, dry = !env.WA_ACCESS_TOKEN;
  const need = ['ADMIN_TOKEN', ...(dry ? [] : ['WA_PHONE_NUMBER_ID', 'WA_APP_SECRET', 'WA_VERIFY_TOKEN'])].filter(k => !env[k]);
  if (need.length) { console.error('ناقص في ملف .env: ' + need.join(', ')); process.exit(1); }
  if (env.ADMIN_TOKEN.length < 16) { console.error('ADMIN_TOKEN لازم يكون 16 حرف على الأقل'); process.exit(1); }
  const app = createApp({ env: { DB_FILE: './nidaa.db', ...env } });
  app.server.listen(env.PORT || 3000, () => console.log(`نداء شغال على http://localhost:${env.PORT || 3000}/admin${dry ? '\nوضع تجريبي: مفيش WA_ACCESS_TOKEN، فمفيش رسايل بتتبعت فعلاً.' : ''}`));
  setInterval(() => app.reminders().catch(e => console.log('خطأ في التذكير: ' + e.message)), 36e5);
}
