const crypto = require('crypto');
const h = (s) => crypto.createHash('sha256').update(String(s)).digest();
const secret = () => h((process.env.ADMIN_PASSWORD || '') + (process.env.SUPABASE_SERVICE_KEY || ''));
const mac = (b) => crypto.createHmac('sha256', secret()).update(b).digest('base64url');
function sign(p) { const b = Buffer.from(JSON.stringify(p)).toString('base64url'); return b + '.' + mac(b); }
function verify(t) {
  try {
    const [b, s] = String(t).split('.'); const e = mac(b);
    if (!s || s.length !== e.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(e))) return false;
    return JSON.parse(Buffer.from(b, 'base64url').toString()).exp > Date.now();
  } catch { return false; }
}
const same = (a, b) => crypto.timingSafeEqual(h(a), h(b));
const isAdmin = (req) => verify((req.headers.authorization || '').replace('Bearer ', ''));
module.exports = { sign, same, isAdmin };
