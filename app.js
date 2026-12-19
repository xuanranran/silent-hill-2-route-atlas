'use strict';
const D=window.BOOK,plates=window.PLATES,$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const M=Object.fromEntries(D.maps.map(m=>[m.id,m])),chapters=Object.fromEntries(D.chapters.map(c=>[c.id,c]));
const modes={route:'主线走线',memo:'备忘录',photo:'奇怪照片',glimpse:'旧日回想',supply:'沿途物资'};
const extras={quest:'任务道具',weapon:'武器',drink:'健康饮料',syringe:'注射器',handgun:'手枪弹药',shotgun:'霰弹枪弹药',rifle:'步枪弹药',save:'存档点',enemy:'敌人位置'};
const diffs={light:'简单',standard:'标准',hard:'困难'};
const state={i:0,mode:'route',difficulty:'standard',combat:'standard',ng:false,style:'smooth',hints:'on',speed:1,auto:true,extra:'drink',history:{},color:'mint'};
try{Object.assign(state,JSON.parse(localStorage.getItem('sh2-book-v4')))}catch{}
const persist=()=>{try{localStorage.setItem('sh2-book-v4',JSON.stringify(state))}catch{}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
function el(type,attrs,root){const node=document.createElementNS(NS,type);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);root.append(node);return node}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const allowed=p=>p.difficulties.includes(state.difficulty)&&(!p.ngplus||state.ng)&&(!p.normalonly||!state.ng);
const answer=k=>D.puzzles.find(p=>p.id===k)?.answers[state.difficulty]||'';
const short=m=>m.title.replace('布鲁克黑文','').replace('托卢卡监狱 · ','监狱 · ').replace('湖景酒店','酒店');
const isRoute=()=>state.mode==='route',sheet=()=>plates[state.i],kind=()=>state.mode==='supply'?state.extra:state.mode;
const icon=p=>p.category==='save'?D.markers.save:p.media?.image||p.icon||D.categoryImages[p.category]||D.markers.warning;
function thumb(p){return p.media?.atlas?'<span class="thumb" style="background-image:url('+esc(icon(p))+')"></span>':'<img loading="lazy" alt="" src="'+esc(icon(p))+'">'}
const measure=document.createElement('canvas').getContext('2d');
const units=2.56;
let mi,zoom=1,scale=1,center,original=false,selected,items=[],scope='all',running=false,fraction=0,previous=null,raf=0,waiting=0,
    segments=[],walker=null,labels=[],points=[],obstacles=[],extent=[],uiKey='',graphics=0;
