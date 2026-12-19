'use strict';
const D=window.ATLAS,$=id=>document.getElementById(id),M=Object.fromEntries(D.maps.map(m=>[m.id,m])),P=Object.fromEntries(D.points.map(p=>[p.id,p]));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const layers={quest:'任务道具',weapon:'武器',save:'存档点',memo:'备忘录',photo:'奇怪照片',glimpse:'旧日回想',enemy:'敌人',drink:'健康饮料',syringe:'注射器',handgun:'手枪弹药',shotgun:'霰弹弹药',rifle:'步枪弹药',passage:'门与通道',lock:'门锁',map:'区域地图',note:'其他字条'};
const choices={light:'简单',standard:'标准',hard:'困难'},defaults={difficulty:'standard',combat:'standard',ng:false,chapter:'01',leg:0,speed:1,labels:true,hints:false,style:'smooth',near:true,show:['save','quest','weapon','memo','photo','glimpse','enemy'],scope:'pair'};
let S={...defaults};try{Object.assign(S,JSON.parse(localStorage.getItem('sh2-tour-3')))}catch{}
const save=()=>{try{localStorage.setItem('sh2-tour-3',JSON.stringify(S))}catch{}};
const allowed=p=>p.difficulties.includes(S.difficulty)&&(!p.ngplus||S.ng)&&(!p.normalonly||!S.ng);
const tag=n=>String(n).padStart(2,'0'),distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const ns='http://www.w3.org/2000/svg';
function el(t,attrs,root){const e=document.createElementNS(ns,t);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);root.append(e);return e}
let pack,chapter,legs,leg,from,to,parts,mi,part=0,mid,zoom=1,center,scale=1,manual=false,tab='Route',playing=false,frame,epoch=0,progress=0,last=0,elapsed=0,delay=0,page,loading=0,tracks=[],walker,nearby=[],hand=false;
const view=()=>$('paper').getBoundingClientRect(),active=()=>parts[part],chInfo=()=>D.chapters.find(c=>c.id===S.chapter);
const mode=()=>S.difficulty+(S.ng?'_ngplus':'_normal');
function media(p){return p?.media||D.media[p?.item]||null}
function icon(p){return p?.category==='save'?D.markers.save:p?.category==='route'?D.markers.player:p?.category==='passage'?p.name.includes('梯')?D.markers.ladder:D.markers.door:p?.category==='lock'?D.markers.lock:media(p)?.image||p?.icon||D.categoryImages[p?.category]||D.markers.warning}
function thumb(p){return media(p)?.atlas?'<span class="thumb" style="background-image:url('+esc(icon(p))+')"></span>':'<img loading="lazy" src="'+esc(icon(p))+'" alt="">'}
const segDist=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));return distance(p,[a[0]+t*x,a[1]+t*y])};
function resetMap(id){
 mid=id;mi=M[mid];$('mapTitle').textContent=mi.title;$('clip').setAttribute('height',mi.height);$('paperArt').setAttribute('href',mi.image);$('paperArt').setAttribute('width',mi.width);$('paperArt').setAttribute('height',mi.sourceHeight||mi.height);$('card').hidden=true;drawLabels()
}
const measure=document.createElement('canvas').getContext('2d');
function drawLabels(){
 const g=$('labels');g.replaceChildren();if(!S.labels)return;
 for(const l of mi.labels){
  if(l.hand&&!S.hints)continue;
  const [x,y,w,h]=l.box,ff=l.hand?'Hand':'Printed',sz=l.size*l.factor*96/72;
  measure.font=sz+'px '+ff+',Body,sans-serif';
  const metrics=measure.measureText('田Ag'),asc=metrics.fontBoundingBoxAscent||sz*1.1,lh=asc+(metrics.fontBoundingBoxDescent||sz*.3);
  const max=l.wrap|| (l.auto?w:0);let lines=[];
  for(const row of l.text.split(/\r?\n/)){
   let str='';for(const c of row){if(max>0&&str&&measure.measureText(str+c).width>max+.25){lines.push(str);str=''}str+=c}lines.push(str)
  }
  let xx=x,yy=y,ww=w,hh=h;
  const width=Math.max(...lines.map(r=>measure.measureText(r).width)),height=lh*lines.length;
  if(l.autosize){ww=width;hh=height}for(const [ha,va] of l.slots){
   if(ha!=='Fill'){xx+=(ww-width)*(ha==='Right'?1:ha==='Center'?.5:0);ww=width}
   if(va!=='Fill'){yy+=(hh-height)*(va==='Bottom'?1:va==='Center'?.5:0);hh=height}
  }
  const a=l.align==='Center'?.5:l.align==='Right'?1:0;
  const t=el('text',{fill:l.color,opacity:l.opacity,transform:l.transform,'font-family':ff+', Body, sans-serif','font-size':sz,'text-anchor':a===1?'end':a?'middle':'start'},g);
  lines.forEach((row,i)=>el('tspan',{x:xx+ww*a,y:yy+asc+i*lh},t).textContent=row)
 }
}
function group(l){
 const r=[];for(const t of l.paths){
  if(!r.length||r.at(-1).map!==t.map)r.push({map:t.map,lines:[]});
  r.at(-1).lines.push(t)
 }
 if(!r.length)r.push({map:to.map,lines:[]});return r
}
function focus(full=false){
 if(!mi)return;
 const v=view(),fit=Math.max(mi.width/v.width,mi.height/v.height),xy=active().lines.flatMap(t=>t.points);
 if(from.map===mid&&part===0&&leg.status==='walk')xy.push(from.xy);
 if(to.map===mid&&part===parts.length-1)xy.push(to.xy);
 if(!xy.length||full||manual){center=[mi.width/2,mi.height/2];zoom=1}
 else{
  const xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),b=Math.max(...ys),t=Math.min(...ys);
  center=[(l+r)/2,(t+b)/2];
  const small=mid.startsWith('City')||mid==='RoadToCity'?240:415;
  zoom=Math.min(10,fit/Math.max((r-l)/(.76*v.width),(b-t)/(.72*v.height),small/Math.min(v.width,v.height)))
 }
 redraw()
}
function redraw(){
 if(!mi)return;
 const v=view();zoom=Math.max(1,Math.min(12,zoom));scale=Math.max(mi.width/v.width,mi.height/v.height)/zoom;
 const w=scale*v.width,h=scale*v.height;
 const clip=(x,w,m)=>w>=m?m/2:Math.max(w/2,Math.min(m-w/2,x));
 center=[clip(center[0],w,mi.width),clip(center[1],h,mi.height)];
 $('map').setAttribute('viewBox',[center[0]-w/2,center[1]-h/2,w,h].join(' '));
 $('minus').disabled=zoom<=1.00001;$('plus').disabled=zoom>=11.999;
 $('whole').classList.toggle('on',zoom<=1.00001);$('focus').classList.toggle('on',!manual&&zoom>1.00001);
 drawLines();drawIcons();position(progress);
}
function parallel(points,px){
 if(!px)return points;
 const norms=points.slice(1).map((b,i)=>{const a=points[i],l=distance(a,b)||1;return[(a[1]-b[1])/l,(b[0]-a[0])/l]});
 return points.map((p,i)=>{const a=norms[i-1]||norms[0],b=norms[i]||a,k=px*scale/Math.max(1,1+a[0]*b[0]+a[1]*b[1]);return [p[0]+k*(a[0]+b[0]),p[1]+k*(a[1]+b[1])]})
}
function drawLines(){
 const g=$('routes');g.replaceChildren();$('hero').replaceChildren();walker=null;tracks=[];
 const focusLines=manual?[]:active().lines,rows=[],history=[];
 for(const [i,l] of legs.entries())for(const t of l.paths){
  if(t.map!==mid||t.points.length<2)continue;
  const current=focusLines.includes(t);
  if(current||S.scope==='all'||manual)rows.push({t,current,i});
  if(i<S.leg)history.push(t)
 }
 // Only offset a return segment when its reverse is on the same map.
 for(const row of [...rows]){
  const t=row.t;if(!t.back||!row.current)continue;
  const peer=history.findLast(h=>!h.back&&distance(h.points[0],t.points.at(-1))<2&&distance(h.points.at(-1),t.points[0])<2);
  // A returning subpath may cover just the middle of a longer outward line.
  if(!peer&&S.scope!=='single'&&t.points.length>1&&history.some(h=>!h.back&&t.points.every(p=>h.points.slice(1).some((b,k)=>segDist(p,h.points[k],b)<1.2)))){
   row.paired=true;rows.push({t:{...t,points:t.points.slice().reverse(),back:false},paired:true,current:false})
  }
  if(peer&&S.scope!=='single'){
   row.paired=true;let old=rows.find(r=>r.t===peer);if(!old){old={t:peer,current:false};rows.push(old)}old.paired=true
  }
 }
 for(const r of rows.sort((a,b)=>Number(a.current)-Number(b.current))){
  const t=r.t,pts=parallel(t.points,r.paired?2.35:0),d=pts.map((p,k)=>(k?'L':'M')+p.join(' ')).join(' '),width=r.paired?2.15:r.current?3.5:1.9;
  const attrs={d,fill:'none','stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'};
  el('path',{...attrs,stroke:'#fff4da','stroke-width':width+2.5,opacity:r.current?.98:.6},g);
  const line=el('path',{...attrs,stroke:t.back?'#145577':'#830105','stroke-width':width,'stroke-dasharray':t.action?'4 4':'none',opacity:r.current?1:r.paired?.9:.5,'data-flow':t.back?'return':'out'},g);
  const len=line.getTotalLength(),screen=len/scale;
  if(r.current&&len>0)tracks.push({line,len,back:t.back,action:t.action});
  if(screen<16||(!r.current&&!r.paired))continue;
  const count=Math.min(9,Math.max(1,Math.round(screen/115)));
  for(let n=0;n<count;n++){
   const outer=el('g',{'aria-hidden':'true'},g);
   el('path',{transform:'scale('+(r.paired?.75:1)*scale+')',d:'M-5 -4 L4 0 L-5 4',stroke:t.back?'#145577':'#830105','stroke-width':2.5,fill:'none','stroke-linejoin':'round','stroke-linecap':'round',style:'filter:drop-shadow(0 0 1px #fff6de)'},outer)
   const dur=Math.max(1.5,screen/40);
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)el('animateMotion',{path:d,rotate:'auto',dur:dur+'s',begin:-dur*(n+.4)/count+'s',repeatCount:'indefinite'},outer);
   else orient(outer,line,len*(n+.5)/count,0)
  }
 }
 if(!manual&&tracks.length){
  walker=el('g',{id:'walker'},$('hero'));
  el('image',{href:D.markers.player,x:-16,y:-16,width:32,height:32,style:'filter:drop-shadow(0 1px 2px #171615) drop-shadow(0 0 1px #111)'},walker)
 }
}
function orient(obj,line,d,offset){
 const p=line.getPointAtLength(d),q=line.getPointAtLength(d+.3),a=line.getPointAtLength(Math.max(0,d-.3));
 obj.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+(Math.atan2(q.y-a.y,q.x-a.x)*180/Math.PI+offset)+') scale('+scale+')')
}
function position(f){
 $('handoff').style.setProperty('--played',f*100+'%');
 const cue=$('handoff').querySelector('.transferArrow');if(cue)cue.style.setProperty('--progress',Math.floor(f*100)+'%');
 if(!walker)return;
 let d=tracks.reduce((sum,t)=>sum+t.len,0)*f;
 for(const t of tracks){if(d<=t.len||t===tracks.at(-1)){orient(walker,t.line,Math.min(d,t.len),90);return}d-=t.len}
}
function closest(p){
 let d=Infinity;
 if(!manual)for(const t of active().lines)for(let k=1;k<t.points.length;k++)d=Math.min(d,segDist(p.xy,t.points[k-1],t.points[k]));
 if(to.map===mid)d=Math.min(d,distance(to.xy,p.xy));return d/Math.abs(mi.scale[0])
}
function drawIcons(){
 const g=$('markers');g.replaceChildren();const candidates=[],seen=new Set();
 nearby=[];
 for(const p of D.points){
  if(p.map!==mid||!allowed(p)||(p.category==='route'&&(manual||p.id!==to.point||leg.status==='walk'))||p.xy[0]<0||p.xy[1]<0||p.xy[0]>mi.width||p.xy[1]>mi.height)continue;
  const target=p.id===to.point&&!manual,d=closest(p),visible=d<=(p.category==='enemy'?({light:460,standard:620,hard:800}[S.combat]):360);
  if(visible&&!['passage','lock','map','note'].includes(p.category))nearby.push(p);
  if(!target&&(!S.show.includes(p.category)||S.near&&!manual&&!visible))continue;
  const id= [p.category,p.xy.map(Math.round).join(','),p.name].join('-');if(seen.has(id)&&!target)continue;
  seen.add(id);candidates.push({p,target,d})
 }
 const occupied=[];for(const {p,target} of candidates.sort((a,b)=>Number(b.target)-Number(a.target)||a.d-b.d)){
  const [x,y]=p.xy,s=p.category==='save'?20:target?36:26;
  const inWay=([a,b])=>p.category!=='save'&&!manual&&active().lines.some(t=>t.points.slice(1).some((r,i)=>segDist([x+a*scale,y+b*scale],t.points[i],r)<(s/2+5)*scale));
  const off=[[0,0],[0,-33],[33,0],[-33,0],[0,33],[33,-33],[-33,33],[33,33],[-33,-33]].find(([a,b])=>!inWay([a,b])&&occupied.every(([u,v,k])=>Math.abs(x/scale+a-u)>(s+k)/2+2||Math.abs(y/scale+b-v)>(s+k)/2+2));
  if(!off&&!target)continue;const [dx,dy]=off||[0,0];occupied.push([x/scale+dx,y/scale+dy,s]);
  if(dx||dy)el('line',{x1:x,y1:y,x2:x+dx*scale,y2:y+dy*scale,stroke:'#3a3029','stroke-width':scale},g);
  const node=el('g',{class:'icon',tabindex:0,role:'button','aria-label':p.name,transform:'translate('+(x+dx*scale)+' '+(y+dy*scale)+') scale('+scale+')'},g);
  el('title',{},node).textContent=p.name;
  if(!['save','passage','lock'].includes(p.category))el('rect',{x:-s/2-2,y:-s/2-2,width:s+4,height:s+4,rx:4,fill:'#212721',stroke:target?'#fff3ca':'#dbceba','stroke-width':target?2:1},node);
  const atlas=media(p)?.atlas;
  if(atlas){const sq=el('svg',{x:-s/2,y:-s/2,width:s,height:s,viewBox:'1 0 1 1',overflow:'hidden'},node);el('image',{width:2,height:1,href:icon(p)},sq)}
  else el('image',{x:-s/2,y:-s/2,width:s,height:s,href:icon(p)},node);
  node.onclick=e=>{e.stopPropagation();detail(p)};node.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')detail(p)}
 }
 if(tab==='Around')list()
}

