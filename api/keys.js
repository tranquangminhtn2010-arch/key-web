// Admin: GET danh sách | POST tạo | PATCH lock/unlock/extend/reset_device | DELETE ?id=
const crypto = require('crypto');
const { db } = require('../lib/db');
const { isAdmin } = require('../lib/auth');
const { isMaintenance } = require('./login');
const DAY = 864e5, ID = /^[0-9a-f-]{36}$/, CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const gen = () => { const b = crypto.randomBytes(12); let s = ''; for (let i = 0; i < 12; i++) s += (i && i % 4 === 0 ? '-' : '') + CH[b[i] % 32]; return s; };
module.exports = async (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Chưa đăng nhập' });
  if (await isMaintenance()) return res.status(503).json({ error: 'Web đang bảo trì' });
  try {
    const b = req.body || {};
    if (req.method === 'GET') return res.json(await db('GET', '?select=*&order=created_at.desc&limit=500'));
    if (req.method === 'POST') {
      const days = parseInt(b.days, 10), n = Math.min(Math.max(parseInt(b.count, 10) || 1, 1), 50);
      if (!(days > 0 && days <= 3650)) return res.status(400).json({ error: 'Số ngày không hợp lệ' });
      const rows = Array.from({ length: n }, () => ({ code: gen(), days, note: String(b.note || '').slice(0, 100) }));
      return res.json(await db('POST', '', rows));
    }
    if (req.method === 'PATCH') {
      if (!ID.test(b.id || '')) return res.status(400).json({ error: 'id sai' });
      const [row] = await db('GET', `?id=eq.${b.id}&select=*`);
      if (!row) return res.status(404).json({ error: 'Không thấy key' });
      let patch;
      if (b.action === 'lock') patch = { locked: true };
      else if (b.action === 'unlock') patch = { locked: false };
      else if (b.action === 'reset_device') patch = { device_id: null };\n      else if (b.action === 'set_note') patch = { note: String(b.note || '').slice(0, 100) };
      else if (b.action === 'extend') {
        const n = parseInt(b.days, 10);
        if (!(n > 0 && n <= 3650)) return res.status(400).json({ error: 'Số ngày không hợp lệ' });
        patch = row.expires_at
          ? { expires_at: new Date(Math.max(new Date(row.expires_at).getTime(), Date.now()) + n * DAY).toISOString() }
          : { days: row.days + n };
      } else return res.status(400).json({ error: 'action sai' });
      return res.json((await db('PATCH', `?id=eq.${b.id}`, patch))[0]);
    }
    if (req.method === 'DELETE') {
      const id = (req.query && req.query.id) || '';
      if (!ID.test(id)) return res.status(400).json({ error: 'id sai' });
      await db('DELETE', `?id=eq.${id}`); return res.json({ ok: true });
    }
    res.status(405).json({ error: 'method' });
} catch (e) { console.error(e); res.status(500).json({ error: e.message || 'Lỗi máy chủ' }); };
};
