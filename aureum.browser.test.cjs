'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const p=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(b)});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({headless:true});
 try{
  for(const [label,width,height,mobile] of [['desktop',1440,900,false],['phone',390,844,true],['tv',1920,1080,false]]){
   const ctx=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:label==='desktop'?'no-preference':'reduce'});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base);await page.waitForURL('**/aureum.html');await page.locator('#name').waitFor();
   const fallback=await ctx.newPage();await fallback.goto(base+'index.html?legacy=1');await fallback.locator('#navTrain').waitFor();assert.equal(new URL(fallback.url()).searchParams.get('legacy'),'1');await fallback.close();
   assert.equal(await page.locator('#people .person').count(),0);
   assert.ok(await page.locator('#start').isDisabled());
   for(const name of ['Анна','Максим','Иван']){await page.locator('#name').fill(name);await page.locator('#add-form button').click()}
   await page.locator('[data-day=fri]').click();await page.locator('#start').click();
   await page.locator('#live8').waitFor({timeout:30000});assert.ok(!(await page.locator('.cast8 p').nth(1).innerText()).includes('Иван'));
   const old=await page.evaluate(()=>JSON.parse(localStorage.getItem('morning-school-prototype-v1')).used.fri);
   await page.locator('#redo8').click();await page.locator('#live8').waitFor({timeout:15000});
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('morning-school-prototype-v1')).used.fri),old);
   await page.locator('#live8').click();await page.locator('#reveal').click();
   const client=await page.locator('#phone-link').getAttribute('href');assert.ok(client.includes('#card=client/fri/'));
   assert.equal(await page.locator('#qrbox svg').count(),1);
   const phone=await ctx.newPage();await phone.goto(client);await phone.locator('.direct-card h1').waitFor();
   assert.match((await phone.locator('.direct-card .label').textContent()).trim(),/^Легенда клиента · ПТ-\d{3}$/);
   assert.ok((await phone.locator('.direct-card h1').textContent()).trim().length>0);
   assert.ok(await phone.getByRole('link',{name:'Главный экран',exact:true}).isVisible());await phone.close();
   await page.locator('#doneRead').click();await page.locator('#reveal').click();
   const seller=await page.locator('#phone-link').getAttribute('href');assert.ok(seller.includes('#card=seller/fri/'));
   const reader=await ctx.newPage();await reader.goto(seller);await reader.locator('.direct-card h1').waitFor();
   assert.equal(await reader.locator('.direct-card h1').innerText(),'Что известно о клиенте');assert.ok(await reader.getByRole('link',{name:'Открыть каталог для подбора'}).isVisible());await reader.close();
   const legacy=await ctx.newPage();await legacy.goto(base+'index.html'+new URL(client).hash);await legacy.locator('.phone-card').waitFor();await legacy.close();
   await page.locator('#doneRead').click();await page.locator('#end8').click();await page.locator('#more8').waitFor();
   await page.locator('#home8').click();await page.locator('#tab-history').click();assert.equal(await page.locator('.rlog').count(),1);
   await page.reload();await page.locator('#people').waitFor();assert.equal(await page.locator('#people .person').count(),3);
   await page.locator('#tab-history').click();assert.equal(await page.locator('.rlog').count(),1);
   await page.locator('#tab-library').click();await page.locator('#search').fill('ПТ-001');
   assert.equal(await page.locator('[data-code=ПТ-001]').count(),1);assert.equal(await page.locator('[data-manager=ПТ-001]').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);await ctx.close();console.log(label+' passed '+width+'x'+height);
  }
  const ctx=await b.newContext({reducedMotion:'reduce'}),p=await ctx.newPage();await p.goto(base+'aureum.html');await p.locator('#name').waitFor();
  for(const name of ['Иван Петров','Ваня Смирнов']){await p.locator('#name').fill(name);await p.locator('#add-form button').click()}
  await p.locator('#start').click();await p.locator('#start-help').filter({hasText:'Перевыборов: 0 из 5'}).waitFor();
  for(let i=1;i<=5;i++){await p.locator('#start').click();if(i<5)await p.locator('#start-help').filter({hasText:'Перевыборов: '+i+' из 5'}).waitFor()}
  await p.locator('#live8').waitFor();assert.equal(await p.locator('.cast8 p').count(),2);await ctx.close();console.log('five-redraw boundary passed');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