function detail(p){
 pause();const el=$('card');el.hidden=false;el.innerHTML='<button aria-label="关闭">×</button><h3>'+esc(p.name)+'</h3><img src="'+esc(icon(p))+'" alt=""><p>'+esc(p.note||media(p)?.caption||layers[p.category])+'</p>';
 el.querySelector('button').onclick=()=>el.hidden=true;el.querySelector('img').onclick=()=>showPhoto(p)
}
function showPhoto(p){
 const m=media(p);$('viewer').innerHTML='<figure><img src="'+esc(icon(p))+'" alt="'+esc(p.name)+'"><figcaption>'+esc(p.name)+'　'+esc(M[p.map].title)+'<p class="note">'+esc(m?.caption||'')+(m?.source?'　<a target="_blank" rel="noopener" href="'+esc(m.source)+'">图片来源 ↗</a>':'')+'</p></figcaption></figure>';$('photo').showModal()
}
function list(){
 const root=$('list');root.replaceChildren();const h=chInfo();
 for(const t of ['Route','Around','Help'])$('tab'+t).classList.toggle('on',tab===t)
 if(tab==='Help'){
  root.innerHTML='<article><h3>沿途威胁</h3><p>'+esc(h.risk)+'</p></article>'+h.steps.map((s,i)=>'<article><h3>'+tag(i+1)+'</h3><p>'+esc(s)+'</p></article>').join('')+'<a href="'+esc(h.source)+'" rel="noopener" target="_blank">流程核对 ↗</a>';return
 }
 const around=tab==='Around';
 if(around&&!nearby.length)root.innerHTML='<article>本段附近没有已定位的物资或敌人。切换地图或路段可查看其他地点。</article>';
 const rows=around?nearby:chapter.checkpoints;
 rows.forEach((q,i)=>{
  const p=around?q:P[q.point],row=document.createElement('button'),l=legs[i-1];
  row.className='row'+(!around&&i===S.leg+1?' active':'');
  const badge=!around&&l?.returnVisit?'<b class="tag">返</b>':'';
  const type=around?layers[p.category]:i===0?'出发':l.status==='guide'?'方位指引':l.status==='event'?'剧情 / 换区':l.status==='near'?'同处互动':'沿线前进';
  row.innerHTML='<span class="num">'+(around?tag(i+1):tag(i))+'</span>'+thumb(p)+'<span>'+badge+esc(around?p.name:q.title)+'<small>'+esc(type)+' · '+esc(M[q.map].title)+'</small></span>';
  row.onclick=()=>{if(around){detail(p);return}pause();go(S.chapter,Math.max(0,i-1))};root.append(row)
 });
 const activeRow=root.querySelector('.active');if(activeRow)root.scrollTop=activeRow.offsetTop-root.firstElementChild.offsetTop-root.clientHeight*.29
}
function setControls(){
 document.body.classList.toggle('running',playing);$('play').textContent=playing?'Ⅱ　暂停':progress>0&&progress<1?'▶　继续':'▶　播放';
 $('play').setAttribute('aria-pressed',String(playing));$('prev').disabled=S.chapter==='01'&&!S.leg&&!part;
 $('next').disabled=S.chapter==='12'&&S.leg===legs.length-1&&part===parts.length-1;
 $('counter').textContent=tag(S.leg+1)+' / '+tag(legs.length);
 $('scrub').max=legs.length-1;$('scrub').value=S.leg;
 $('part').textContent=parts.length>1?'分图 '+(part+1)+' / '+parts.length:'';
 const actions=active().lines.map(t=>t.action).filter(Boolean);
 const type={walk:leg.returnVisit?'回程与折返':'沿线前进',near:'同处互动',guide:leg.returnVisit?'回程方位 · 无连续步行线':'方位指引 · 无连续步行线',event:'剧情与换区'}[leg.status];
 $('verb').textContent=type+'　／　'+from.title;
 $('to').textContent=to.title;
 const note=to.instruction||leg.action||P[to.point].note||'';
 const detail=leg.source==='paper'||mid==='RoadToCity'?'纸图走线':leg.status==='walk'?'场景走线':'';
 $('paper').dataset.kind=detail;
 const prompts=[...new Set(actions.filter(a=>!note.includes(a)))];
 $('instruction').textContent=[...prompts,note].filter(Boolean).join('　·　')||'跟随箭头抵达目标。';
 const handoff=$('handoff');handoff.hidden=manual||leg.status==='walk';
 if(!handoff.hidden){
  handoff.className=leg.returnVisit?'back':'';
  const arrow='<span class="transferArrow" aria-hidden="true"><i>➤</i></span>';
  handoff.innerHTML='<b>'+esc(leg.action||type)+'</b><div class="transfer"><span>'+esc(from.title)+'</span>'+arrow+'<span>'+esc(to.title)+'</span></div><div class="elapsed"></div>'
 }
 $('mode').textContent=choices[S.difficulty]+' · '+(S.ng?'新游戏＋':'首轮');
 $('filterCount').textContent=S.show.length
}
function showPart(){
 manual=false;resetMap(active().map);focus();setControls();list();save()
}
function go(id,i,n=0){
 if(!pack)return;
 S.chapter=id;chapter=pack[id];legs=chapter.legs;S.leg=Math.min(Math.max(i,0),legs.length-1);leg=legs[S.leg];from=chapter.checkpoints[S.leg];to=chapter.checkpoints[S.leg+1];parts=group(leg);part=n===-1?parts.length-1:Math.min(n,parts.length-1);
 progress=0;delay=0;last=0;
 const h=chInfo();$('chapterIndex').textContent='CHAPTER　'+id+'　/　12';$('chapterName').textContent=h.name;$('chapterNote').textContent=h.subtitle;
 showPart()
}
function advance(dx){
 if(part+dx>=0&&part+dx<parts.length){part+=dx;progress=delay=last=0;showPart();return true}
 if(S.leg+dx>=0&&S.leg+dx<legs.length){go(S.chapter,S.leg+dx,dx<0?-1:0);return true}
 const next=tag(Number(S.chapter)+dx);if(pack[next]){go(next,dx>0?0:pack[next].legs.length-1,dx<0?-1:0);return true}
 return false
}
function pause(){playing=false;cancelAnimationFrame(frame);last=0;if(leg)setControls()}
function play(){
 if(playing){pause();return}
 if(!pack)return;
 if(manual)showPart();
 if(progress===1&&$('next').disabled)go('01',0);
 playing=true;last=0;setControls();frame=requestAnimationFrame(tick)
}
function tick(now){
 if(!playing)return;
 const dt=last?Math.min(100,now-last)*S.speed:0;last=now;
 const length=tracks.reduce((s,t)=>s+t.len,0)/scale;
 const duration=tracks.length?Math.max(1800,Math.min(18000,length*15)):leg.status==='near'?1800:Math.max(3800,to.instruction.length*138);
 if(progress<1){progress=Math.min(1,progress+dt/duration);position(progress)}
 else if((delay+=dt)>900){if(!advance(1)){pause();$('play').textContent='从头播放';$('instruction').textContent='已走到结局。打开「结局」查看分支条件。';return}}
 frame=requestAnimationFrame(tick)
}
async function load(){
 const id=++loading,key=mode();pause();
 if(!window.TOURS?.[key])await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='data/routes-'+key+'.js?v=3';script.onload=resolve;script.onerror=reject;document.head.append(script)});
 if(id!==loading)return;
 pack=window.TOURS[key];go(S.chapter,S.leg)
}
function openPanel(k){
 pause();page=k;const d=$('dialog'),c=$('content');d.className=k;$('heading').textContent=({gallery:'收藏图鉴',maps:'区域地图',settings:'旅程设置',chapters:'章节导航',layers:'地图图层',puzzles:'解谜手册',endings:'八种结局'})[k];
 const grid=html=>'<div class="grid">'+html+'</div>';
 if(k==='chapters'){
  c.innerHTML=grid(D.chapters.map(h=>'<button class="tile '+(h.id===S.chapter?'on':'')+'" data-c="'+h.id+'"><strong>'+h.id+'　'+esc(h.name)+'</strong><small>'+esc(h.subtitle)+'</small></button>').join(''));
  c.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{d.close();tab='Route';go(b.dataset.c,0)})
 }
 if(k==='maps'){
  c.innerHTML=grid(D.maps.filter(m=>m.chapters.includes(S.chapter)&&(!m.id.endsWith('_Transit')||chapter.checkpoints.some(q=>q.map===m.id))).map(m=>'<button class="tile '+(mid===m.id?'on':'')+'" data-map="'+m.id+'">'+esc(m.title)+'</button>').join(''))+'<p class="note">自由查看地图时保留固定行程，点「当前路段」回到播放位置。</p>';
  c.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>{d.close();manual=true;resetMap(b.dataset.map);focus(true);setControls()})
 }
 if(k==='gallery'){
  c.innerHTML='<div class="filters">'+['memo','photo','glimpse'].map(cat=>'<button data-type="'+cat+'">'+layers[cat]+'　'+D.meta.collectibles[cat]+'</button>').join('')+'</div><div class="photos"></div>';
  const fill=cat=>{c.querySelectorAll('[data-type]').forEach(b=>b.classList.toggle('on',b.dataset.type===cat));const box=c.querySelector('.photos');box.replaceChildren();
   const ps=Object.values(pack).flatMap(ch=>ch.checkpoints).map(q=>P[q.point]).filter(p=>p.category===cat).sort((a,b)=>a.number-b.number);
   for(const p of ps){const b=document.createElement('button');b.innerHTML=thumb(p)+tag(p.number)+' · '+esc(p.name)+'<small>'+esc(M[p.map].title)+'</small>';b.onclick=()=>showPhoto(p);box.append(b)}
  };c.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>fill(b.dataset.type));fill('memo')
 }
 if(k==='puzzles'||k==='endings'){
  const puzzles=k==='puzzles';c.innerHTML=puzzles?'<div class="filters"><select id="puzzleChapter" aria-label="章节">'+D.chapters.map(ch=>'<option value="'+ch.id+'">'+ch.id+' '+esc(ch.name)+'</option>').join('')+'</select><button id="difficulty">'+choices[S.difficulty]+'难度</button></div><div id="solutions"></div>':'<p class="note">路线默认走到最终战。新游戏＋的特殊结局需提前满足条件。</p>'+D.endings.map(a=>'<article><h3>'+esc(a.name)+(a.ng?'　· 新游戏＋':'')+'</h3><p>'+esc(a.notes)+'</p></article>').join('');
  if(puzzles){const select=$('puzzleChapter');select.value=S.chapter;select.onchange=()=>{$('solutions').innerHTML=D.puzzles.filter(p=>p.chapter===select.value).map(p=>'<article><h3>'+esc(p.name)+'</h3><p>'+esc(p.answers[S.difficulty])+'</p><p class="note">'+esc(p.note)+'</p></article>').join('')||'本章没有单独的密码条目，可查看章节提示。'};select.onchange();$('difficulty').onclick=()=>openPanel('settings')}
 }
 if(k==='settings'){
  const setting=(id,label,obj)=>'<label class="setting">'+label+'<select id="'+id+'">'+Object.entries(obj).map(([v,l])=>'<option value="'+v+'" '+(String(S[id])===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>';
  c.innerHTML=setting('difficulty','谜题难度',choices)+setting('combat','战斗难度',choices)+setting('ng','周目',{false:'普通首轮',true:'新游戏＋'})+setting('style','界面字体',{smooth:'清晰黑体',game:'游戏宋体'})+'<p class="note">谜题难度决定密码与道具变体。战斗难度只调整沿途风险提示距离。敌人图标表示刷出位置，实际出现和移动取决于本局状态。</p><p class="note">按固定顺序播放。缺少可靠通路时显示目标方位，剧情和换区另有提示。地图文字按游戏布局重绘，浏览器的字体度量可能存在细微差别。</p><a href="REPORT.md" target="_blank">核对记录 ↗</a>';
  c.querySelectorAll('select').forEach(b=>b.onchange=async()=>{const token=to.token,visit=chapter.checkpoints.slice(0,S.leg+2).filter(p=>p.token===token).length;S[b.id]=b.id==='ng'?b.value==='true':b.value;document.body.classList.toggle('serif',S.style==='game');save();if(['ng','difficulty'].includes(b.id)){await load();const found=chapter.checkpoints.map((p,i)=>p.token===token?i:-1).filter(i=>i>=0)[visit-1];if(found>0)go(S.chapter,found-1)}else redraw()})
 }
 if(k==='layers'){
  const option=(id,title,on)=>'<button data-opt="'+id+'" aria-pressed="'+on+'" class="'+(on?'on':'')+'">'+title+'</button>';
  c.innerHTML='<div class="filters">'+option('labels','区域名',S.labels)+option('hints','手写提示',S.hints)+option('near','仅沿途',S.near)+'</div><div class="filters">'+Object.entries({single:'仅当前段',pair:'去回程对照',all:'整章走线'}).map(([key,name])=>option('scope-'+key,name,key===S.scope)).join('')+'</div><div class="filters">'+Object.entries(layers).map(([key,name])=>option(key,name,S.show.includes(key))).join('')+'</div><p class="note">物品图标按当前图层显示。当前目标始终可见，切换图层不会改变行程。</p>';
  c.querySelectorAll('[data-opt]').forEach(b=>b.onclick=()=>{const v=b.dataset.opt;if(v.startsWith('scope-'))S.scope=v.slice(6);else if(v in layers)S.show=S.show.includes(v)?S.show.filter(x=>x!==v):S.show.concat(v);else S[v]=!S[v];save();drawLabels();redraw();openPanel('layers')})
 }
 if(!d.open)d.showModal();d.scrollTop=0
}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>{if(pack)openPanel(b.dataset.page)};
$('close').onclick=()=>$('dialog').close();$('closePhoto').onclick=()=>$('photo').close();
for(const t of ['Route','Around','Help'])$('tab'+t).onclick=()=>{tab=t;list()};
$('prev').onclick=()=>{pause();advance(-1)};$('next').onclick=()=>{pause();advance(1)};$('play').onclick=play;
$('scrub').oninput=e=>{pause();go(S.chapter,+e.target.value)};$('speed').value=S.speed;$('speed').onchange=e=>{S.speed=+e.target.value;save()};
$('whole').onclick=()=>focus(true);$('focus').onclick=()=>{manual=false;showPart()};$('wide').onclick=()=>document.body.classList.toggle('wide');
$('plus').onclick=()=>{zoom*=1.3;redraw()};$('minus').onclick=()=>{zoom/=1.3;redraw()};
const stage=$('map');let drag;
stage.onpointerdown=e=>{if(e.target.closest('.icon'))return;$('card').hidden=true;drag=[e.clientX,e.clientY,...center];stage.setPointerCapture(e.pointerId)};
stage.onpointermove=e=>{if(!drag)return;center=[drag[2]-(e.clientX-drag[0])*scale,drag[3]-(e.clientY-drag[1])*scale];redraw()};
stage.onpointerup=stage.onpointercancel=()=>drag=null;
stage.addEventListener('wheel',e=>{e.preventDefault();const v=view(),w=Math.max(1,Math.min(12,zoom*(e.deltaY<0?1.18:1/1.18))),k=scale*(1-zoom/w);center[0]+=(e.clientX-v.x-v.width/2)*k;center[1]+=(e.clientY-v.y-v.height/2)*k;zoom=w;redraw()},{passive:false});
window.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.closest('input,select,button'))return;const button={ArrowRight:'next',ArrowLeft:'prev',' ':'play'}[e.key];if(button){e.preventDefault();$(button).click()}});
new ResizeObserver(()=>{if(pack)focus(manual)}).observe($('paper'));
document.body.classList.toggle('serif',S.style==='game');
Promise.all(['Printed','Hand','Body'].map(t=>document.fonts.load('20px '+t))).then(()=>{if(mi)drawLabels()}).catch(()=>{});
load().catch(e=>{$('instruction').textContent='无法打开路线文件，请刷新页面。';console.error(e)});