const isPassage=q=>q.passage?.ch===sheet().ch&&(!q.passage.sheet||q.passage.sheet===sheet().name);
function drawBase(){
 const g=$('print'),ink=$('ink');g.replaceChildren();ink.replaceChildren();
 $('roads').hidden=!mi||!isRoute()||!mi.marks?.some(q=>q.roadIDs);
 if(!mi)return;
 const showInk=isRoute()&&(original||state.hints!=='off');
 // Draw only the original annotation layers, never their success strokes by default.
 if(showInk)for(const q of mi.marks||[]){
  if(['Hint','Other'].includes(q.group))continue;
  if(q.src.includes('ClosedPath')&&state.hints!=='full'&&!original)continue;
  if(q.roadIDs){
   // A scripted passage supersedes a blockade on that chapter's guided layer.
   if(!original&&isPassage(q))continue;
  }else if(q.group==='Blocked'&&state.hints!=='full'&&!original)continue;
  if(q.group==='Locked'&&state.hints!=='full'&&!original)continue;
  if(q.group==='Arrow'&&q.name==='Woodside_Path'&&state.hints!=='full'&&!original)continue;
  let [x,y,w,h]=q.box;if(w<=0||h<=0)continue;
  if(q.name==='RosewaterPark_Objective'&&h>5*w){x=182;y=98;w=206;h=138}
  const image=el('image',{x,y,width:w,height:h,href:q.src,opacity:q.opacity,transform:q.transform,preserveAspectRatio:'none','data-ink':q.group},ink);
  if(q.roadIDs){
   image.dataset.roadblock=q.name;
   el('title',{},image).textContent=isPassage(q)?q.passage.detail:'道路封闭，需绕行';
  }
 }
 for(const l of mi.labels){
  if(l.hand&&!showInk)continue;
  const [x,y,w,h]=l.box,ff=l.hand?'Hand':'Printed',sz=l.size*l.factor*96/72;
  measure.font=sz+'px '+ff+',Body,sans-serif';
  const mt=measure.measureText('田Ag'),asc=mt.fontBoundingBoxAscent||sz*1.1,lh=asc+(mt.fontBoundingBoxDescent||sz*.3);
  const max=l.wrap||(l.auto?w:0);const lines=[];
  for(const row of l.text.split(/\r?\n/)){
   let s='';for(const c of row){if(max>0&&s&&measure.measureText(s+c).width>max+.25){lines.push(s);s=''}s+=c}lines.push(s)
  }
  let xx=x,yy=y,ww=w,hh=h;
  const width=Math.max(...lines.map(r=>measure.measureText(r).width)),height=lh*lines.length;
  if(l.autosize){ww=width;hh=height}
  for(const [ha,va] of l.slots){
   if(ha!=='Fill'){xx+=(ww-width)*(ha==='Right'?1:ha==='Center'?.5:0);ww=width}
   if(va!=='Fill'){yy+=(hh-height)*(va==='Bottom'?1:va==='Center'?.5:0);hh=height}
  }
  const a=l.align==='Center'?.5:l.align==='Right'?1:0;
  const text=el('text',{fill:l.color,opacity:l.opacity,transform:l.transform,'font-family':ff+', Body, sans-serif','font-size':sz,'text-anchor':a===1?'end':a?'middle':'start','data-hand':+l.hand},l.hand?ink:g);
  lines.forEach((row,i)=>el('tspan',{x:xx+ww*a,y:yy+asc+i*lh},text).textContent=row)
 }
}
function setBase(){
 mi=M[isRoute()?sheet().mid:selected?.map]||null;
 $('portals').hidden=original||!isRoute()||!sheet().gates?.length;
 $('native').style.display=mi?'':'none';$('paper').classList.toggle('schema',!mi);
 const art=$('art');if(mi){$('clip').setAttribute('height',mi.height);art.setAttribute('height',mi.sourceHeight||mi.height);if(art.getAttribute('href')!==mi.image)art.setAttribute('href',mi.image)}
 $('original').hidden=!mi;$('original').textContent=original?'恢复标注':'看原图';$('original').setAttribute('aria-pressed',String(original));
 drawBase()
}
function dims(){return [$('paper').clientWidth,$('paper').clientHeight]}
function fit(full=false){
 const [w,h]=dims(),W=2048,H=mi?.height||1520;
 const base=Math.max(W/w,H/h);
 if(full){center=[W/2,H/2];zoom=1}
 else{
  const coords=isRoute()?sheet().path.map(([x,y])=>[x*units,y*units]):[selected.xy];
  if(isRoute()&&sheet().danger)coords.push(sheet().danger.slice(0,2).map(u=>u*units));
  const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  center=[(l+r)/2,(t+b)/2];
  const tile=mi?.id||'',width=tile.startsWith('City')||tile==='RoadToCity'?228:300;
  const want=Math.max((r-l)/(w*(w<550?.64:.69)),(b-t)/(h*.70),width/Math.min(w,h));
  zoom=Math.max(1,Math.min(10,base/want))
 }
 draw()
}
function screen([x,y]){return [(x-extent[0])/scale,(y-extent[1])/scale]}
function draw(){
 const [w,h]=dims(),W=2048,H=mi?.height||1520;
 if(!w||!h||!center)return;
 zoom=Math.min(13,Math.max(1,zoom));scale=Math.max(W/w,H/h)/zoom;
 const clamp=(x,s,l)=>s>=l?l/2:Math.min(l-s/2,Math.max(s/2,x));
 center=[clamp(center[0],w*scale,W),clamp(center[1],h*scale,H)];
 extent=[center[0]-w*scale/2,center[1]-h*scale/2,w*scale,h*scale];
 $('map').setAttribute('viewBox',extent.join(' '));$('out').disabled=zoom<1.001;$('in').disabled=zoom>12.99;
 $('fit').classList.toggle('active',zoom<1.001);$('locate').classList.toggle('active',zoom>=1.001);
 for(const k of ['route','symbols','leaders','pins','player']){
  $(k).replaceChildren();$(k).setAttribute('transform','translate('+extent[0]+' '+extent[1]+') scale('+scale+')')
 }
 dropFlow();
 if(original)return;
 const bounds=$('paper').getBoundingClientRect();
 obstacles=[...document.querySelectorAll('#print text,#ink text,#ink [data-roadblock]')].map(t=>{const b=t.getBoundingClientRect();return[b.x-bounds.x,b.y-bounds.y,b.width,b.height]}).filter(r=>r[0]+r[2]>0&&r[0]<w&&r[1]<h&&r[1]+r[3]>0);
 labels=[];points=[];
 if(isRoute())routeMap();else placeMap()
}
function lineDistance(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
 return dist(p,[a[0]+dx*t,a[1]+dy*t])
}
function overlap(a,b,p=0){return Math.max(0,Math.min(a[0]+a[2]+p,b[0]+b[2])-Math.max(a[0]-p,b[0]))*Math.max(0,Math.min(a[1]+a[3]+p,b[1]+b[3])-Math.max(a[1]-p,b[1]))}
function boxAt(pt,w,h){
 const [W,H]=dims(),[x,y]=pt;let best=Infinity,chosen;
 const placed=[...labels,[W-61,0,61,101],[W-103,H-57,103,57]];
 for(const rad of [23,45,78,119,178,248,345])for(const [u,v]of [[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){
  const left=Math.max(5,Math.min(W-w-5,x+u*rad+(u<0?-w:u===0?-w/2:0)));
  const top=Math.max(5,Math.min(H-h-5,y+v*rad+(v<0?-h:v===0?-h/2:0)));
  const r=[left,top,w,h];
  const connectors=[Math.max(left,Math.min(left+w,x)),Math.max(top,Math.min(top+h,y))];
  let cost=dist(pt,connectors)+rad*.1;
  for(const other of placed)cost+=overlap(r,other,5)*40;
  for(const [px,py] of points)if(dist(pt,[px,py])>14&&lineDistance([px,py],pt,connectors)<5)cost+=35;
  if(cost>=best)continue;
  for(const [a,b]of points)if(a>=left-7&&a<=left+w+7&&b>=top-7&&b<=top+h+7)cost+=200;
  for(const o of obstacles)cost+=overlap(r,o,2)*.19;
  if(cost<best){chosen=[r,connectors];best=cost}
 }
 labels.push(chosen[0]);return chosen
}
function callout(pt,title,i,tone='',handler=null){
 const [W,H]=dims();if(pt[0]<-2||pt[0]>W+2||pt[1]<-2||pt[1]>H+2)return;
 const size=W<500?11:W<820?13:15,height=size+14;
 measure.font='bold '+size+'px Body,sans-serif';const w=Math.ceil(measure.measureText(title).width)+height+14;
 const [[x,y],end]=boxAt(pt,w,height);
 const col=tone==='risk'?['#ffb6a7','#652a21']:tone==='back'?['#bcdcff','#142f48']:['#89ffda','#0d3730'];
 const d='M'+pt.join(' ')+' L'+end.join(' ');
 for(const [stroke,width] of [[col[1],3],[col[0],1.35]])el('path',{d,fill:'none',stroke,'stroke-width':width},$('leaders'));
 const g=el('g',{transform:'translate('+x+' '+y+')',class:'callout'+(handler?' click':''),'data-box':[x,y,w,height].join(',')},$('pins'));
 el('rect',{width:w,height,rx:5,fill:col[1],stroke:col[0],'stroke-width':1.5},g);
 el('rect',{x:4,y:4,width:height-8,height:height-8,rx:3,fill:col[0]},g);
 el('text',{x:height/2,y:height/2+1,fill:col[1],'font-size':size-1,'font-weight':700,'text-anchor':'middle','dominant-baseline':'middle'},g).textContent=i;
 el('text',{x:height+3,y:height/2+1,fill:col[0],'font-size':size,'font-weight':700,'dominant-baseline':'middle'},g).textContent=title;
 if(handler)clickable(g,title,handler)
}
function clickable(g,name,fn){
 g.setAttribute('role','button');g.setAttribute('tabindex',0);g.setAttribute('aria-label',name);
 g.onclick=e=>{e.stopPropagation();fn()};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}
}
// One animation clock per atlas, also while the position marker is waiting at the start.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let flowFrame=0,flowTime=0,travel=0,conveyor=null,flowPaused=false;
function dropFlow(){
 cancelAnimationFrame(flowFrame);flowFrame=0;flowTime=0;conveyor=null;walker=null;segments=[];
}
function resetFlow(){
 flowPaused=false;travel=0;flowTime=0;
}
function resumeFlow(){
 if(!conveyor||flowFrame||flowPaused||reduced.matches||document.hidden)return;
 flowTime=0;flowFrame=requestAnimationFrame(flowTick)
}
function flowTick(now){
 flowFrame=0;
 if(!conveyor||flowPaused||reduced.matches||document.hidden)return;
 if(flowTime)travel+=Math.min(70,now-flowTime)*.029*Math.min(2,Math.sqrt(state.speed));
 flowTime=now;renderArrows();
 flowFrame=requestAnimationFrame(flowTick);
}
document.addEventListener('visibilitychange',resumeFlow);
reduced.addEventListener('change',()=>{renderArrows();resumeFlow()});

function renderArrows(){
 if(!conveyor)return;
 const {track,arrows,total,pitch,small}=conveyor;
 const phase=reduced.matches?pitch/2:(travel+pitch*.5)%pitch;
 const [w,h]=dims(),placed=[];
 let used=0;
 for(let s=phase;s<total;s+=pitch){
  const {point,edge,angle}=RouteFlow.pose(track,s);
  const [x,y]=point;
  if(x<0||y<0||x>w||y>h)continue;
  // Keep an open zone around the player, the labels and any crossing stream.
  let opacity=Math.min(1,s/7,(total-s)/7,(dist(point,conveyor.cursor)-12)/6);
  if(opacity<=0||labels.some(([u,v,b,c])=>x>u-5&&x<u+b+5&&y>v-5&&y<v+c+5))continue;
  for(const p of placed)opacity=Math.min(opacity,(dist(point,p)-12)/5);
  if(opacity<=0)continue;
  const glyph=arrows[used++];
  const size=(small?.91:1)*(edge.pair?Math.min(.77,edge.gap*.105):1);
  glyph.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+angle.toFixed(1)+') scale('+size+')');
  glyph.setAttribute('opacity',opacity.toFixed(2));
  glyph.setAttribute('data-lane',edge.mode);
  placed.push(point);
 }
 for(;used<arrows.length;used++)arrows[used].setAttribute('opacity',0);
}
function paintTrack(group,track,small){
 const mint=state.color==='mint',front=mint?'#79f5cf':'#8e141b',back=mint?'#95c7ff':'#155885',rim=mint?'#092e29':'#fcf0d7';
 const runs=[];
 for(const t of track){
  const width=(t.pair?Math.min(3.25,t.gap*.41):4.8)*(small?.89:1);
  let r=runs.at(-1);
  if(!r||r.mode!==t.mode||r.width!==width){
   r={d:'M'+t.a.join(' '),width,mode:t.mode,start:t.start,pair:t.pair};runs.push(r);
  }
  r.d+='L'+t.b.join(' ');
 }
 // Draw the casing first. Leave the base visible under every moving arrow.
 for(const layer of ['casing','base','stripes'])for(const r of runs){
  if(layer==='stripes'&&r.mode!=='~')continue;
  const color=r.mode==='^'?back:front;
  const attributes={d:r.d,fill:'none','stroke-linejoin':'round','stroke-linecap':'round',
   'data-leg':r.mode,'data-track':layer,'stroke-width':r.width+(layer==='casing'?(r.pair?2.35:2.8):0),
   stroke:layer==='casing'?rim:color};
  if(r.mode==='~'&&layer==='base')attributes.stroke=mint?'#44736b':'#e0c498';
  if(layer==='stripes'){
   attributes['stroke-dasharray']='9 7';attributes['stroke-dashoffset']=-r.start;
  }
  el('path',attributes,group)
 }
 const total=track.at(-1).start+track.at(-1).len;
 const pitch=Math.min(small?32:39,Math.max(22,total/4));
 const arrows=[],belt=el('g',{class:'belt','aria-hidden':'true'},group);
 for(let k=0;k<Math.ceil(total/pitch)+1;k++){
  arrows.push(el('path',{class:'chevron',d:'M-3.6 -3.7 L1.4 0 L-3.6 3.7 L-.5 3.7 L4.4 0 L-.5 -3.7 Z',
   fill:rim,stroke:rim,'stroke-linejoin':'round','stroke-width':.8,opacity:0},belt));
 }
 return {track,arrows,total,pitch,small,cursor:[-100,-100]}
}
const actions={'门':'开门','钻':'低身钻过','翻':'翻越','缝':'侧身穿缝','破':'砸墙',女像:'装戒指',手铐:'开手铐',梯:'梯子'};
function plotGates(){
 const button=$('portals'),gates=sheet().gates||[];
 button.hidden=!gates.length||original;
 if(button.hidden)return;
 const finish=segments.at(-1).start+segments.at(-1).len;
 const plotted=[];
 const path=sheet().path,arc=[0];
 for(let j=1;j<path.length;j++)arc.push(arc[j-1]+dist(path[j],path[j-1]));
 conveyor.gates=gates.map((gate,i)=>{
  const xy=screen(gate.at.map(n=>n*units));
  const progress=gate.distance*arc.at(-1);
  let score=Infinity,target=0;
  // Select the correct visit to a doorway when both directions share it.
  for(const t of segments){
   const dx=t.b[0]-t.a[0],dy=t.b[1]-t.a[1];
   const f=Math.max(0,Math.min(1,((xy[0]-t.a[0])*dx+(xy[1]-t.a[1])*dy)/(t.len*t.len)));
   const run=t.start+t.len*f;
   const sidePenalty=(progress<arc[t.source-1]-.02||progress>arc[t.source]+.02)?10000:0;
   const cost=sidePenalty+dist(xy,[t.a[0]+dx*f,t.a[1]+dy*f])+Math.abs(gate.distance*finish-run)*.23;
   if(cost<score){target=run;score=cost}
  }
  const pose=RouteFlow.pose(segments,target),[x,y]=pose.point;
  if(plotted.every(p=>dist(p,xy)>16)){
   plotted.push(xy);
   const yOff=pose.edge.pair?9:5;
   const g=el('g',{transform:'translate('+xy.join(' ')+') rotate('+pose.angle+')','data-crossing':gate.kind},$('symbols'));
   for(const [stroke,width]of [['#292015',4.2],['#ffdd95',2.1]]){
    el('path',{d:'M0 '+yOff+'v4 M0 -'+yOff+'v-4',stroke,'stroke-width':width,'stroke-linecap':'round'},g)
   }
  }
  return {...gate,f:target/finish,number:i+1}
 })
}
function gateNotice(){
 const btn=$('portals'),gates=conveyor?.gates;
 if(!gates?.length)return;
 const close=gates.filter(p=>p.f>=fraction-.006&&p.f<fraction+.045)
  .sort((a,b)=>Math.abs(a.f-fraction)-Math.abs(b.f-fraction))[0];
 const msg=close?pad(close.number)+' '+actions[close.kind]:'通行点 '+gates.length;
 if(btn.textContent!==msg){btn.textContent=msg;btn.classList.toggle('near',!!close)}
}
$('roads').onclick=()=>{
 stop();
 const roads=mi.marks.filter(q=>q.roadIDs),special=roads.filter(isPassage);
 const text=original?'原图展示全部时段的封路符号。':state.hints==='off'?'当前只显示印刷地名，可在设置中恢复封路标记。':'主线图显示 '+(roads.length-special.length)+' 处封路，按本章通行情况区分。';
 const entry=({passage})=>'<li>'+esc(passage.detail)+'</li>';
 openDialog('道路封闭 · '+short(mi),'<p>深红波浪线横在路面上，表示此处不能直接走通。'+text+'</p>'+
  (special.length?'<h3>本章的特殊通路</h3><ul>'+special.map(entry).join('')+'</ul>':'')+
  '<p class="note">位置和朝向来自游戏地图控件。这里汇总多个路口的标记，游戏内笔迹会随进度变化。原图包含不同阶段的笔迹。</p><div class="options"><button id="showRoads">看全部原图标记（'+roads.length+' 处）</button><button id="guideRoads">定位主线</button></div>');
 $('showRoads').onclick=()=>{$('dialog').close();original=true;setBase();fit(true)};
 $('guideRoads').onclick=()=>{$('dialog').close();original=false;if(state.hints==='off'){state.hints='on';persist()}setBase();fit()};
};
$('portals').onclick=()=>{
 const gates=conveyor.gates;
 const opts=gates.map((p,i)=>'<button class="crossing" data-gate="'+i+'"><b>'+pad(i+1)+'</b>'+actions[p.kind]+(p.key?' · '+esc(p.key):'')+'<span>定位 '+Math.round(p.f*100)+'%</span></button>');
 openDialog('本段通行点','<p class="note">金色短线标出门槛和交互处。按经过顺序排列，原路返回会再次列出同一扇门。已经打开的门可直接通过。</p>'+opts.join('')+(sheet().approx?'<p class="note">部分地段缺少连续的地面数据，请结合房号与现场入口走。</p>':''));
 $('content').querySelectorAll('[data-gate]').forEach(b=>b.onclick=()=>{
  $('dialog').close();waiting=0;fit();
  fraction=conveyor.gates[+b.dataset.gate].f;position();renderArrows();setPlay()
 })
};


