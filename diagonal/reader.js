function setupReader(root,card,customer){
 const article=root.querySelector('.inner')||root;
 const sections=Array.from(article.querySelectorAll('section'));
 const nav=document.createElement('nav');
 nav.className='jumps';
 nav.setAttribute('aria-label','Разделы карточки');
 const targets=[];
 for(const [label,re] of [['Ситуация',/ситуаци|автомобиль из|первая реакция/i],['Финансы',/деньги|расчёт|платёж|взнос|бюджет/i],['Реплики',/^если |^что |возражен/i],['Цель',/когда |учебная цель/i],['QR',/на телефоне/i]]){
  const section=sections.find(s=>re.test(s.querySelector('h2,h3')?.textContent||''));
  if(!section||targets.includes(section))continue;
  targets.push(section);
  const button=document.createElement('button');
  button.textContent=label;
  button.onclick=()=>section.scrollIntoView({block:'start'});
  nav.append(button);
 }
 if(!sections.length)return;
 const hero=document.createElement('div');
 hero.className='hero '+(customer?'buyer':'seller');
 while(article.firstElementChild!==sections[0]) hero.append(article.firstElementChild);
 article.prepend(hero,nav);
 const summary=document.createElement('div');
 summary.className='figures';
 if(!customer)for(const [title,...parts] of card.manager){
  if(!['Первоначальный взнос','Озвученный платёж'].includes(title))continue;
  const unit=document.createElement('div'),caption=document.createElement('small');
  caption.textContent=title;unit.append(caption,parts.join(' '));summary.append(unit);
 }
 if(summary.childElementCount)nav.after(summary);
}
