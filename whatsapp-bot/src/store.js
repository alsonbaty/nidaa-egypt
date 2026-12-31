import { DatabaseSync } from 'node:sqlite';
export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON;
  CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT UNIQUE, bsuid TEXT UNIQUE, data TEXT NOT NULL, last_in INTEGER, reminded_for TEXT, donations INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, type TEXT, units INTEGER, urgency INTEGER, gov TEXT, bank TEXT, created INTEGER, expires INTEGER, closed INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS calls(id INTEGER PRIMARY KEY, request_id TEXT NOT NULL, user_id INTEGER, sent_at INTEGER, wamid TEXT, status TEXT, score REAL, km REAL, prev_donations INTEGER, days_since_last INTEGER, reply TEXT, reply_at INTEGER, slot INTEGER, donated_at INTEGER, reached_at INTEGER, UNIQUE(request_id,user_id));
  CREATE TABLE IF NOT EXISTS seen(mid TEXT PRIMARY KEY, at INTEGER);`);
  const q = sql => { const s = db.prepare(sql); return { get: (...a) => s.get(...a), all: (...a) => s.all(...a), run: (...a) => s.run(...a) }; };
  const row = r => r && { ...r, ...JSON.parse(r.data), data: undefined };
  const S = {
    db,
    firstTime(mid, now) { q('DELETE FROM seen WHERE at<?').run(now - 7 * 864e5); return q('INSERT OR IGNORE INTO seen VALUES(?,?)').run(mid, now).changes === 1; },
    user: id => row(q('SELECT * FROM users WHERE id=?').get(id)),
    find(w) { return row((w.bsuid && q('SELECT * FROM users WHERE bsuid=?').get(w.bsuid)) || (w.phone && q('SELECT * FROM users WHERE phone=?').get(w.phone)) || undefined); },
    save(id, w, state, now) {
      const { step, profile, draft, status, back } = state, data = JSON.stringify({ step, profile, draft, status, back });
      if (!id) return Number(q('INSERT INTO users(phone,bsuid,data,last_in) VALUES(?,?,?,?)').run(w.phone, w.bsuid, data, now).lastInsertRowid);
      q('UPDATE users SET phone=COALESCE(?,phone), bsuid=COALESCE(?,bsuid), data=?, last_in=COALESCE(?,last_in) WHERE id=?').run(w.phone ?? null, w.bsuid ?? null, data, now ?? null, id);
      return id;
    },
    // المسح بيشيل كل اللي يعرّف بالشخص، وبيسيب رد النداء من غير صاحب للإحصاء
    remove(id) { q('UPDATE calls SET user_id=NULL, wamid=NULL WHERE user_id=?').run(id); q('DELETE FROM users WHERE id=?').run(id); },
    donors(now) {
      return q(`SELECT u.*, (SELECT MAX(sent_at) FROM calls c WHERE c.user_id=u.id) lastCall, (SELECT COUNT(*) FROM calls c WHERE c.user_id=u.id) contacts,
        (SELECT COUNT(*) FROM calls c WHERE c.user_id=u.id AND c.reply='yes') accepts,
        EXISTS(SELECT 1 FROM calls c JOIN requests r ON r.id=c.request_id WHERE c.user_id=u.id AND r.closed=0 AND r.expires>? AND c.donated_at IS NULL) busy FROM users u`).all(now).map(row).filter(u => u.profile);
    },
    addRequest: r => q('INSERT INTO requests(id,type,units,urgency,gov,bank,created,expires) VALUES(?,?,?,?,?,?,?,?)').run(r.id, r.type, r.units, r.urgency, r.gov, r.bank, r.created, r.expires),
    request: id => q('SELECT * FROM requests WHERE id=?').get(id),
    requests: () => q('SELECT * FROM requests ORDER BY created DESC LIMIT 50').all(),
    close: id => q('UPDATE requests SET closed=1 WHERE id=?').run(id),
    // km و prev و since محفوظين وقت الإرسال عشان نعيد تدريب الموديل على ردود حقيقية
    addCall: (rid, d, now, wamid) => q("INSERT INTO calls(request_id,user_id,sent_at,wamid,status,score,km,prev_donations,days_since_last) VALUES(?,?,?,?,'sent',?,?,?,?)").run(rid, d.id, now, wamid, d.score, d.km, d.prev, d.since),
    call: (rid, uid) => q('SELECT * FROM calls WHERE request_id=? AND user_id=?').get(rid, uid),
    callById: id => q('SELECT * FROM calls WHERE id=?').get(id),
    calls: rid => q('SELECT * FROM calls WHERE request_id=? ORDER BY reply_at DESC').all(rid),
    reply: (rid, uid, reply, slot, now) => q('UPDATE calls SET reply=?, slot=?, reply_at=? WHERE request_id=? AND user_id=?').run(reply, slot ?? null, now, rid, uid),
    mark: (id, col, now) => q(`UPDATE calls SET ${col === 'reached' ? 'reached_at' : 'donated_at'}=? WHERE id=?`).run(now, id),
    delivery: (wamid, status) => q('UPDATE calls SET status=? WHERE wamid=?').run(status, wamid),
    donated: uid => q('UPDATE users SET donations=donations+1 WHERE id=?').run(uid),
    reminded: (uid, last) => q('UPDATE users SET reminded_for=? WHERE id=?').run(last, uid),
  };
  return S;
}
