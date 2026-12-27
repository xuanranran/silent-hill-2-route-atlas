'use strict';
// Isometric cutaways for the main itinerary. Geometry stays in chapter
// coordinates. Zoom, orbit, floor separation and arrows are view operations.
window.WalkView=(()=>{
 const $=id=>document.getElementById(id),root=$('walk'),body=$('walkBody');
 const btn=(id,text,label,cls='')=>'<button type="button" id="'+id+'" class="'+cls+'"'+(label?' aria-label="'+label+'" title="'+label+'"':'')+'>'+text+'</button>';
 body.innerHTML='<header class="walkHead"><div class="modelIcon" aria-hidden="true">'+$('walkOpen').querySelector('svg').outerHTML+'</div>'+
  '<div class="walkTitle"><small id="walkMeta"></small><h2 id="walkTitle"></h2></div>'+
  '<div class="walkNav">'+btn('walkBefore','‹','上一段')+
  '<div class="walkSwitch"><span id="walkCounter"></span><select id="walkRoute" aria-label="切换路线段"></select></div>'+
  btn('walkAfter','›','下一段')+'</div>'+
  '<div class="walkActions">'+btn('walkFlat','平面<span>定位</span>','在平面图定位')+btn('walkClose','<span>返回</span> ×','关闭立体走线')+'</div></header>'+
  '<div class="walkGrid"><section class="walkStage">'+
  '<div id="walkScene" tabindex="0" role="group" aria-label="立体走线。拖动旋转，双指平移和缩放，方向键旋转。">'+
  '<canvas id="walkSolid" aria-hidden="true"></canvas><canvas id="walkLine" aria-hidden="true"></canvas></div>'+
  '<div class="walkViews" role="group" aria-label="取景范围">'+btn('walkTrail','本段','查看当前路线')+btn('walkNear','分步','放大当前这一步')+btn('walkFloor','本层','查看整个楼层')+btn('walkStack','分层','分开展示各层与换层位置')+'</div>'+
  '<div class="walkZoom">'+btn('walkIn','＋','放大')+btn('walkOut','−','缩小')+btn('walkReset','复位','恢复初始视角')+'</div>'+
  '<div class="walkTools">'+btn('walkPan','平移','切换旋转与平移')+btn('walkTop','俯视','切换正上方视角')+btn('walkNames','<span>房间</span>标注','显示或隐藏房间名称')+btn('walkBelt','传送带','切换动态传送带')+
   '<span id="walkGesture">拖动旋转　滚轮或双指缩放</span></div>'+
  '<div class="walkLegend"><i></i>去程<i></i>折返<i></i><span id="walkGold">通行点</span></div>'+
  '<div class="walkFilter">'+btn('walkFoes','敌人','立体敌情')+btn('walkPins','物资与收藏','物资与收藏')+'</div>'+
  '</section><aside class="walkSide" aria-label="本段步骤">'+
  '<div class="walkCard"><small id="walkStatus"></small><h3 id="walkCurrent" aria-live="polite"></h3><p id="walkHint"></p></div>'+
  '<div id="walkSteps"></div><div id="walkEnd"></div></aside></div>'+
  '<footer class="walkFooter">'+btn('walkPrev','‹','上一步')+btn('walkPlay','▶　播放')+btn('walkNext','›','下一步')+
  '<input type="range" id="walkSeek" aria-label="本段播放进度" min="0" max="10000" step="1" value="0">'+
  '<select id="walkSpeed" aria-label="立体图播放速度"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>'+
  btn('walkAuto','连播','自动进入下一段')+'</footer>';
 const stage=$('walkScene'),solid=$('walkSolid'),overlay=$('walkLine'),base=solid.getContext('2d'),ink=overlay.getContext('2d');
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi)),pi=Math.PI,half=pi/2;
 const pad=x=>String(x).padStart(2,'0');
 const range=(a,b,t)=>a+(b-a)*t;
 const mix=(a,b,t)=>a.map((v,i)=>range(v,b[i],t));
 const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 const intersect=([a,b,w,h],[x,y,r,s],pad=2)=>a<x+r+pad&&a+w+pad>x&&b<y+s+pad&&b+h+pad>y;
 const contains=(r,x,y,pad=0)=>x>=r[0]-pad&&x<=r[0]+r[2]+pad&&y>=r[1]-pad&&y<=r[1]+r[3]+pad;
 const projectBox=([x,y,a,b],z=0)=>[[x,y,z],[a,y,z],[a,b,z],[x,b,z]];
 const compileCache=new WeakMap();
 const actions={door:'换区',stair:'楼梯',ladder:'爬梯',drop:'落下',lift:'电梯',scene:'转场',next:'接续'};
 const special={g1:'下层西侧',g2:'下层东侧',r:'屋顶',b1:'支路一',b2:'支路二',b3:'支路三'};
 function number(k){
  const [a,b]=k.split('-');return pad(a)+(b?' · '+(special[b]||'续'+b):'')
 }
 function page(v){
  const [n,i]=v.key.split('-');
  return v.tags?v:window.AtlasPilot?AtlasPilot.page(v.key,byStep(+n-1,+i||0)):byStep(+n-1,+i||0)
 }
 function shape(data){
  const flat=new Path2D(),edges=[];
  for(const poly of data)for(const ring of poly){
   flat.moveTo(ring[0],ring[1]);
   for(let j=0;j<ring.length;j+=2){
    const x=ring[j],y=ring[j+1],a=ring[(j+2)%ring.length],b=ring[(j+3)%ring.length],l=Math.hypot(a-x,b-y);
    flat.lineTo(a,b);
    if(l>1)edges.push([x,y,a,b,(a-x)/l,(b-y)/l,l])
   }
   flat.closePath()
  }
  return {flat,edges}
 }
 function layer(f){
  if(!f.render)f.render=Object.fromEntries(['base','wall','prop','steps','bridge','perch','apron'].map(k=>[k,shape(f[k]||[])]));
  return f.render
 }
 function compile(raw){
  if(compileCache.has(raw))return compileCache.get(raw);
  const p=page(raw),modes=raw.nodes.map(()=>'-');
  for(let i=1;i<raw.ix.length;i++)for(let a=raw.ix[i-1]+1;a<=raw.ix[i];a++)modes[a]=p.path[i][2];
  // Build parallel outbound and return lanes in plan coordinates. Using a
  // fixed scale keeps the animation and labels in sync while the view turns.
  const unit=.16,limits={start:0,end:raw.nodes.length,bounds:raw.clearance.map(x=>x*unit)};
  const lanes=RouteFlow.layout(raw.nodes.map(([x,y])=>[x*unit,y*unit]),modes,8.8,[],limits);
  const segs=[],from=raw.nodes[0],marks=[0];
  let prev=from,total=0;
  for(const e of lanes){
   const u=raw.nodes[e.source-1],v=raw.nodes[e.source],x=e.b[0]/unit,y=e.b[1]/unit;
   const t=clamp(((x-u[0])*(v[0]-u[0])+(y-u[1])*(v[1]-u[1]))/(dist(u,v)**2||1),0,1);
   const b=[x,y,range(u[2],v[2],t)],len=Math.hypot(dist(prev,b),b[2]-prev[2]);
   if(len>1e-5){
    segs.push({a:prev,b,start:total,len,back:e.mode==='^',approach:raw.approach&&e.source<=raw.ix[raw.approach],pair:e.pair,source:e.source});
    total+=len;prev=b
   }
   marks[e.source]=total
  }
  for(let i=1;i<raw.nodes.length;i++)if(marks[i]==null)marks[i]=marks[i-1];
  const events=p.tags.map((t,step)=>({...t,step,at:marks[raw.ix[t.i]],back:modes[raw.ix[t.i]]==='^'}));
  for(const [stop,action] of (p.stops||[]).entries()){
   let event=events.find(v=>v.i===action.i);
   if(!event){
    event={i:action.i,label:action.type==='save'?'存档 · '+action.place:'观察 · '+action.place,at:marks[raw.ix[action.i]]};
    events.push(event)
   }
   event.stop=stop;event.action=action
  }
  events.sort((a,b)=>a.i-b.i);
  const gates=(p.gates||[]).map(q=>{
   let nearest=0,d=Infinity;
   for(const [j,v]of p.path.entries()){
    const offset=dist(v,q.at);
    if(offset<d){nearest=j;d=offset}
   }
   const repeat=p.path.reduce((a,v,j)=>dist(v,q.at)<d+.5?a.concat(j):a,[]);
   if(repeat.length>1)nearest=repeat.reduce((a,j)=>Math.abs(marks[raw.ix[j]]/total-q.distance)<Math.abs(marks[raw.ix[a]]/total-q.distance)?j:a);
   return {...q,at:marks[raw.ix[nearest]],i:nearest}
  });
  const data={...raw,p,segs,events,marks,gates,total};
  compileCache.set(raw,data);return data
 }
 function pose(s){
  const edges=route.segs;
  let lo=0,hi=edges.length-1;
  while(lo<hi){const k=(lo+hi+1)>>1;if(s>=edges[k].start)lo=k;else hi=k-1}
  const e=edges[lo];
  return {at:mix(e.a,e.b,clamp((s-e.start)/e.len,0,1)),e}
 }
 let model=null,route,level,index,steps,step=0,progress=0,W=0,H=0,dpr=1,raf=0,dirty=true,last=0,delay=0;
 let architecture=null,pilot=null;
 let deck=null,playing=false,chain=true,view='trail',pan=false,top=false,names=true,cam,hits=[],floorHits=[],fitCache=[],shown=[],projected=[];
 let gesture=null,contacts=new Map(),activePin=null,foes=null,belt=null,flowRuns=[];
 const area=()=>model.sections.filter(q=>!q.branch);
 const neighbour=n=>route.branch?model.sections.find(v=>v.key===(route.yard?'87':route.branch===1?'92-1':'100-1')):area()[index+n];
 const current=()=>steps[step];
 const layers=()=>Object.values(model.floors).filter(f=>f.block===level.block);
 const stacked=()=>view==='stack';
 const floorOf=raw=>model.floors[raw.mid];
 const inked=()=>!!model&&root.open;
 const pressed=(id,v)=>$(id).setAttribute('aria-pressed',String(v));
 const palette={slab:['#d5c8a8','#806749','#a48e69','#635544'],wall:['#fff3d4','#967e5d','#c4af8a','#6b583d'],prop:['#cda679','#70563a','#9b724b','#715238'],door:['#edb466','#836232','#d59545','#86612d'],metal:['#b4c6bf','#58716d','#859c94','#4a6462']};
 // Projection is orthographic. The Z of each vertex is preserved for every
 // stair flight; only separation between floor slabs is exaggerated.
 function axis(){
  cam.c=Math.cos(cam.yaw);cam.s=Math.sin(cam.yaw);cam.t=Math.sin(cam.tilt);cam.u=Math.cos(cam.tilt)
 }
 function offset(f){return stacked()?f.lift:0}
 function project(v,f=level,h=0){
  const x=v[0]-cam.cx,y=v[1]-cam.cy,z=(v[2]||0)+h+offset(f)-cam.cz;
  return [cam.x+(x*cam.c-y*cam.s)*cam.k,cam.y+((x*cam.s+y*cam.c)*cam.t-z*cam.u)*cam.k]
 }
 function ground(ctx,f,height=0){
  const [a,b]=project([0,0],f,height),k=cam.k*dpr;
  ctx.setTransform(k*cam.c,k*cam.s*cam.t,-k*cam.s,k*cam.c*cam.t,a*dpr,b*dpr)
 }
 function pixels(ctx){ctx.setTransform(dpr,0,0,dpr,0,0)}
 function line(ctx,pts,color,width,dash=[]){
  ctx.beginPath();ctx.moveTo(...pts[0]);
  for(let j=1;j<pts.length;j++)ctx.lineTo(...pts[j]);
  ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();if(dash.length)ctx.setLineDash([])
 }
 function face(ctx,pts,color,edge=null,w=.7){
  ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke()}
 }
 function dot(ctx,p,r,fill,stroke,w=1){
  ctx.beginPath();ctx.arc(...p,r,0,pi*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
 }
 function pill(ctx,x,y,w,h,r,fill,stroke,sw=1){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 function extent(points){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(const [x,y]of points){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y}
  return [l,t,r,b]
 }
 function stepEnds(){
  if(playing&&step<steps.length-1&&view==='near')return [current().at,steps[step+1].at];
  const start=step?steps[step-1].at:0;
  const end=!step?(steps[1]?.at||route.total):step===steps.length-1?route.total:current().at;
  return [start,end]
 }
 function sample(points){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(const [x,y,z]of points){
   const u=x*cam.c-y*cam.s,v=(x*cam.s+y*cam.c)*cam.t-z*cam.u;
   l=Math.min(l,u);t=Math.min(t,v);r=Math.max(r,u);b=Math.max(b,v)
  }
  return [l,t,r,b]
 }
 // A room preview is explicit. A boss phase change alone cannot guarantee
 // that the conditional charge has reached either collision volume.
 let wardStage=0;
 const wardOpen=()=>route.key==='54'&&wardStage>=2;
 const roomHints=[
  ['撞墙前','先躲开天花板上的袭击。首领落地后，等它冲撞东侧木隔墙，及时侧闪。隔间要等墙破了才能进。'],
  ['北段已破','等首领落地撞开木隔墙，从北段缺口进隔间。图中六处是补给候选点，战斗结束前拾取。'],
  ['两段已破','南段也被冲撞破开后，两边都能通过。金色路线仍走北段。击败首领会直接转场。']
 ];
 function wardControls(){
  const bar=$('walkEnd');
  if(route.key!=='54')return;
  if(!bar.querySelector('[data-ward]')){
   bar.innerHTML='<div class="wardSwitch" role="group" aria-label="预览 I7 东侧隔间的通行状态"><b>I7 隔间</b>'+
    roomHints.map(([title],j)=>'<button type="button" data-ward="'+(j+1)+'">'+title+'</button>').join('')+'</div>'
  }
  for(const el of bar.querySelectorAll('[data-ward]'))el.setAttribute('aria-pressed',String((wardStage||1)===+el.dataset.ward))
 }
 function wardFoes(){
  if(!wardOpen())return level.actors||[];
  // Retain the one known spawn anchor. This pose illustrates its grounded
  // state, it does not imply a second spawn or a fixed charge destination.
  return level.actors.map(v=>{
   if(v[11]!=='bossCage')return v;
   const row=v.slice();
   row[4]=0;row[6]='floor';row[7]='I7 · 落地示意';row[11]='bossStanding';
   return row
  })
 }
 function wardInventory(id){
  if(route.key==='54')openWard(2,id);
  else load('54',{ward:2,pin:id})
 }
 function openWard(next,pin){
  if(!level.ward||route.key!=='54')return;
  const retain=wardStage&&view==='near'&&!activePin;
  pilot?.follow(false);pause();clear();foes.clear();deck.visible(false);deck.clear();activePin=null;
  wardStage=next;view='near';cam.lock=null;
  levelChanged();
  const already=step===steps.length-1;
  setProgress(route.total,steps.length-1);
  if(already)setStep(step,true);
  if(retain){arrange();cam.reframe=false}else{arrange();fit(true)}
  if(pin!=null)deck.focus(pin);
  bookmark();controls();queue()
 }
 function levelChanged(){
  stage.dataset.ward=String(wardStage);
  points();wardControls();
  foes.bind(route.p,level.name+' · 敌情',route.key,wardFoes());
  queue()
 }
 function closeWard(){
  if(!wardStage)return;
  wardStage=0;levelChanged();
  if(view==='near'){view='trail';arrange();fit(true)}
 }
 // Separate the two removable panels from the permanent masonry. The
 // original floor and catalogue stay untouched for other stops and floors.
 function wardLayer(f){
  if(!f.ward||f!==level)return layer(f);
  const fixed=layer(f);
  if(!f.panels){
   f.panels=f.ward.panels.map(p=>shape([[p]]));
   f.cut={...fixed,wall:shape(f.ward.openWall)};
   f.room=shape([[f.ward.room]]);
   f.dummy=shape([[f.ward.dummy]])
  }
  return f.cut
 }
 function wardSurface(f,ctx){
  const w=f.ward,open=wardOpen(),n=wardStage||1;
  ctx.save();
  ctx.fillStyle=open?'#fae4a985':'#48534f55';ctx.fill(f.room.flat);
  if(!open){
   ctx.clip(f.room.flat);
   ctx.strokeStyle='#58381126';ctx.lineWidth=1.2/cam.k;ctx.beginPath();
   for(let j=0;j<1550;j+=Math.max(49,10/cam.k)){
    ctx.moveTo(w.room[0]+j,w.room[1]);ctx.lineTo(w.room[0]+j-850,w.room[1]+850)
   }
   ctx.stroke()
  }
  ctx.restore();
  if(n>=2)for(const poly of w.panels.slice(0,n-1)){
   const [x,y,a,,,,,d]=poly;
   ctx.fillStyle='#ab6c30aa';ctx.fillRect(x,y,a-x,8);ctx.fillRect(x,d-8,a-x,8)
  }
 }
 function wardWall(f){
  const panels=f.panels;
  if(!panels)return;
  prism(f,f.dummy,0,105,['#ad9883','#765f50','#86735d','#4e3830']);
  const wood=['#f1ba7c','#915739','#ba8051','#633a24'];
  for(const panel of panels.slice(Math.max(0,wardStage-1)))prism(f,panel,0,108,wood)
 }
 function wardOverlay(blocks){
  if(route.key!=='54'||!level.ward||stacked())return;
  const w=level.ward,open=wardOpen();
  const [x,a]=w.impact;
  if(open){
   const way=w.path.map(v=>project(v,level,33)),sw=clamp(cam.k*20+1.9,3.3,6);
   line(ink,way,'#593816',sw+2.8);
   line(ink,way,'#ffd077',sw);
   flowRuns.push(way.slice(1).map((t,j)=>[way[j],t,sw,'cross']));
   dot(ink,way.at(-1),4,'#683809','#ffde99',1.7);
   blocks.push([...way.at(-1).map(v=>v-6),12,12])
  }
  if(cam.k<.076)return;
  const [u,v]=project([x,a],level,open?33:110);
  if(!open&&inside([u,v],10)){
   pill(ink,u-9,v-10,18,20,4,'#75431c','#ffeac4',1.3);
   ink.strokeStyle='#ffefcd';ink.beginPath();ink.arc(u,v-2,3,pi,2*pi);ink.lineWidth=1.7;ink.stroke();
   pill(ink,u-4,v-2,8,7,1.8,'#ffefcd');
   blocks.push([u-11,v-12,22,24]);
   hits.push({rect:[u-12,v-13,24,26],ward:2})
  }
  if(!names||!wardStage||H<210||cam.k<.09)return;
  const point=project([1511,1253],level,104);
  const tag=[point[0]-33,point[1]-10,66,20];
  if(cam.k>.19&&visibleBox(tag)&&!blocks.some(q=>intersect(q,tag,3))){
   pill(ink,...tag,4,'#47372ded','#e9d1ad',.9);
   ink.fillStyle='#fff0d7';ink.textAlign='center';ink.textBaseline='middle';
   ink.font='bold 11px Body,sans-serif';ink.fillText('此门不通',...point);blocks.push(tag)
  }
  const spot=project([1400,open?1776:1620],level,6);
  const label=open?'东侧隔间':'撞墙后可进';
  ink.font='bold '+(W<570?'11':'13')+'px Body,sans-serif';
  const width=ink.measureText(label).width+15;
  const rect=[spot[0]-width/2,spot[1]-11,width,22];
  if(visibleBox(rect)&&!roadIntersects(rect)&&!blocks.some(q=>intersect(q,rect,3))){
   pill(ink,...rect,4,open?'#6a421b':'#5a4333','#fff0cc',.9);
   ink.textAlign='center';ink.textBaseline='middle';ink.fillStyle='#ffe9be';ink.fillText(label,...spot);
   blocks.push(rect);
   if(!open)hits.push({rect,ward:2})
  }
 }
 function arrange(){
  const all=layers(),levels=[...new Set(all.map(f=>f.z))].sort((a,b)=>a-b);
  let depth=0;
  for(const f of all)depth=Math.max(depth,f.bounds[3]-f.bounds[1],f.bounds[2]-f.bounds[0]);
  const gap=Math.max(740,depth*.39);
  for(const f of all)f.lift=['ascent','chase'].includes(f.block)?f.z:levels.indexOf(f.z)*gap;
  shown=stacked()?all.sort((a,b)=>a.lift-b.lift):[level];
  const pts=[];
  if(stacked()||view==='floor'){
   for(const f of shown){
    if(f.stairsOnly){
     for(const v of f.ramps||[])pts.push([v[0],v[1],v[2]+offset(f)],[v[3],v[4],v[5]+offset(f)])
    }else{
     for(const [a,b]of layer(f).base.edges)pts.push([a,b,offset(f)]);
     if(f.ramps)for(const r of f.ramps)pts.push([r[0],r[1],r[2]+offset(f)])
    }
   }
  }else if(view==='near'&&wardStage){
   pts.push(...projectBox(level.ward.frame),...projectBox(level.ward.frame,100))
  }else if(view==='near'){
   const [a,b]=stepEnds();pts.push(pose(a).at,pose(b).at);
   for(const s of route.segs)if(s.start>a&&s.start<b)pts.push(s.a)
   // Include the room's reachable encounter in the close-up, especially
   // when the last bend goes off the side of a portrait-sized screen.
   if(route.key==='64'&&current()?.i===15)pts.push(...route.nodes.slice(route.ix[15],route.ix[17]+1));
   const ids=route.frameFoes?.[current()?.i];
   if(ids)for(const [id,index,x,y,z]of level.actors||[]){
    if(!index&&ids.includes(id))pts.push([x-65,y-50,z+60],[x+65,y+50,z])
   }
  }else{
   pts.push(...route.nodes);
   if(route.yard){
    for(const [uid,s,x,y,z] of level.actors)pts.push([x,y,z],[x,y,z+96]);
    for(const [i,x,y,z] of level.pins)pts.push([x,y,z])
   }
   // A short walk past a boss may place its initial mark just outside the line's bounds.
   for(const [uid,idx,x,y,z]of level.actors||[]){
    if(route.p.foes.some(r=>r[0]===uid&&r[1]===idx)&&/^(frame|flesh|pyramid|mary|eddie|mandarin)$/.test(MapIcons.enc(uid)?.symbol||AtlasPilot.additions[uid]?.type||'')){
     pts.push([x-62,y-50,z],[x+62,y+50,z+168])
    }
   }
  }
  fitCache=pts;
  cam.reframe=true
 }
 function fit(best=false){
  if(!W||!H||!fitCache.length)return;
  const tiny=H<330,compact=W<570;
  const side=tiny?54:compact?48:Math.min(W*.13,105),head=tiny?48:compact?64:72,foot=tiny?44:compact?59:65;
  const width=Math.max(121,W-side*2),height=Math.max(72,H-head-foot);
  const distance=view==='near'?450:250;
  const test=()=>{
   axis();const [l,t,r,b]=sample(fitCache);
   const k=Math.min(width/Math.max(distance,r-l+130),height/Math.max(distance*.58,b-t+150*cam.u),view==='near'?.84:.58);
   return {x:(l+r)*.5,y:(t+b)*.5,k}
  };
  if(best){
   cam.tilt=top?half:stacked()?.39:view==='near'?.99:.925;
   cam.yaw=top?0:stacked()?-.51:-.43;
   if(!top&&!stacked()&&!level.stairsOnly&&view!=='near'){
    let best=-1,a=cam.yaw;
    const [l,t,r,b]=extent(fitCache);
    const long=(r-l>2.1*(b-t)&&W<H)||(b-t>2.1*(r-l)&&W>H);
    for(const v of [-.43,.43,-.25,.25,-.69,.69,...long?[-1.06,1.06,-1.33,1.33]:[]]){
     cam.yaw=v;const weight=test().k*(1-.13*Math.abs(Math.abs(v)-.43));
     if(weight>best){best=weight;a=v}
    }
    cam.yaw=a
   }
   if(wardStage&&view==='near'&&!top){
    cam.tilt=.96;cam.yaw=W<H?-.95:-.20
   }
   if(!top&&level.stairsOnly&&!stacked()){
    cam.yaw=level.block==='chase'?-.55:level.block==='ascent'?-.29:W<H?.9:.11;
    if(level.block==='ascent')cam.tilt=.67
   }
  }
  let zlo=Infinity,zhi=-Infinity;
  for(const v of fitCache){zlo=Math.min(zlo,v[2]);zhi=Math.max(zhi,v[2])}
  cam.cz=(zlo+zhi)*.5;cam.lock=null;
  const {x,y,k}=test(),d=(y+cam.cz*cam.u)/cam.t;
  cam.cx=x*cam.c+d*cam.s;cam.cy=d*cam.c-x*cam.s;
  cam.x=W/2;cam.y=(head+H-foot)*.5;cam.k=k;cam.base=k;cam.reframe=true;
  queue()
 }
 function pointHere(detail=false){
  if(!inked()||!route)return;
  if(detail){
   foes?.clear();deck?.clear();activePin=null;cam.lock=null;
   if(stacked()){view='trail';arrange();fit(true)}
   cam.k=clamp(Math.max(cam.k,Math.min(W,H)/1260),cam.base*.34,Math.max(1.4,cam.base*9))
  }
  const here=pose(progress).at;
  const [x,y]=project(here,level,33);
  cam.x+=W*.5-x;cam.y+=H*.52-y;cam.reframe=false;dirty=true;
  if(detail){controls();queue()}
 }
 function followTarget(on){
  if(on)pointHere(true);
  pilot.notice(on?'跟随已开启，播放或拖动进度条试试':'跟随已关闭，可自由移动视角')
 }
 function cameraPivot(){
  // Invert the orthographic floor plane at the centre of the visible stage.
  // Keep this point fixed across rotations after panning or pinching.
  if(pilot?.following)return pose(progress).at;
  if(cam.lock&&activePin)return cam.lock;
  const z=pose(progress).at[2],cx=(W/2-cam.x)/cam.k;
  const cy=((H/2-cam.y)/cam.k+(z+offset(level)-cam.cz)*cam.u)/Math.max(.05,cam.t);
  return [cam.cx+cx*cam.c+cy*cam.s,cam.cy-cx*cam.s+cy*cam.c,z]
 }
 function turnNorth(){
  const pivot=cameraPivot(),screen=project(pivot);
  cam.yaw=0;axis();
  const target=project(pivot);cam.x+=screen[0]-target[0];cam.y+=screen[1]-target[1];
  cam.reframe=false;controls();queue()
 }
 function toggleTop(){
  const pivot=cameraPivot(),screen=project(pivot);
  if(!top){cam.lastView=[cam.yaw,cam.tilt];cam.yaw=0;cam.tilt=half;top=true}
  else{[cam.yaw,cam.tilt]=cam.lastView||[-.43,.925];top=false}
  if(stacked()){view='floor';arrange()}
  axis();const to=project(pivot);cam.x+=screen[0]-to[0];cam.y+=screen[1]-to[1];cam.reframe=false;
  if(pilot.following)pointHere();
  controls();queue()
 }
 function phaseButtons(){
  let group=$('walkPhases');
  if(!group){
   group=document.createElement('div');group.id='walkPhases';
   group.setAttribute('role','group');group.setAttribute('aria-label','按遭遇阶段查看点位');
   $('walkSteps').before(group)
  }
  const phases=route.p.foeSections,tag=route.key;
  const special=route.yard?'两处随机落点共用 13 个候选点，单次最多 8 个。':tag==='67-4'?'仍是上一段追来的三角头，没有新增。':tag==='98'?'八角厅和隔栏是同一位三角头。菱形可切换位置。':tag.startsWith('88-')&&route.p.foes.length>1?'同一位首领，菱形是其他出场位置。':'';
  group.hidden=!phases?.length&&!special;
  if(group.hidden){group.replaceChildren();return}
  group.innerHTML=(special?'<span class="storyBrief">'+special+'</span>':'')+(phases?.length?'<b>敌情</b><div class="instantStage"><button type="button" data-wave="-1">整段 <i></i></button>'+phases.map((p,i)=>'<button type="button" data-wave="'+i+'" title="'+esc(p.hint)+'">'+esc(p.title)+' <i></i></button>').join('')+'</div>':'');
  group.onclick=e=>{const x=e.target.closest('[data-wave]');if(x)foes?.wave(+x.dataset.wave)};
  phaseState(foes?.state())
 }
 function phaseState(info){
  const group=$('walkPhases');
  if(!info||!group||group.hidden||info.key!==route?.key)return;
  group.querySelectorAll('button').forEach(b=>{
   const k=+b.dataset.wave,on=info.mode==='route'?k===-1:info.mode==='zone'&&info.phase===k;
   b.setAttribute('aria-pressed',String(on));
   const i=b.querySelector('i');i.textContent=k<0?info.total:info.counts[k]??0;
   if(on&&(b.offsetLeft<b.parentNode.scrollLeft||b.offsetLeft+b.offsetWidth>b.parentNode.scrollLeft+b.parentNode.clientWidth))b.parentNode.scrollLeft=Math.max(0,b.offsetLeft-b.parentNode.clientWidth*.23)
  })
 }
 function orbit(yaw,tilt){
  const pivot=gesture?.pivot||cameraPivot(),at=project(pivot);
  top=false;cam.yaw=yaw;cam.tilt=clamp(tilt,.19,stacked()?1.15:1.51);axis();
  if(cam.reframe&&!gesture)fit();else{const pt=project(pivot);cam.x+=at[0]-pt[0];cam.y+=at[1]-pt[1];cam.reframe=false}
  controls();queue()
 }
 function zoom(value,x=W/2,y=H/2){
  const k=clamp(value,cam.base*.34,Math.max(1.4,cam.base*9)),factor=k/cam.k;
  cam.x=x+(cam.x-x)*factor;cam.y=y+(cam.y-y)*factor;cam.k=k;cam.reframe=false;queue()
 }
 function focus(q){
  pilot?.follow(false);pause();activePin=q;
  if(!q.uid)foes?.clear();
  if(stacked()){view='floor';arrange();fit(true)}
  cam.reframe=false;cam.lock=q.pt;cam.cx=q.pt[0];cam.cy=q.pt[1];cam.cz=q.pt[2];
  cam.x=W/2;cam.y=H*.5;cam.k=clamp(Math.max(cam.k,.26,Math.min(W,H)/1300),.15,1.3);
  if(q.uid){
   if(!top){cam.tilt=clamp(cam.tilt,.59,.86);axis()}
   cam.k=clamp(Math.max(cam.k,Math.min(W,H)/690),.42,1.25);
   if(W<500){cam.y=H*.31+(q.pose==='under'?-26:20)}
   else cam.x=W>=680?W*.61:W*.69
  }
  bookmark();controls();queue()
 }
 function grid(){
  pixels(base);base.clearRect(0,0,W,H);
  const v=stacked()?.52:cam.t,k=clamp(cam.k*290,27,57);
  const cy=H*.55;
  base.save();base.translate(W/2,cy);base.scale(1,v);base.rotate(cam.yaw);
  const n=Math.ceil(Math.hypot(W,H/v)/k);
  base.beginPath();
  for(let i=-n;i<=n;i++){
   base.moveTo(-n*k,i*k);base.lineTo(n*k,i*k);base.moveTo(i*k,-n*k);base.lineTo(i*k,n*k)
  }
  base.lineWidth=.75;base.strokeStyle='#8ec6ac15';base.stroke();base.restore()
 }
 function visible(f){
  const [l,t,r,b]=extent(projectBox(f.bounds).map(v=>project(v,f)));
  return l<W+4&&r>-4&&t<H+cam.k*125+5&&b>-5
 }
 function prism(f,object,lo,hi,palette,detail=true){
  const ctx=base,k=cam.k,c=cam.c,s=cam.s,u=cam.u;
  if(!object.edges.length)return;
  if(u>.03){
   const x0=cam.x+(-cam.cx*c+cam.cy*s)*k,y0=cam.y+((-cam.cx*s-cam.cy*c)*cam.t-(offset(f)+lo-cam.cz)*u)*k;
   const dy=(hi-lo)*k*u;
   pixels(ctx);
   // World rings are oriented, including holes. Only front faces can
   // contribute. Batch them by shade instead of drawing each edge separately.
   const batches=[[],[]];
   for(const e of object.edges){
    const cosine=-e[4]*c+e[5]*s;
    if(cosine<.00001||e[6]*k<.13)continue;
    const x=x0+(e[0]*c-e[1]*s)*k,y=y0+(e[0]*s+e[1]*c)*k*cam.t;
    const a=x0+(e[2]*c-e[3]*s)*k,b=y0+(e[2]*s+e[3]*c)*k*cam.t;
    if(Math.max(x,a)<-1||Math.min(x,a)>W+1||Math.max(y,b)<-1||Math.min(y,b)>H+dy+2)continue;
    batches[e[4]*s+e[5]*c<-.12?0:1].push(x,y,a,b)
   }
   for(let j=0;j<batches.length;j++){
    const data=batches[j];ctx.beginPath();
    for(let i=0;i<data.length;i+=4){
     const x=data[i],y=data[i+1],a=data[i+2],b=data[i+3];
     ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.lineTo(a,b-dy-.4);ctx.lineTo(x,y-dy-.4);ctx.closePath()
    }
    ctx.fillStyle=palette[j+1];ctx.fill();
    if(detail&&k>.115){ctx.lineWidth=.42;ctx.strokeStyle=palette[3];ctx.stroke()}
   }
  }
  ground(ctx,f,hi);ctx.fillStyle=palette[0];ctx.fill(object.flat,'evenodd');
  ctx.lineWidth=(detail?.88:.52)/k;ctx.strokeStyle=palette[3];ctx.stroke(object.flat)
 }
 function stairs(f){
  if(!f.ramps)return;
  const rows=[];
  for(const [x,y,z,a,b,h,width]of f.ramps){
   const dx=a-x,dy=b-y,length=Math.hypot(dx,dy)||1;
   const normal=[dy/length,-dx/length];
   const at=(fraction,w=0)=>[range(x,a,fraction)+w*normal[0],range(y,b,fraction)+w*normal[1],range(z,h,fraction)];
   const count=h===z?1:clamp(Math.round(length/34),3,130);
   for(let i=0;i<count;i++){
    const pa=at(i/count),pb=at((i+1)/count);
    const grow=count===1?0:Math.min(2,length/count*.12),end=i===count-1?width*.47:grow;
    const cut=i===0?width*.47:grow,half=width/2;
    const coords=[[-half,-cut],[-half,length/count+end],[half,length/count+end],[half,-cut]].map(([w,d])=>project([pa[0]+normal[0]*w+dx/length*d,pa[1]+normal[1]*w+dy/length*d,(pa[2]+pb[2])/2],f));
    const drop=(Math.abs(pa[2]-pb[2])+20)*cam.k*cam.u;
    const lower=coords.map(([x,y])=>[x,y+drop]);
    rows.push({coords,lower,depth:(pa[0]*cam.s+pa[1]*cam.c)*cam.u+(pa[2]+offset(f))*cam.t,alt:i%2})
   }
  }
  rows.sort((a,b)=>a.depth-b.depth);pixels(base);
  for(const {coords:p,lower:l,alt} of rows){
   for(let j=0;j<4;j++){
    const i=(j+1)%4;
    if(p[j][0]>p[i][0])face(base,[l[j],l[i],p[i],p[j]],'#8c7957','#68563d',.6)
   }
   face(base,p,alt?'#d9cca9':'#e2d5b8','#806e4e',.75)
  }
 }
 function paintFloor(f,muted){
  if(f.stairsOnly){stairs(f);return}
  if(!visible(f))return;
  const k=cam.k,obj=wardLayer(f),small=k<.045;
  const water=f.block==='Scene_Crossing';
  const slab=water?['#6a9999','#244a4b','#517c7e','#2e5959']:palette.slab;
  const ctx=base;
  ground(ctx,f,-73);ctx.fillStyle='#030e0c33';ctx.fill(obj.base.flat,'evenodd');
  if(obj.apron.edges.length)prism(f,obj.apron,-45,-1,f.name==='庭院'?['#a3ad89','#76805e','#7c8760','#667052']:['#c1b294','#8a7552','#957f57','#826945'],false);
  if(obj.perch.edges.length)prism(f,obj.perch,-56,108,palette.wall);
  prism(f,obj.base,-52,0,slab);
  ground(ctx,f);
  ctx.save();ctx.clip(obj.base.flat,'evenodd');
  const [left,ty,right,bottom]=f.bounds;
  ctx.fillStyle=water?'#519293':'#e9dfc5';ctx.fillRect(left,ty,right-left,bottom-ty);
  if(!muted&&!small){
   ctx.beginPath();
   const jump=water?560:k>.115?100:200;
   for(let j=Math.ceil(left/jump)*jump;j<right;j+=jump){
    if(!water){ctx.moveTo(j,ty);ctx.lineTo(j,bottom)}
   }
   for(let j=Math.ceil(ty/jump)*jump;j<bottom;j+=jump){ctx.moveTo(left,j);ctx.lineTo(right,j)}
   ctx.strokeStyle=water?'#c0f0ec55':'#8068452d';ctx.lineWidth=.64/k;ctx.stroke()
  }
  ctx.fillStyle=water?'#88babc':'#d3b888';ctx.fill(obj.bridge.flat,'evenodd');
  ctx.fillStyle='#adbbb1';ctx.fill(obj.steps.flat,'evenodd');
  if(!muted&&!small){
   ctx.save();ctx.clip(obj.steps.flat,'evenodd');ctx.beginPath();
   for(let y=ty;y<bottom;y+=31){ctx.moveTo(left,y);ctx.lineTo(right,y)}
   ctx.strokeStyle='#63766d';ctx.lineWidth=.7/k;ctx.stroke();ctx.restore()
  }
  if(f.ward&&f===level)wardSurface(f,ctx);
  // Floor contact and a consistent cast shadow, clipped to the level.
  for(const [v,delta,shade] of [[obj.wall,9,'#7a582633'],[obj.prop,16,'#604a2a30'],[obj.wall,31,'#593b1933']]){
   ctx.save();ctx.translate(delta*.51,delta);ctx.fillStyle=shade;ctx.fill(v.flat,'evenodd');ctx.restore()
  }
  ctx.restore();
  if(!muted){
   for(const [x,y,deg,w,kind] of f.doors){
    ctx.save();ctx.translate(x,y);ctx.rotate(deg*pi/180);ctx.fillStyle=kind==='门'?'#9a6c38':'#ac5e36';ctx.fillRect(-w/2,-7,w,14);
    ctx.fillStyle='#eabb6d';ctx.fillRect(-w/2,-4,w,7);ctx.restore()
   }
   prism(f,obj.prop,0,54,palette.prop)
  }
  prism(f,obj.wall,0,muted?70:108,palette.wall,!muted);
  if(f.ward&&f===level)wardWall(f);
  if(f.ramps)stairs(f)
 }
 function levelLink(){
  if(!stacked()||route.branch)return null;
  const transitions=['ladder','stair','drop','lift'];
  const ahead=transitions.includes(route.link);
  const near=neighbour(ahead?1:-1);
  if(!near||(!ahead&&!transitions.includes(near.link)))return null;
  const target=floorOf(near);
  if(target.block!==level.block)return null;
  const a=ahead?project(route.nodes.at(-1),level,33):project(near.nodes.at(-1),target,33);
  const b=ahead?project(near.nodes[0],target,33):project(route.nodes[0],level,33);
  const kind=ahead?route.link:near.link;
  return {a,b,kind,near,target,ahead,title:(ahead?'接 ':'来自 ')+target.name+(ahead?' ›':'')}
 }
 function connector(c){
  const {a,b,kind,ahead}=c,d=dist(a,b);if(d<19)return;
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const ctx=ink;
  if(kind==='ladder'||kind==='stair'){
   const side=[-Math.sin(angle),Math.cos(angle)],g=clamp(.036*d,4.5,11);
   const p=(x,w)=>[range(a[0],b[0],x)+side[0]*w,range(a[1],b[1],x)+side[1]*w];
   for(const w of [-g,g])line(ctx,[p(0,w),p(1,w)],'#776041',2);
   const n=Math.max(3,Math.round(d/10));
   for(let j=0;j<=n;j++)line(ctx,[p(j/n,-g),p(j/n,g)],'#977448',1.7)
  }
  line(ctx,[a,b],'#563a17',5.3);line(ctx,[a,b],'#ffca67',3.1,[7,3]);
  flowRuns.push([[a,b,4,'cross']]);
  dot(ctx,ahead?b:a,5,'#ffcf76','#583918',1.7)
 }
 function landing(c,boxes){
  const anchor=c.ahead?c.b:c.a;
  if(!inside(anchor,6)||dist(c.a,c.b)<28)return;
  const [x,y]=anchor;
  ink.font='bold 12px Body,sans-serif';ink.textBaseline='middle';ink.textAlign='center';
  const width=Math.ceil(ink.measureText(c.title).width+17),height=25;
  for(const [dx,dy]of [[15,-12],[-15-width,-12],[-width/2,c.ahead?16:-41],[-width/2,c.ahead?-41:16],[20,12],[-20-width,-37]]){
   const rect=[Math.round(x+dx),Math.round(y+dy),width,height];
   if(!visibleBox(rect)||boxes.some(q=>intersect(q,rect))||roadIntersects(rect)||hitsBox(c.a,c.b,rect))continue;
   const tail=[clamp(x,rect[0],rect[0]+width),clamp(y,rect[1],rect[1]+height)];
   line(ink,[anchor,tail],'#462e15',2.8);line(ink,[anchor,tail],'#ffcb7c',1.35);
   pill(ink,...rect,6,'#503818','#ffd68e');
   ink.fillStyle='#ffe0a1';ink.fillText(c.title,rect[0]+width/2,rect[1]+height/2+1);
   boxes.push(rect);floorHits.push({rect,key:c.near.key});break
  }
  floorHits.push({rect:[x-8,y-8,16,16],key:c.near.key})
 }
 function previewConnection(c){
  // Show a short, dashed continuation on the facing landing only. Never
  // bridge into a different streamed area or through a scripted cut.
  const {ahead,near,target}=c,other=compile(near);
  const edges=ahead?other.segs:[...other.segs].reverse();
  const pts=[ahead?c.b:c.a];
  let left=Math.min(other.total*.36,1500);
  for(const e of edges){
   const from=ahead?e.a:e.b,to=ahead?e.b:e.a;
   pts.push(project(mix(from,to,Math.min(1,left/e.len)),target,33));
   left-=e.len;if(left<=0)break
  }
  if(pts.length>1){
   line(ink,pts,'#172e26cf',4.2);
   line(ink,pts,'#ffcb7c',2.35,[5,3]);
   if(!ahead)pts.reverse();
   flowRuns.push(pts.slice(1).map((p,i)=>[pts[i],p,3.8,'cross']))
  }
 }
 function drawScene(){
  grid();base.lineJoin='round';base.lineCap='round';
  const floors=[...shown.filter(f=>f!==level),level];
  const drawn=architecture?.draw(floors.map(f=>({id:f.keyName,track:f===level&&!stacked()?route.segs:null,alpha:f===level?1:f.z===level.z?.47:.31,project:v=>project(v,f)})),{w:W,h:H,dpr,c:cam.c,s:cam.s,t:cam.t,u:cam.u,k:cam.k,ward:wardStage,gate:route.mid==='Toluca_Prison_OW_2F'&&['80-2','83-1','84-1'].includes(route.key)?1:route.mid==='LakeviewHotel_OW_2F'&&(route.key!=='107'||current()?.i>=13)?2:0});
  if(!drawn){
   for(const f of shown)if(f!==level){
    base.globalAlpha=f.z===level.z?.52:.27;
    paintFloor(f,true)
   }
   base.globalAlpha=1;paintFloor(level,false);pixels(base)
  }
  projected=route.segs.map(e=>{
   const a=project(e.a,level,33),b=project(e.b,level,33);
   return {...e,p:a,q:b,d:dist(a,b)}
  });
  dirty=false
 }
 function arrow(ctx,p,angle,color,r){
  ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(angle);
  face(ctx,[[r*.83,0],[-r*.68,-r*.76],[-r*.28,0],[-r*.68,r*.76]],color);
  ctx.restore()
 }
 function drawRoute(){
  const [l,r]=stepEnds(),focus=step>0||view==='near'||playing||progress>0;
  const width=clamp(cam.k*20+1.95,stacked()?2.9:3.65,H<385?5.2:7);
  ink.lineJoin='round';ink.lineCap='round';
  const pieces=[],strokes=[];
  for(const e of projected){
   const {p:a,q:b,d}=e;
   const here=focus&&e.start+e.len>l+.001&&e.start<r-.001;
   const gap=e.pair?Math.min(1,cam.k*11):1;
   const w=width*(e.pair?.62+.28*gap:1);
   const col=e.approach?'#ffca71':e.back?'#75bbff':'#62f3c7';
   const id=col+w.toFixed(2)+here;
   if(pieces.at(-1)?.id!==id)pieces.push({id,here,w,col,pair:e.pair,points:[a],fade:e.approach});
   pieces.at(-1).points.push(b);
   strokes.push([a,b,w,e.approach?'cross':e.back?'back':'go'])
  }
  const soft=view==='near';
  for(const v of pieces)if(v.here)line(ink,v.points,'#fff4bcbd',v.w+8);
  for(const v of pieces)line(ink,v.points,soft&&!v.here?'#27453eaa':'#092f2c',v.w+(v.pair?1.9:2.9));
  for(const v of pieces)line(ink,v.points,soft&&!v.here?v.col+'a6':v.col,v.w,v.fade?[7,4]:[]);
  if(focus)for(const v of pieces)if(v.here){
   line(ink,v.points,'#092f2e',v.w+3.1);
   line(ink,v.points,v.col,v.w,v.fade?[7,4]:[]);
   line(ink,v.points,'#fffde7',Math.max(1.2,v.w*.32))
  }
  flowRuns.push(strokes);
  const nearRoute=(x,y,r)=>projected.some(v=>{
   if(Math.max(v.p[0],v.q[0])<x-r||Math.min(v.p[0],v.q[0])>x+r||Math.max(v.p[1],v.q[1])<y-r||Math.min(v.p[1],v.q[1])>y+r)return false;
   const t=clamp(((x-v.p[0])*(v.q[0]-v.p[0])+(y-v.p[1])*(v.q[1]-v.p[1]))/(v.d*v.d||1),0,1);
   return dist([x,y],mix(v.p,v.q,t))<r
  });
  return nearRoute
 }
 const inside=([x,y],pad=0)=>x>=pad&&y>=pad&&x<=W-pad&&y<=H-pad;
 const visibleBox=r=>r[0]>=5&&r[1]>=5&&r[0]+r[2]<=W-5&&r[1]+r[3]<=H-5;
 function hitsBox(a,b,v,edge=2){
  const l=v[0]-edge,t=v[1]-edge,r=v[0]+v[2]+edge,bot=v[1]+v[3]+edge;
  if(Math.max(a[0],b[0])<l||Math.min(a[0],b[0])>r||Math.max(a[1],b[1])<t||Math.min(a[1],b[1])>bot)return false;
  const x=b[0]-a[0],y=b[1]-a[1];
  if(!x||!y)return true;
  const u=(l-a[0])/x,m=(r-a[0])/x,s=(t-a[1])/y,n=(bot-a[1])/y;
  return Math.max(0,Math.min(u,m),Math.min(s,n))<=Math.min(1,Math.max(u,m),Math.max(s,n))
 }
 let leaders=[];
 function roadIntersects(rect){
  if(wardOpen()&&!stacked()&&flowRuns.at(-1)?.some(([a,b])=>hitsBox(a,b,rect,5)))return true;
  const [x,y,w,h]=rect;
  return projected.some(({p:a,q:b})=>{
   const [x0,y0]=a,dx=b[0]-x0,dy=b[1]-y0;
   if(Math.max(x0,b[0])<x-5||Math.min(x0,b[0])>x+w+5||Math.max(y0,b[1])<y-5||Math.min(y0,b[1])>y+h+5)return false;
   if(!(dx&&dy))return true;
   const x1=(x-5-x0)/dx,x2=(x+w+5-x0)/dx,y1=(y-5-y0)/dy,y2=(y+h+5-y0)/dy;
   return Math.max(0,Math.min(x1,x2),Math.min(y1,y2))<=Math.min(1,Math.max(x1,x2),Math.max(y1,y2))
  })
 }
 function compass(occupied){
  if(H<345||W<350)return;
  const px=W-(W>660?40:29),py=H>446?237:H-81;
  const u=[px,py],r=H>446?21:16;
  const a=Math.atan2(-cam.c*cam.t,cam.s);
  ink.save();ink.translate(px,py);ink.rotate(a);
  dot(ink,[0,0],r,'#102721e6','#bcd9c297',.85);
  face(ink,[[r-4,0],[-r*.4,-5],[-r*.17,0],[-r*.4,5]],'#a5f9dc');
  face(ink,[[-r+4,0],[-3,-2],[-3,2]],'#9ba99a');
  ink.restore();
  ink.textBaseline='middle';ink.textAlign='center';ink.font='bold 10px Body,sans-serif';
  ink.strokeStyle='#132820';ink.fillStyle='#f5edd2';ink.lineWidth=2.8;
  const label=[px+(r+6)*Math.cos(a),py+(r+6)*Math.sin(a)];
  ink.strokeText('N',...label);ink.fillText('N',...label);
  occupied.push([px-r-7,py-r-7,r*2+14,r*2+14])
 }
 function label(e,at,mode,blocks,small){
  const pos=steps.indexOf(e),active=step===pos;
  const save=e.action?.type==='save',wait=e.action?.type==='wait';
  const key=e.step==null?save?'存':'Ⅱ':String(e.step+1);
  const color=active?'#ffe199':save?'#ffc7ad':wait?'#ffd38c':e.back?'#c2deff':'#93ffdb';
  const back=active?'#5a3b14':save?'#722820':wait?'#66441b':e.back?'#153451':'#0e3930';
  const tight=small||stacked(),scale=tight?11:12.5;
  ink.font='bold '+scale+'px Body,sans-serif';
  const str=e.label.replace(/^存档 · /,'').replace(/^观察 · /,'');
  const [x,y]=at;
  const h=mode===2?(tight?20:22):(tight?25:28),w=mode===2?h:Math.ceil(ink.measureText(str).width)+h+10;
  const dir=x<W*.48?1:-1;
  let result=null;
  const distances=mode===2?[10,23,39]:tight?[19,33,52,71]:[23,42,66,88,113];
  const dirs=[[dir,0],[-dir,0],[0,-1],[0,1],[dir,-1],[dir,1],[-dir,-1],[-dir,1]];
  for(const reach of distances){
   for(const [nx,ny]of dirs){
    const a=nx&&ny?.76:1;
    const tx=Math.round(x+nx*a*reach+(nx-1)*w/2),ty=Math.round(y+ny*a*reach+(ny-1)*h/2);
    const rect=[tx,ty,w,h];
    if(!visibleBox(rect)||blocks.some(v=>intersect(rect,v,3)))continue;
    const tail=[clamp(x,tx,tx+w),clamp(y,ty,ty+h)];
    if(roadIntersects(rect)||leaders.some(([u,v])=>hitsBox(u,v,rect)))continue;
    if(blocks.some(v=>v[2]>18&&!contains(v,x,y,2)&&hitsBox(at,tail,v,1)))continue;
    let penalty=reach+(!nx?2:0)+(ny&&nx?4:0);
    for(const v of blocks)if(contains(v,(tail[0]+x)/2,(tail[1]+y)/2,1))penalty+=25;
    if(!result||result.penalty>penalty)result={rect,tail,penalty}
   }
   if(result&&result.penalty<reach+20)break
  }
  if(!result)return false;
  const {rect,tail}=result,[tx,ty]=rect;
  blocks.push(rect);leaders.push([at,tail]);hits.push({rect,index:pos});
  line(ink,[at,tail],'#192d25',2.85);line(ink,[at,tail],color,1.25);
  dot(ink,at,active?4.2:3.3,back,color,1.25);
  pill(ink,...rect,mode===2?7:5,back,color,active?1.6:1.1);
  ink.textAlign='center';ink.textBaseline='middle';
  if(mode===2){ink.fillStyle=color;ink.fillText(key,tx+h/2,ty+h/2+.5)}
  else{
   pill(ink,tx+3,ty+3,h-6,h-6,3,color);
   ink.fillStyle=back;ink.fillText(key,tx+h/2,ty+h/2+.6);
   ink.textAlign='left';ink.fillStyle=color;ink.fillText(str,tx+h+2,ty+h/2+.4)
  }
  return true
 }
 function floorTabs(blocks){
  if(!stacked())return;
  const levels=[...new Set(shown.map(f=>f.lift))].sort((a,b)=>b-a);
  let last=43;
  for(const z of levels){
   const options=shown.filter(f=>f.lift===z),f=options.includes(level)?level:options[0];
   const [l,t,r,b]=extent(projectBox(f.bounds).map(v=>project(v,f)));
   const on=f===level;
   const str=W<580?f.name.split(' ').at(-1):f.name;
   ink.font='bold 12px Body,sans-serif';ink.textBaseline='middle';ink.textAlign='center';
   const w=Math.ceil(ink.measureText(str).width)+19;
   const x=Math.max(8,Math.min(W-w-10,l-w-15)),y=clamp((t+b)/2-11,Math.min(H-40,last+4),Math.max(last+4,H-56));
   const rect=[x,y,w,25];
   if(y+26>H-36||y>H||r<0||b<-30||l>W||blocks.some(b=>intersect(b,rect)))continue;
   last=y+25;blocks.push(rect);
   floorHits.push({rect,f});
   pill(ink,...rect,6,on?'#9af1d2':'#162e28f5',on?'#caffe6':'#718f82');
   ink.fillStyle=on?'#123931':'#e2eee2';ink.fillText(str,x+w/2,y+13)
  }
 }
 function routeLabels(blocks){
  const tiny=W<620||H<385,compact=stacked()||H<278;
  const here=pose(progress);
  const point=project(here.at,level,33);
  const candidates=steps.map((e,i)=>({e,i,at:project(pose(e.at).at,level,33)})).filter(q=>inside(q.at,1.5));
  const shown=new Set();
  for(const t of candidates){
   const [x,y]=t.at,save=t.e.action?.type==='save';
   const r=save?4:3;
   if(save)pill(ink,x-r,y-r,2*r,2*r,1,'#a82521','#ffeed6',1);
   else dot(ink,t.at,r,'#143831',t.e.back?'#c0ddff':'#a7ffdd',1.25);
   hits.push({rect:[x-5,y-5,10,10],index:t.i,anchor:true});
   blocks.push([x-r-2,y-r-2,2*r+4,2*r+4])
  }
  blocks.push([point[0]-12,point[1]-12,24,24]);
  const next=step+1;
  const priority=j=>j===step?-30:j===next?-20:j===steps.length-1?-17:j===0?-16:j===step-1?-11:steps[j].action?-6:Math.abs(step-j);
  const ranked=candidates.sort((a,b)=>priority(a.i)-priority(b.i));
  const allowed=compact?2:view==='near'?3:tiny?4:Math.min(12,Math.max(5,Math.floor(W*H/70000)));
  let n=0;
  for(const {e,i,at} of ranked){
   if(n>=allowed||view==='near'&&Math.abs(i-step)>1)continue;
   if(label(e,at,1,blocks,tiny)){n++;shown.add(i)}
  }
  if(!compact&&view!=='near')for(const {e,i,at}of ranked){
   if(shown.has(i)||n>=(tiny?8:16))continue;
   if(label(e,at,2,blocks,tiny))n++
  }
  if(names&&!compact&&cam.k>.072){
   const fs=clamp(cam.k*67,10.5,15);
   ink.font='600 '+fs+'px Body,sans-serif';ink.textAlign='center';ink.textBaseline='middle';
   for(const [a,b,t]of level.labels){
    const [x,y]=project([a,b],level,5);if(!inside([x,y],20))continue;
    const w=ink.measureText(t).width+7;
    const rect=[x-w/2,y-fs*.78,w,fs*1.56];
    if(!visibleBox(rect)||blocks.some(q=>intersect(q,rect,4))||roadIntersects(rect))continue;
    blocks.push(rect);ink.strokeStyle='#f7edd2e8';ink.lineWidth=2.8;ink.strokeText(t,x,y);ink.fillStyle='#544638';ink.fillText(t,x,y)
   }
  }
  if(inside(point,-10)&&!(activePin&&(deck.selected||foes?.selected))){
   const p=project(here.e.a,level,33),q=project(here.e.b,level,33);
   const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
   const r=tiny?9:11;
   dot(ink,point,r+1,'#0b2624','#fffde4',1.5);
   arrow(ink,point,angle,'#fffced',r*.92)
  }
 }
 function latches(blocks){
  for(const [j,x,y,,horizontal]of route.unlocks||[]){
   const at=route.marks[route.ix[j]],ready=progress>=at-.0001;
   const [u,v]=project([x,y],level,45);
   if(!inside([u,v],5))continue;
   const vgate=d=>project(horizontal?[x+d,y]:[x,y+d],level,14);
   const a=vgate(-73),b=vgate(73);
   if(!ready){
    line(ink,[a,b],'#542f15',4.3);line(ink,[a,b],'#f0a25d',2.5)
   }
   pill(ink,u-7,v-8,14,16,3,ready?'#275a44':'#824010','#fff3d2',1.1);
   if(ready)line(ink,[[u-4,v],[u-1,v+3],[u+4,v-3]],'#affece',1.8);
   else{
    ink.beginPath();ink.arc(u,v-2,2.6,pi,2*pi);ink.lineWidth=1.6;ink.strokeStyle='#ffebc4';ink.stroke();
    pill(ink,u-3.5,v-2,7,6,1,'#ffebc4')
   }
   blocks.push([u-8,v-8,16,16]);
   hits.push({rect:[u-8,v-8,16,16],index:steps.findIndex(t=>t.i===j)})
  }
 }
 function overlayFrame(){
  pixels(ink);ink.clearRect(0,0,W,H);hits=[];floorHits=[];leaders=[];flowRuns=[];
  const small=H<340;
  const blocks=[[0,0,W,small?39:55],[0,H-(small?42:56),W,56],[W-62,0,62,small?165:220]];
  const vertical=levelLink();
  if(vertical){previewConnection(vertical);connector(vertical)}
  const nearRoute=drawRoute();
  if(!stacked()&&cam.k>.069){
   const doorPoints=[];
   for(const gate of route.gates){
    if(gate.kind==='门'&&cam.k<.12)continue;
    const pos=pose(gate.at),p=project(pos.at,level,33);
    if(!inside(p,8)||doorPoints.some(a=>dist(a,p)<20)||steps.some(v=>Math.abs(gate.at-v.at)*cam.k<10))continue;
    doorPoints.push(p);
    const a=project(pos.e.a),b=project(pos.e.b),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const nx=Math.sin(angle),ny=-Math.cos(angle);
    for(const j of [-1,1]){
     const points=[5,8.5].map(d=>[p[0]+nx*j*d,p[1]+ny*j*d]);
     line(ink,points,'#5c3b10',3.5);line(ink,points,'#ffd580',1.7)
    }
   }
  }
  blocks.push(...deck.paint(ink,q=>project(q.pt),W,H,cam.k,{minimal:stacked(),path:nearRoute}));
  if(foes)blocks.push(...foes.paint(ink,q=>project(q.pt),cam.yaw,cam.tilt,cam.k,W,H,stacked()));
  wardOverlay(blocks);latches(blocks);compass(blocks);floorTabs(blocks);if(vertical)landing(vertical,blocks);routeLabels(blocks);
  if(!deck.selected&&!foes?.selected)activePin=null;
  belt?.update(W,H,dpr,flowRuns,blocks)
 }
 function queue(repaint=true){
  if(!inked())return;
  if(repaint)dirty=true;
  if(!raf)raf=requestAnimationFrame(draw)
 }
 function draw(now){
  raf=0;if(!inked()||!W||!H)return;
  if(playing){
   const dt=last?Math.min(90,now-last):0;last=now;
   const speed=+$('walkSpeed').value||1;
   if(delay>0)delay=Math.max(0,delay-dt*speed);
   else if(progress>=route.total-.0001){
    const next=neighbour(1);
    if(chain&&next&&!route.branch)load(next.key,null,true);
    else pause()
   }else{
    const duration=clamp(route.total*2.35,8500,48000);
    let s=Math.min(route.total,progress+dt*speed*route.total/duration);
    const stop=steps.find(t=>t.at>progress+.00001&&t.at<=s);
    if(stop){
     s=stop.at;
     delay=stop.action?1800:600;
     if(stop.action&&state.dwell==='manual')pause();
     if(stop.action&&state.dwell==='notify')delay=500
    }
    setProgress(s);
    if(progress>=route.total-.0001)delay=1250
   }
  }
  if(dirty)drawScene();
  overlayFrame();
  if(playing)queue(false)
 }
 function clear(){contacts.clear();gesture=null}
 function resize(force=false){
  if(!inked())return;
  const r=stage.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2.3,Math.sqrt(5700000/Math.max(1,r.width*r.height)));
  if(!r.width||!r.height||!force&&r.width===W&&r.height===H&&ratio===dpr)return;
  const snapshot=!force&&cam&&W&&H&&!cam.reframe&&!activePin?{pivot:cameraPivot(),scale:cam.k,yaw:cam.yaw,tilt:cam.tilt}:null;
  clear();W=r.width;H=r.height;dpr=ratio;
  for(const canvas of [solid,overlay]){
   canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
  }
  arrange();fit(true);
  if(snapshot){
   cam.yaw=snapshot.yaw;cam.tilt=snapshot.tilt;axis();
   cam.k=clamp(snapshot.scale,cam.base*.34,Math.max(1.4,cam.base*9));
   const [x,y]=project(snapshot.pivot);cam.x+=W*.5-x;cam.y+=H*.5-y;cam.reframe=false;
   queue()
  }
  if(foes?.selected)focus(foes.selected);else if(deck.selected)focus(deck.selected);else if(pilot?.following)pointHere();
  if(!force)controls()
 }
 function bookmark(){
  const t=current();
  if(!t)return;
  const here=foes?.selected?foes.link:deck.selected?{pin:deck.selected.id}:wardStage?{}:t;
  FloorTour.bookmark(route.key,wardStage?{...here,ward:wardStage}:here)
 }
 function controls(){
  if(!inked())return;
  for(const k of ['Trail','Near','Floor','Stack'])pressed('walk'+k,view===k.toLowerCase());
  $('walkStack').hidden=layers().length<2;
  $('walkGold').textContent=stacked()?'换层':wardOpen()?'补给支路':'通行点';
  pressed('walkNames',names);pressed('walkTop',top);pressed('walkPan',pan);pressed('walkAuto',chain);
  $('walkNames').hidden=!level.labels.length||stacked();
  $('walkGesture').textContent=pan?'拖动平移　滚轮或双指缩放':'拖动旋转　滚轮或双指缩放';
  $('walkPlay').textContent=playing?'Ⅱ　暂停':progress>=route.total-.001?'▶　重播':progress>0?'▶　继续':'▶　播放';
  $('walkPlay').setAttribute('aria-pressed',String(playing));
  $('walkBefore').disabled=!neighbour(-1);$('walkAfter').disabled=!neighbour(1);
  $('walkPrev').disabled=step===0&&!neighbour(-1);$('walkNext').disabled=step===steps.length-1&&!neighbour(1)&&progress===route.total;
  $('walkAuto').disabled=!!route.branch||!neighbour(1);
  pilot?.sync(pan,top,cam.yaw);
  if(current())pilot?.setIndex(step,steps.length);
  $('walkScene').dataset.view=view;
  $('walkScene').setAttribute('aria-label',level.name+'。拖动'+(pan?'平移':'旋转')+'，双指平移或缩放。')
 }
 function pause(){
  playing=false;delay=0;last=0;
  if(inked())controls()
 }
 function fitMode(v,reset=false){
  if(!inked())return;
  pilot?.follow(false);foes?.clear();deck.clear();activePin=null;clear();cam.lock=null;view=v;
  if(reset){pan=false;top=false}
  if(stacked())top=false;
  arrange();fit(true);controls();bookmark()
 }
 function header(){
  const f=level,raw=route,p=route.p;
  $('walkTitle').textContent=p.name;
  $('walkMeta').textContent='第 '+p.ch+' 章　/　'+model.name+'　·　'+f.name;
  $('walkCounter').textContent=route.yard?'落点 · '+(route.branch===4?'西侧':'东侧'):route.branch?'补给支路 '+route.branch:'段落 '+pad(index+1)+' / '+pad(area().length);
  $('walkRoute').value=route.key;
  $('walkRoute').title=p.name;
  const next=neighbour(1);
  const list=model.sections.filter(v=>v.branch&&v!==route&&v.key!==route.key&&(v.yard?raw.key==='87'||raw.key==='87-1'||route.yard:raw.key==='92-1'&&v.branch===1||raw.key==='100-1'&&v.branch>=2));
  const choices=Object.entries(model.floors).filter(([mid])=>model.sections.some(r=>r.mid===mid&&!r.branch)||(mid===raw.mid&&raw.branch));
  pilot?.layout(choices.map(([id,f])=>({id,title:f.name})),route.mid);
  const dest=next&&(route.yard?'返回绞刑架':route.branch?'回到魔方':next.mid!==raw.mid?floorOf(next).name+' · '+page(next).tags[0].label:page(next).name);
  $('walkEnd').innerHTML=(list.length?'<div class="walkExtra">'+list.map(v=>'<button type="button" data-goto="'+v.key+'">'+esc(v.yard?('选错绳·'+(v.branch===4?'西':'东')):floorOf(v).name)+' ↗</button>').join('')+'</div>':'')+
   (next?'<button type="button" class="walkContinue" data-goto="'+next.key+'"><b>'+esc(route.branch?'主线':actions[raw.link]||'下段')+'</b><span>'+esc(dest)+'</span> ›</button>':'<div class="walkFinish">本区最后一段</div>');
  const stepsBox=$('walkSteps');
  stepsBox.innerHTML=steps.map((t,i)=>{
   const kind=t.action?.type||(t.back?'back':'go');
   const icon=t.step==null?(kind==='save'?'存':'Ⅱ'):pad(t.step+1);
   return '<button type="button" data-event="'+i+'" data-tone="'+kind+'"><i>'+icon+'</i><span>'+esc(t.label)+'</span>'+(kind==='back'?'<small>折返</small>':t.action&&t.step!=null?'<small>'+(kind==='save'?'存档':'观察')+'</small>':'')+'</button>'
  }).join('');
  stepsBox.scrollLeft=stepsBox.scrollTop=0
 }
 function setStep(i,keepCamera=false){
  step=clamp(i,0,steps.length-1);
  const t=current(),p=route.p;
  const help=t.note||t.action?.note||(t.action?.type==='save'?'在'+t.action.place+'的红色方块存档。':'');
  const action=route.gates.find(q=>q.action&&q.i===t.i)?.action;
  const hint=help||(step===0&&p.sceneBreak?p.sceneBreak:'')||p.tip;
  const prefixNote=!help&&action&&action!==t.label&&action!==help&&!hint.includes(action)?'<b>'+esc(action)+'</b>　':'';
  const prefix=t.step!=null?'步骤 '+pad(t.step+1)+' / '+pad(p.tags.length):t.action.type==='save'?'沿途存档':'等待巡逻';
  $('walkStatus').textContent=prefix+'　·　'+(t.back?'折返':level.name);
  $('walkCurrent').textContent=t.label;
  const note=(route.note&&route.note!==hint?'<small>'+esc(route.note)+'</small>':'');
  $('walkHint').innerHTML=prefixNote+esc(hint.replace(/\{(\w+)\}/g,(_,k)=>answer(k)))+note;
  if(wardStage){
   const [title,tip]=roomHints[wardStage-1];
   $('walkHint').textContent=tip;
   $('walkStatus').textContent='隔间预览　·　'+title
  }
  $('walkHint').scrollTop=0;
  const box=$('walkSteps'),spot=box.children[step];
  for(const b of box.children){
   if(b===spot)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
  }
  if(spot){
   const a=spot.getBoundingClientRect(),b=box.getBoundingClientRect();
   if(a.top<b.top||a.bottom>b.bottom)box.scrollTop+=(a.top+a.bottom-b.top-b.bottom)/2;
   if(a.left<b.left||a.right>b.right)box.scrollLeft+=(a.left+a.right-b.left-b.right)/2
  }
  if(view==='near'&&!pilot?.following&&!keepCamera){const preserve=!cam.reframe;arrange();fit(!preserve);if(preserve)cam.reframe=false}
  bookmark();controls()
 }
 function setProgress(s,forced){
  if(wardStage&&s<route.total-.0001)closeWard();
  progress=clamp(s,0,route.total);
  if(route.p.foeSections?.length){
   let vertex=0;
   for(const section of route.p.foeSections)if(progress+.0001>=route.marks[route.ix[section.start]])vertex=section.start;
   foes?.at(vertex)
  }
  const where=forced??steps.reduce((i,t,j)=>t.at<=progress+.0001?j:i,0);
  if(where!==step)setStep(where);
  const seek=$('walkSeek');seek.value=Math.round(progress/route.total*10000);
  seek.setAttribute('aria-valuetext',current().label+'，'+Math.round(progress/route.total*100)+'%');
  // Manual zoom is retained while the marker moves. Pan only as the marker
  // reaches the viewport margin. Whole route playback normally needs no pan.
  if(pilot?.following&&!gesture)pointHere();
  else if(playing&&!gesture&&!cam.reframe){
   const [x,y]=project(pose(progress).at,level,33);
   const dx=clamp(x,W*.19,W*.81)-x,dy=clamp(y,H*.22,H*.78)-y;
   if(dx||dy){cam.x+=dx;cam.y+=dy;dirty=true}
  }
  queue(false)
 }
 function jump(i){
  pause();foes?.clear();deck.clear();activePin=null;
  if(i<0||i>=steps.length){
   const go=neighbour(i<0?-1:1);
   if(go)load(go.key,i<0&&!route.branch?{end:true}:null);
   else setProgress(i<0?0:route.total);
   return
  }
  if(route.key==='54'&&i===steps.length-1){openWard(1);return}
  setProgress(steps[i].at,i);
  if(pilot?.following){pointHere()}
  else if(view!=='near'){
   const [x,y]=project(pose(progress).at,level,33);
   if(x<52||x>W-60||y<68||y>H-62){cam.x+=W/2-x;cam.y+=H/2-y;cam.reframe=false;queue()}
  }else if(cam.reframe){arrange();fit(true)}
  bookmark();controls()
 }
 function play(){
  if(!inked())return;
  if(playing){pause();return}
  if(deck.selected||foes?.selected)fitMode('trail',true);
  foes?.visible(false);foes?.clear();
  deck.visible(false);deck.clear();activePin=null;
  if(progress>=route.total-.001)jump(0);
  playing=true;delay=last=0;if(view==='near'&&!pilot?.following){arrange();fit(true)}controls();queue(false)
 }
 function points(){
  const all=level.pins.map(([id,x,y,z,place])=>{
   const q=BOOK.points[id];
   if(q.cubePhoto&&route.key!=='100-1'||q.cemetery&&route.key!=='102')return null;
   const east=level.ward?.east.includes(id),sealed=east&&!wardOpen();
   return {id,pt:[x,y,z],room:level.name,detail:sealed?'I7 撞墙后':place===level.name?'':place,
    reveal:sealed?wardInventory:null,note:east?'等首领撞开东墙，从北段缺口进入。':''
   }
  }).filter(Boolean);
  deck.update(all,level.name+' · 物资与收藏')
 }
 function load(key,where=null,run=false){
  lastTap=null;clear();last=0;playing=run;delay=run?1050:0;activePin=null;
  const raw=model.sections.find(s=>s.key===key)||model.sections[0];
  index=area().indexOf(raw);route=compile(raw);level=floorOf(raw);steps=route.events;
  body.dataset.route=raw.key;
  wardStage=raw.key==='54'&&[1,2,3].includes(where?.ward)?where.ward:0;
  if(wardStage)view='near';
  cam={yaw:-.4,tilt:.91,cx:0,cy:0,cz:0,x:0,y:0,k:1,base:1};
  if(stacked()&&layers().length<2)view='trail';
  if(!run)stage.focus({preventScroll:true});
  deck.visible(false);header();levelChanged();phaseButtons();
  let j=where?.end?steps.length-1:steps.findIndex(t=>where?.step!=null?t.step===where.step:where?.stop!=null?t.stop===where.stop:false);
  j=wardStage?steps.length-1:Math.max(0,j);
  step=j;resize(true);step=-1;
  if(where?.fraction>0)setProgress(route.total*where.fraction);else setProgress(where?.end?route.total:steps[j].at,j);
  if(pilot.following)pointHere(true);
  if(where?.foe>=0)foes.focusById(where.foe,where.slot);
  else if(where?.pin>=0)deck.focus(where.pin);
  controls();bookmark();queue();
  if(where?.studio&&foes.selected)foes.studio(where.look)
 }
 function open(data,key,where){
  model=AtlasPilot.decorate(data);
  for(const [id,f] of Object.entries(model.floors))f.keyName=id;
  pan=top=playing=false;chain=state.auto!==false;names=true;
  view=where?.step>0||where?.stop!=null?'near':'trail';
  $('walkSpeed').value=String(state.speed||1);if(!$('walkSpeed').value)$('walkSpeed').value='1';
  deck=PinDeck.deck(stage,$('walkPins'),()=>queue(false),focus,()=>{activePin=null;if(inked()&&current())bookmark()});
  foes=FoeDeck.mount(stage,$('walkFoes'),{
   phaseState,progress:()=>route?.total?progress/route.total:0,hash:()=>root.dataset.anchor,redraw:()=>queue(false),pause,focus,home:()=>fitMode('trail',true),release:()=>{activePin=null;if(inked()&&current())bookmark()},
   closePins:()=>{deck.visible(false);deck.clear()},
   phase:section=>{
    pause();foes.clear();deck.clear();foes.visible(false);
    const stages=route.p.foeSections,index=stages.indexOf(section);
    const at=route.marks[route.ix[section.start]],next=stages[index+1];
    const end=next?route.marks[route.ix[next.start]]:Infinity;
    // Toggling the current phase should filter in place, not step back to
    // the previous room. Another phase opens its first actual instruction.
    if(progress+.0001>=at&&progress+.0001<end){controls();bookmark();return}
    const start=steps.find(t=>t.at+.0001>=at&&t.at+.0001<end);
    const following=pilot.following;
    fitMode('trail',true);setProgress(start?.at??at);
    if(following)pilot.follow(true,true);
    controls();bookmark()
   }
  });
  belt=RouteBelt.create(stage,$('walkBelt'),$('walkSpeed'));
  pilot=AtlasPilot.mount(root,{
   refresh:()=>queue(),retry:()=>architecture.retry(),risk:()=>route.p.risk,track:followTarget,north:turnNorth,
   pan:v=>{pan=v;controls()},pause,locate:()=>pointHere(true),floor:mid=>{pause();selectFloor(model.floors[mid])},
   nudge:(x,y)=>{cam.x+=x*44;cam.y+=y*44;cam.reframe=false;queue()},anchor:()=>root.dataset.anchor
  });
  architecture=SceneAtlas.mount(stage,()=>queue(),pilot.statusChange);
  const menu=arr=>arr.map(s=>'<option value="'+s.key+'">'+esc(number(s.key)+'　'+floorOf(s).name+'　'+page(s).name)+'</option>').join('');
  const extra=model.sections.filter(s=>s.branch);
  $('walkRoute').innerHTML=menu(area())+(extra.length?'<optgroup label="可选支路">'+menu(extra)+'</optgroup>':'');
  load(key,where)
 }
 function close(){
  playing=false;last=0;clear();cancelAnimationFrame(raf);raf=0;
  pilot?.close();pilot=null;
  architecture?.close();architecture=null;
  belt?.close();belt=null;foes?.close();foes=null;flowRuns=[];
  deck?.close();deck=null;model=route=level=null;fitCache=[];W=H=0;hits=[];floorHits=[];projected=[];shown=[];
  for(const c of [solid,overlay]){c.width=1;c.height=1}
 }
 function selectFloor(f){
  if(f===level){fitMode('floor');return}
  const next=area().filter(q=>floorOf(q)===f).sort((a,b)=>{
   const diff=q=>{const n=area().indexOf(q)-index;return Math.abs(n)+(n<0?.3:0)};
   return diff(a)-diff(b)
  })[0];
  if(next)load(next.key)
 }
 function xy(e){
  const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]
 }
 function anchor(){
  const [a,b]=contacts.values();
  if(!a){gesture=null;return}
  gesture={pivot:cameraPivot(),at:b?mix(a.p,b.p,.5):a.p,gap:b?dist(a.p,b.p):0,cam:{...cam},drag:!!b||a.drag}
 }
 stage.addEventListener('pointerdown',e=>{
  if(!inked()||e.button>2)return;
  e.preventDefault();stage.setPointerCapture(e.pointerId);
  const p=xy(e);
  contacts.set(e.pointerId,{p,begin:p,drag:pan||e.shiftKey||e.button>0,moved:false});
  if(contacts.size>1)for(const t of contacts.values())t.moved=true;
  anchor()
 });
 stage.addEventListener('pointermove',e=>{
  if(!inked())return;
  const v=contacts.get(e.pointerId),p=xy(e);
  if(!v||!gesture){if(!contacts.size&&e.pointerType==='mouse'){
    if(foes?.point(...p))deck.point(-999,-999);else deck.point(...p)
   }return}
  v.p=p;
  if(!v.moved&&dist(p,v.begin)<(e.pointerType==='touch'?6:3))return;
  v.moved=true;
  const [a,b]=contacts.values(),target=b?mix(a.p,b.p,.5):a.p;
  const dx=target[0]-gesture.at[0],dy=target[1]-gesture.at[1],orig=gesture.cam;
  if(b&&gesture.gap>1){
   pilot.follow(false);
   cam.k=clamp(orig.k*dist(a.p,b.p)/gesture.gap,cam.base*.34,Math.max(1.4,cam.base*9));
   cam.x=target[0]+(orig.x-gesture.at[0])*cam.k/orig.k;
   cam.y=target[1]+(orig.y-gesture.at[1])*cam.k/orig.k;
   cam.reframe=false;queue()
   if(cam.k<=cam.base*.34||cam.k>=Math.max(1.4,cam.base*9))anchor()
  }else if(gesture.drag){pilot.follow(false);cam.reframe=false;cam.x=orig.x+dx;cam.y=orig.y+dy;queue()}
  else orbit(orig.yaw-dx*pi/Math.max(260,W*.71),orig.tilt-dy/Math.max(195,H*.61))
 });
 function end(e){
  const a=contacts.get(e.pointerId);if(!a)return;
  const multi=contacts.size>1;
  contacts.delete(e.pointerId);
  if(multi)for(const q of contacts.values()){q.moved=true;q.drag=true}
  anchor();
  if(e.type!=='pointerup'||a.moved||!inked()||e.button!==0)return;
  const [x,y]=xy(e),touch=e.pointerType!=='mouse';
  const label=hits.find(t=>!t.anchor&&contains(t.rect,x,y,touch?3:0));
  if(label){if(label.ward)openWard(label.ward);else jump(label.index);return}
  const level=floorHits.find(t=>contains(t.rect,x,y,2));
  if(level){if(level.key)load(level.key);else selectFloor(level.f);return}
  if(foes?.tap(x,y,touch)||deck.tap(x,y,touch))return;
  const stop=hits.find(t=>contains(t.rect,x,y,touch?5:2));
  if(stop)jump(stop.index);
  else{if(touch)doubleZoom(x,y);bookmark()}
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,end);
 for(const event of ['contextmenu','gesturestart','gesturechange','touchmove'])stage.addEventListener(event,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
 let lastTap=null;
 function doubleZoom(x,y){
  const now=performance.now();
  if(lastTap&&now-lastTap.at<330&&dist(lastTap.xy,[x,y])<25){
   pilot.follow(false);zoom(cam.k*1.55,x,y);lastTap=null
  }else lastTap={at:now,xy:[x,y]}
 }
 stage.addEventListener('dblclick',e=>{
  if(!inked()||e.sourceCapabilities?.firesTouchEvents||e.pointerType==='touch')return;
  const p=xy(e);if(hits.some(h=>contains(h.rect,...p,3)))return;
  pilot.follow(false);zoom(cam.k*1.55,...p)
 });
 stage.addEventListener('wheel',e=>{
  if(!inked())return;e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?19:e.deltaMode===2?H*.4:1);
  const k=cam.k*Math.exp(-clamp(delta,-220,220)*(e.ctrlKey?.009:.002));
  if(pilot.following)zoom(k,W*.5,H*.52);else zoom(k,...xy(e))
 },{passive:false});
 stage.addEventListener('pointerleave',()=>{deck?.point(-999,-999);foes?.point(-999,-999)});
 root.addEventListener('keydown',e=>{
  if(!inked()||e.target.closest('button,select,input')||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft')orbit(cam.yaw-.14,cam.tilt);
  else if(e.key==='ArrowRight')orbit(cam.yaw+.14,cam.tilt);
  else if(e.key==='ArrowUp')orbit(cam.yaw,cam.tilt+.1);
  else if(e.key==='ArrowDown')orbit(cam.yaw,cam.tilt-.1);
  else if(e.key===' ')play();
  else if(e.key==='+'||e.key==='=')zoom(cam.k*1.22);
  else if(e.key==='-')zoom(cam.k/1.22);
  else if(e.key==='Home')fitMode('trail',true);
  else if(e.key==='PageDown')jump(step+1);
  else if(e.key==='PageUp')jump(step-1);else return;
  e.preventDefault()
 });
 $('walkClose').onclick=()=>FloorTour.leave();
 $('walkFlat').onclick=()=>FloorTour.flat(route.key,current(),foes?.selected||deck.selected);
 $('walkPins').addEventListener('click',()=>{foes?.visible(false);foes?.clear()});
 $('walkRoute').onchange=e=>load(e.target.value);
 for(const [id,n]of [['walkBefore',-1],['walkAfter',1]])$(id).onclick=()=>{const q=neighbour(n);if(q)load(q.key)};
 $('walkSteps').onclick=e=>{const q=e.target.closest('[data-event]');if(q)jump(+q.dataset.event)};
 $('walkEnd').onclick=e=>{
  const state=e.target.closest('[data-ward]');
  if(state){openWard(+state.dataset.ward);return}
  const q=e.target.closest('[data-goto]');if(q)load(q.dataset.goto)
 };
 for(const k of ['Trail','Near','Floor','Stack'])$('walk'+k).onclick=()=>fitMode(k.toLowerCase());
 $('walkReset').onclick=()=>fitMode('trail',true);
 $('walkIn').onclick=()=>zoom(cam.k*1.26);
 $('walkOut').onclick=()=>zoom(cam.k/1.26);
 $('walkTop').onclick=toggleTop;
 $('walkPan').onclick=()=>{pan=true;controls()};
 $('walkNames').onclick=()=>{names=!names;controls();queue(false)};
 $('walkAuto').onclick=()=>{chain=!chain;controls()};
 $('walkPrev').onclick=()=>jump(step-1);
 $('walkNext').onclick=()=>jump(step+1);
 $('walkPlay').onclick=play;
 $('walkSeek').oninput=e=>{pause();foes?.clear();deck.clear();setProgress(+e.target.value*route.total/10000);controls();bookmark()};
 new ResizeObserver(()=>resize()).observe(stage);
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();pause()}});
 return {open,close,dismiss:()=>foes?.dismiss()||deck?.dismiss()}
})();
