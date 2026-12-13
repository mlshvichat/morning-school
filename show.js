'use strict';
const RoleShow=(()=>{
  const left=3.05,right=5.05,duration=5950;
  function letter(name){
    return Array.from(name.trim())[0]?.toLocaleUpperCase('ru')||'';
  }
  function selectScene(box,pair,roster){
    const slots=[...box.querySelectorAll('.socket')];
    const pilots=box.querySelectorAll('.pilot');
    const dial=box.querySelector('.dial');
    const others=roster.filter(n=>!pair.includes(n));
    const locks=[3,1];
    pair.forEach((name,i)=>{
      const p=pilots[i];
      p.style.setProperty('--wait',(i?right:left)+'s');
      p.querySelector('.bolt').textContent=letter(name);
    });
    box.style.setProperty('--out',(right-.36)+'s');
    const start=performance.now();
    const ease=v=>1-(1-Math.max(0,Math.min(v,1)))**3;
    const title=box.querySelector('.show-title');
    function step(now){
      if(!box.isConnected||box.classList.contains('landed'))return;
      const t=(now-start)/1000;
      const angle=-720+720*ease(t/2.05)-420*ease((t-3.08)/1.02);
      dial.style.transform='rotate('+angle+'deg)';
      title.textContent=t>=right?'Роли выбраны':t>=left?'Выбираем продавца':'Выбираем клиента';
      let extra=0;
      slots.forEach((s,i)=>{
        const k=locks.indexOf(i);
        const fire=k===0?left:right;
        const chosen=k>=0&&t>=fire-1;
        const gone=k>=0&&t>=fire-.64;
        const offset=others.length>4?Math.floor(Math.min(t,1.8)*5):0;
        const person=k>=0?pair[k]:others.length?others[(extra++ + offset)%others.length]:'';
        const label=k<0 && extra>others.length?'':letter(person);
        s.style.transform='rotate('+(i*60)+'deg) translateX(138%) rotate('+(-angle-i*60)+'deg)';
        s.className='socket'+(gone||!label?' spent':chosen?(k?' hot':' cold'):'');
        if(s.textContent!==label)s.textContent=label;
      });
      if(t<right+.12)requestAnimationFrame(step);
    }
    step(start);
  }
  function play(el,pair,ready,roster=pair){
    el.innerHTML=`<div class="arena extended"><div class="show-title">Жеребьёвка ролей</div>
      <div class="vs">VS</div><div class="hub" aria-hidden="true"><div class="dial"><i>✦</i>${'<span class="socket"></span>'.repeat(6)}</div></div>
      ${['Клиент','Продавец'].map((role,i)=>`<div class="pilot ${i?'red':'blue'}">
        <div class="portrait"><div class="coin"><span class="avatar" role="img" aria-label="${i?'Дьявол':'Космонавт'}"></span></div>
        <div class="hit"></div><div class="bolt"></div></div>
        <div class="caption"><div>${role}</div><strong></strong></div></div>`).join('')}
      </div>`;
    const box=el.firstElementChild;
    box.querySelectorAll('strong').forEach((n,i)=>n.textContent=pair[i]);
    let done=false;
    const finish=()=>{
      if(done||!box.isConnected)return;
      done=true;
      box.querySelector('.show-title').textContent='Роли выбраны';
      box.classList.add('landed');
      box.setAttribute('role','status');
      ready();
    };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
    else{
      selectScene(box,pair,roster);
      setTimeout(finish,duration);
    }
    return finish;
  }
  return {play};
})();
