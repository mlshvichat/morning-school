'use strict';
const el = id => document.getElementById(id);
const video = el('preview');
const ocrUrl = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let stream, timer, service, scriptPromise, generation = 0;
let phase, anchor, region, armed, previous, stableSince;
let frames = [], fingerprints = [];
const clock = () => performance.now();
function status(value) { el('status').textContent = value; }
function stopSharing() {
  clearInterval(timer);
  if (stream) for (const track of stream.getTracks()) track.stop();
  stream = null;
  video.srcObject = null;
  el('capture').hidden = true;
}
function reset() {
  generation++;
  stopSharing();
  if (service) service.terminate().catch(() => {});
  service = null;
  frames = []; fingerprints = [];
  el('photos').replaceChildren(); el('copy').value = '';
  for (const id of ['clear','result','label','copy']) el(id).hidden = true;
  el('start').disabled = false;
  status('');
}
function changePhase(next) {
  phase = next;
  armed = false; region = null; anchor = null; previous = null;
  el('outline').hidden = true; el('keep').disabled = true;
  el('redraw').hidden = true; el('keep').hidden = false;
  el('textMode').hidden = phase === 'text';
  el('heading').textContent = phase === 'photo' ? 'Фотографии' : 'Характеристики и описание';
  el('guide').textContent = phase === 'photo'
    ? 'Открой крупное фото. Здесь выдели мышью сам снимок без цены и нажми «Сохранить первый кадр». Затем листай фото в объявлении, задерживаясь на каждом на две секунды.'
    : 'В объявлении разверни описание. Здесь выдели область текста без боковой колонки и нажми «Сохранить первый кадр». Прокручивай характеристики и описание с паузой в две секунды.';
}
function point(e) {
  const box = video.getBoundingClientRect();
  const clamp = n => Math.min(1, Math.max(0, n));
  return [clamp((e.clientX-box.left)/box.width),clamp((e.clientY-box.top)/box.height)];
}
video.onpointerdown = e => {
  if (armed || !video.videoWidth) return;
  anchor = point(e); region = null; el('keep').disabled = true; el('outline').hidden = true;
  video.setPointerCapture(e.pointerId);
};
video.onpointermove = e => {
  if (!anchor) return;
  const [x,y] = point(e), [a,b] = anchor;
  region = {x:Math.min(x,a),y:Math.min(y,b),w:Math.abs(x-a),h:Math.abs(y-b)};
  const box = el('outline');
  Object.assign(box.style,{left:region.x*100+'%',top:region.y*100+'%',width:region.w*100+'%',height:region.h*100+'%'});
  box.hidden = false;
};
video.onpointerup = e => {
  if (!anchor) return;
  video.onpointermove(e); anchor = null;
  el('keep').disabled = !region || region.w*video.videoWidth<60 || region.h*video.videoHeight<25;
};
video.onpointercancel = () => { anchor=null; };
el('keep').onclick = () => {
  armed=true; previous=null; el('keep').hidden=true; el('redraw').hidden=false;
  tick(true);
};
el('redraw').onclick = () => changePhase(phase);
function sample(width,height) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  canvas.getContext('2d').drawImage(video,region.x*video.videoWidth,region.y*video.videoHeight,
    region.w*video.videoWidth,region.h*video.videoHeight,0,0,width,height);
  return canvas;
}
function difference(a,b) {
  let total=0;
  for(let i=0;i<a.length;i+=4) total+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
  return total/(a.length*.75);
}
function tick(immediate = false) {
  if(!armed || !video.videoWidth || video.readyState<2) return;
  const photo=phase==='photo', count=photo?el('photos').childElementCount:frames.length;
  if(count >= (photo?4:12)) return;
  const grid=sample(96,64).getContext('2d').getImageData(0,0,96,64).data;
  if(!immediate && (!previous || difference(previous,grid)>(photo?4:1.4))) {previous=grid;stableSince=clock();return;}
  if((!immediate && clock()-stableSince<850) || fingerprints.some(f=>difference(f,grid)<(photo?7:1.8))) return;
  fingerprints.push(grid);
  const w=Math.min(1800,Math.round(video.videoWidth*region.w));
  const canvas=sample(w,Math.max(1,Math.round(w*region.h*video.videoHeight/(region.w*video.videoWidth))));
  if(photo) {
    const img=new Image(); img.alt='Снимок автомобиля '+(count+1); img.src=canvas.toDataURL('image/jpeg',.9);
    el('photos').append(img); el('result').hidden=false; status('Снимков: '+(count+1)+' из 4.');
  } else {frames.push(canvas);status('Сохранено текстовых кадров: '+frames.length+' из 12.');}
}
function loadOCR() {
  if(!scriptPromise) scriptPromise=new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.src=ocrUrl;s.onload=resolve;
    s.onerror=()=>{scriptPromise=null;s.remove();reject(Error('OCR'));};document.head.append(s);
  });
  return scriptPromise;
}
function cleanLines(text) {
  return text.split(/\r?\n/).map(s=>s.trim()).filter(s=>s && !/₽|рубл|\d\s*руб|цен[ауы]|стоимость|\d\s*(тыс\.|млн)|[$€]/iu.test(s));
}
async function finish(sharingEnded = false) {
  if(!stream) return;
  const hasPhotos = el('photos').childElementCount > 0;
  if (!hasPhotos && !frames.length) {
    if (sharingEnded) {
      reset();
      status('Показ вкладки остановлен до первого кадра. Нажми «Захватить объявление» и выбери вкладку с машиной.');
    } else {
      status('Пока нет кадров. Выдели мышью область на предпросмотре и нажми «Сохранить первый кадр».');
    }
    return;
  }
  if (!sharingEnded && phase === 'text' && !frames.length) {
    status('Сначала выдели текст на предпросмотре и нажми «Сохранить первый кадр».');
    return;
  }
  const token=generation;stopSharing();el('result').hidden=false;
  if(!frames.length){status('Захват завершён. Текстовых кадров нет.');return;}
  status('Загрузка русского распознавания…');
  let worker;
  try {
    await loadOCR();if(token!==generation)return;
    worker=await Tesseract.createWorker('rus+eng');if(token!==generation)return;service=worker;
    const lines=new Set();
    for(let i=0;i<frames.length;i++){
      status('Распознавание кадра '+(i+1)+' из '+frames.length+'…');
      const result=await worker.recognize(frames[i]);
      if(token!==generation)return;
      cleanLines(result.data.text).forEach(s=>lines.add(s));
    }
    el('copy').value=[...lines].join('\n');el('label').hidden=el('copy').hidden=false;
    status(lines.size?'Готово. Проверь цифры, текст и отсутствие цены.':'Текст не распознан.');
  } catch {if(token===generation)status('Распознавание недоступно. Проверь интернет для загрузки языкового модуля.');}
  finally {if(worker && (service===worker || !service))await worker.terminate().catch(()=>{});if(token===generation){frames=[];service=null;}}
}
el('start').onclick=async()=>{
  reset();const token=generation;el('start').disabled=true;
  try {
    if(!navigator.mediaDevices?.getDisplayMedia)throw Error('unsupported');
    const chosen=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:false,selfBrowserSurface:'exclude'});
    if(token!==generation){chosen.getTracks().forEach(t=>t.stop());return;}
    stream=chosen;const track=stream.getVideoTracks()[0];
    if(track.getSettings().displaySurface && track.getSettings().displaySurface!=='browser')throw Error('tab');
    el('clear').hidden=false;el('capture').hidden=false;video.srcObject=stream;
    track.onended=()=>finish(true);await video.play();if(token!==generation || !stream)return;
    changePhase('photo');timer=setInterval(tick,250);status('Выдели область на предпросмотре.');
  } catch(error){if(token!==generation)return;reset();status(error.message==='unsupported'?'Открой страницу в настольном Chrome с поддержкой захвата вкладки.':error.message==='tab'?'Выбери именно вкладку браузера.':'Захват не начался. Проверь разрешение на показ вкладки.');}
};
el('textMode').onclick=()=>{fingerprints=[];changePhase('text');status('Выдели область характеристик или описания.');};
el('finish').onclick=()=>finish();el('clear').onclick=reset;
window.addEventListener('pagehide',reset);
