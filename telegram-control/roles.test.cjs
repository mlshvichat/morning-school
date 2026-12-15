'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {draw,id,controlled}=require('../draw.js');
const ivan='Иван Петров',other='Анна',people=[ivan,other,'Максим'];
test('alias detection matches existing rule',()=>{
 for(const n of ['Иван','Ваня','Петров Иван','Петров Ваня',' ИВАН '])assert.equal(controlled(n),true);
 for(const n of ['Иванов','Иванов Сергей','Анна'])assert.equal(controlled(n),false);
});
test('old rules remain until connected',()=>{
 assert.deepEqual(draw([ivan,'Ваня Смирнов'],[],{},4),[]);
 assert.equal(draw([ivan,'Ваня Смирнов'],[],{},5).length,2);
});
test('both switches apply independently, including fifth redraw',()=>{
 for(const seller of [true,false])for(const client of [true,false]){
  for(const attempt of [0,1,4,5,20])for(let i=0;i<100;i++){
   const pair=draw(people,[],{},attempt,{seller,client});
   assert.equal(pair.length,2);assert.notEqual(id(pair[0]),id(pair[1]));
   if(!seller)assert.equal(controlled(pair[1]),false);
   if(!client)assert.equal(controlled(pair[0]),false);
  }
 }
});
test('permitted roles immediately eligible, no forced selection',()=>{
 assert.deepEqual(draw([ivan,other],[],{},0,{seller:true,client:false}),[other,ivan]);
 assert.deepEqual(draw([ivan,other],[],{},99,{seller:false,client:true}),[ivan,other]);
 assert.deepEqual(draw([ivan,other],[],{},99,{seller:false,client:false}),[]);
 const p=draw([ivan,'Ваня Смирнов'],[],{},0,{seller:true,client:true});assert.equal(p.length,2);
});
test('policy is not carried over to another game',()=>{
 assert.deepEqual(draw([ivan,other],[],{},0,{seller:true,client:false}),[other,ivan]);
 assert.deepEqual(draw([ivan,other],[],{},0,{seller:false,client:true}),[ivan,other]);
});

test('Worker verifies webhook, restricts ownership, persists choices and rejects stale buttons',async t=>{
 const {DatabaseSync}=require('node:sqlite');
 const {default:worker}=await import('./worker.mjs');
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 const DB={prepare(sql){
  const stmt=db.prepare(sql);
  let params=[];
  return {bind(...values){params=values;return this},run(){return {meta:stmt.run(...params)}},first(){return stmt.get(...params)}};
 }};
 const random=()=>crypto.randomUUID();
 const origin='https://morning-school-control.ivanmlshv92.workers.dev';
 const env={DB,OWNER_ID:'123',BOT_TOKEN:random()};
 const calls=[];
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  const method=url.split('/').pop(),body=JSON.parse(init.body);
  calls.push({method,body});
  return Response.json({ok:true,result:method==='getMe'?{username:'MorningSchoolControlBot'}:method==='getWebhookInfo'?{url:origin+'/telegram'}:true});
 });
 const request=(path,init)=>worker.fetch(new Request(origin+path,init),{...env});
 db.exec('CREATE TABLE install (id INTEGER PRIMARY KEY, expires INTEGER); INSERT INTO install VALUES(1,unixepoch()+900)');
 const setup=from=>request('/setup',{method:'POST',headers:{Origin:from}});
 assert.equal((await setup('https://wrong.test')).status,403);
 assert.equal((await setup(origin)).status,200);
 const webhookSecret=calls[1].body.secret_token;
 assert.match(webhookSecret,/^[a-f0-9]{64}$/);
 assert.equal((await setup(origin)).status,403);
 const send=(id,data,type='private',secret=webhookSecret)=>{
  const from={id},message={chat:{id,type},message_id:1};
  const update=data?{callback_query:{id:random(),from,message,data}}:{message:{...message,from,text:'/start'}};
  return request('/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:JSON.stringify(update)});
 };
 assert.equal((await send(123,null,'private','wrong')).status,403);
 await send(999);await send(123,null,'group');
 assert.equal((await request('/roles')).status,503);
 await send(123);
 assert.equal(calls.at(-1).body.reply_markup.inline_keyboard.length,3);
 async function check(seller,client,version){
  const r=await request('/roles');
  assert.equal(r.headers.get('cache-control'),'no-store');
  assert.deepEqual(await r.json(),{configured:true,seller,client,version});
 }
 await send(999,'seller:1:0');await send(123,'seller:1:0','group');await check(false,true,0);
 await send(123,'seller:1:0');await check(true,true,1);
 await send(123,'seller:1:0');await send(123,'client:0:0');await check(true,true,1);
 await send(123,'client:0:1');await check(true,false,2);
 await send(123,'seller:0:2');await send(123,'status');await check(false,false,3);
 await send(123,'client:1:3');await check(false,true,4);
 delete env.DB;assert.equal((await request('/roles')).status,503);
});
