function createArena(c,audioControl){
const im=new Image(),g=c.getContext("2d"),red="#e41109",ink="#111110",paper="#fff9ec";
im.src="diagonal/duel.webp";
const loaded=Promise.all([im.decode(),document.fonts.load("700 32px Oswald").catch(()=>{}),document.fonts.load("700 32px Inter").catch(()=>{})]);
const track=new Audio("diagonal/show.mp3");
let pair,lists;
function set(chosen,roster,policy){
 pair=chosen;
 lists=["client","seller"].map(role=>[pair[role],...roster.filter(n=>n!==pair[role]&&(role!=="seller"||n!==pair.client)&&(!SchoolDraw.controlled(n)||policy?.[role]))]);
}
function stop(){track.pause();track.currentTime=0}
function sound(){if(audioControl.checked)track.play().catch(()=>{})}
const box=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)}
function txt(s,x,y,z,f=ink,font='Oswald',a='center',max=1400){g.fillStyle=f;g.font='700 '+z+'px '+font;g.textAlign=a;g.textBaseline='middle';g.fillText(s,x,y,max)}
function poly(p,f){g.beginPath();p.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fillStyle=f;g.fill()}
function clip(x,y,w,h){g.save();g.beginPath();g.rect(x,y,w,h);g.clip()}
let clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3,smooth=x=>clamp(x)**2*(3-2*clamp(x))
function slash(x,w,col){poly([[x+150,0],[x+150+w,0],[x-150+w,810],[x-150,810]],col)}
function strips(x,n,col){for(let i=0;i<n;i++)slash(x+24*i,12,col)}
function mark(x,y){box(x-13,y,27,2,paper);box(x,y-13,2,27,paper)}
function label(t){
box(0,0,1440,64,paper);for(let i=0;i<3;i++)poly([[39+i*15,46],[49+i*15,46],[62+i*15,17],[52+i*15,17]],ink)
txt('УТРЕННЯЯ ШКОЛА',112,30,29,ink,'Oswald','left')
txt(t<4?'01    /    КЛИЕНТ':t<7?'02    /    ПРОДАВЕЦ':'РОЛИ ОПРЕДЕЛЕНЫ',1396,33,23,ink,'Inter','right')
}
function sweep(t){
if(t<0||t>0.7)return
let x=-420+2400*t/.7
g.save();g.globalCompositeOperation='screen';let l=g.createLinearGradient(x-100,0,x+160,110);l.addColorStop(0,'#fff0');l.addColorStop(.55,'#ffeed654');l.addColorStop(1,'#fff0');box(0,64,1440,746,l);g.restore()
}
function stage(t,i){
let a=t-(i?4:1),s=i?-1:1,base=i?365:1075,stop=a>=2,bg=stop?paper:ink,fg=stop?ink:paper
box(0,0,1440,810,bg)
let z=1+.095*smooth(a/2)-.095*ease((a-2)/.55)
let cx=i?1080:360
g.save();g.beginPath();g.moveTo(870,0);g.lineTo(570,810);g.lineTo(i?1440:0,810);g.lineTo(i?1440:0,0);g.closePath();g.clip()
g.translate(cx,425);g.scale(z,z);g.translate(-cx,-425);g.drawImage(im,0,0,1440,810);g.restore()
slash(714,12,paper)
let space=base+s*380*(1-ease(a/.38)),role=i?'ПРОДАВЕЦ':'КЛИЕНТ'
txt(role,space,240,85,fg,'Oswald','center',500)
box(base-243,316,486,3,fg);box(base-243,316,486*clamp(a/2),4,red)
let names=lists[i]
let v=12*Math.pow(1-clamp(a/2),1.58)
clip(base-323,347,646,206)
for(let j=Math.floor(v)-1;j<=Math.ceil(v)+1;j++){
let off=j-v
g.save();g.globalAlpha=1-.8*clamp(Math.abs(off))
txt(names[(names.length+j)%names.length],base,440+off*219,155+12*Math.sin(clamp((a-2)/.27)*Math.PI),stop?red:fg,'Oswald','center',586);g.restore()}
g.restore()
if(stop){let h=ease((a-2)/.25);box(base-150,597,300*h,56,ink);if(h>.85)txt('РОЛЬ ВЫБРАНА',base,626,23,paper,'Inter')}
else{for(let j=0;j<12;j++)box(base-157+j*27,610,20,9,j<12-v?red:'#555450')}
if(i){box(0,735,510,75,red);txt('КЛИЕНТ    /    '+pair.client,46,771,32,paper,'Inter','left',433)}
sweep(a-1.88);label(t)
}
function draw(t){
if(t<1){box(0,0,1440,810,red);strips(-20,9,ink);strips(1250,9,ink)
g.save();g.translate(720+900*(1-ease(t/.33)),388);g.transform(1,0,-.10,1,0,0);txt('ЖЕРЕБЬЁВКА',0,0,185,paper,'Oswald','center',1070);g.restore();box(471,537,498,54,ink);txt('УТРЕННЯЯ ШКОЛА',720,565,27,paper,'Inter')}
else if(t<7)stage(t,t>=4?1:0)
else{
let a=t-7,z=1+.12*(1-ease(a/.55))
g.save();g.translate(720,405);g.scale(z,z);g.drawImage(im,-720,-405,1440,810);g.restore()
let q=g.createLinearGradient(0,477,0,810);q.addColorStop(0,'#0000');q.addColorStop(1,'#000d');box(0,477,1440,333,q)
slash(716,8,paper);label(t)
for(let i=0;i<2;i++){
let x=i?815:62,y=546+260*(1-ease((a-i*.075)/.33))
box(x,y,220,52,ink);txt(i?'ПРОДАВЕЦ':'КЛИЕНТ',x+110,y+27,30,paper,'Inter')
txt(i?pair.seller:pair.client,x-4,y+130,154,paper,'Oswald','left',566)}
mark(39,103);mark(1401,103);sweep(a-.17)
}
for(let cut of [1,4,7]){let d=t-cut;if(Math.abs(d)<.3){let x=720+d*6400;slash(x-940,1880,red);strips(x-931,5,ink);slash(x+890,21,paper);slash(x+842,14,paper)}}
}

function paint(fin,t,portrait,phase){
 const mobile=portrait&&phase==='drawing'&&t<7;
 if(c.height!==(mobile?1440:810)){c.width=1440;c.height=mobile?1440:810}
 if(fin){
  box(0,0,1440,810,ink);strips(55,8,red);strips(1220,8,red);
  txt('РАУНД',720,288,144,paper);txt('ЗАВЕРШЁН',720,500,185,red,'Oswald','center',920);return
 }
 if(!mobile){draw(t);return}
 if(t<1){box(0,0,1440,1440,red);g.save();g.translate(0,315);draw(t);g.restore();return}
 const i=t>=4?1:0, a=t-(i?4:1),locked=a>=2,v=12*Math.pow(1-clamp(a/2),1.58);
 box(0,0,1440,1440,locked?paper:ink);
 const w=810-58*smooth(a/2);
 g.drawImage(im,i?im.width-w:0,0,w,im.height*.61,0,0,1440,986);
 txt(i?'ПРОДАВЕЦ':'КЛИЕНТ',720,1092,75,locked?ink:paper);
 txt(lists[i][Math.round(v)%lists[i].length],720,1280,200,locked?red:paper,'Oswald','center',1290);
 if(i){box(0,0,1440,112,ink);txt('КЛИЕНТ   /   '+pair.client,720,53,60,paper,'Inter','center',1340)}
}
return {loaded,set,paint,stop,sound}
}
