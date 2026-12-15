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
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 async function mock(ctx){
  const state={seller:false,client:true,requests:0};
  await ctx.route('**/role-control.js*',route=>{
   const body=fs.readFileSync('role-control.js','utf8').replace(/const endpoint = '[^']*';/,"const endpoint = 'https://roles.test/roles';");
   return route.fulfill({contentType:'application/javascript',body});
  });
  await ctx.route('https://roles.test/roles',route=>{
   state.requests++;
   return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},status:state.status||200,json:{configured:true,seller:state.seller,client:state.client}});
  });
  return state;
 }
 try{
  for(const [label,width,height,mobile] of [['desktop',1440,900,false],['phone',390,844,true],['tv',1920,1080,false]]){
   const ctx=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:label==='desktop'?'no-preference':'reduce'});
   await mock(ctx);const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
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
  const ctx=await b.newContext({reducedMotion:'reduce'}),state=await mock(ctx),p=await ctx.newPage();
  await p.goto(base+'aureum.html');
  for(const name of ['Ваня Петров','Анна']){await p.locator('#name').fill(name);await p.locator('#add-form button').click()}
  async function expectRole(i,n){
   await p.locator('#live8').waitFor();
   await p.locator('.cast8 p').nth(i).filter({hasText:'Ваня'}).waitFor({state:'attached',timeout:5000});
   assert.equal(state.requests,n);
  }
  await p.locator('#start').click();await expectRole(0,1);
  state.seller=true;state.client=false;
  await p.locator('#redo8').click();await expectRole(1,2);
  state.status=503;await p.locator('#redo8').click();
  await p.locator('#feedback').filter({hasText:'Не удалось проверить'}).waitFor();
  assert.ok(await p.locator('#round').isHidden());
  state.status=200;state.seller=false;
  await p.locator('#start').click();await p.locator('#start-help').filter({hasText:'Нет подходящей пары'}).waitFor();
  state.client=true;state.seller=true;await p.locator('#start').click();
  await p.locator('#live8').waitFor();assert.equal(state.requests,5);
  await ctx.close();console.log('role updates, outage and recovery passed');
  // Serve only the candidate static files at the Pages origin. All Worker traffic is real.
  const pages='https://mlshvichat.github.io/morning-school/';
  const endpoint=fs.readFileSync('role-control.js','utf8').match(/const endpoint = '([^']+)'/)[1];
  for(const legacy of [false,true]){
   const live=await b.newContext({reducedMotion:'reduce'});
   await live.route(pages+'**',async route=>{
    const file=route.request().url().slice(pages.length);
    const response=await live.request.get(base+file);
    await route.fulfill({response});
   });
   const site=await live.newPage();
   site.setDefaultTimeout(12000);
   await site.goto(pages+(legacy?'index.html?legacy=1':'aureum.html'));
   for(const name of ['Иван','Анна','Лев']){
    const field=site.locator(legacy?'#nameInput':'#name');
    await field.fill(name);await field.press('Enter');
   }
   for(const trigger of ['#start',legacy?'#redrawRoles':'#redo8']){
    const pending=site.waitForResponse(endpoint);
    await site.locator(trigger).click();
    const r=await pending;
    assert.equal(r.status(),200);
    assert.match(r.headers()['cache-control'],/no-store/);
    assert.equal(r.headers()['access-control-allow-origin'],new URL(pages).origin);
    const policy=await r.json();
    assert.deepEqual(Object.keys(policy).sort(),['client','configured','seller','version']);
    assert.equal(policy.configured,true);
    await site.locator(legacy?'#redrawRoles':'#live8').waitFor();
    const names=await site.locator(legacy?'#show .caption strong':'.cast8 p b').allTextContents();
    assert.equal(names.length,2);
    assert.notEqual(names[0],names[1]);
    for(const [i,role] of ['client','seller'].entries())if(!policy[role])assert.notEqual(names[i],'Иван');
   }
   await live.close();console.log('Live Worker, CORS, fresh draw and redraw passed',legacy?'legacy':'Aureum');
  }
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
