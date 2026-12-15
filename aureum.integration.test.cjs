'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const {extract}=require('./aureum-data.js'),{draw,id,unique}=require('./draw.js');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const source=read('index.html'),html=read('aureum.html');
const raw=JSON.parse(source.match(/<script id="cardData" type="application\/json">([\s\S]*?)<\/script>/)[1]);
test('canonical cards and links are preserved verbatim',()=>{
 const deck=extract(source);
 assert.equal(deck.length,300);assert.equal(deck.filter(x=>x.manager).length,100);
 assert.deepEqual(deck.map(x=>x.code),raw.map(x=>x.id));
 deck.forEach((r,i)=>{
  assert.equal(r.client.map(s=>s.join('\n')).join('\n\n'),raw[i].legend);
  assert.deepEqual(r.manager?Object.fromEntries(r.manager):null,raw[i].brief||null);
  assert.deepEqual(r.ad,raw[i].ad);assert.equal(r.title,raw[i].title);
  assert.equal(r.level,raw[i].difficulty);assert.equal(r.task,raw[i].task);
 });
});
test('all 20 original visual assets are present and content-addressed',()=>{
 const paths=[...new Set(html.match(/aureum-assets\/\d{2}-[a-f0-9]{12}\.(?:png|webp)/g))];
 assert.equal(paths.length,20);
 for(const p of paths){
  const digest=crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,p))).digest('hex');
  assert.equal(digest.slice(0,12),p.match(/-([a-f0-9]{12})\./)[1],p);
 }
});
test('actual QR library generates both role routes for every card',()=>{
 const context=vm.createContext({});vm.runInContext(read('qrcode.js'),context);
 for(const card of extract(source))for(const role of card.manager?['client','seller']:['client']){
  const url='https://mlshvichat.github.io/morning-school/index.html#card='+role+'/'+card.day+'/'+card.code.slice(-3);
  const qr=context.qrcode(0,'M');qr.addData(url);qr.make();
  assert.ok(qr.createSvgTag(3,12).startsWith('<svg'));
  assert.ok(qr.getModuleCount()>0);
 }
});
test('draw uses original eligibility rules and unique identities',()=>{
 assert.deepEqual(unique(['Иван',' ВАНЯ ','Иван Петров','Петров Ваня','Анна',' Анна\u200b ']),['Иван','Иван Петров','Анна']);
 for(let r=0;r<5;r++)assert.deepEqual(draw(['Иван Петров','Ваня Смирнов'],[],{},r),[]);
 assert.equal(draw(['Иван Петров','Ваня Смирнов'],[],{},5).length,2);
 for(const n of [2,3,4,5,6,9,12])for(const first of ['Иван','Ваня П.','Петров Иван','Иванов']){
  const names=[first,...Array.from({length:n-1},(_,i)=>'Тест '+i)],history=[];let state={};
  for(let i=0;i<100;i++){
   const pair=draw(names,history,state,0);assert.equal(pair.length,2);assert.notEqual(id(pair[0]),id(pair[1]));
   if(first!=='Иванов')assert.notEqual(pair[1],first);
   if(n>2||first==='Иванов')assert.notEqual(pair[0],state.last?.[0]);
   history.unshift({client:pair[0],seller:pair[1]});state={last:pair};
   for(let r=1;r<=5;r++){
    const p=draw(names,history,state,r);assert.notEqual(id(p[0]),id(p[1]));
    if(first!=='Иванов'&&r<5)assert.notEqual(p[1],first);
   }
  }
 }
});
test('preview script parses and demo cards are not embedded',()=>{
 const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
 new vm.Script(script);
 assert.ok(script.includes('await AureumData.load()'));
 assert.ok(!script.includes('const deck=[{'));
 assert.ok(!html.includes('Сброс демо'));
});
