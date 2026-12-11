// App gọi: POST /api/check  { key, device }
const { db } = require('../lib/db');
const DAY = 864e5;
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, reason: 'method' });
  try {
    const { key, device } = req.body || {};
    if (!key || !device || String(key).length > 40 || String(device).length > 100)
      return res.json({ ok: false, reason: 'bad_request' });
    const code = String(key).trim().toUpperCase();
    let [row] = await db('GET', `?code=eq.${encodeURIComponent(code)}&select=*`);
    if (!row) return res.json({ ok: false, reason: 'not_found' });
    if (row.locked) return res.json({ ok: false, reason: 'locked' });
    const now = Date.now();
    if (!row.device_id) { // lần đầu (hoặc vừa được đổi máy): gắn máy
      const patch = { device_id: device, activated_at: row.activated_at || new Date(now).toISOString(),
        expires_at: row.expires_at || new Date(now + row.days * DAY).toISOString() };
      const up = await db('PATCH', `?id=eq.${row.id}&device_id=is.null`, patch);
      row = up[0] || (await db('GET', `?id=eq.${row.id}&select=*`))[0];
    }
    if (row.device_id !== device) return res.json({ ok: false, reason: 'wrong_device' });
    if (new Date(row.expires_at).getTime() <= now) return res.json({ ok: false, reason: 'expired' });
    res.json({ ok: true, expires_at: row.expires_at, server_time: now, offline_grace_hours: 6 });
  } catch (e) { res.status(500).json({ ok: false, reason: 'server_error' }); }
};
