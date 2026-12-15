/* AUREUM V2.1 — read-only adapter for canonical cardData in index.html. */
(function(root){
  'use strict';
  const hosts=new Set(['pulkovo-avto.ru','pulkovospbauto.ru','piter-auto24.ru','proautomarket-spb.ru']);
  function adapt(raw){
    if(!Array.isArray(raw)||raw.length!==300||new Set(raw.map(c=>c.id)).size!==300)throw Error('Invalid card count or IDs');
    for(const day of ['mon','wed','fri'])if(raw.filter(c=>c.day===day).length!==100)throw Error('Invalid day count');
    if(raw.filter(c=>c.brief).length!==100)throw Error('Invalid manager count');
    return raw.map(c=>{
      const host=c.ad?.url?.match(/^https:\/\/([^/]+)\//)?.[1];
      if(!hosts.has(host)||!c.legend||!c.title||!c.difficulty||!/^((ПН|СР|ПТ)-\d{3})$/.test(c.id)||((c.day==='fri')!==!!c.brief))throw Error('Invalid card '+c.id);
      const sections=c.legend.split('\n\n').map(s=>s.split('\n'));
      return {code:c.id,day:c.day,title:c.title,level:c.difficulty,client:sections,manager:c.brief?Object.entries(c.brief):null,ad:c.ad,task:c.task,category:c.category||''};
    });
  }
  function extract(html){
    const m=html.match(/<script\s+id="cardData"\s+type="application\/json">([\s\S]*?)<\/script>/);
    if(!m)throw Error('cardData missing');
    return adapt(JSON.parse(m[1]));
  }
  async function load(){
    const response=await fetch(new URL('index.html',location.href),{cache:'no-cache'});
    if(!response.ok)throw Error('Canonical data unavailable: '+response.status);
    return extract(await response.text());
  }
  const api={adapt,extract,load};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AureumData=api;
})(typeof globalThis!=='undefined'?globalThis:this);
