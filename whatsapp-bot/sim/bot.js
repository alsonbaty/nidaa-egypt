// محادثة نداء. دالة نقية: مفيش شبكة ولا قاعدة بيانات، فنفس الملف شغال في السيرفر وفي المحاكي.
// handle({user, input, now, request, contact}) -> {user, out, events}

export const TYPES = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
export const REGIONS = {
  'القاهرة الكبرى': ['القاهرة', 'الجيزة', 'القليوبية'],
  'إسكندرية والساحل': ['الإسكندرية', 'البحيرة', 'مطروح'],
  'الدلتا': ['الغربية', 'المنوفية', 'كفر الشيخ', 'الدقهلية', 'الشرقية', 'دمياط'],
  'القناة وسيناء': ['بورسعيد', 'الإسماعيلية', 'السويس', 'شمال سيناء', 'جنوب سيناء'],
  'شمال الصعيد': ['الفيوم', 'بني سويف', 'المنيا'],
  'وسط الصعيد': ['أسيوط', 'سوهاج', 'الوادي الجديد'],
  'جنوب الصعيد': ['قنا', 'الأقصر', 'أسوان', 'البحر الأحمر'],
};
export const GOVS = Object.values(REGIONS).flat();
export const URGENCY = { 3: 'خلال 3 ساعات', 24: 'خلال 24 ساعة', 72: 'خلال 3 أيام' };
export const CONSENT_VERSION = '2026-12';
// أقل فترة بين تبرعين بالدم الكامل (WHO, 2012): 12 أسبوع للرجال، 16 للسيدات. محتاجة مراجعة طبيب بنك دم.
export const GAP_DAYS = { m: 84, f: 112 };

const DAY = 864e5, TZ = 'Africa/Cairo';
export const cairoDate = t => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(t);
export const cairoHour = t => +new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(t);
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * DAY).toISOString().slice(0, 10);
const longDate = d => new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(Date.parse(d + 'T00:00Z'));
const slotText = t => new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: TZ, weekday: 'long', hour: 'numeric' }).format(t);
export const nextDate = p => (p.last ? addDays(p.last, GAP_DAYS[p.sex]) : null);
export const isDue = (p, now) => !p.last || nextDate(p) <= cairoDate(now);
const bt = t => (t ? `\u2066${t}\u2069` : 'مش معروفة');

