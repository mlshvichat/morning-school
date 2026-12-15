'use strict';
const SchoolDraw=(()=>{
  function clean(s){
    return String(s??'').normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/g,'').trim().replace(/\s+/gu,' ');
  }
  function id(s){
    return clean(s).toLowerCase().replace(/ё/g,'е').split(' ').map(w=>w==='ваня'?'иван':w).sort().join(' ');
  }
  const unique=names=>[...new Map(names.map(clean).filter(Boolean).reverse().map(s=>[id(s),s])).values()].reverse();
  function pick(list){
    if(!list.length)return;
    const r=new Uint32Array(1),limit=2**32-2**32%list.length;
    do{crypto.getRandomValues(r)}while(r[0]>=limit);
    return list[r[0]%list.length];
  }
  function controlled(name){return id(name).split(' ').includes('иван')}
  function draw(names,history,schedule,redraws,policy=null){
    const people=unique(names),ids=people.map(id);
    const previous=schedule?.last?.map(id)||[];
    const recent=history[0]?[id(history[0].client),id(history[0].seller)]:[];
    const buyers=new Map(),sales=new Map(),pairs=new Map();
    const inc=(map,k)=>map.set(k,(map.get(k)||0)+1);
    const key=(a,b)=>JSON.stringify([a,b]);
    for(const h of history){
      const a=id(h.client),b=id(h.seller);
      inc(buyers,a);inc(sales,b);inc(pairs,key(a,b));
    }
    const total=a=>(buyers.get(a)||0)+(sales.get(a)||0);
    let pool=[];
    for(const [j,b] of ids.entries()){
      if(controlled(b) && (policy ? !policy.seller : redraws<5))continue;
      for(const [i,a] of ids.entries())if(a!==b && !(policy && controlled(a) && !policy.client))pool.push({a,b,i,j});
    }
    if(!pool.length)return [];
    // Apply each constraint only when at least one valid pair remains.
    function prefer(score){
      let min=Infinity,choices=[];
      for(const p of pool){
        const n=score(p);
        if(n<min){min=n;choices=[]}
        if(n===min)choices.push(p);
      }
      pool=choices;
    }
    prefer(({a})=>Number(a===recent[0]));
    prefer(({a})=>Number(a===previous[0]));
    prefer(({a,b})=>Number(a===previous[0]&&b===previous[1]));
    if(ids.length>=5 && redraws!==5)prefer(({a,b})=>Number(previous.includes(a))+Number(previous.includes(b)));
    else if(ids.length>=4)prefer(({a,b})=>Number(previous.includes(a)&&previous.includes(b)));
    // A small random margin breaks deterministic loops in groups of 3 or 4.
    const scores=pool.map(({a,b})=>3*((pairs.get(key(a,b))||0)+(pairs.get(key(b,a))||0))
      +2*(total(a)+total(b))+(pairs.get(key(a,b))||0)
      +(buyers.get(a)||0)+(sales.get(b)||0)+Number(b===previous[1]));
    const best=scores.reduce((a,b)=>Math.min(a,b));
    const {i,j}=pick(pool.filter((_,k)=>scores[k]<=best+1));
    return [people[i],people[j]];
  }
  return {draw,unique,id,clean,pick,controlled};
})();
if(typeof module!=='undefined')module.exports=SchoolDraw;
