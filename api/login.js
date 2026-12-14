const { sign, same } = require('../lib/auth');

// Trạng thái bảo trì lưu ở bảng app_settings trên Supabase
async function settings(method, qs, body) {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, ''), key = (process.env.SUPABASE_SERVICE_KEY || '').trim();
  const headers = { apikey: key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' };
  if (!key.startsWith('sb_')) headers.Authorization = 'Bearer ' + key;
  const r = await fetch(`${url}/rest/v1/app_settings${qs}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`db ${r.status}: ${await r.text()}`);
  return r.json();
}

// Đọc lỗi (ví dụ chưa tạo bảng) thì coi như không bảo trì để web không bị chết
async function isMaintenance() {
  try {
    const [row] = await settings('GET', '?id=eq.maintenance&select=value');
    return !!row && row.value === 'on';
  } catch (e) { console.error(e); return false; }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.json({ maintenance: await isMaintenance() });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: 'Chưa đặt ADMIN_PASSWORD' });

  const { password } = req.body || {};
  const match = (expected) => !!password && !!expected && same(password, expected);
  const maintenance = await isMaintenance();

  // Mật khẩu bật hoặc tắt bảo trì
  if (match(maintenance ? process.env.PASS_HET_BAO_TRI : process.env.PASS_BAO_TRI)) {
    try {
      await settings('POST', '?on_conflict=id', { id: 'maintenance', value: maintenance ? 'off' : 'on' });
    } catch (e) { console.error(e); return res.status(500).json({ error: 'Không lưu được: ' + e.message }); }
    return res.json({ maintenance: !maintenance });
  }

  if (!maintenance && match(process.env.ADMIN_PASSWORD))
    return res.json({ token: sign({ exp: Date.now() + 12 * 3600e3 }) });

  await new Promise((r) => setTimeout(r, 800));
  res.status(maintenance ? 503 : 401).json({ error: maintenance ? 'Web đang bảo trì' : 'Sai mật khẩu' });
};
module.exports.isMaintenance = isMaintenance;