function routeMap(){
 const s=sheet(),project=([x,y])=>screen([x*units,y*units]),nodes=s.path.map(project);
 const small=dims()[0]<540;
 const {route,active}=RouteFlow.track(plates,state.i,project,small?7.3:8.6,mi?.marks);
 segments=active;conveyor=paintTrack($('route'),route,small);plotGates();
 // Keep callouts off the entire envelope including the other lane.
 for(const {a,b,len}of route){
  const count=Math.ceil(len/8);
  for(let k=0;k<count;k++)points.push([a[0]+(b[0]-a[0])*k/count,a[1]+(b[1]-a[1])*k/count])
 }
 const pins=[];
 for(const t of s.tags){
  const at=nodes[t.i],existing=pins.find(q=>dist(at,q.at)<5);
  if(existing&&existing.label===t.label)continue;
  pins.push({at,label:t.label,back:s.path[t.i][2]==='^',i:pins.length+1})
 }
 for(const p of pins)callout(p.at,p.label,p.i,p.back?'back':'');
 if(s.danger){
  const [x,y,name]=s.danger,at=project([x,y]);
  el('ellipse',{cx:at[0],cy:at[1],rx:20,ry:24,fill:'#b1372c35',stroke:'#9d3225','stroke-width':2.6,'stroke-dasharray':'5 4'},$('symbols'));
  callout(at,name,'!','risk')
 }
 const size=small?19:22;
 walker=el('g',{'aria-hidden':true},$('player'));
 el('image',{href:D.markers.player,x:-size/2,y:-size/2,width:size,height:size,style:'filter:drop-shadow(0 1px 1px #071f1f) drop-shadow(0 0 1px #000)'},walker);
 position();renderArrows();resumeFlow()
}
function position(){
 if(!walker||!segments.length)return;
 const end=segments.at(-1),pose=RouteFlow.pose(segments,(end.start+end.len)*fraction);
 conveyor.cursor=pose.point;gateNotice();
 walker.setAttribute('transform','translate('+pose.point.join(' ')+') rotate('+(pose.angle+90)+')');
 $('seek').value=Math.round(fraction*1000);
 if(!flowFrame||!running)renderArrows()
}
function placeMap(){
 const wanted=items.filter(p=>p.map===mi.id).sort((a,b)=>Number(b===selected)-Number(a===selected));
 const [W,H]=dims(),occupied=[],collections=state.mode!=='supply';
 for(const p of wanted){
  const pt=screen(p.xy),[x,y]=pt,chosen=p===selected;
  if(x<0||y<0||x>W||y>H)continue;
  const size=p.category==='save'?23:chosen?40:collections?31:22;
  let a=x,b=y,box,valid=false;
  for(let r=0;r<=8&&!valid;r++)for(let i=0;i<=r*8;i++){
   const q=i*2*Math.PI/Math.max(1,r*8);a=x+Math.cos(q)*r*(size+5);b=y+Math.sin(q)*r*(size+5);
   box=[a-size/2,b-size/2,size,size];
   if(a<size/2+2||b<size/2+2||a>W-size/2-2||b>H-size/2-2||a>W-76&&b<106||a>W-101&&b>H-56)continue;
   if(occupied.every(o=>!overlap(box,o,5))){valid=true;break}
  }
  if(!valid)continue;
  occupied.push(box);labels.push(box);
  if(dist(pt,[a,b])>1)el('path',{d:'M'+pt.join(' ')+' L'+a+' '+b,stroke:'#342920','stroke-width':1.7},$('leaders'));
  const group=el('g',{class:'click','data-kind':p.category,'data-id':p.id,transform:'translate('+a+' '+b+')'},$('symbols'));
  const name=(p.number?pad(p.number)+' · ':'')+p.name.trim();el('title',{},group).textContent=name;
  if(p.category!=='save')el('rect',{x:-size/2-2,y:-size/2-2,width:size+4,height:size+4,rx:4,fill:'#1c2523',stroke:chosen?'#95ffdf':'#fff9e7','stroke-width':chosen?3:1.4},group);
  const photo=mediaAtlas(p);
  if(photo){const crop=el('svg',{x:-size/2,y:-size/2,width:size,height:size,viewBox:'1 0 1 1',overflow:'hidden'},group);el('image',{href:icon(p),width:2,height:1},crop)}
  else el('image',{href:icon(p),x:-size/2,y:-size/2,width:size,height:size,preserveAspectRatio:p.category==='glimpse'?'xMidYMid slice':'xMidYMid meet'},group);
  clickable(group,name,()=>chooseItem(p,true));
 }
}
function mediaAtlas(p){return p.media?.atlas}
function inventory(){
 const seen=new Set();
 items=D.points.filter(p=>p.category===kind()&&allowed(p)&&p.xy[0]>=0&&p.xy[0]<2048&&p.xy[1]>=0&&p.xy[1]<M[p.map].height)
 .filter(p=>{const key=p.number||[p.map,p.name,...p.xy.map(Math.round)].join('-');if(seen.has(key))return false;seen.add(key);return true})
 .sort((a,b)=>a.number-b.number||a.chapter.localeCompare(b.chapter)||M[a.map].n-M[b.map].n);
 selected=items.find(p=>p.id===state.history[kind()])||items.find(p=>p.chapter===sheet().ch)||items[0]
}
function chooseItem(p,keep=false){
 selected=p;state.history[kind()]=p.id;persist();original=false;
 const stay=keep&&mi?.id===p.map;
 setBase();if(stay)draw();else fit(true);renderUI()
}
function browse(by){
 let a=items.filter(matches);
 if(!a.length)return;
 const k=a.indexOf(selected);chooseItem(a[(k+by+a.length)%a.length])
}
function matches(p){
 const q=$('search').value.trim().toLowerCase();
 return (scope==='all'||scope===p.map)&&(!q||(pad(p.number||0)+p.name+M[p.map].title).toLowerCase().includes(q))
}
function mode(k){
 stop();state.mode=k;original=false;scope='all';$('search').value='';
 if(!isRoute()){inventory();chooseItem(selected)}else go(state.i);
}
function go(i){
 resetFlow();
 state.i=Math.max(0,Math.min(plates.length-1,i));original=false;fraction=0;waiting=0;previous=null;
 setBase();renderUI();fit();persist()
}
function move(by){
 stop();if(isRoute())go(state.i+by);else browse(by)
}
function setPlay(){ $('play').textContent=running?'Ⅱ　暂停':fraction>=1?'▶　重播':fraction>0?'▶　继续':'▶　播放';$('play').setAttribute('aria-pressed',String(running)) }
function stop(){if(running){flowPaused=true;cancelAnimationFrame(flowFrame);flowFrame=0}running=false;cancelAnimationFrame(raf);previous=null;setPlay()}
function play(){
 if(running){stop();return}
 if(!isRoute())return;
 if(original){original=false;setBase();draw()}
 if(fraction>=1){fraction=0;waiting=0}
 running=true;flowPaused=false;resumeFlow();previous=null;setPlay();raf=requestAnimationFrame(tick)
}
function tick(time){
 if(!running)return;
 const ms=previous===null?0:Math.min(100,time-previous)*state.speed;previous=time;
 const duration=Math.min(35000,Math.max(6700,sheet().path.slice(1).reduce((sum,q,i)=>sum+dist(q,sheet().path[i]),0)*25));
 if(fraction<1){fraction=Math.min(1,fraction+ms/duration);position()}
 else if(!state.auto||state.i===plates.length-1){stop();return}
 else if((waiting+=ms)>=1800){go(state.i+1)}
 raf=requestAnimationFrame(tick)
}
function row(n){
 const b=document.createElement('button');b.className='entry';const main=isRoute(),p=main?plates[n]:n,active=main?n===state.i:p===selected;
 if(active){b.classList.add('active');b.setAttribute('aria-current','step')}
 const num=main?pad(plates.slice(0,n+1).filter(s=>s.ch===p.ch).length):p.number?pad(p.number):'';
 const descr=main?(M[p.mid]?short(M[p.mid]):'流程示意')+'　·　'+p.tags.length+' 处指示':short(M[p.map]);
 b.innerHTML=(num?'<i>'+num+'</i>':'')+(main?'':thumb(p))+'<div><b>'+esc(p.name)+'</b><small>'+esc(descr)+'</small></div>';
 b.onclick=()=>{stop();if(main)go(n);else chooseItem(p)};
 return b
}
function fillList(reset=true){
 const main=isRoute(),s=sheet(),host=$('list'),rows=main?plates.map((q,i)=>q.ch===s.ch?i:null).filter(n=>n!==null):items.filter(matches);
 $('count').textContent=main?pad(rows.indexOf(state.i)+1)+' / '+pad(rows.length):rows.length+' / '+items.length;
 const prior=host.scrollTop;host.replaceChildren(...rows.map(row));
 if(!rows.length)host.textContent='没有匹配的地点';
 const cur=host.querySelector('.active');if(cur&&reset)host.scrollTop=cur.offsetTop-host.firstElementChild.offsetTop-host.clientHeight*.29;else host.scrollTop=prior
}
function renderUI(){
 const main=isRoute(),s=sheet(),ch=chapters[s.ch];
 document.body.dataset.pen=state.color;
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));
 $('extra').classList.toggle('active',state.mode==='supply');$('control').hidden=!main;$('legend').hidden=!main;$('searchBox').hidden=main;
 $('area').innerHTML=main?D.chapters.map(c=>'<option value="'+c.id+'">'+c.id+'　'+esc(c.name)+'</option>').join(''):'<option value="all">全部地点</option>'+D.maps.filter(m=>items.some(p=>p.map===m.id)).map(m=>'<option value="'+m.id+'">'+esc(m.title)+'</option>').join('');
 $('area').value=main?s.ch:scope;
 $('indexTitle').textContent=main?'章节路线':state.mode==='supply'?extras[state.extra]:modes[state.mode];
 $('difficulty').textContent=(state.ng?'新游戏＋':'首轮')+' · '+diffs[state.difficulty];
 $('back').textContent=main?'上一章':'上一处';$('forward').textContent=main?'下一章':'下一处';
 $('back').disabled=main&&s.ch==='01';$('forward').disabled=main&&s.ch==='12';
 $('auto').setAttribute('aria-pressed',String(state.auto));$('speed').value=String(state.speed);
 $('number').textContent=main?pad(plates.slice(0,state.i+1).filter(q=>q.ch===s.ch).length):selected.number?pad(selected.number):'图';
 $('title').textContent=main?s.name:selected.name;
 $('subtitle').textContent=main?'第 '+s.ch+' 章　/　'+ch.name+'　·　'+(mi?short(mi):'场景顺序示意'):modes[state.mode]+'　/　'+mi.title;
 const brief=$('brief');
 if(main){
  $('mapName').textContent=mi?'分图 '+pad(state.i+1)+' / '+plates.length:'流程示意 · 非比例图';
  $('prev').disabled=!state.i;$('next').disabled=state.i===plates.length-1;
  brief.innerHTML='<div class="blurb"><b>走法</b><span>'+esc(s.tip).replace(/\{(\w+)\}/g,(_,k)=>'<mark>'+esc(answer(k))+'</mark>')+'</span></div><div class="blurb risk"><b>沿途</b><span>'+esc(s.risk)+'</span></div>';
  setPlay()
 }else{
  const p=selected;
  brief.innerHTML='<div class="browse"><button class="picButton" aria-label="查看大图">'+thumb(p)+'</button><div><b>'+esc(mi.title)+'</b><p>'+esc(p.note||p.media?.caption||extras[kind()])+'</p></div><button id="picture">查看大图</button></div>';
  brief.querySelectorAll('button').forEach(b=>b.onclick=bigPicture)
 }
 fillList()
}
function openDialog(title,html,large=false){
 stop();$('dialogTitle').textContent=title;$('content').innerHTML=html;$('dialog').classList.toggle('preview',large);
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0
}
function bigPicture(){
 const p=selected;openDialog(p.name,'<img src="'+esc(icon(p))+'" alt="'+esc(p.name)+'"><p class="note">'+esc(mi.title)+'　'+esc(p.media?.caption||extras[p.category]||'')+(p.media?.source?'　<a target="_blank" rel="noopener" href="'+esc(p.media.source)+'">图片来源 ↗</a>':'')+'</p>',true)
}
function settings(){
 const field=(key,title,opts)=>'<label class="setting">'+title+'<select data-pref="'+key+'">'+Object.entries(opts).map(([k,v])=>'<option value="'+k+'" '+(String(state[key])===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
 openDialog('图册设置',field('difficulty','谜题难度',diffs)+field('ng','周目',{false:'普通首轮',true:'新游戏＋'})+field('hints','主线地图笔记',{on:'手写字、指示与封路',full:'再显示室内阻断与门锁',off:'只看印刷地名'})+field('color','路线配色',{mint:'旧图薄荷绿 / 蓝',red:'深红笔迹 / 蓝'})+field('style','界面字体',{smooth:'清晰黑体',song:'游戏宋体'})+'<p class="note">图册采用普通流程。难度控制谜题答案及收藏变体，周目切换会调整收藏地点。图上笔记为静态参考，开门与敌人出现时机取决于剧情。虚线只表示室内行动方向。<br><a href="REPORT.md" target="_blank">查看核对范围</a></p>');
 $('content').querySelectorAll('select').forEach(b=>b.onchange=()=>{state[b.dataset.pref]=b.dataset.pref==='ng'?b.value==='true':b.value;document.body.classList.toggle('song',state.style==='song');persist();mode(state.mode)})
}
function help(id=sheet().ch){
 const buttons='<div class="options"><select id="helpCh" aria-label="章节">'+D.chapters.map(c=>'<option value="'+c.id+'" '+(id===c.id?'selected':'')+'>'+c.id+' '+esc(c.name)+'</option>').join('')+'</select><button id="ending">结局</button></div>';
 const rows=D.puzzles.filter(p=>p.chapter===id&&(!p.name.includes('NG')||state.ng)).map(p=>'<article><h3>'+esc(p.name)+'</h3><p>'+esc(answer(p.id))+'</p><small>'+esc(p.note)+'</small></article>').join('');
 openDialog('解谜 · '+diffs[state.difficulty],buttons+(rows||'<p>本章没有额外的密码条目。</p>'));
 $('helpCh').onchange=e=>help(e.target.value);
 $('ending').onclick=()=>openDialog('结局条件',D.endings.map(e=>'<article><h3>'+esc(e.name)+(e.ng?' · 新游戏＋':'')+'</h3>'+esc(e.notes)+'</article>').join(''))
}
$('extra').onclick=()=>{openDialog('单独查看物资与敌人','<div class="options">'+Object.entries(extras).map(([id,title])=>'<button data-extra="'+id+'">'+title+'</button>').join('')+'</div><p class="note">物资显示配置地点，怪物位置是刷出点。实际出现时机和数量会随本局变化。</p>');$('content').querySelectorAll('button').forEach(b=>b.onclick=()=>{state.extra=b.dataset.extra;$('dialog').close();mode('supply')})};
$('area').onchange=e=>{stop();if(isRoute())go(plates.findIndex(p=>p.ch===e.target.value));else{scope=e.target.value;$('search').value='';chooseItem(items.find(matches))}};
$('search').oninput=()=>fillList(false);$('close').onclick=()=>$('dialog').close();$('more').onclick=()=>help();$('options').onclick=settings;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>mode(b.dataset.mode));
for(const [k,dx]of [['back',-1],['forward',1]])$(k).onclick=()=>{stop();if(isRoute())go(plates.findIndex(s=>s.ch===pad(+sheet().ch+dx)));else browse(dx)};
$('play').onclick=play;$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('auto').onclick=()=>{state.auto=!state.auto;$('auto').setAttribute('aria-pressed',String(state.auto));persist()};
$('speed').onchange=e=>{state.speed=+e.target.value;persist()};$('seek').oninput=e=>{stop();if(original){original=false;setBase();draw()}fraction=+e.target.value/1000;waiting=0;position();setPlay()};
$('expand').onclick=()=>document.body.classList.toggle('open');
$('original').onclick=()=>{stop();original=!original;setBase();draw()};
$('locate').onclick=()=>{original=false;setBase();fit()};$('fit').onclick=()=>fit(true);
function zoomTo(k,x=0,y=0){const z=Math.min(13,Math.max(1,zoom*k)),r=scale*(1-zoom/z);center[0]+=x*r;center[1]+=y*r;zoom=z;draw()}
$('in').onclick=()=>zoomTo(1.28);$('out').onclick=()=>zoomTo(1/1.28);
const map=$('map');let drag=null;
map.onpointerdown=e=>{if(e.target.closest('.click'))return;drag=[e.clientX,e.clientY,...center];map.setPointerCapture(e.pointerId)};
map.onpointermove=e=>{if(!drag)return;center=[drag[2]-(e.clientX-drag[0])*scale,drag[3]-(e.clientY-drag[1])*scale];if(!graphics)graphics=requestAnimationFrame(()=>{graphics=0;draw()})};
map.onpointercancel=map.onpointerup=()=>drag=null;
map.addEventListener('wheel',e=>{e.preventDefault();const r=map.getBoundingClientRect();zoomTo(e.deltaY>0?.87:1.15,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)},{passive:false});
window.onkeydown=e=>{if($('dialog').open||e.target.closest('input,select,button'))return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);if(e.key===' '){e.preventDefault();play()}};
document.body.classList.toggle('song',state.style==='song');
// V4.1 inserted the return trip immediately after sheet 38.
if(!state.edition&&state.i>=38)state.i++;
state.edition='4.1';
function openSheetLink(){
 const target=/^#route-(\d+)$/.exec(location.hash);
 const number=Number(target?.[1]);
 if(!Number.isInteger(number)||number<1||number>plates.length)return false;
 state.i=number-1;mode('route');return true
}
window.addEventListener('hashchange',openSheetLink);
if(!openSheetLink())mode(state.mode);
new ResizeObserver(()=>fit(!isRoute())).observe($('paper'));
Promise.all(['Hand','Body','Printed','Song'].map(f=>document.fonts.load('20px '+f))).then(()=>{drawBase();draw()});