/* ---------- قراءة كلام المستخدم ---------- */
export const norm = s => String(s ?? '').trim().toLowerCase()
  .replace(/[\u064B-\u0652\u0640\u2066-\u2069\u200e\u200f]/g, '')
  .replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c))
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ');
const oneOf = (text, words) => words.some(w => norm(w) === norm(text));
const CMD = {
  delete: ['امسح بياناتي', 'مسح بياناتي', 'احذف بياناتي', 'مسح', 'delete'],
  pause: ['وقف', 'ايقاف', 'الغاء', 'stop', 'مش عايز رسايل'],
  resume: ['رجعني', 'شغل', 'start', 'استئناف'],
  profile: ['بياناتي', 'البروفايل', 'بروفايلي'],
  edit: ['تعديل', 'اعدل', 'عدل بياناتي'],
  human: ['موظف', 'مساعده', 'عايز اكلم حد', 'help'],
};
const command = t => Object.keys(CMD).find(k => oneOf(t, CMD[k]));
export function parseType(text) {
  const t = norm(text).replace(/\s/g, '').replace(/موجب|positive|pos/g, '+').replace(/سالب|negative|neg/g, '-').replace(/[−–]/g, '-').replace(/0/g, 'o');
  const m = /^(ab|a|b|o)([+-])$/.exec(t) ?? /^([+-])(ab|a|b|o)$/.exec(t);
  return m ? (/[+-]/.test(m[2]) ? m[1].toUpperCase() + m[2] : m[2].toUpperCase() + m[1]) : null;
}
const parseGov = text => GOVS.find(g => norm(g) === norm(text) || norm(g).replace(/^ال/, '') === norm(text).replace(/^ال/, ''));
function parseDate(text, now) {
  const m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(norm(text));
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, d = new Date(iso + 'T00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === iso && iso <= cairoDate(now) && iso > '1950' ? iso : null;
}

/* ---------- أشكال الرسايل (بتتحول لصيغة Meta في messages.js) ---------- */
const text = body => ({ kind: 'text', body });
const buttons = (body, opts) => ({ kind: 'buttons', body, options: opts.map(([id, title]) => ({ id, title })) });
const list = (body, button, opts) => ({ kind: 'list', body, button, options: opts.map(([id, title, description]) => ({ id, title, description })) });

const ASK = {
  consent: () => buttons('أهلاً بيك في نداء مصر. بنكلمك لما فصيلتك تكون مطلوبة في بنك دم قريب منك.\n\nعشان نسجلك هنحفظ: اسمك، سنك، نوعك، محافظتك، فصيلتك، وآخر تبرع. مش هنديها لحد غير بنك الدم اللي توافق تتبرع فيه، وتقدر تمسحها في أي وقت بكلمة "امسح بياناتي".\n\nموافق؟', [['consent:yes', 'موافق'], ['consent:no', 'مش موافق']]),
  name: () => text('تمام. اسمك إيه؟'),
  age: () => text('سنك كام سنة؟'),
  sex: () => buttons('النوع؟ بنحتاجه عشان نحسب الفترة بين كل تبرع والتاني.', [['sex:m', 'ذكر'], ['sex:f', 'أنثى']]),
  region: () => list('إنت في أنهي محافظة؟ اختار المنطقة، أو اكتب اسم المحافظة.', 'اختار المنطقة', Object.keys(REGIONS).map((r, i) => ['region:' + i, r])),
  gov: d => list('اختار المحافظة.', 'اختار المحافظة', Object.values(REGIONS)[d.region].map(g => ['gov:' + g, g])),
  type: () => list('فصيلة دمك إيه؟', 'اختار الفصيلة', [...TYPES.map(t => ['type:' + t, t]), ['type:?', 'مش عارف', 'هتعرفها في أول تبرع']]),
  last: () => list('آخر مرة اتبرعت بالدم كانت إمتى؟ اختار، أو اكتب التاريخ زي 15/8/2026.', 'اختار', [['last:never', 'عمري ما اتبرعت'], ['last:0', 'الشهر ده'], ['last:1', 'من شهر'], ['last:2', 'من شهرين'], ['last:3', 'من 3 شهور'], ['last:4', 'من 4 شهور أو أكتر']]),
  review: d => buttons(`راجع بياناتك:\n\n${card(d)}\n\nكله صح؟`, [['review:ok', 'صح، سجّلني'], ['review:edit', 'أعدّل']]),
  field: () => list('عايز تعدل إيه؟', 'اختار', [['field:name', 'الاسم'], ['field:age', 'السن'], ['field:sex', 'النوع'], ['field:region', 'المحافظة'], ['field:type', 'الفصيلة'], ['field:last', 'آخر تبرع']]),
  delete: () => buttons('هنمسح بياناتك كلها ومش هتوصلك نداءات تاني. متأكد؟', [['delete:yes', 'امسح'], ['delete:no', 'لأ، سيبها']]),
};
const ORDER = ['consent', 'name', 'age', 'sex', 'region', 'type', 'last'];
const FIELD = { region: 'gov' };

export const card = p => [
  `الاسم: ${p.name}`, `السن: ${p.age}`, `النوع: ${p.sex === 'm' ? 'ذكر' : 'أنثى'}`, `المحافظة: ${p.gov}`,
  `الفصيلة: ${bt(p.type)}${p.type && !p.typeConfirmed ? ' (لسه بنك الدم ما أكدهاش)' : ''}`,
  `آخر تبرع: ${p.last ? (p.lastApprox ? 'حوالي ' : '') + longDate(p.last) : 'لسه'}`,
].join('\n');

/* ---------- رسايل بيبعتها السيرفر من نفسه ---------- */
// لكل رسالة شكل عادي (لو آخر رسالة من المتبرع من أقل من 24 ساعة) وقالب معتمد (لو أكتر)
export const NOTIFY = {
  call: r => ({
    ...buttons(`نداء من ${r.bank}، ${r.gov}: محتاجين متبرع ${bt(r.type)} ${URGENCY[r.urgency]}. تقدر تتبرع؟`, [[`call:yes:${r.id}`, 'أقدر أتبرع'], [`call:no:${r.id}`, 'مش دلوقتي']]),
    template: { name: 'nidaa_call', params: [r.bank, r.gov, bt(r.type), URGENCY[r.urgency]], payloads: [`call:yes:${r.id}`, `call:no:${r.id}`] },
  }),
  thanks: p => ({ ...text(`شكراً على تبرعك النهارده يا ${p.name}. ميعادك الجاي يوم ${longDate(nextDate(p))}، وهنفكرك.`), template: { name: 'nidaa_thanks', params: [p.name, longDate(nextDate(p))] } }),
  reached: p => ({ ...text(`${p.name}، الكيس اللي اتبرعت بيه وصل لمريض. شكراً ليك.`), template: { name: 'nidaa_reached', params: [p.name] } }),
  reminder: p => ({ ...text(`${p.name}، عدّت الفترة المطلوبة من آخر تبرع، وتقدر تتبرع تاني لو صحتك تسمح. هنكلمك أول ما فصيلتك تتطلب.`), template: { name: 'nidaa_reminder', params: [p.name] } }),
  closed: () => text('النداء اتقفل والعدد المطلوب اتوفر. شكراً لاستعدادك.'),
};

// 3 مواعيد من 9 الصبح لـ 8 بالليل بتوقيت القاهرة. نداء الـ 3 ساعات بيبقى في أي وقت.
export function slots(r, now) {
  const start = Math.ceil((now + 30 * 6e4) / 36e5) * 36e5, end = Math.min(r.expires, now + r.urgency * 36e5), out = [];
  for (let t = start; t <= end; t += 36e5) if (r.urgency <= 3 || (cairoHour(t) >= 9 && cairoHour(t) <= 20)) out.push(t);
  return out.length < 4 ? out : [out[0], out[out.length >> 1], out.at(-1)];
}

/* ---------- المحادثة ---------- */
export function handle({ user, input, now, request, contact }) {
  const u = structuredClone(user ?? { step: null, profile: null, draft: null, status: 'new' });
  const id = input.id ?? '', said = input.text ?? '', out = [], events = [];
  const say = (...m) => out.push(...m);
  const ask = step => { u.step = step; say(ASK[step](u.draft ?? {})); };
  const done = () => ({ user: u, out, events });
  const menu = () => say(list(u.status === 'paused' ? 'النداءات متوقفة عندك دلوقتي.' : 'إنت مسجل في نداء، وهنكلمك لما فصيلتك تتطلب.', 'اختار', [
    ['cmd:profile', 'بياناتي'], ['cmd:edit', 'أعدّل بياناتي'], u.status === 'paused' ? ['cmd:resume', 'رجّع النداءات'] : ['cmd:pause', 'وقّف النداءات'], ['cmd:human', 'أكلم موظف'], ['cmd:delete', 'امسح بياناتي']]));

  /* رد على نداء */
  const call = /^(call|slot):(yes|no|\d+):(.+)$/.exec(id);
  if (call && u.profile) {
    const [, kind, val, rid] = call;
    if (!request || request.id !== rid || !request.open || request.expires <= now) { say(NOTIFY.closed()); return done(); }
    if (request.mine === 'donated') { say(text('تبرعك متسجل بالفعل. شكراً ليك.')); return done(); }
    if (val === 'no') { events.push({ type: 'reply', request: rid, reply: 'no' }); say(text('ولا يهمك. هنكلمك مرة تانية لما نحتاجك.')); return done(); }
    if (kind === 'call') {
      const s = slots(request, now);
      if (!s.length) { say(text('للأسف مفيش مواعيد فاضلة في النداء ده. شكراً لاستعدادك.')); return done(); }
      say(buttons('شكراً ليك. تقدر تيجي إمتى؟', s.map(t => [`slot:${t}:${rid}`, slotText(t)]))); return done();
    }
    if (+val <= now || +val > request.expires) { say(text('الميعاد ده عدّى. دوس "أقدر أتبرع" تاني عشان تختار ميعاد جديد.')); return done(); }
    events.push({ type: 'reply', request: rid, reply: 'yes', slot: +val });
    say(buttons(`اتحجز: ${slotText(+val)} في ${request.bank}، ${request.gov}.\n\nكُل وجبة خفيفة، واشرب ميه، وخد بطاقتك معاك. طبيب بنك الدم هو اللي بيقرر إذا كان التبرع مناسب ليك.`, [[`call:no:${rid}`, 'مش هقدر أروح']]));
    return done();
  }

  /* أوامر شغالة في أي وقت */
  const cmd = id.startsWith('cmd:') ? id.slice(4) : id ? null : command(said);
  if (cmd === 'human') { say(text(contact ? `تقدر تكلمنا هنا: ${contact}\n\nلو حالة طارئة، كلم الإسعاف على 123.` : 'خدمة الموظفين لسه مش متاحة في النسخة التجريبية. لو حالة طارئة، كلم الإسعاف على 123.')); return done(); }
  if (cmd === 'delete') {
    if (!u.profile && !u.draft) { say(text('مفيش بيانات محفوظة ليك عندنا.')); return done(); }
    u.back = u.step === 'delete' ? u.back : u.step; ask('delete'); return done();
  }
  if (u.step === 'delete') {
    if (id === 'delete:yes' || oneOf(said, ['امسح', 'ايوه', 'اه'])) { events.push({ type: 'delete' }); say(text('اتمسحت كل بياناتك. لو حبيت ترجع، ابعت "عايز أتبرع".')); return { user: null, out, events }; }
    const back = u.back; delete u.back;
    if (id === 'delete:no' || oneOf(said, ['لا', 'لأ', 'سيبها'])) { u.step = null; say(text('تمام، بياناتك زي ما هي.')); if (back) ask(back); return done(); }
    u.back = back; ask('delete'); return done();
  }
  if (u.profile && ['pause', 'resume'].includes(cmd)) {
    u.status = cmd === 'pause' ? 'paused' : 'active';
    say(text(cmd === 'pause' ? 'وقفنا النداءات. لو حبيت ترجع، ابعت "رجعني".' : 'رجعنا النداءات. شكراً ليك.')); return done();
  }
  if (!u.profile && cmd === 'pause') { u.step = null; u.draft = null; say(text('تمام، مش هنبعت لك حاجة. لو غيرت رأيك، ابعت "عايز أتبرع".')); return done(); }
  if (u.profile && cmd === 'profile') { say(text(card(u.profile) + (nextDate(u.profile) && !isDue(u.profile, now) ? `\n\nميعادك الجاي: ${longDate(nextDate(u.profile))}` : '\n\nميعاد تبرعك جه.'))); return done(); }
  if (u.profile && cmd === 'edit') { u.draft = { ...u.profile }; ask('field'); return done(); }

  if (!u.step) { if (u.profile) menu(); else { u.draft = {}; ask('consent'); } return done(); }

  /* أسئلة البروفايل */
  const d = u.draft, val = k => (id.startsWith(k + ':') ? id.slice(k.length + 1) : null);
  const next = () => ask(ORDER.find(s => s !== 'consent' && d[FIELD[s] ?? s] === undefined) ?? 'review');
  const again = msg => { say(text(msg)); ask(u.step); };
  switch (u.step) {
    case 'consent': {
      if (val('consent') === 'yes' || oneOf(said, ['موافق', 'اه', 'ايوه', 'نعم'])) { d.consentAt = now; d.consentVersion = CONSENT_VERSION; next(); }
      else if (val('consent') === 'no' || oneOf(said, ['مش موافق', 'لا', 'لأ'])) { u.step = null; u.draft = null; say(text('ولا يهمك، ما حفظناش أي بيانات. لو غيرت رأيك، ابعت "عايز أتبرع".')); return { user: null, out, events }; }
      else ask('consent');
      break;
    }
    case 'name': {
      const n = said.trim().replace(/\s+/g, ' ');
      if (id || n.length < 2 || n.length > 40 || !/^[\p{L}\p{M}' .-]+$/u.test(n)) again('اكتب اسمك بالحروف بس.'); else { d.name = n; next(); }
      break;
    }
    case 'age': {
      const m = /^(\d{1,3})( سنه)?$/.exec(norm(said)), a = m && +m[1];
      if (id || !m || a < 1 || a > 110) again('اكتب السن بالأرقام، زي 25.');
      else if (a < 18 || a > 65) {
        const old = !!u.profile;
        say(text(a < 18 ? 'شكراً ليك. التسجيل من سن 18 سنة، ومستنيينك لما تكمّلها. مسحنا اللي كتبته.' : 'شكراً ليك. التسجيل هنا لحد 65 سنة. لو حابب تتبرع، اسأل طبيب بنك الدم. مسحنا اللي كتبته.'));
        if (old) events.push({ type: 'delete' });
        return { user: null, out, events };
      } else { d.age = a; next(); }
      break;
    }
    case 'sex': {
      const s = val('sex') ?? (oneOf(said, ['ذكر', 'راجل', 'ولد']) ? 'm' : oneOf(said, ['انثى', 'ست', 'بنت']) ? 'f' : null);
      if (s !== 'm' && s !== 'f') ask('sex'); else { d.sex = s; next(); }
      break;
    }
    case 'region': case 'gov': {
      const g = val('gov') ?? parseGov(said), r = val('region');
      if (GOVS.includes(g)) { d.gov = g; delete d.region; next(); }
      else if (r !== null && Object.values(REGIONS)[r]) { d.region = +r; ask('gov'); }
      else if (said) { say(text('مش لاقي المحافظة دي. اختار من القايمة.')); ask('region'); } else ask(u.step);
      break;
    }
    case 'type': {
      const v = val('type'), t = v ?? (oneOf(said, ['مش عارف', 'معرفش']) ? '?' : parseType(said));
      if (t !== '?' && !TYPES.includes(t)) again('اختار الفصيلة من القايمة، أو اكتبها زي O+.');
      else { if (d.type !== (t === '?' ? null : t)) d.typeConfirmed = false; d.type = t === '?' ? null : t; next(); }
      break;
    }
    case 'last': {
      const v = val('last') ?? (oneOf(said, ['عمري', 'عمري ما اتبرعت', 'اول مره', 'لا']) ? 'never' : null), exact = parseDate(said, now);
      if (v === 'never') { d.last = null; d.lastApprox = false; next(); }
      // تاريخ تقريبي، وبنك الدم بيراجعه قبل التبرع
      else if (/^[0-4]$/.test(v ?? '')) { d.last = addDays(cairoDate(now), -[0, 30, 60, 90, 120][v]); d.lastApprox = true; next(); }
      else if (exact) { d.last = exact; d.lastApprox = false; next(); }
      else again('مش فاهم التاريخ. اختار من القايمة، أو اكتبه زي 15/8/2026.');
      break;
    }
    case 'field': {
      const f = val('field');
      if (!ORDER.includes(f)) { ask('field'); break; }
      delete d[FIELD[f] ?? f]; ask(f); break;
    }
    case 'review': {
      if (val('review') === 'edit' || oneOf(said, ['اعدل', 'لا', 'غلط'])) { ask('field'); break; }
      if (val('review') !== 'ok' && !oneOf(said, ['صح', 'اه', 'ايوه', 'تمام'])) { ask('review'); break; }
      const first = !u.profile;
      u.profile = { ...d, typeConfirmed: !!d.typeConfirmed }; u.draft = null; u.step = null; if (first) u.status = 'active';
      events.push({ type: first ? 'registered' : 'updated' });
      const p = u.profile, nd = nextDate(p);
      say(text(`${first ? 'اتسجلت' : 'اتحدّثت بياناتك'} يا ${p.name}. ${!p.type ? 'أول ما تتبرع في بنك دم وتعرف فصيلتك، ابعت "تعديل" وضيفها عشان نقدر نكلمك.' : isDue(p, now) ? 'هنكلمك لما فصيلتك تكون مطلوبة قريب منك.' : `ميعادك الجاي يوم ${longDate(nd)}، وهنفكرك.`}\n\nفي أي وقت ابعت: "بياناتي" أو "وقف" أو "موظف".`));
      break;
    }
    default: u.step = null; menu();
  }
  return done();
}
