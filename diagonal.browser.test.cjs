'use strict';
// Run from the project root with Node and Playwright. No requests to the live Worker.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync('index.html','utf8');
const cards=require('./aureum-data.js').extract(html);
assert.equal(cards.length,300);
assert.equal(cards.filter(c=>c.manager).length,100);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let requests=0;
  const base='https://school.test/morning-school/';
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/roles'){
    requests++;
    return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{configured:true,seller:true,client:true}});
   }
   if(!url.href.startsWith(base))return route.abort();
   const file=url.pathname.slice('/morning-school/'.length)||'index.html';
   return fs.existsSync(file)?route.fulfill({path:path.resolve(file)}):route.abort();
  });
  page.setDefaultTimeout(5000);
  await page.goto(base);
  await page.waitForSelector('#name');
  const click=s=>page.click(s);
  await click('#paste');
  await page.fill('#paste-text',Array.from({length:12},(_,i)=>'Александр '+'П'.repeat(40)+i).join('\n'));
  await click('#confirm');
  await page.locator('.person').nth(11).waitFor();
  for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1366,768],[1920,1080],[3840,2160]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>document.fonts.ready);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.ok(await page.evaluate(()=>document.querySelector('#people').scrollWidth<=document.querySelector('#people').clientWidth+1));
  }
  await page.setViewportSize({width:390,height:844});
  for(const day of ['mon','wed','fri']){
   await click('[data-day='+day+']');
   const before=requests;
   await page.evaluate(()=>{const b=document.querySelector('#start');b.click();b.click()});
   await page.waitForSelector('#live8');
   assert.equal(requests,before+1);
   assert.equal(await page.locator('.cast8 b').count(),2);
   await click('#live8');
   for(const role of day==='fri'?['client','seller']:['client']){
    await click('#reveal');
    await click('#hideNow');
    assert.equal(await page.locator('#qrbox').count(),0);
    await click('#reveal');
    assert.ok((await page.getAttribute('#phone-link','href')).includes('#card='+role+'/'+day+'/'));
    await click('#doneRead');
   }
   await click('#end8');
   await click('#home8');
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  await click('#start');
  await click('#fast8');
  await page.waitForSelector('#live8');
  await click('#redo8');
  await page.waitForSelector('#fast8');
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden});
  await page.waitForSelector('#live8');
  assert.deepEqual(errors,[]);
  console.log('Diagonal: responsive roster, role privacy, QR links, double tap, three days, skip and tab change passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
