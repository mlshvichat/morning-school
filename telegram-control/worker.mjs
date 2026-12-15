// Morning School Control — Cloudflare Worker + D1.
// BOT_TOKEN and OWNER_ID are encrypted Worker secrets. DB is a D1 binding.
// Only the D1 administrator can authorize a one-time webhook installation:
// CREATE TABLE IF NOT EXISTS install (id INTEGER PRIMARY KEY, expires INTEGER);
// INSERT OR REPLACE INTO install VALUES(1,unixepoch()+900);
const HOST='https://morning-school-control.ivanmlshv92.workers.dev';
async function webhookKey(token){
 const bytes=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',bytes.encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=await crypto.subtle.sign('HMAC',key,bytes.encode('MorningSchoolControl/webhook/v1/'+HOST));
 return Array.from(new Uint8Array(signature),b=>b.toString(16).padStart(2,'0')).join('');
}
const ORIGIN = 'https://mlshvichat.github.io';
const ok = () => new Response('OK');
const json = (data,status=200) => new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN}});
async function telegram(env,method,body) {
  const r=await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json();
  if(method==='editMessageText'&&j.error_code===400&&j.description?.includes('message is not modified'))return;
  if(!r.ok||!j.ok) throw new Error('Telegram request failed: '+method);
  return j.result;
}
async function initialize(env) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), owner TEXT, seller INTEGER NOT NULL DEFAULT 0, client INTEGER NOT NULL DEFAULT 1, version INTEGER NOT NULL DEFAULT 0)').run();
  await env.DB.prepare('INSERT OR IGNORE INTO settings(id) VALUES(1)').run();
}
async function state(env) {
  const s=await env.DB.prepare('SELECT * FROM settings WHERE id=1').first();
  if(!s || ![0,1].includes(s.seller) || ![0,1].includes(s.client) || !Number.isSafeInteger(s.version)) throw Error('Invalid state');
  return s;
}
function authorized(env,s) {
  return /^[1-9][0-9]{0,15}$/.test(env.OWNER_ID||'') && s.owner===env.OWNER_ID;
}
function panel(s) {
  return {text:'Утренняя школа — управление ролями\n\nПродавец: '+(s.seller?'участвую':'не участвую')+'\nКлиент: '+(s.client?'участвую':'не участвую')+'\n\nИзменения применяются со следующей жеребьёвки после подключения сайта.',
  reply_markup:{inline_keyboard:[
    [{text:(s.seller?'🔴 Запретить':'🟢 Разрешить')+' продавца',callback_data:'seller:'+Number(!s.seller)+':'+s.version}],
    [{text:(s.client?'🔴 Запретить':'🟢 Разрешить')+' клиента',callback_data:'client:'+Number(!s.client)+':'+s.version}],
    [{text:'🔄 Проверить статус',callback_data:'status'}]
  ]}};
}
const setupPage = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Morning School Control</title><h1>Подключение Telegram</h1><form method=post><button>Подключить webhook</button></form>';
export default {
 async fetch(req,env) {
  try {
   const u=new URL(req.url);
   if(!env.DB||!env.BOT_TOKEN) return new Response('Configuration required',{status:503});
   if(u.origin!==HOST)return new Response('Not found',{status:404});
   if(u.pathname==='/setup'&&req.method==='GET') return new Response(setupPage,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'"}});
   if(u.pathname==='/setup'&&req.method==='POST'){
    if(req.headers.get('Origin')!==HOST)return new Response('Forbidden',{status:403});
    const grant=await env.DB.prepare('DELETE FROM install WHERE id=1 AND expires>unixepoch()').run();
    if(grant.meta.changes!==1)return new Response('Installation disabled',{status:403});
    const bot=await telegram(env,'getMe',{});
    if(bot.username!=='MorningSchoolControlBot')return new Response('Wrong bot',{status:409});
    await initialize(env);
    await telegram(env,'setWebhook',{url:HOST+'/telegram',secret_token:await webhookKey(env.BOT_TOKEN),allowed_updates:['message','callback_query'],max_connections:1});
    const info=await telegram(env,'getWebhookInfo',{});
    if(info.url!==u.origin+'/telegram')throw Error('Webhook mismatch');
    return new Response('Webhook connected. Open @MorningSchoolControlBot and send /start.',{headers:{'Cache-Control':'no-store'}});
   }
   if(u.pathname==='/roles'&&req.method==='GET'){
    const s=await state(env);
    if(!authorized(env,s))return json({configured:false},503);
    return json({configured:true,seller:!!s.seller,client:!!s.client,version:s.version});
   }
   if(u.pathname!=='/telegram'||req.method!=='POST')return new Response('Not found',{status:404});
   if(req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==await webhookKey(env.BOT_TOKEN))return new Response('Forbidden',{status:403});
   const update=await req.json(),q=update.callback_query,m=update.message;
   const user=q?.from||m?.from,chat=q?.message?.chat||m?.chat;
   if(!user||chat?.type!=='private'||String(chat.id)!==String(user.id))return ok();
   let s=await state(env);
   const uid=String(user.id);
   if(uid!==env.OWNER_ID || user.is_bot){
    if(!s.owner && m?.text==='/start')await telegram(env,'sendMessage',{chat_id:chat.id,text:'Ваш Telegram ID — '+uid+'. Доступ к настройкам закрыт.'});
    return ok();
   }
   if(!s.owner && m?.text==='/start' && /^[1-9][0-9]{0,15}$/.test(uid)){
    await env.DB.prepare('UPDATE settings SET owner=? WHERE id=1 AND owner IS NULL').bind(uid).run();
    s=await state(env);
   }
   if(!authorized(env,s))return ok();
   if(q){
    const match=/^(seller|client):([01]):(\d+)$/.exec(q.data||'');
    let notice='Статус актуален';
    if(match){
     const col=match[1];
     const changed=await env.DB.prepare('UPDATE settings SET '+col+'=?,version=version+1 WHERE id=1 AND owner=? AND version=?').bind(Number(match[2]),uid,Number(match[3])).run();
     notice=changed.meta.changes===1?'Выбор сохранён':'Панель устарела. Проверьте выбор и нажмите ещё раз.';
    }
    s=await state(env);
    try{await telegram(env,'answerCallbackQuery',{callback_query_id:q.id,text:notice})}catch{}

    try{await telegram(env,'editMessageText',{chat_id:chat.id,message_id:q.message.message_id,...panel(s)})}catch{await telegram(env,'sendMessage',{chat_id:chat.id,...panel(s)})}
   }else if(m){await telegram(env,'sendMessage',{chat_id:chat.id,...panel(s)})}
   return ok();
  }catch{return new Response('Service temporarily unavailable',{status:503})}
 }
};
