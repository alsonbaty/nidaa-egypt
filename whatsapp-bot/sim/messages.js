// تحويل رسايل المحادثة لصيغة WhatsApp Cloud API. مفيش شبكة هنا.
const LANG = 'ar';
export function toPayload(msg, to, useTemplate = false) {
  const base = { messaging_product: 'whatsapp', recipient_type: 'individual', ...(to.phone ? { to: to.phone } : { recipient: to.bsuid }) };
  if (useTemplate) {
    if (!msg.template) return null;
    const { name, params, payloads = [] } = msg.template;
    return { ...base, type: 'template', template: { name, language: { code: LANG }, components: [
      { type: 'body', parameters: params.map(text => ({ type: 'text', text })) },
      ...payloads.map((payload, i) => ({ type: 'button', sub_type: 'quick_reply', index: String(i), parameters: [{ type: 'payload', payload }] })),
    ] } };
  }
  if (msg.kind === 'text') return { ...base, type: 'text', text: { body: msg.body } };
  if (msg.kind === 'buttons') return { ...base, type: 'interactive', interactive: { type: 'button', body: { text: msg.body }, action: { buttons: msg.options.map(o => ({ type: 'reply', reply: { id: o.id, title: o.title } })) } } };
  return { ...base, type: 'interactive', interactive: { type: 'list', body: { text: msg.body }, action: { button: msg.button, sections: [{ title: 'الاختيارات', rows: msg.options.map(o => ({ id: o.id, title: o.title, ...(o.description ? { description: o.description } : {}) })) }] } } };
}

// بيرجع الرسايل اللي في الـ webhook. رقم الموبايل ممكن يغيب لو المستخدم عنده username، فبنقرأ BSUID كمان.
export function parseWebhook(body) {
  const out = [];
  for (const e of body?.entry ?? []) for (const c of e.changes ?? []) {
    if (c.field !== 'messages') continue;
    for (const m of c.value?.messages ?? []) {
      const who = { phone: m.from ?? null, bsuid: m.from_user_id ?? null };
      if (!who.phone && !who.bsuid) continue;
      const pick = m.interactive?.button_reply ?? m.interactive?.list_reply;
      const input = pick ? { id: pick.id, text: pick.title } : m.type === 'button' ? { id: m.button?.payload, text: m.button?.text } : m.type === 'text' ? { text: m.text?.body ?? '' } : null;
      out.push({ mid: m.id, at: +m.timestamp * 1000 || Date.now(), who, input, number: c.value.metadata?.phone_number_id });
    }
  }
  return out;
}

export function parseStatuses(body) {
  return (body?.entry ?? []).flatMap(e => e.changes ?? []).filter(c => c.field === 'messages').flatMap(c => c.value?.statuses ?? []).map(s => ({ id: s.id, status: s.status }));
}
