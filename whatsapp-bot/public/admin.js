const $ = i => document.getElementById(i);
let tok = sessionStorage.getItem('t') || '', timer;
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const say = t => { $('msg').textContent = t; };
async function api(path, body) {
  const r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok }, body: body && JSON.stringify(body) }), j = await r.json();
  if (r.status === 401) { sessionStorage.removeItem('t'); $('login').hidden = false; $('app').hidden = true; clearInterval(timer); }
  if (!r.ok) throw new Error(j.error); return j;
}
const result = r => { const s = Object.entries(r.skipped || {}).map(([w, n]) => `${n} ما اتبعتلهمش: ${w}`); say(`اتبعت لـ ${r.sent}. ${s.join('. ')}`); };
const btn = (label, path, body, after) => { const b = el('button', label); b.onclick = async () => { b.disabled = true; try { const r = await api(path, body()); after ? after(r) : say(r.message?.ok === false ? 'اتسجل، بس الرسالة ما اتبعتتش: ' + r.message.why : 'تم'); await load(); } catch (e) { say(e.message); b.disabled = false; } }; return b; };
const when = t => new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', weekday: 'long', hour: 'numeric' }).format(t);
function draw(s) {
  $('sum').textContent = `${s.donors.total} متبرع مسجل، ${s.donors.active} مستقبلين نداءات، ${s.donors.due} ميعادهم جه.` + (s.dry ? ' وضع تجريبي: مفيش رسايل بتتبعت فعلاً.' : '') + (s.templates ? '' : ' القوالب مش مفعلة، فالنداء بيوصل بس للي كلمنا في آخر 24 ساعة.');
  if (!$('type').options.length) { for (const t of s.types) $('type').add(new Option('\u2066' + t + '\u2069', t)); for (const [k, v] of Object.entries(s.urgency)) $('urgency').add(new Option(v, k)); $('urgency').value = '24'; for (const g of s.govs) $('gov').add(new Option(g)); }
  if ($('list').contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
  $('list').replaceChildren(...(s.requests.length ? s.requests.map(r => {
    const a = el('article'), h = el('div', null, 'row'); h.append(el('h2', `${r.units} كيس \u2066${r.type}\u2069، ${r.bank}، ${r.gov}`), el('span', r.open ? 'مفتوح' : 'مقفول', 'm'));
    a.append(h, el('p', `اتبعت لـ ${r.sent}، وافق ${r.yes.length}، اعتذر ${r.no}، اتبرع ${r.yes.filter(y => y.donated).length}` + (r.failed ? `، فشل توصيل ${r.failed}` : ''), 'm'));
    for (const y of r.yes) {
      const d = el('div', null, 'row'); d.append(el('span', `${y.name}${y.phone ? '، \u2066+' + y.phone + '\u2069' : ''}، ${y.slot ? when(y.slot) : ''}`));
      const g = el('div', null, 'row');
      if (!y.donated) { const t = el('select'); t.setAttribute('aria-label', 'الفصيلة المؤكدة'); t.add(new Option('الفصيلة ما اتأكدتش', '')); s.types.forEach(x => t.add(new Option('\u2066' + x + '\u2069', x))); g.append(t, btn('أكّد التبرع', `calls/${y.id}/confirm`, () => ({ type: t.value || undefined }))); }
      else if (!y.reached) g.append(btn('وصل لمريض', `calls/${y.id}/reached`, () => ({}))); else g.append(el('span', 'وصل لمريض', 'm'));
      d.append(g); a.append(d);
    }
    if (r.open) { const g = el('div', null, 'row'); g.style.justifyContent = 'flex-start'; g.append(btn('كلّم دفعة تانية', `requests/${r.id}/wave`, () => ({}), result), btn('اقفل النداء', `requests/${r.id}/close`, () => ({}))); a.append(g); }
    return a; }) : [el('p', 'مفيش نداءات لسه.', 'm')]));
}
async function load() { draw(await api('state')); $('login').hidden = true; $('app').hidden = false; }
async function enter() { try { await load(); say(''); clearInterval(timer); timer = setInterval(() => load().catch(() => {}), 5000); } catch (e) { say(e.message); } }
$('login').onsubmit = e => { e.preventDefault(); tok = $('tok').value; $('tok').value = ''; sessionStorage.setItem('t', tok); enter(); };
$('new').onsubmit = async e => { e.preventDefault(); const b = e.submitter; b.disabled = true; try { result(await api('requests', { type: $('type').value, units: $('units').value, urgency: $('urgency').value, gov: $('gov').value, bank: $('bank').value })); await load(); } catch (x) { say(x.message); } b.disabled = false; };
if (tok) enter();
