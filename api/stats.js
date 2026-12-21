const { db } = require('../lib/db');
const { sign, verifyPayload, same } = require('../lib/auth');
const DAY=864e5;
async function settings(method,qs,body){
  const url=(process.env.SUPABASE_URL||'').trim().replace(/\\/+$/,''),key=(process.env.SUPABASE_SERVICE_KEY||'').trim();
  const headers={apikey:key,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=representation'};
  if(!key.startsWith('sb_'))headers.Authorization='Bearer '+key;
  const r=await fetch(url+'/rest/v1/app_settings'+qs,{method,headers,body:body?JSON.stringify(body):undefined});
  if(!r.ok)throw new Error('settings '+r.status);
  return r.json();
}
const day=d=>new Date(d).toISOString().slice(0,10);
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  try{
    if(req.method==='GET'){
      const { isAdmin } = require('../lib/auth'); if(!isAdmin(req))return res.status(401).json({error:'Chưa đăng nhập'});
      const rows=await db('GET','?select=activated_at&activated_at=not.is.null&limit=10000');
      const auto={};for(const r of rows){if(!r.activated_at)continue;const d=day(r.activated_at);auto[d]=(auto[d]||0)+1}
      let manual={};try{const m=await settings('GET','?id=like.manual_*&select=id,value');for(const r of m){const d=r.id.slice(7);if(/^\\d{4}-\\d{2}-\\d{2}$/.test(d))manual[d]=Number(r.value)||0}}catch(e){console.error(e)}
      const p=verifyPayload(req.headers['x-mt-token']||'');const privateView=!!(p&&p.scope==='minh');\n      return res.json({auto,manual:privateView?manual:{},manualDays:Object.keys(manual),today:day(Date.now())});
    }
    if(req.method==='POST'){
      const b=req.body||{};if(b.action!=='unlock'||!same(b.pin||'',process.env.ADMIN_PASSWORD||''))return res.status(401).json({error:'Mã không đúng'});
      return res.json({token:sign({scope:'minh',exp:Date.now()+3600e3})});
    }
    if(req.method==='PATCH'){
      const p=verifyPayload(req.headers['x-mt-token']||'');
      if(!p||p.scope!=='minh')return res.status(401).json({error:'Vui lòng mở khóa khu vực Minh Tran'});
      const changes=(req.body||{}).changes;
      if(!Array.isArray(changes)||changes.length>100)return res.status(400).json({error:'Dữ liệu không hợp lệ'});
      for(const c of changes){
        if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(c.day)||!(c.count===null||(Number.isInteger(c.count)&&c.count>=0&&c.count<=100000)))return res.status(400).json({error:'Số liệu không hợp lệ'});
        if(c.count===null)await settings('DELETE','?id=eq.'+encodeURIComponent('manual_'+c.day));
        else await settings('POST','?on_conflict=id',{id:'manual_'+c.day,value:String(c.count)});
      }
      return res.json({ok:true});
    }
    return res.status(405).json({error:'method'});
  }catch(e){console.error(e);return res.status(500).json({error:'Không đọc/lưu được thống kê: '+e.message})}
};
