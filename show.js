'use strict';
const RoleShow=(()=>{
  const styles={shot:'Двойной выстрел',stops:'Две остановки',lights:'Световой выбор',sync:'Синхронный залп',orbit:'Орбита',cards:'Дуэль карт'};
  const gradient=(id,...colors)=>'<linearGradient id="'+id+'" x2="0.35" y2="1">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
  const astro=`<svg viewBox="0 0 240 240" aria-hidden="true"><defs>
    ${gradient('ice','#fff','#cdf9ff','#689ccb','#163672')}
    ${gradient('glass','#2366a8','#121443','#040921','#036ca4')}
    ${gradient('shine','#fafbff','#49edff','#3980ff')}
    <clipPath id="window"><rect x="61" y="52" width="136" height="100" rx="46"/></clipPath></defs>
    <path d="M37 200V98q0-12 13-12h111l24 108" fill="#204376" stroke="#74edff" stroke-width="4"/>
    <path d="M15 240l10-41q5-19 35-26l17-11h88l27 13q25 8 29 31l6 34" fill="url(#ice)" stroke="#d4ffff" stroke-width="3"/>
    <path d="M45 191l12-10 23 19-4 40H62l4-34zm153-5l-16 17 2 37h15l-4-31 13-13" fill="#183257"/>
    <path d="M69 163q47 36 109 1l-4 18q-48 38-105-3Z" fill="#091b42" stroke="#55cdee" stroke-width="4"/>
    <rect x="84" y="211" width="87" height="36" rx="9" fill="#172855" stroke="#a9ebff" stroke-width="4"/>
    <path d="M97 224h28m-28 7h15" stroke="#58f6ff" stroke-width="3"/><circle cx="153" cy="228" r="6" fill="#ffb553"/>
    <rect x="176" y="74" width="36" height="57" rx="12" fill="#527fb4"/>
    <path d="M40 104Q32 17 118 16q78-2 86 76l-7 44q-13 47-76 48-73-5-81-80" fill="url(#ice)" stroke="#bcfaff" stroke-width="3"/>
    <path d="M56 77q13-49 73-49 45 0 63 44l-66-22z" fill="#fff" opacity=".8"/>
    <rect x="54" y="45" width="148" height="116" rx="54" fill="#0c2043" stroke="#619ec9" stroke-width="3"/>
    <g clip-path="url(#window)"><rect x="61" y="52" width="136" height="100" fill="url(#glass)"/>
    <path d="M44 145Q146 76 213 114v50H52" fill="url(#shine)"/><path d="M47 148Q147 83 213 116L211 164H55" fill="#174882"/>
    <path d="M66 142l39-17 8 2 10-7 6 3 28-12 16 6 9-4 19 8v35H70" fill="#081736"/>
    <path d="M68 100q6-42 51-41L84 111zm25 16l34-57h9z" fill="#abfaff" opacity=".26"/>
    <path d="M143 69l2 9 10 2-10 2-2 9-2-9-9-2 9-2zM172 91l2 5 5 1-5 1-2 5-1-5-5-1 5-1z" fill="white"/></g>
    <rect x="33" y="75" width="22" height="55" rx="10" fill="url(#ice)" stroke="#123369" stroke-width="3"/>
    <path d="M42 88v22m65 59h38" stroke="#71fcff" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
  const devil=`<svg viewBox="0 0 240 240" aria-hidden="true"><defs>
    ${gradient('fire','#ffb54d','#fa492a','#c31639','#690d35')}
    ${gradient('jacket','#54304a','#1a112b','#08091d')}
    ${gradient('horn','#fff4ba','#ff993d','#ff392b','#720c32')}</defs>
    <path d="M9 240l11-38q3-15 25-23l49-20h51l51 20q20 7 24 24l12 37" fill="url(#jacket)" stroke="#ff754d" stroke-width="3"/>
    <path d="M81 168l39 76 39-76-39-21z" fill="#fff0d3"/>
    <path d="M104 192l16-10 15 10-10 11 8 25-13 19-14-19 9-25z" fill="url(#fire)"/>
    <path d="M84 160l-29 31 25 3-10 14 43 33zm71 0l30 31-25 3 10 14-43 33z" fill="#371931" stroke="#b7403b" stroke-width="2"/>
    <path d="M157 220l25-9 10 9z" fill="#ffba61"/>
    <path d="M75 110L20 81q8 49 57 57m86-28l56-29q-8 49-57 57" fill="url(#fire)" stroke="#ff7047" stroke-width="3"/>
    <path d="M61 95Q45 40 77 32q34 11 76-18l-3 15 24-9-7 17q31 0 13 61l-58 45z" fill="url(#jacket)" stroke="#fc6747" stroke-width="3"/>
    <path d="M61 99L46 62l32-7 39 17 47-19 18 15-7 42-11 38-45 36-47-34z" fill="url(#fire)"/>
    <path id="leftHorn" d="M87 61Q33 74 37 8 8 78 65 93z" fill="url(#horn)" stroke="#ffc367" stroke-width="2"/>
    <use href="#leftHorn" transform="translate(240 0) scale(-1 1)"/>
    <path d="M69 83l42 19 2 10-22-1zM171 83l-42 19-2 10 22-1z" fill="#330c28"/>
    <path d="M74 98l35 13q-27 12-35-13m92 0l-35 13q27 12 35-13" fill="#fffeaf" stroke="#ffca47" stroke-width="2"/>
    <path d="M120 105l-10 23 15-4" fill="#8f1134"/>
    <path d="M88 134q26 9 64-7-32 44-64 7" fill="#320924"/>
    <path d="M93 135q27 6 56-6l-12 13-1-6q-18 7-43-1" fill="#ffeed2"/>
    <path d="M102 154l18 6 16-6-16 35z" fill="#251027"/>
    <path d="M65 106l9 36 22 17" fill="none" stroke="#ffb557" stroke-width="3"/>
  </svg>`;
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
        <div class="portrait"><div class="coin">${i?devil:astro}</div>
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
