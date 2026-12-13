'use strict';
const RoleShow=(()=>{
  const styles={shot:'Двойной выстрел',stops:'Две остановки',lights:'Световой выбор',sync:'Синхронный залп',orbit:'Орбита',cards:'Дуэль карт'};
  const gradient=(id,...colors)=>'<linearGradient id="'+id+'" x2="0.35" y2="1">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
  const wheel=`<svg viewBox="-110 -110 220 220" aria-hidden="true"><defs>
   ${gradient('alloy','#fff3bf','#a67043','#ffe1a3','#885237')}
   ${gradient('metal','#776c8b','#292643','#0d0e25','#504462')}</defs>
   <circle r="104" fill="#110f22" stroke="url(#alloy)" stroke-width="3"/>
   <circle r="96" fill="url(#metal)" stroke="#eed9bd" stroke-width="1.5"/>
   <circle r="90" fill="none" stroke="#fddc98" stroke-width="5" stroke-dasharray="1 6.85"/>
   ${Array.from({length:6},(_,i)=>`<g transform="rotate(${i*60+30}) translate(0 -59)">
    <circle r="24" fill="#08091b" stroke="url(#alloy)" stroke-width="2"/>
    <circle r="18" fill="url(#metal)" stroke="#a3a0bf"/>
    <circle r="9" fill="${i===1?'#ff643f':i===4?'#5ceaff':'url(#alloy)'}"/></g>`).join('')}
   <circle r="28" fill="#0e0c20" stroke="url(#alloy)" stroke-width="4"/>
   <path d="M0-21Q0 0 21 0 0 0 0 21 0 0-21 0 0 0 0-21" fill="#fff1ba"/></svg>`;
  // Only present the previously drawn pair. Never draw again during playback.
  const timings={
    stops:[3.05,5.05,5.95],
    lights:[2.85,4.48,5.38],
    sync:[3.66,3.66,4.65]
  };
  function letter(name){
    return Array.from(name.trim())[0]?.toLocaleUpperCase('ru')||'';
  }
  function selectScene(box,mode,pair,roster){
    const [left,right]=timings[mode];
    const slots=[...box.querySelectorAll('.socket')];
    const pilots=box.querySelectorAll('.pilot');
    const dial=box.querySelector('.dial');
    const others=roster.filter(n=>!pair.includes(n));
    const second=mode==='stops'?1:0;
    const locks=[3,second];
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
      let angle=0,light=-1;
      if(mode==='stops'){
        angle=-720+720*ease(t/2.05)-420*ease((t-3.08)/1.02);
      }else if(mode==='sync'){
        angle=-1080+1080*ease(t/2.53);
      }else{
        angle=-120* (1-ease(t/.65));
        if(t<1.85)light=(Math.floor(15*ease(t/2.45))+1)%6;
        else if(t>2.87&&t<3.48)light=(11-Math.floor((t-2.87)*16))%6;
      }
      dial.style.transform='rotate('+angle+'deg)';
      title.textContent=t>=right?'Роли выбраны':mode==='sync'?'Выбираем пару':t>=left?'Выбираем продавца':'Выбираем клиента';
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
        s.className='socket'+(gone||!label?' spent':chosen?(k?' hot':' cold'):i===light?' lit':'');
        if(s.textContent!==label)s.textContent=label;
      });
      if(t<right+.12)requestAnimationFrame(step);
    }
    step(start);
  }
  function play(el,mode,pair,ready,roster=pair){
    const extended=!!timings[mode];
    el.innerHTML=`<div class="arena ${mode} ${extended?'extended':''}"><div class="show-title">Жеребьёвка ролей</div>
      <div class="sky" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="vs">VS</div><div class="hub">${extended?'<div class="dial"><i>✦</i>'+('<span class="socket"></span>'.repeat(6))+'</div>':wheel}</div>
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
      box.classList.add('landed');
      box.setAttribute('role','status');
      ready();
    };
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
    else if(extended){
      selectScene(box,mode,pair,roster);
      setTimeout(finish,timings[mode][2]*1000);
    }else setTimeout(finish,mode==='cards'?2350:3300);
    return finish;
  }
  return {styles,play};
})();
