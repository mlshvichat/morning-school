'use strict';
const listing = (() => {
  const get = id => document.getElementById(id);
  const photos = [];
  const dialog = get('viewer');
  const dimensions = new Map();
  let active = 0;
  let customName = '';
  const labels = ['Год выпуска','Пробег','Поколение','Комплектация','Тип кузова','Тип двигателя','Объём двигателя','Объем двигателя','Мощность','Коробка передач','Привод','Цвет','Руль','Состояние','Владельцев по ПТС','ПТС'];
  function displayText(text) {
    const specs = new Map(), rest = [];
    const key = new RegExp('(?:^|\\s)('+labels.join('|')+')\\s*[:：]\\s*','giu');
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (!line || /^(Характеристики|Описание)[:\s]*$/iu.test(line)) continue;
      const matches = [...line.matchAll(key)];
      if (!matches.length) {rest.push(line);continue;}
      const prefix=line.slice(0,matches[0].index).trim();
      if(prefix)rest.push(prefix);
      matches.forEach((match,i)=>{
        const value=line.slice(match.index+match[0].length,matches[i+1]?.index ?? line.length).trim();
        if (value) specs.set(match[1][0].toUpperCase()+match[1].slice(1).toLowerCase(),value);
      });
    }
    get('spec-list').replaceChildren();
    for(const [name,value] of specs) {
      const pair=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=name;dd.textContent=value;pair.append(dt,dd);get('spec-list').append(pair);
    }
    get('spec-panel').hidden=!specs.size;
    get('story').textContent=rest.join('\n');get('story-panel').hidden=!rest.length;
    const model=text.match(/(?:^|\n)\s*(?:Марка и модель|Название модели|Модель)\s*:\s*([^\n]{2,100})/iu);
    const headline = rest.find(line => /^[A-Za-zА-ЯЁ][\wА-Яа-яЁё -]{2,44}\s[（(]?(?:19|20)\d{2}(?:\s*г\.?)?[)）]?(?:[,.;]|$)/u.test(line));
    get('car-title').textContent=customName || model?.[1] || headline?.split(/[,;]/)[0] || 'Автомобиль';
  }
  function cover() {
    get('media').hidden=!photos.length;
    if(photos.length)get('lead').src=photos[0];else get('lead').removeAttribute('src');
    get('badge').textContent=photos.length+' фото · Открыть';
  }
  function unzoom() {
    get('viewport').classList.remove('zoomed');get('zoom').textContent='Размер 1:1';get('full').style.width='';
    get('viewport').scrollTo(0,0);
  }
  function show(index) {
    if(!photos.length)return;
    active=(index+photos.length)%photos.length;unzoom();
    get('full').src=photos[active];get('full').alt='Фото автомобиля '+(active+1);
    const size=dimensions.get(photos[active]);
    get('position').textContent=(active+1)+' / '+photos.length+(size?' · '+size.width+' × '+size.height+' пикс.':'');
    get('prev').disabled=get('next').disabled=photos.length===1;
    get('feature').disabled=active===0;
    if(!dialog.open)dialog.showModal();
  }
  function thumb(src) {
    const btn=document.createElement('button'),img=new Image();
    img.src=src;img.alt='Открыть фотографию автомобиля';img.loading='lazy';
    btn.append(img);btn.onclick=()=>show(photos.indexOf(src));return btn;
  }
  get('cover').onclick=()=>show(0);
  get('prev').onclick=()=>show(active-1);get('next').onclick=()=>show(active+1);
  get('dismiss').onclick=()=>dialog.close();
  dialog.onclose=()=>{get('full').removeAttribute('src');unzoom();};
  dialog.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(active+(e.key==='ArrowRight'?1:-1));}
  };
  get('zoom').onclick=()=>{const enlarged=get('viewport').classList.toggle('zoomed');const width=dimensions.get(photos[active])?.width || get('full').naturalWidth;
    get('full').style.width=enlarged && width ? width/(window.devicePixelRatio || 1)+'px' : '';
    get('zoom').textContent=enlarged?'Уместить':'Размер 1:1';};
  get('full').onclick=get('zoom').onclick;
  get('feature').onclick=()=>{
    photos.unshift(photos.splice(active,1)[0]);get('photos').prepend(get('photos').children[active]);cover();show(0);
  };
  get('discard').onclick=()=>{
    dimensions.delete(photos[active]);photos.splice(active,1);get('photos').children[active].remove();cover();
    if(photos.length)show(Math.min(active,photos.length-1));else dialog.close();
  };
  get('edit').onclick=()=>{
    get('editor').hidden=false;get('name').value=customName || (get('car-title').textContent==='Автомобиль'?'':get('car-title').textContent);
    get('name').focus();
  };
  get('apply').onclick=()=>{
    customName=get('name').value.trim();get('copy').value=cleanLines(get('copy').value).join('\n');
    displayText(get('copy').value);get('editor').hidden=true;
  };
  return {
    add(src,width,height){if(width && height)dimensions.set(src,{width,height});photos.push(src);get('photos').append(thumb(src));cover();},
    setText(text){get('copy').value=text;displayText(text);},
    reset(){if(dialog.open)dialog.close();photos.length=0;dimensions.clear();customName='';get('photos').replaceChildren();cover();get('name').value='';get('editor').hidden=true;this.setText('');}
  };
})();
