const { sign, same } = require('../lib/auth');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: 'Chưa đặt ADMIN_PASSWORD' });
  const { password } = req.body || {};
  if (password && same(password, process.env.ADMIN_PASSWORD))
    return res.json({ token: sign({ exp: Date.now() + 12 * 3600e3 }) });
  await new Promise((r) => setTimeout(r, 800));
  res.status(401).json({ error: 'Sai mật khẩu' });
};
