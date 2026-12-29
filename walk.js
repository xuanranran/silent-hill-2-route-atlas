'use strict';
// Door positions are in scene units, not screen units. The renderer uploads
// one reusable dynamic mesh and only rebuilds it when a door actually changes.
window.DoorGeometry=(()=>{
 const quads=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[0,3,2,1]];
 const lerp=(a,b,f)=>a+(b-a)*f;
 function pose(t,f){
  const p=t.pivot,slide=t.rail,orig=t.initial||0;
  let angle=orig;
  if(!slide&&f>0){
   if(t.swing&&t.open!=null)angle=lerp(orig,t.open,f);
   else if(t.swing&&Math.abs(orig)>55)angle=orig;
   // The base class does not always serialize the final angle. Leave a
   // clear passage on use rather than inventing a hinge travel direction.
   else if(f>.70)return null
  }
  const a=(t.deg+angle)*Math.PI/180;
  return {c:Math.cos(a),s:Math.sin(a),x:p[0]+(slide?.[0]||0)*f,y:p[1]+(slide?.[1]||0)*f,z:t.z+(slide?.[2]||0)*f}
 }
 function part(dst,t,frame,mat,seed,along,across,bottom,w,d,h){
  const {c,s,x,y,z}=frame;
  const a=t.j+along,b=across;
  const xx=x+c*a-s*b,yy=y+s*a+c*b,low=z+bottom;
  const corners=[[0,0],[w,0],[w,d],[0,d]].map(([u,v])=>[xx+c*u-s*v,yy+s*u+c*v]);
  for(const quad of quads){
   for(const i of [quad[0],quad[1],quad[2],quad[2],quad[3],quad[0]]){
    const xy=corners[i%4];dst.push(xy[0],xy[1],i>=4?low+h:low,mat,seed)
   }
  }
 }
 function panel(dst,t,frame,k){
  const {w,d,h}=t,half=d*.5;
  const add=(m,x,y,z,width,depth,height)=>part(dst,t,frame,m,k,x,y,z,width,depth,height);
  if(t.bars){
   const n=Math.max(3,Math.round((w-11)/12));
   for(const y of [0,w-6])add(27,y,-half,0,6,d,h);
   for(let i=1;i<n;i++)add(27,5+(w-10)*i/n-1.45,-1.5,4,2.9,3,h-8);
   for(const row of [0,h*.41,h*.73,h-6])add(27,5,-half,row,w-10,d,6);
   add(26,w-25,-half-1,h*.38,19,d+2,21);
   return
  }
  const side=Math.min(1.25,d*.18);
  add(25,0,-half+side,0,w,d-side*2,h);
  // The stiles and recessed panels stay inside the door's measured bounds.
  for(const z of [0,h*.41,h*.88])add(25,0,-half,z,w,d,Math.min(11,h-z));
  for(const x of [0,w-9])add(25,x,-half,0,9,d,h);
  if(h>185&&w>75){
   add(25,10,-half+.4,16,w-20,d-.8,h*.41-22);
   add(25,10,-half+.4,h*.41+15,w-20,d-.8,h*.47-21);
   add(26,w-11,-half-1,h*.445,6,d+2,12);
   add(26,w-15,-half-3,h*.46,8,d+6,2.5)
  }
 }
 function make(rows){
  const data=[],parts=[];
  for(const r of rows){
   if(!r.native)continue;
   const at=data.length;
   for(const t of r.native.doors){
    const frame=pose(t,r.fraction||0);if(frame)panel(data,t,frame,r.condition==='dead'?39:r.condition==='locked'?134:211)
   }
   if(data.length>at)parts.push([at/5,(data.length-at)/5,r.x,r.y,r.z])
  }
  return {v:new Float32Array(data),parts}
 }
 const fmt=value=>String(Math.round(value*10)/10);
 function caption(p){
  const hw=p.native;if(!hw)return '';
  const sheets=hw.doors,parts=[];
  if(hw.frame)parts.push('门洞净宽 '+fmt(p.width)+' cm，高 '+fmt(hw.h)+' cm');
  if(sheets.length){
   const [t]=sheets;
   parts.push((sheets.length===2?'双扇宽 '+sheets.map(q=>fmt(q.w)).join(' / '):'门扇宽 '+fmt(t.w))+' cm，厚 '+fmt(t.d)+' cm');
   if(t.rail){
    const [x,y,z]=t.rail;
    const dir=Math.abs(z)>Math.max(Math.abs(x),Math.abs(y))?z>0?'向上':'向下':Math.abs(x)>Math.abs(y)?x>0?'向东':'向西':y>0?'向南':'向北';
    parts.push('沿图面'+dir+'滑动 '+fmt(Math.hypot(...t.rail))+' cm')
   }else if(t.swing){
    const info=[];
    if(t.initial)info.push('初始张角 '+fmt(Math.abs(t.initial))+'°');
    if(t.open!=null)info.push('开启角 '+fmt(Math.abs(t.open))+'°');
    if(t.reverse!=null)info.push('反向 '+fmt(Math.abs(t.reverse))+'°');
    if(!info.length&&p.event)info.push('未记录开启角，通行后留空');
    if(info.length)parts.push(info.join('，'))
   }
  }
  return parts.join('。')+(parts.length?'。':'')
 }
 return {make,caption,pose}
})();

'use strict';
// A building visit has one timeline, even when the corresponding paper route
// changes at a key pickup. Source indices remain stable for links on the two maps.
window.ThroughBuilding=(()=>{
 const merged=new WeakMap();
 function merge(a,b){
  if(merged.has(a))return merged.get(a);
  const node=a.ix.length-1,vertex=a.nodes.length-1,distance=a.total;
  const shift=(q,i)=>({...q,i:q.i+node,at:q.at+distance,origin:b.key});
  const raw={...a,total:distance+b.total,join:{a,b,node,vertex,distance},link:b.link};
  raw.flights=(b.flights||[]).map(([a,b,...r])=>[a+node,b+node,...r]);
  raw.nodes=a.nodes.concat(b.nodes.slice(1));
  raw.marks=a.marks.concat(b.marks.slice(1).map(v=>distance+v));
  raw.ix=a.ix.concat(b.ix.slice(1).map(i=>i+vertex));
  raw.segs=a.segs.concat(b.segs.map(e=>({...e,start:e.start+distance,source:e.source+vertex})));
  raw.events=[...a.events.map(t=>({...t,origin:a.key})),...b.events.filter(t=>t.i!==0).map(shift)];
  raw.gates=a.gates.concat(b.gates.map(shift));
  // The last 1F leg of card 9 and the first of card 10 are the SAME
  // office. Connect them before frame fitting or a line will end at the key.
  const areas=a.spaces.map(t=>({...t})),last=areas.at(-1);
  for(const t of b.spaces){
   if(t===b.spaces[0]&&t.mid===last.mid){
    last.end=node+t.end;last.to=distance+t.to;
    last.instruction='从正门进楼，向南移柜进办公室。读桌上字条，拿 5 室钥匙，从内侧开门，回走廊上二楼。';
    continue
   }
   areas.push({...t,j:areas.length,start:node+t.start,end:node+t.end,from:distance+t.from,to:distance+t.to})
  }
  raw.spaces=areas;
  raw.p={...a.p,path:a.p.path.concat(b.p.path.slice(1)),tags:a.p.tags.concat(b.p.tags.slice(1).map(t=>({...t,i:node+t.i}))),
   questIDs:[...new Set([...(a.p.questIDs||[]),...(b.p.questIDs||[])])]};
  raw.spaces.forEach(v=>{v.startId=v.mid.startsWith('town-')?a.spaces[1].start:v.start});
  raw.events.forEach((e,i)=>e.order=i+1);
  merged.set(a,raw);return raw
 }
 function route(model,compile,source){
  if(!['9','10'].includes(source.key)||!source.spaces)return source;
  return merge(compile(model.sections.find(q=>q.key==='9')),compile(model.sections.find(q=>q.key==='10')))
 }
 function show(raw,full,s){
  if(!full.join)return raw;
  const home=raw.area.mid.startsWith('town-'),j=full.join;
  const ref=s<j.distance-1e-5?j.a:j.b;
  const p={...raw.p,foes:ref.p.foes,risk:ref.p.risk,questIDs:ref.p.questIDs,name:ref.p.name};
  if(home){
   p.name='索尔街公寓 · 正门 → 9 室 → 后院出口';
   if(raw.area.start>=j.node+55)p.foes=[];
   p.risk=raw.area.start>=j.node+55?'从后院内侧拉开栅门，北面就是索尔街。':'翻进 9 室后消防梯会塌。先拿齐一、二楼物品，从屋顶东侧长梯离开。'
  }else if(ref===j.a){
   p.tip='从唱片店出来，沿尼利街往南转入索尔街。到公寓正门后进楼。';
   p.risk='公寓大门朝向索尔街。进门后切换到一楼。'
  }else{
   p.tip='出后院栅门后往东回尼利街，从街角的斜门进酒吧，在吧台旁存档，修好点唱机。';
   p.risk='回酒吧从街角斜门进出。'
  }
  return {...raw,p,key:ref.key,source:ref,sites:home?[]:ref.sites}
 }
 function position(full,source,where,steps){
  const local=source.events;let j=where?.end?local.length-1:local.findIndex(t=>where?.step!=null?t.step===where.step:where?.stop!=null?t.stop===where.stop:false);
  const t=local[Math.max(0,j)],join=full.join,offset=join&&source===join.b?join.distance:0;
  let s=where?.end?source.total:t.at;
  if(where?.node!=null&&source.ix[where.node]!=null)s=source.marks[source.ix[where.node]];
  else if(where?.cursor&&where.cursor[0]<source.ix.length)s=AtlasJourney.decode(source.ix.map(i=>source.marks[i]),where.cursor);
  else if(where?.fraction>0)s=source.total*where.fraction;
  s+=offset;
  j=steps.reduce((i,t,k)=>t.at<=s+.001?k:i,0);
  if(!join&&where?.step!=null&&local.includes(t))j=local.indexOf(t);
  return [s,j]
 }
 function cursor(full,at){
  const source=!full.join?full:at<full.join.distance?full.join.a:full.join.b;
  const s=at-(full.join&&source===full.join.b?full.join.distance:0);
  return AtlasJourney.encode(source.ix.map(i=>source.marks[i]),s)
 }
 function display(full,q){
  if(!q)return full.events;
  const inside=q.mid.startsWith('town-');
  const areas=full.spaces.filter(a=>inside?a.mid.startsWith('town-'):a===q);
  return full.events.filter(t=>t.i>=areas[0].start&&t.i<=areas.at(-1).end)
 }
 function checkpoint(r,t){
  if(!r.join)return t;
  if(r.key!==t.origin)return {step:0};
  return t
 }
 function renderStack(ctx,project,whole,route,model,progress,mask){
  if(!route.area||!model.floors[route.mid].structure)return;
  const floors=whole.spaces.filter(s=>model.floors[s.mid].structure);
  const chains=floors.map(a=>RouteSpaces.cut(whole,a,model.floors[a.mid]).segs);
  const trace=(a,b,width,color,dotted=false)=>{
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dotted?[4,3]:[]);
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
  };
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(const [i,s]of floors.entries()){
   const floor=model.floors[s.mid];
   const point=xy=>project(xy,floor,33);
   if(s!==route.area){
    const edges=chains[i];
    for(const e of edges)trace(point(e.a),point(e.b),5,'#112e29d9');
    for(const e of edges)trace(point(e.a),point(e.b),2.8,e.back?'#87c6ff':'#8feccc')
   }
   if(i>0){
    const from=model.floors[floors[i-1].mid];
    const a=project(chains[i-1].at(-1).b,from,33),b=point(chains[i][0].a);
    trace(a,b,4,'#4a3525');trace(a,b,2.2,'#ffca69',true)
   }
  }
  ctx.setLineDash([]);ctx.restore()
 }
 return {route,show,position,cursor,display,checkpoint,renderStack}
})();

'use strict';
/* A street and its storeys share a progress scale, but never share render
   batches, markers, place names or partial lines. Intervals refer to source
   guide vertices so a speed change, reverse seek or touch drag gives the
   exact same handoff as clicking a step. */
window.RouteSpaces=(()=>{
 function prepare(route){
  if(!route.spaces?.length)return route;
  for(const [i,label]of route.more||[]){
   if(route.events.some(t=>t.i===i))continue;
   route.events.push({i,node:i,label,at:route.marks[route.ix[i]],detail:true,back:route.p.path[i][2]==='^'})
  }
  for(const [i,title]of route.relabel||[]){
   const event=route.events.find(t=>t.i===i);if(event)event.label=title
  }
  route.events.sort((a,b)=>a.i-b.i);
  route.events.forEach((e,i)=>e.order=i+1);
  const at=i=>route.marks[route.ix[i]];
  route.spaces=route.spaces.map((q,j)=>({...q,j,from:at(q.start),to:at(q.end)}));
  return route
 }
 function section(full,s){
  if(!full.spaces)return null;
  let q=full.spaces[0];
  for(const place of full.spaces)if(place.after?place.from+.0001<s:place.from<=s+.0001)q=place;
  return q
 }
 function cut(full,area,level){
  if(!area)return full;
  const inside=!!level.structure;
  const flights=(full.flights||[]).filter(([a,b])=>a>=area.start&&b<=area.end);
  const local=(p,i)=>{
   if(!inside)return p;
   const flight=flights.find(([a,b])=>i>=full.ix[a]&&i<=full.ix[b]);
   return [p[0],p[1],flight?Math.max(0,p[2]-flight[2]):0]
  };
  const active=full.segs.filter(e=>e.source>full.ix[area.start]&&e.source<=full.ix[area.end]);
  const edges=inside?active.map(e=>({...e,a:local(e.a,e.source-1),b:local(e.b,e.source)})):active;
  const gates=full.gates.filter(e=>e.at>=area.from-.001&&e.at<=area.to+.001);
  const tags=full.p.tags.filter(e=>e.i>=area.start&&e.i<=area.end);
  const name=area.name,at=area.j,adjacent=full.spaces[at+1];
  const risk=full.key==='10'?inside?(area.start>=56?'从后院开栅门回到街上。':'进 9 室前收齐一、二楼物品。翻窗后消防梯会塌，拿到按钮从屋顶下长梯。'):'回酒吧走街角斜门，在吧台旁的红色方块存档。':full.p.risk;
  const p={...full.p,tags,risk,tip:area.instruction||full.p.tip};
  if(inside&&!full.join){
   const title={motel:'杰克旅馆 · 正门 → 108 室 → 院门',theater:'白日梦剧院 · 影厅 → 放映层 → 大厅'};
   if(title[level.structure])p.name=title[level.structure];
   if(level.structure==='motel'&&area.j===1)p.foes=[]
  }
  return {...full,area,mid:area.mid,up:null,local:null,p,sites:inside?[]:full.sites,
   nodes:inside?full.nodes.map(local):full.nodes,segs:edges,gates,
   link:adjacent?(adjacent.mid.startsWith('town-')&&inside?'stair':'door'):full.link,
   hold:inside?name:''}
 }
 function eventAt(r,ev){
  return !r.area||(r.area.after?ev.i>r.area.start:ev.i>=r.area.start)&&ev.i<=r.area.end
 }
 function target(raw,where,model){
  if(!raw.spaces?.length||!where)return where;
  let group;
  if(where.world)group=raw.spaces.find(t=>t.mid===raw.mid);
  else if(where.pin>=0||where.foe>=0){
   const uid=BOOK.points[where.foe]?.enc;
   group=raw.spaces.find(t=>{
    const f=model.floors[t.mid];
    if(!f.structure)return false;
    return uid?f.actors.some(q=>q[0]===uid):f.pins.some(q=>q[0]===where.pin)
   })
  }
  return group?{...where,node:group.start}:where
 }
 const links={
  '11':['12','进入林边公寓','1F'],
  '37':['38','进入医院','1F'],
  '72':['73','进入资料馆','展厅']
 };
 function destination(key){return links[key]||null}
 return {prepare,section,cut,eventAt,target,destination}
})();

/* Match view centres in the floor's measurement frame. Rooms and multi-floor
   stacks keep their dedicated step links. Paper-only cartographic warps are inverted. */
window.CameraBridge=(()=>{
 const curve=(x,a,b)=>{
  let i=1;while(i<a.length-1&&x>a[i])i++;
  return b[i-1]+(b[i]-b[i-1])*Math.min(1,Math.max(0,(x-a[i-1])/(a[i]-a[i-1])))
 };
 const correction=(xy,back)=>{
  const axes=[[300,360.53,393,421,450,458.58,489.25,507,602,632.19,700],[320,403.49,416,451.7,481.2,496.59,504.75,529.75,551]];
  const shifts=[[0,-.37,0,.1,0,-1.55,-.97,0,0,-3.28,0],[0,-.6,4.65,6.48,0,3.41,4.23,6.88,6.88]];
  return xy.map((p,i)=>{
   const a=axes[i],d=shifts[i],b=back?a.map((v,j)=>v+d[j]):a;
   return p+(back?-1:1)*2.56*curve(p/2.56,b,d)
  })
 };
 function frame(raw){
  const info=window.Wayfinder?.plans[raw.mid];
  if(!info?.matrix||!info?.map||raw.branch||(info.kind==='site'&&!raw.spaces)||info.kind==='bearing')return null;
  const [a,b,c,d,e,f]=info.matrix,det=a*d-b*c;
  const warp=info.map==='CityWestOW',map=M[warp?'CityWest':info.map];
  if(!map||!map.scale||!det)return null;
  const [u,v]=map.scale,[x0,y0]=map.offset;
  const to=(p)=>{
   const [x,y]=warp?correction(p,true):p;
   const X=(x-x0)/u-e,Y=(y-y0)/v-f;
   return [(d*X-c*Y)/det,(a*Y-b*X)/det]
  };
  const from=([x,y])=>{
   const s=[(a*x+c*y+e)*u+x0,(b*x+d*y+f)*v+y0];
   return warp?correction(s,false):s
  };
  return {to,from,id:info.map,ratio:Math.sqrt(Math.abs(u*v)),height:M[info.map].height}
 }
 function at(nodes,[x,y]){
  let best=Infinity,h=0;
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],b=nodes[i],dx=b[0]-a[0],dy=b[1]-a[1];
   const t=Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
   const d=(x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2;
   if(d<best){best=d;h=a[2]+(b[2]-a[2])*t}
  }
  return h
 }
 function spatial(raw,s){
  const m=frame(raw);if(!s||!m||s.id!==m.id||s.key!==raw.key)return null;
  const pt=m.to(s.xy);
  if(!pt.every(Number.isFinite))return null;
  return {pt:[...pt,at(raw.nodes,pt)],k:m.ratio/s.scale,yaw:s.yaw,tilt:s.tilt,view:s.view,top:s.top}
 }
 function paper(raw,pt,camera,view,top){
  const m=frame(raw);if(!m||view==='stack')return null;
  const xy=m.from(pt);
  if(!xy.every(Number.isFinite)||xy[0]<0||xy[0]>2048||xy[1]<0||xy[1]>m.height)return null;
  return {id:m.id,key:raw.key,xy,scale:m.ratio/camera.k,yaw:camera.yaw,tilt:camera.tilt,view,top}
 }
 return {spatial,paper}
})();

'use strict';
window.ValleyView=(()=>{
 const byId=k=>document.getElementById(k);
 const field=f=>window.Valleys?.[f?.world];
 function connect(f){
  const w=field(f);
  if(!w||f.integrated)return;
  f.localBounds=f.bounds;f.integrated=true;
  f.bounds=w.bounds;f.base=w.base;f.inside=w.inside;f.facade=w.facade;f.paths=w.paths;
  f.render=null
 }
 function mapTiles(level,layers){
  const v=field(level);if(!v)return layers;
  return v.patches.map(([id,...bounds])=>({...layers[0],id,bounds,world:level.world}))
 }
 function cameraFrame(f){
  const w=field(f),[l,t,r,b]=w.bounds;
  return [[l,t,0],[r,t,0],[l,b,0],[r,b,0],[l,t,1720],[l,b,1800],[r,b,f.world==='day'?8220:1500],[r,t,f.world==='day'?1880:1200]]
 }
 function mount(host){
  const root=byId('walk'),card=root.querySelector('.walkCard');
  const el=document.createElement('div');el.id='stageHeight';el.hidden=true;
  el.innerHTML='<button id="gradeToggle" type="button" aria-expanded="true" aria-controls="gradePlot"><span>高差 <b id="gradeDelta"></b></span><span id="gradeHere"></span></button><div id="gradePlot"><canvas aria-label="本段高程剖面，从左到右为行进方向。拖动可切换路线位置。" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100"></canvas><div><span id="gradeStart"></span><span id="gradeLength"></span><span id="gradeFinish"></span></div><small>按关卡世界 Z 轴计量，单位为米。拖动剖面可定位。</small></div>';
  card.after(el);
  const trees=document.createElement('label');trees.className='treeChoice';trees.hidden=true;
  trees.innerHTML='<span>树冠</span><select id="walkTrees" aria-label="树冠显示"><option value="0">自动避让</option><option value="1">原高</option><option value="2">低树</option><option value="3">隐藏树冠</option></select>';
  const pick=trees.querySelector('select');
  pick.value=String(SceneAtlas.pref.trees||0);
  pick.onchange=()=>{SceneAtlas.set('trees',Number(pick.value));host.redraw()};
  const combo=document.createElement('select');combo.id='walkRegion';combo.hidden=true;combo.setAttribute('aria-label','在整张 3D 地图内定位');combo.title='只移动镜头，保留当前任务';

  const graph=el.querySelector('canvas'),toggle=byId('gradeToggle'),plot=byId('gradePlot'),ctx=graph.getContext('2d');
  let route=null,extent=0,level=null,progress=0,position=null,stops=null,pointer=null,view=null;
  const signed=z=>Math.abs(z)<.05?'0.0':(z<0?'−':'+')+Math.abs(z).toFixed(1);
  const meter=z=>signed(z/100)+' m';
  function draw(){
   if(el.hidden||plot.hidden||!position||!route||!route.grade)return;
   const h=graph.clientHeight,w=graph.clientWidth;
   if(w<10||h<10)return;
   const scale=Math.min(2,devicePixelRatio||1);
   if(graph.width!==Math.round(w*scale)||graph.height!==Math.round(h*scale)){
    graph.width=Math.round(w*scale);graph.height=Math.round(h*scale)
   }
   const [lo,hi]=extent;
   const x=u=>6+(w-12)*u/route.total,y=z=>6+(h-12)*(hi-z)/(hi-lo||1);
   ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
   ctx.strokeStyle='#b4d6cb24';ctx.lineWidth=1;
   for(let i=0;i<=3;i++){
    const top=6+(h-12)*i/3;
    ctx.beginPath();ctx.moveTo(0,top);ctx.lineTo(w,top);ctx.stroke()
   }
   const path=new Path2D();path.moveTo(x(0),y(route.nodes[0][2]));
   for(const s of route.segs)path.lineTo(x(s.start+s.len),y(s.b[2]));
   ctx.strokeStyle='#8deacd';ctx.lineWidth=1.6;ctx.lineJoin='round';ctx.stroke(path);
   path.lineTo(w-6,h);path.lineTo(6,h);path.closePath();
   const fill=ctx.createLinearGradient(0,0,0,h);fill.addColorStop(0,'#79dab474');fill.addColorStop(1,'#79dab40d');
   ctx.fillStyle=fill;ctx.fill(path);
   const xx=x(progress),yy=y(position[2]);ctx.lineWidth=1;ctx.strokeStyle='#ffe1a1';
   ctx.beginPath();ctx.moveTo(xx,0);ctx.lineTo(xx,h);ctx.stroke();
   ctx.beginPath();ctx.arc(xx,yy,3.8,0,2*Math.PI);ctx.fillStyle='#ffe1a1';ctx.fill();ctx.strokeStyle='#163629';ctx.stroke();
   graph.setAttribute('aria-valuenow',Math.round(progress/route.total*100));
   graph.setAttribute('aria-valuetext',meter(position[2])+'，已行进 '+(progress/100).toFixed(0)+' 米')
  }
  function setOpen(open){plot.hidden=!open;toggle.setAttribute('aria-expanded',String(open));draw()}
  function change(r,f){
   route=r;level=f;position=null;
   el.hidden=!r.grade;
   if(r.grade){
    const zs=r.nodes.map(p=>p[2]);extent=[Math.min(...zs),Math.max(...zs)];
    byId('gradeDelta').textContent=meter(zs.at(-1)-zs[0]);
    byId('gradeStart').textContent='起 '+meter(zs[0]);
    byId('gradeLength').textContent=(r.total/100).toFixed(0)+' m';
    byId('gradeFinish').textContent='终 '+meter(zs.at(-1));
    setOpen(r.key==='1'&&window.innerWidth>1180&&window.innerHeight>780)
   }
   const map=field(level);
   combo.hidden=true;trees.hidden=!map;
   if(map){
    const bar=root.querySelector('.pilotBar');
    if(bar&&!trees.isConnected)bar.querySelector('.pilotFloor').after(combo,trees);
    combo.replaceChildren(new Option(window.innerWidth<561?'区域':'区域定位',''));
    map.regions.forEach((a,j)=>combo.add(new Option(a[2],String(j))))
   }
  }
  function sync(v){view=v;combo.hidden=!field(level);const bar=root.querySelector('.pilotBar');if(bar)bar.classList.toggle('worldTools',!!field(level))}
  function at(distance,p){
   if(el.hidden)return;
   position=p;progress=distance;
   const here='当前 Z '+meter(p[2]);
   if(byId('gradeHere').textContent!==here)byId('gradeHere').textContent=here;
   draw()
  }
  function scrub(e){
   const box=graph.getBoundingClientRect();host.seek(Math.max(0,Math.min(1,(e.clientX-box.left-6)/(box.width-12))))
  }
  graph.onpointerdown=e=>{if(!e.isPrimary)return;e.preventDefault();pointer=e.pointerId;graph.setPointerCapture(e.pointerId);scrub(e)};
  graph.onpointermove=e=>{if(e.pointerId===pointer)scrub(e)};
  graph.onpointercancel=graph.onpointerup=graph.onlostpointercapture=()=>{pointer=null};
  graph.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.stopPropagation();e.preventDefault();
   host.seek(e.key==='Home'?0:e.key==='End'?1:Math.max(0,Math.min(1,progress/route.total+(e.key==='ArrowRight'?.01:-.01))))
  };
  combo.onchange=()=>{const i=combo.value;combo.value='';if(i!=='')host.move(field(level).regions[+i])};
  toggle.onclick=()=>setOpen(plot.hidden);
  const observer=new ResizeObserver(draw);observer.observe(graph);
  return {change,sync,at,close(){observer.disconnect();combo.remove();trees.remove();el.remove()}}
 }
 return {mount,connect,mapTiles,field,cameraFrame}
})();

'use strict';
// This presentation follows the route timeline. It never reads a save or assumes a key
// was picked up on an optional detour. Positions are the original jamb/actor anchors.
window.AtlasPassage=(()=>{
 const table={"BlueCreek_2F":[[-7.85,1822.99,0,0.0,105.42,"interact","","",null,null,true,"关卡门通路",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[45.02,1823.23],"deg":-180.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true,"initial":-80.0}]},null,0],[2202.15,-2382.01,0,0.0,105.42,"interact","从208出门左转","",["25",2,24,"从208出门左转"],null,true,"关卡门通路",[["25",2,"从208出门左转"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[2254.33,-2383.16],"deg":180.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true,"initial":27.09}]},null,0],[1146.99,1452.85,0,90.0,105.42,"interact","","",null,null,true,"关卡门通路",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[1145.69,1401.26],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true}]},null,0],[-1200.5,1649.52,0,90.0,208.99,"locked","出楼梯门","",["32",2,31,"出楼梯门"],null,true,"门锁组件",[["32",2,"出楼梯门"],["32",39,"通过已开门"]],{"h":232.44,"d":25.0,"frame":true,"doors":[{"pivot":[-1203.46,1749.5],"deg":-90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true},{"pivot":[-1203.46,1556.38],"deg":90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true}]},null,0],[802.04,518.0,0,0.0,105.18,"locked","需从门闩一侧打开","",["30",1,29,"从这侧拔栓"],null,true,"门锁组件",[["30",1,"从这侧拔栓"]],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[750.26,518.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[1746.99,-897.15,0,90.0,105.42,"interact","进209室","",["30",7,29,"进209室"],null,true,"关卡门通路",[["30",7,"进209室"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[1748.31,-948.74],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true}]},null,0],[1302.0,-812.16,0,90.0,105.18,"locked","需从门闩一侧打开","",["30",19,29,"从西面拔栓穿南门"],null,true,"门锁组件",[["30",19,"从西面拔栓穿南门"]],{"h":218.73,"d":23.93,"frame":true,"doors":[{"pivot":[1302.0,-760.38],"deg":-90.0,"w":106.18,"d":5.47,"z":0.84,"h":220.35,"j":-1.4,"swing":true,"lock":true}]},null,0],[-1933.01,-237.15,0,90.0,105.42,"interact","","",null,null,true,"关卡门通路",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1931.69,-288.74],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true}]},null,0],[-2497.96,537.37,0,0.0,105.18,"locked","开飞蛾锁","",["32",20,31,"开飞蛾锁"],null,true,"门锁组件",[["32",20,"开飞蛾锁"],["32",22,"通过已开门"]],{"h":220.86,"d":21.98,"frame":true,"doors":[{"pivot":[-2549.74,537.37],"deg":0.0,"w":106.18,"d":5.03,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[292.04,1238.0,0,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[240.26,1238.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[1302.0,-1216.96,0,90.0,105.18,"interact","从北侧内门进入","",["30",10,29,"从北侧内门进入"],null,true,"关卡门通路",[["30",10,"从北侧内门进入"]],{"h":218.73,"d":23.93,"frame":true,"doors":[{"pivot":[1302.0,-1268.74],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":220.35,"j":-1.4,"swing":true}]},null,0],[-1093.0,547.96,0,90.0,105.18,"interact","开203内门","",["26",6,25,"开203内门"],null,true,"关卡门通路",[["26",6,"开203内门"]],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-1093.0,599.74],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[1257.0,72.82,0,90.0,103.03,"locked","使用带翅膀的钥匙","带翅膀的钥匙",["30",35,29,"用钥匙开门"],["30",33],true,"门锁组件",[["30",35,"用钥匙开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1257.0,124.74],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[-1933.01,752.85,0,90.0,105.42,"locked","开M门","",["32",18,31,"开M门"],null,true,"门锁组件",[["32",18,"开M门"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1931.69,701.26],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true,"lock":true}]},null,0],[1746.99,312.85,0,90.0,105.42,"locked","通过门口","",["30",4,29,"通过门口"],null,true,"门锁组件",[["30",4,"通过门口"],["30",31,"通过已开门"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[1748.31,261.26],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true,"lock":true}]},null,0],[667.0,362.82,0,90.0,103.03,"locked","开H门","",["29",13,28,"开H门"],null,true,"门锁组件",[["29",13,"开H门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[667.01,413.5],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-2591.81,1523.5,0,90.0,106.52,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":221.2,"d":44.18,"frame":true,"doors":[]},null,0],[-789.7,-2077.01,0,180.0,105.42,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-738.12,-2078.31],"deg":180.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-207.96,888.0,0,0.0,105.18,"interact","首次离开时钟房向北走。后续门况随时钟进度变化。","",["26",1,25,"向北出时钟房"],null,true,"时钟房分阶段加载",[["26",1,"向北出时钟房"]],{"h":220.86,"d":23.93,"frame":true,"doors":[]},[["26",0,"pass"],["27",0,"unknown"]],0],[2567.17,-1233.27,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":25.36,"frame":true,"doors":[{"pivot":[2515.52,-1231.91],"deg":0.0,"w":102.69,"d":4.79,"z":0.0,"h":222.5,"j":0.47,"swing":false,"fixed":true}]},null,0],[-1613.01,232.85,0,90.0,105.42,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1614.31,181.26],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[341.82,-1062.0,0,180.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[392.5,-1062.01],"deg":180.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[1821.46,2220.25,0,90.0,106.52,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":221.2,"d":44.18,"frame":true,"doors":[]},null,0],[-533.0,712.96,0,90.0,105.18,"interact","进203室","",["26",3,25,"进203室"],null,true,"实测门洞",[["26",3,"进203室"]],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[797.04,-692.0,0,0.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[-1108.0,-617.04,0,90.0,105.18,"interact","","",null,null,true,"实测门框",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-1108.0,-565.26],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[2161.96,-1437.0,0,0.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[-538.0,-381.82,0,90.0,103.03,"unknown","","",null,null,true,"静态门框",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-538.01,-432.5],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[1413.0,1897.09,0,0.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":44.18,"frame":true,"doors":[]},null,0],[1608.95,-2085.93,0,0.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":30.44,"frame":true,"doors":[{"pivot":[1661.16,-2087.71],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-1602.99,1903.15,0,90.0,105.42,"unknown","","",null,null,true,"静态门框",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1601.69,1954.74],"deg":-90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-2107.85,-2377.01,0,0.0,105.42,"unknown","","",null,null,true,"静态门框",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-2056.26,-2378.31],"deg":-180.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1612.99,-716.85,0,90.0,105.42,"unknown","","",null,null,true,"静态门框",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1614.31,-665.26],"deg":-90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-2097.96,538.0,0,0.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-2149.74,538.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-2283.0,203.18,0,90.0,103.03,"unknown","","",null,null,true,"静态门框",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-2283.0,151.26],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[2363.91,-2224.13,0,90.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":30.44,"frame":true,"doors":[{"pivot":[2344.82,-2288.1],"deg":90.0,"w":134.55,"d":9.33,"z":-1.39,"h":224.52,"j":0.0,"swing":false,"fixed":true}]},null,0],[140.05,-2377.01,0,0.0,105.42,"unknown","","",null,null,true,"静态门框",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[191.64,-2378.31],"deg":-180.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-207.82,-1062.0,0,180.0,103.03,"unknown","","",null,null,true,"静态门框",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-258.5,-1061.99],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[2762.01,-1586.99,0,90.0,108.82,"unknown","","",null,null,true,"静态门扇",[],{"h":229.84,"d":30.0,"frame":true,"doors":[{"pivot":[2760.9,-1531.35],"deg":-90.0,"w":111.93,"d":4.52,"z":7.93,"h":225.03,"j":-0.71,"swing":false,"fixed":true}]},null,1],[-2119.29,-1430.75,0,0.0,106.52,"unknown","","",null,null,true,"静态门扇",[],{"h":221.2,"d":44.18,"frame":true,"doors":[{"pivot":[-2186.8,-1416.6],"deg":0.0,"w":134.55,"d":9.33,"z":-0.82,"h":224.52,"j":0.0,"swing":false,"fixed":true}]},null,1],[2947.0,-2046.96,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[2944.61,-2098.76],"deg":90.0,"w":106.17,"d":4.97,"z":10.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,1],[2347.0,-1882.0,0,90.0,194.99,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2348.5,-1979.47],"deg":90.0,"w":194.94,"d":3.0,"z":-0.0,"h":222.27,"j":0.0,"swing":false,"fixed":true}]},null,1],[446.96,1488.0,0,0.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[511.2,1473.19],"deg":-180.0,"w":134.55,"d":9.33,"z":1.21,"h":224.52,"j":0.0,"swing":false,"fixed":true}]},null,1],[-1771.0,-236.0,0.0,159.2,105,"interact","通过门口","",["25",18,24,"通过门口"],null,false,"关卡通路",[["25",18,"通过门口"]],null,null,0],[-8.0,1967.0,0.0,70.4,105,"interact","通过门口","",["25",22,24,"通过门口"],null,false,"关卡通路",[["25",22,"通过门口"],["32",5,"通过已开门"],["32",13,"通过已开门"],["32",28,"通过已开门"],["32",36,"通过已开门"]],null,null,0]],"BlueCreek_3F":[[140.78,-2377.35,0,0.0,105.42,"interact","进307室","",["27",11,26,"进307室"],null,true,"关卡门通路",[["27",11,"进307室"],["28",29,"通过已开门"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[192.37,-2378.65],"deg":-180.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true}]},null,0],[-208.18,-1062.0,0,180.0,103.03,"interact","通过门口","",["27",14,26,"通过门口"],null,true,"关卡门通路",[["27",14,"通过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-157.5,-1062.01],"deg":180.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"initial":-21.48}]},null,0],[-1613.01,232.85,0,90.0,105.42,"interact","","",null,null,true,"关卡门通路",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1614.31,181.26],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true}]},null,0],[-2110.49,-2378.51,0,0.0,105.42,"locked","使用公寓306房钥匙","公寓306房钥匙",["28",7,27,"用钥匙开门"],["27",18],true,"门锁组件",[["28",7,"用钥匙开门"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-2162.08,-2379.83],"deg":0.0,"w":105.96,"d":7.59,"z":0.0,"h":221.88,"j":-1.4,"swing":true,"lock":true}]},null,0],[-2652.96,-637.0,0,0.0,105.18,"interact","出小间","",["28",16,27,"出小间"],null,true,"关卡门通路",[["28",16,"出小间"]],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-2704.74,-637.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":22.16}]},null,0],[-1932.99,-236.85,0,90.0,105.42,"locked","从内侧开304室门","",["28",23,27,"从内侧开304室门"],null,true,"门锁组件",[["28",23,"从内侧开304室门"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1931.69,-185.26],"deg":-90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true,"lock":true}]},null,0],[666.99,-381.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[666.98,-432.5],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-2118.04,-1432.0,0,0.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-2066.26,-1434.34],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1111.0,-616.18,0,90.0,103.03,"unknown","由剧情控制","",null,null,true,"关卡事件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1108.0,-547.0],"deg":-90.0,"w":128.15,"d":23.93,"z":-0.04,"h":233.9,"j":-0.37,"swing":false,"fixed":true}]},null,0],[342.11,-1062.0,0,180.0,104.19,"locked","第三个阀门解开后，原来的封门失效。","",["28",35,27,"收音机落下后出门"],null,true,"关卡事件",[["28",35,"收音机落下后出门"]],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[278.17,-1072.0],"deg":0.0,"w":127.03,"d":25.36,"z":-0.38,"h":232.7,"j":0.0,"swing":false,"fixed":true}]},[["28",32,"pass"]],0],[-1130,-413,0.0,90,94,"interact","关阀后开门","",["28",1,27,"关阀后开门"],null,true,"实测门框",[["28",1,"关阀后开门"]],null,null,0],[-2273.68,-956.96,0,90.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[-53.0,-1746.82,0,90.0,103.03,"unknown","","",null,null,true,"实测门洞",[],{"h":222.38,"d":27.51,"frame":true,"doors":[]},null,0],[-1173.04,561.02,0,90.0,115.93,"unknown","","",null,null,true,"实测门洞",[],{"h":226.87,"d":44.18,"frame":true,"doors":[]},null,0],[-1608.0,-666.85,0,90.0,105.42,"unknown","","",null,null,true,"静态门框",[],{"h":220.96,"d":16.88,"frame":true,"doors":[{"pivot":[-1614.31,-615.26],"deg":-90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1103.0,-912.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":220.86,"d":16.43,"frame":true,"doors":[{"pivot":[-1108.0,-964.25],"deg":90.0,"w":107.22,"d":5.47,"z":1.13,"h":222.5,"j":-1.41,"swing":false,"fixed":true}]},null,0],[-1933.01,842.85,0,90.0,105.42,"unknown","","",null,null,true,"静态门框",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1934.31,791.26],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1614.0,1901.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[1146.0,1451.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[666.0,-484.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[1744.0,241.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[-14.0,1819.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[2051.0,-1741.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[-533.0,712.82,0,90.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-532.99,763.5],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,1],[-203.18,878.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-152.5,877.99],"deg":-180.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,1],[666.99,718.18,0,90.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[666.98,667.5],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,1],[-2253.0,-2197.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-2253.0,-2145.26],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[-538.0,-392.18,0,90.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-537.99,-341.5],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,1]],"BlueCreek_1F":[[757.0,2018.0,0,90.0,195.14,"locked","使用坚韧之钥","坚韧之钥",["31",16,30,"用钥匙开门"],["31",9],true,"门锁组件",[["31",16,"用钥匙开门"]],{"h":221.87,"d":28.05,"frame":true,"doors":[{"pivot":[757.1,2115.08],"deg":-90.0,"w":98.16,"d":8.36,"z":0.0,"h":221.88,"j":-1.12,"swing":true,"lock":true},{"pivot":[757.1,1920.98],"deg":90.0,"w":98.16,"d":8.36,"z":-0.0,"h":221.88,"j":-1.12,"swing":true,"lock":true}]},null,0],[-1138.0,2008.0,0,90.0,195.14,"interact","通过门口","",["31",17,30,"通过门口"],null,true,"关卡门通路",[["31",17,"通过门口"],["33",12,"通过已开门"]],{"h":221.87,"d":28.05,"frame":true,"doors":[{"pivot":[-1137.9,2105.08],"deg":-90.0,"w":98.16,"d":8.36,"z":0.0,"h":221.88,"j":-1.12,"swing":true},{"pivot":[-1137.9,1910.98],"deg":90.0,"w":98.16,"d":8.36,"z":-0.0,"h":221.88,"j":-1.12,"swing":true}]},null,0],[1746.99,-987.15,0,90.0,105.42,"interact","进109室","",["31",6,30,"进109室"],null,true,"关卡门通路",[["31",6,"进109室"]],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[1748.31,-1038.74],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":true}]},null,0],[-1193.0,1641.75,0,90.0,104.98,"interact","进楼梯间","",["31",24,30,"进楼梯间"],null,true,"关卡门通路",[["31",24,"进楼梯间"],["33",2,"通过已开门"]],{"h":224.77,"d":16.42,"frame":true,"doors":[{"pivot":[-1201.0,1692.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[1287.0,-1017.04,0,90.0,105.18,"interact","到门前触发剧情","",["31",8,30,"门前触发剧情"],null,true,"门锁组件",[["31",8,"门前触发剧情"],["31",10,"通过已开门"]],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[1287.0,-965.26],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[1146.92,1453.04,0,90.0,106.52,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":258.14,"d":44.18,"frame":true,"doors":[]},null,0],[1747.01,313.15,0,90.0,105.42,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[1748.31,364.74],"deg":-90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[72.4,-1240.3,0.0,0.0,96,"unknown","由剧情控制","",null,null,false,"关卡事件",[],null,null,0],[2,888,0.0,0,104,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],null,null,0],[40,-2266,0.0,0,104,"unknown","","",null,null,true,"实测门框",[],null,null,0],[140,-2266,0.0,0,104,"unknown","","",null,null,true,"实测门框",[],null,null,0],[102,888,0.0,0,104,"interact","门前触发剧情","",["33",14,32,"门前触发剧情"],null,true,"实测门框",[["33",14,"门前触发剧情"]],null,null,0],[1902.0,-1747.0,0,0.0,195.14,"unknown","","",null,null,true,"实测门洞",[],{"h":221.87,"d":28.05,"frame":true,"doors":[]},null,0],[-1928.01,-207.15,0,90.0,105.42,"unknown","","",null,null,true,"静态门框",[],{"h":220.96,"d":28.26,"frame":true,"doors":[{"pivot":[-1929.31,-258.74],"deg":90.0,"w":105.96,"d":7.59,"z":-0.0,"h":221.88,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1630.0,-735.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[-1630.0,272.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[1287.0,-817.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":219.32,"d":23.93,"frame":true,"doors":[{"pivot":[1285.9,-764.73],"deg":-90.0,"w":106.18,"d":5.47,"z":1.73,"h":220.35,"j":-1.4,"swing":false,"fixed":true}]},null,1]],"Scene_Final":[[23.0,-249.0,0,0.0,195.28,"locked","到门前触发剧情","",["130",4,169,"推双门"],null,true,"门锁组件",[["130",4,"推双门"]],{"h":289.32,"d":32.56,"frame":true,"doors":[{"pivot":[-71.47,-224.05],"deg":0.0,"w":99.53,"d":10.55,"z":-1.02,"h":271.9,"j":-1.82,"swing":true,"lock":true},{"pivot":[123.84,-223.73],"deg":-180.0,"w":98.71,"d":8.03,"z":-1.04,"h":271.88,"j":1.45,"swing":true,"lock":true}]},null,0],[324.54,1364.53,0,0.0,195.38,"locked","嵌入对应的蛋","",["130-1",6,170,"任选一门通过"],null,true,"门锁组件",[["130-1",6,"任选一门通过"]],{"h":278.94,"d":29.69,"frame":true,"doors":[{"pivot":[228.36,1367.54],"deg":0.0,"w":99.53,"d":10.55,"z":-0.52,"h":271.9,"j":-1.82,"swing":true,"lock":true},{"pivot":[423.67,1367.59],"deg":-180.0,"w":98.54,"d":8.38,"z":-0.28,"h":271.65,"j":1.39,"swing":true,"lock":true}]},null,0],[-276.35,1375.51,0,0.0,195.38,"locked","嵌入对应的蛋","",null,null,true,"门锁组件",[],{"h":278.94,"d":29.69,"frame":true,"doors":[{"pivot":[-372.52,1378.51],"deg":0.0,"w":99.53,"d":10.55,"z":-0.52,"h":271.9,"j":-1.82,"swing":true,"lock":true},{"pivot":[-177.21,1378.56],"deg":-180.0,"w":98.54,"d":8.38,"z":-0.28,"h":271.65,"j":1.39,"swing":true,"lock":true}]},null,0]],"Scene_Monologue":[[-9870.0,0.0,0.0,90.0,105,"interact","打开双门","",["130-2",0,171,"打开双门"],null,false,"路线事件",[["130-2",0,"打开双门"]],null,null,0]],"Scene_Catwalk":[[47.4,-1341.13,0,0.0,105.12,"interact","开门","",["130-3",1,172,"开门"],null,true,"关卡门通路",[["130-3",1,"开门"]],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[-3.91,-1338.11],"deg":0.0,"w":106.99,"d":7.28,"z":0.27,"h":222.35,"j":-2.65,"swing":true}]},null,0]],"Scene_Historical":[[-146.46,798.34,0,89.28,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":224.84,"d":34.32,"frame":true,"doors":[]},null,0],[151.25,792.94,0,89.28,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":224.84,"d":34.32,"frame":true,"doors":[]},null,0]],"Scene_HistoryPit":[[575.22,554.83,0,0.02,103.97,"interact","推开对面门","",["73-2",3,81,"推开对面门"],null,true,"关卡门通路",[["73-2",3,"推开对面门"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[626.63,554.88],"deg":-179.98,"w":104.12,"d":5.86,"z":0.41,"h":222.69,"j":-1.71,"swing":true}]},null,0],[-162.73,-215.38,0,90.02,103.97,"interact","","",null,null,true,"关卡门通路",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-162.78,-163.97],"deg":-89.98,"w":104.12,"d":5.86,"z":0.41,"h":222.69,"j":-1.71,"swing":true}]},null,0],[-525.25,-1158.15,0,0.02,103.97,"interact","开井室门","",["73-2",9,81,"开井室门"],null,true,"关卡门通路",[["73-2",9,"开井室门"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-576.66,-1158.2],"deg":0.02,"w":104.12,"d":5.86,"z":0.41,"h":222.69,"j":-1.71,"swing":true}]},null,0],[960.25,65.07,0,90.02,103.97,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[960.19,116.48],"deg":-89.98,"w":104.12,"d":5.86,"z":0.41,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[580.03,1204.83,0,0.02,103.97,"interact","开门进小厅","",["73-2",1,81,"开门进小厅"],null,true,"关卡门通路",[["73-2",1,"开门进小厅"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[631.43,1204.88],"deg":-179.98,"w":104.12,"d":5.86,"z":0.41,"h":222.69,"j":-1.71,"swing":true}]},null,0]],"Scene_HistoryWell":[[-276.01,971.99,0,90.0,103.97,"interact","向右开门","",["73-3",8,82,"向右开门"],null,true,"关卡门通路",[["73-3",8,"向右开门"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-275.98,1023.4],"deg":-90.0,"w":104.51,"d":4.99,"z":0.0,"h":222.78,"j":-1.93,"swing":true}]},null,0],[-178.71,1227.04,0,0.0,103.97,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-229.72,1227.07],"deg":0.0,"w":104.51,"d":4.99,"z":0.0,"h":222.78,"j":-1.93,"swing":true,"lock":true}]},null,0],[-572.78,812.0,0,0.0,104.98,"interact","进入虫房","",["73-3",10,82,"进入虫房"],null,true,"关卡门通路",[["73-3",10,"进入虫房"],["73-3",12,"输密码出门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-521.5,812.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[482.99,-638.04,0,0.0,103.97,"interact","开门下水","",["73-3",3,82,"开门下水"],null,true,"关卡门通路",[["73-3",3,"开门下水"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[534.0,-638.07],"deg":-180.0,"w":104.51,"d":4.99,"z":0.0,"h":222.78,"j":-1.93,"swing":true}]},null,0]],"Hospital_OW_1F":[[375.0,2557.0,0,0.0,235.18,"locked","使用医院入口钥匙","医院入口钥匙",["68",17,74,"开医院正门"],["68",9],true,"门锁组件",[["68",17,"开医院正门"]],{"h":266.19,"d":26.7,"frame":true,"doors":[]},null,0],[325.0,2557.0,0.0,0.0,100,"locked","使用医院入口钥匙","医院入口钥匙",null,null,false,"门锁组件",[],null,null,0],[1300.5,1905.39,0,0.0,106.52,"interact","","",null,null,true,"关卡门通路",[],{"h":221.2,"d":59.62,"frame":true,"doors":[{"pivot":[1249.5,1907.0],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"initial":-15.0}]},null,0],[-375.0,1980.12,0,90.0,104.98,"interact","进接待台内侧","",["68",12,74,"进接待台内侧"],null,true,"关卡门通路",[["68",12,"进接待台内侧"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-375.0,2031.4],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-903.62,1706.99,0,0.0,104.98,"interact","开办公室北门","",["68",7,74,"开办公室北门"],null,true,"关卡门通路",[["68",7,"开办公室北门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-852.34,1706.99],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[578,-946,0.0,0,104,"interact","","",null,null,true,"关卡门通路",[],null,null,0],[358.52,-37.76,0,0.0,210.05,"interact","出南门","",["55",3,57,"出南门"],null,true,"关卡门通路",[["55",3,"出南门"]],{"h":228.39,"d":28.46,"frame":true,"doors":[{"pivot":[452.66,-32.77],"deg":-180.0,"w":97.41,"d":4.97,"z":0.01,"h":222.49,"j":-1.0,"swing":true,"initial":-5.0},{"pivot":[260.16,-32.77],"deg":-0.0,"w":97.41,"d":4.97,"z":0.01,"h":222.49,"j":-1.0,"swing":true,"initial":20.0}]},null,0],[-900.78,-43.0,0,0.0,104.98,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-849.5,-43.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"lock":true}]},null,0],[509,-946,0.0,0,104,"interact","推双门进娱乐室","",["55",1,57,"推双门进娱乐室"],null,true,"关卡门通路",[["55",1,"推双门进娱乐室"]],null,null,0],[525.0,681.22,0,90.0,104.98,"locked","需从门闩一侧打开","",["66",25,68,"从这侧拔栓"],null,true,"门锁组件",[["66",25,"从这侧拔栓"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[525.0,732.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[825.09,482.78,0,90.0,104.98,"interact","进更衣室","",["66",22,68,"进更衣室"],null,true,"关卡门通路",[["66",22,"进更衣室"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[825.09,431.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[1475.0,-217.22,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1475.0,-269.21],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-80.0}]},null,0],[1549.22,307.0,0,0.0,104.98,"interact","医生休息室","",["66",18,68,"医生休息室"],null,true,"关卡门通路",[["66",18,"医生休息室"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1600.5,307.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[2452.38,806.92,0,0.0,104.98,"interact","穿过3号诊室","",["66",4,68,"穿过3号诊室"],null,true,"关卡门通路",[["66",4,"穿过3号诊室"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[2503.66,806.92],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-1956.31,-743.0,0,0.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1905.03,-743.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-2175.0,-826.45,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-2173.73,-778.7],"deg":-90.0,"w":95.44,"d":5.35,"z":4.19,"h":174.05,"j":-0.19,"swing":true}]},null,0],[-2075.0,232.78,0,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2075.0,181.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[1891.44,132.24,0,90.0,210.05,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":228.39,"d":28.46,"frame":true,"doors":[]},null,0],[2449.96,92.0,0,0.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2500.8,91.99],"deg":-180.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[2224.82,-1017.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2224.81,-1068.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[2225.0,1381.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[2225.0,1432.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[2225.0,-1317.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2224.99,-1368.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[1925.0,-518.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1925.0,-467.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-849.22,1406.8,0,180.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-900.5,1406.8],"deg":-0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2449.66,1106.87,0,0.0,120.44,"interact","从楼梯进检查室2","",["66",3,68,"从楼梯进检查室2"],null,true,"实测门洞",[["66",3,"从楼梯进检查室2"]],{"h":246.25,"d":11.94,"frame":true,"doors":[]},null,0],[2225.0,576.78,0,90.0,104.98,"interact","从检查室到走廊","",["66",6,68,"从检查室到走廊"],null,true,"实测门洞",[["66",6,"从检查室到走廊"]],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[1300.34,-42.33,0,0.0,111.24,"interact","从淋浴间南门到走廊","",["66",15,68,"从淋浴间南门到走廊"],null,true,"实测门洞",[["66",15,"从淋浴间南门到走廊"]],{"h":224.56,"d":20.68,"frame":true,"doors":[]},null,0],[2079.19,1606.33,0,180.0,196.47,"interact","开东廊单门","",["68",2,74,"开东廊单门"],null,true,"实测门洞",[["68",2,"开东廊单门"]],{"h":222.32,"d":14.78,"frame":true,"doors":[]},null,0],[370.39,2150.43,0,0.0,210.0,"interact","穿过内门","",["68",16,74,"穿过内门"],null,true,"实测门洞",[["68",16,"穿过内门"]],{"h":228.49,"d":10.0,"frame":true,"doors":[]},null,0],[815.09,1132.78,0,90.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[815.09,1081.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-1797.5,-747.61,0,0.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":59.62,"frame":true,"doors":[]},null,0],[-1780.39,705.5,0,90.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":59.62,"frame":true,"doors":[]},null,0],[-2076.39,939.5,0,90.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":59.62,"frame":true,"doors":[]},null,0],[625.0,2257.78,0,90.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[625.0,2206.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[175.0,1181.08,0,90.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[175.0,1232.36],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-499.5,1015.39,0,0.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":59.62,"frame":true,"doors":[]},null,0],[2219.0,-2144.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[2219.0,-1774.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0]],"Hospital_OW_2F":[[375.0,1807.0,0,0.0,194.63,"locked","使用院长办公室钥匙","院长办公室钥匙",["61",31,63,"用钥匙开门"],["61",24],true,"门锁组件",[["61",31,"用钥匙开门"]],{"h":221.19,"d":25.08,"frame":true,"doors":[{"pivot":[472.0,1803.74],"deg":-180.0,"w":98.15,"d":9.54,"z":0.76,"h":220.04,"j":-1.04,"swing":true,"lock":true},{"pivot":[278.0,1803.74],"deg":0.0,"w":98.17,"d":9.54,"z":0.76,"h":220.04,"j":-1.04,"swing":true,"lock":true}]},null,0],[-2375.0,136.61,0,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2375.0,187.89],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-1019.35,131.61,0,90.0,207.53,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":216.97,"d":28.46,"frame":true,"doors":[{"pivot":[-1024.97,35.5],"deg":90.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true,"lock":true},{"pivot":[-1024.97,228.0],"deg":-90.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"lock":true}]},null,0],[2308.45,1287.0,0,0.0,95.62,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[2260.7,1288.27],"deg":0.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"lock":true}]},null,0],[2437.05,1287.0,0,0.0,95.62,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[2389.3,1288.27],"deg":0.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"lock":true}]},null,0],[2558.45,1287.0,0,0.0,95.62,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[2510.7,1288.27],"deg":0.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"lock":true}]},null,0],[2225.0,182.04,0,90.0,105.18,"locked","从C5开门","",["61",27,63,"从C5开门"],null,true,"门锁组件",[["61",27,"从C5开门"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2224.99,131.2],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[46.22,312.23,0,0.0,104.98,"locked","嵌入两枚戒指","",["67",3,69,"嵌入两枚戒指"],null,true,"门锁组件",[["67",3,"嵌入两枚戒指"]],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-449.96,1407.0,0,0.0,105.18,"locked","解锁卫生间","",["60",47,62,"解锁卫生间"],null,true,"门锁组件",[["60",47,"解锁卫生间"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-500.8,1407.01],"deg":0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[519.36,1135.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":29.49,"frame":true,"doors":[]},null,0],[25.0,1932.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-425.0,-668.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-425.0,-617.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2595.16,1706.3,0,180.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-2646.2,1706.3],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-1224.09,-563.57,0,90.0,125.59,"interact","从治疗室出来","",["56",15,58,"从治疗室出来"],null,true,"实测门洞",[["56",15,"从治疗室出来"]],{"h":233.34,"d":29.96,"frame":true,"doors":[]},null,0],[2225.0,-667.22,0,90.0,104.98,"interact","从L3进观察室","",["61",22,63,"从L3进观察室"],null,true,"实测门洞",[["61",22,"从L3进观察室"]],{"h":231.4,"d":25.38,"frame":true,"doors":[]},null,0],[-980.0,827.78,0,90.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-427.09,-463.56,0,90.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[2226.0,931.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2223.99,880.0],"deg":90.0,"w":106.44,"d":6.09,"z":-1.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[2228.56,1386.56,0,90.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":222.27,"d":23.93,"frame":true,"doors":[]},null,0],[2226.0,631.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2223.99,580.0],"deg":90.0,"w":106.44,"d":6.09,"z":-1.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-1695.78,1407.0,0,0.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-2075.0,876.22,0,90.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2075.0,927.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1351.5,1414.61,0,0.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":59.62,"frame":true,"doors":[]},null,0],[529.04,685.78,0,90.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":16.46,"frame":true,"doors":[]},null,0],[-1742.0,-180.0,0.0,90.0,105,"interact","进西楼梯间","",["56",25,58,"进西楼梯间"],null,false,"路线事件",[["56",25,"进西楼梯间"]],null,null,0],[358.0,1598.0,0.0,74.8,105,"pass","通过已开门","",["63",1,65,"通过已开门"],null,false,"关卡通路",[["63",1,"通过已开门"]],null,null,0]],"Hospital_OW_3F":[[175.0,1028.82,0,90.0,105.18,"locked","从里面解锁东门","",["62",21,64,"从里面解锁东门"],null,true,"门锁组件",[["62",21,"从里面解锁东门"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[174.99,977.98],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[357.8,1199.6,0,0.0,216.36,"interact","出I7双门","",["62",4,64,"出I7双门"],null,true,"关卡门通路",[["62",4,"出I7双门"],["62",23,"从双门回I7"]],{"h":199.33,"d":61.08,"frame":true,"doors":[{"pivot":[258.5,1206.97],"deg":0.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true},{"pivot":[451.0,1206.97],"deg":-180.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true}]},null,0],[-2375.68,128.54,0,90.0,104.98,"locked","需从门闩一侧打开","",["59",3,61,"从这侧拔栓"],null,true,"门锁组件",[["59",3,"从这侧拔栓"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2375.68,180.13],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[529.89,-655.0,0,0.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[477.0,-640.16],"deg":0.0,"w":106.84,"d":15.8,"z":-0.35,"h":222.61,"j":-1.55,"swing":false,"fixed":true}]},null,0],[-71.11,-655.0,0,0.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-121.0,-648.01],"deg":0.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[-604.87,-477.24,0,90.0,114.15,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":226.08,"d":11.94,"frame":true,"doors":[{"pivot":[-603.59,-528.68],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2374.79,732.33,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-2069.68,764.21,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2072.33,715.89],"deg":90.96,"w":106.44,"d":6.08,"z":-1.01,"h":222.13,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-1535.73,872.22,0,90.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-1225.0,-572.22,0,90.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1225.0,-625.0],"deg":90.0,"w":106.18,"d":4.97,"z":-1.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[229.11,-654.0,0,0.0,104.19,"unknown","","",null,null,true,"实测门洞",[],{"h":222.79,"d":25.29,"frame":true,"doors":[]},null,0],[174.61,590.5,0,90.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":59.62,"frame":true,"doors":[]},null,0],[530.11,727.5,0,90.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":59.62,"frame":true,"doors":[]},null,0],[525.08,445.5,0,90.0,106.52,"unknown","","",null,null,true,"实测门洞",[],{"h":221.2,"d":34.58,"frame":true,"doors":[]},null,0]],"Hospital_OW_BF":[[2227.98,2033.07,0,90.0,210.0,"locked","通过门口","",["65",12,67,"通过门口"],null,true,"门锁组件",[["65",12,"通过门口"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[2233.52,2128.5],"deg":-90.0,"w":98.14,"d":6.52,"z":-1.58,"h":222.6,"j":-1.74,"swing":true,"lock":true},{"pivot":[2233.52,1936.0],"deg":90.0,"w":98.12,"d":6.52,"z":-1.58,"h":222.6,"j":-1.69,"swing":true,"lock":true}]},null,0],[1672.39,631.41,0,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[1672.4,580.12],"deg":90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[-803.85,-45.05,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-752.56,-45.05],"deg":-180.0,"w":106.18,"d":4.97,"z":0.41,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-1234,-637,0.0,90,94,"interact","从西侧开口进维修室","",["64",4,66,"从西侧开口进维修室"],null,true,"实测门框",[["64",4,"从西侧开口进维修室"]],null,null,0],[173.9,1723.71,0,90.0,104.19,"unknown","","",null,null,true,"实测门洞",[],{"h":222.79,"d":33.41,"frame":true,"doors":[]},null,0],[175.0,681.89,0,90.0,104.19,"unknown","","",null,null,true,"实测门洞",[],{"h":222.79,"d":25.29,"frame":true,"doors":[]},null,0],[774.82,-416.1,0,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[774.84,-467.39],"deg":90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,1]],"Scene_ChaseStairs1":[[-2159.0,171.0,0.0,90.0,105,"interact","通过女像门","",["67-1",0,70,"通过女像门"],null,false,"路线事件",[["67-1",0,"通过女像门"]],null,null,0]],"Scene_ChaseRun":[[-1788.74,1644.01,0,0.0,104.98,"interact","推开下层门","",["67-3",3,72,"推开下层门"],null,true,"关卡门通路",[["67-3",3,"推开下层门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1840.02,1644.01],"deg":0.0,"w":106.18,"d":4.97,"z":2.39,"h":222.49,"j":-1.24,"swing":true}]},null,0]],"Hospital_FW_1F":[[-858.22,1488.0,0,180.0,104.98,"locked","需从门闩一侧打开","",["44",10,43,"从这侧拔栓"],null,true,"门锁组件",[["44",10,"从这侧拔栓"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-909.5,1488.0],"deg":-0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-1669.0,-748.55,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-1668.98,-794.76],"deg":90.0,"w":95.44,"d":5.35,"z":4.19,"h":174.05,"j":-0.19,"swing":true,"initial":-80.0}]},null,0],[-1669.0,-898.55,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-1668.84,-944.74],"deg":90.0,"w":95.44,"d":5.35,"z":4.19,"h":174.05,"j":-0.19,"swing":true,"initial":-85.0}]},null,0],[-1808.22,-662.0,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1859.5,-662.0],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-90.0}]},null,0],[2211.0,2113.0,0,90.0,210.0,"locked","需从门闩一侧打开","地下室钥匙",["39",16,38,"开东楼梯门"],["38",13],true,"门锁组件",[["39",16,"开东楼梯门"],["44",14,"通过已开门"],["46-2",2,"从东梯双门出来"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[2216.0,2016.5],"deg":90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true},{"pivot":[2216.0,2209.0],"deg":-90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true}]},null,0],[1466.0,-136.22,0,90.0,104.98,"interact","开淋浴房门","",["47",30,48,"开淋浴房门"],null,true,"关卡门通路",[["47",30,"开淋浴房门"],["47",32,"通过已开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1466.0,-188.4],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-100.0,"reverse":-100.0}]},null,0],[1540.22,388.0,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1592.21,388.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[1291.78,38.0,0,180.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1240.5,38.0],"deg":-0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[816.0,563.78,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[816.0,512.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":90.0}]},null,0],[1340.98,-517.0,0,0.0,209.97,"pass","通过已开门","",["48",4,49,"通过已开门"],null,true,"关卡门通路",[["48",4,"通过已开门"],["49",3,"通过已开门"]],{"h":304.84,"d":10.0,"frame":true,"doors":[{"pivot":[1437.5,-512.0],"deg":-180.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true},{"pivot":[1245.0,-512.0],"deg":0.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true}]},null,0],[2065.98,1723.0,0,0.0,209.97,"interact","","",null,null,true,"关卡门通路",[],{"h":304.84,"d":10.0,"frame":true,"doors":[{"pivot":[1969.55,1727.59],"deg":0.0,"w":97.41,"d":4.97,"z":-0.85,"h":222.49,"j":-1.0,"swing":true},{"pivot":[2162.05,1727.59],"deg":-180.0,"w":97.41,"d":4.97,"z":-0.85,"h":222.49,"j":-1.0,"swing":true}]},null,0],[2216.0,1462.22,0,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[2216.0,1513.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"lock":true}]},null,0],[2440.22,888.0,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[2491.5,888.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"initial":-15.0}]},null,0],[-1483.41,-112.04,0,90.0,261.27,"locked","开西梯门","",["49",21,50,"开西梯门"],null,true,"门锁组件",[["49",21,"开西梯门"]],{"h":219.75,"d":0,"frame":false,"doors":[{"pivot":[-1483.48,18.6],"deg":-90.0,"w":130.43,"d":4.5,"z":3.63,"h":219.41,"j":-0.25,"swing":true,"open":147.0,"reverse":-147.0,"lock":true},{"pivot":[-1483.34,-242.9],"deg":90.0,"w":130.84,"d":4.89,"z":3.23,"h":219.75,"j":-0.23,"swing":true,"open":147.0,"reverse":-147.0,"lock":true}]},null,0],[-168.74,1078.66,0,0.0,95.62,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-120.98,1077.39],"deg":-180.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"lock":true}]},null,0],[-43.74,1078.66,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[4.55,1077.48],"deg":180.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"initial":20.0}]},null,0],[616.0,2338.78,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[616.0,2287.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"initial":-85.0}]},null,0],[-384.0,2062.54,0,90.0,104.98,"interact","开西侧单门","",["38",8,37,"开西侧单门"],null,true,"关卡门通路",[["38",8,"开西侧单门"],["39",7,"通过已开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-384.0,2114.53],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-909.78,1787.99,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-857.79,1787.99],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[516.0,762.22,0,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[516.0,813.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[366.0,2233.0,0,0.0,210.0,"interact","推开内门","",["38",1,37,"推开内门"],null,true,"关卡门通路",[["38",1,"推开内门"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[462.5,2238.0],"deg":-180.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true},{"pivot":[270.0,2238.0],"deg":0.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true}]},null,0],[366.0,2638.0,0,180.0,235.18,"interact","医院正门","",["38",0,37,"医院正门"],null,true,"关卡门通路",[["38",0,"医院正门"]],{"h":266.19,"d":26.7,"frame":true,"doors":[]},null,0],[-1239.0,1638.0,0,90.0,210.0,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[-1234.0,1541.5],"deg":90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true},{"pivot":[-1234.0,1734.0],"deg":-90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true}]},null,0],[366.0,43.0,0,0.0,210.0,"interact","","",null,null,true,"关卡门通路",[],{"h":228.49,"d":10.0,"frame":true,"doors":[]},null,0],[1861.0,213.0,0,90.0,210.0,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[1856.0,116.5],"deg":90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true},{"pivot":[1856.0,309.0],"deg":-90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true}]},null,0],[-534,263,0.0,90,104,"interact","","",null,null,true,"关卡门通路",[],null,null,0],[-909.78,38.0,0,0.0,104.98,"locked","需从门闩一侧打开","",["47",11,48,"从药房内拔南门门栓"],null,true,"门锁组件",[["47",11,"从药房内拔南门门栓"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-858.5,38.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"lock":true}]},null,0],[1291.78,1988.0,0,0.0,104.98,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1240.5,1988.0],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"lock":true}]},null,0],[166.0,1262.22,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[166.0,1313.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"initial":-10.0}]},null,0],[340.92,439.71,0,0.0,194.99,"locked","使用一楼内部病房钥匙","一楼内部病房钥匙",["47",2,48,"用钥匙开门"],["46",9],true,"门锁组件",[["47",2,"用钥匙开门"]],{"h":222.63,"d":21.75,"frame":true,"doors":[{"pivot":[244.42,439.71],"deg":0.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true},{"pivot":[436.92,439.71],"deg":-180.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true}]},null,0],[416.0,2638.0,0.0,180.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[316.0,38.0,0.0,0.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-534,163,0.0,90,104,"interact","","",null,null,true,"关卡门通路",[],null,null,0],[-2084.0,1013.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2084.07,962.07],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2084.0,313.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2084.07,262.07],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[553.2,-886.2,0.0,90.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-1210.5,-1301.4,0.0,90.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[10.1,-2866.7,0.0,90.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-2009.78,-662.0,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1958.0,-662.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2069.0,-99.1,0.0,90.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[2216.0,657.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[2216.0,606.0],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[2441.11,173.0,0,0.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[2492.4,173.01],"deg":-180.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[-508.22,1098.0,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-573.09,1113.29],"deg":0.0,"w":134.55,"d":9.33,"z":0.29,"h":224.52,"j":0.0,"swing":false,"fixed":true}]},null,0],[-468,-2365,0.0,90,104,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-2384.0,663.78,0,90.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[2240.0,-2028.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[2216.0,-1686.96,0,90.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,-1737.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[2216.0,-1236.96,0,90.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,-1287.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[2216.0,-936.96,0,90.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,-987.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[1916.0,-437.63,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[1916.07,-385.93],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2216.0,-187.11,0,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[2216.01,-238.21],"deg":90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,1],[2216.0,-536.96,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,-587.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,1],[816.0,1213.78,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[816.0,1162.0],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[367.0,-310.0,0.0,76.8,105,"interact","通过门口","",["47",4,48,"通过门口"],null,false,"关卡通路",[["47",4,"通过门口"]],null,null,0],[1344.0,-726.0,0.0,36.2,105,"interact","通过门口","",["47",28,48,"通过门口"],null,false,"关卡通路",[["47",28,"通过门口"]],null,null,0],[1292.0,-133.0,0.0,26.6,105,"locked","从这侧拔栓","",["47",33,48,"从这侧拔栓"],null,false,"关卡通路",[["47",33,"从这侧拔栓"]],null,null,0],[-661.0,-102.0,0.0,90.0,105,"interact","药房排水管","",["47",37,48,"药房排水管"],null,false,"关卡通路",[["47",37,"药房排水管"],["48",0,"通过已开门"]],null,null,0],[-911.0,-102.0,0.0,37.7,105,"locked","从已拔栓的南门回药房","",["47",36,48,"从已拔栓的南门回药房"],null,false,"关卡通路",[["47",36,"从已拔栓的南门回药房"],["48",1,"通过已开门"]],null,null,0],[1292.0,221.0,0.0,71.9,105,"pass","通过已开门","",["48",3,49,"通过已开门"],null,false,"关卡通路",[["48",3,"通过已开门"],["49",4,"通过已开门"]],null,null,0],[-911.0,221.0,0.0,90.0,105,"pass","通过已开门","",["49",5,50,"通过已开门"],null,false,"关卡通路",[["49",5,"通过已开门"]],null,null,0]],"Hospital_FW_BF":[[316.0,43.0,0,180.0,210.0,"interact","通过门口","",["40",6,39,"通过门口"],null,true,"关卡门通路",[["40",6,"通过门口"],["41",24,"通过已开门"]],{"h":228.14,"d":10.0,"frame":true,"doors":[{"pivot":[412.5,38.03],"deg":-180.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true},{"pivot":[219.99,38.03],"deg":-0.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"initial":22.12}]},null,0],[2211.0,2113.0,0,90.0,210.0,"locked","使用地下室钥匙","地下室钥匙",null,null,true,"门锁组件",[],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[2215.97,2209.5],"deg":-90.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true,"lock":true},{"pivot":[2215.97,2017.0],"deg":90.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"lock":true}]},null,0],[166.0,1812.89,0,90.0,104.19,"locked","需从门闩一侧打开","",["41",22,40,"从这侧拔栓"],null,true,"门锁组件",[["41",22,"从这侧拔栓"]],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[166.01,1761.6],"deg":90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":true,"lock":true}]},null,0],[1666.0,713.11,0,90.0,104.19,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[1665.99,764.4],"deg":-90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":true,"lock":true}]},null,0],[166.0,762.89,0,90.0,104.19,"unknown","","",null,null,true,"实测门洞",[],{"h":222.79,"d":25.29,"frame":true,"doors":[]},null,0],[766.0,-337.11,0,90.0,104.19,"unknown","","",null,null,true,"实测门洞",[],{"h":222.79,"d":25.29,"frame":true,"doors":[]},null,0],[1315.92,2381.42,0,90.0,114.94,"locked","","",null,null,true,"关卡门扇组件",[],{"h":256.38,"d":14.35,"frame":true,"doors":[{"pivot":[1310.87,2438.0],"deg":-90.0,"w":114.78,"d":9.32,"z":-0.33,"h":260.29,"j":-0.08,"swing":false,"rail":[0.0,95.0,0.0],"lock":true}]},null,0],[-808.89,38.0,0,0.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-859.68,39.47],"deg":0.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,1],[2598.0,2082.0,0.0,90.0,105,"locked","用钥匙开门","地下室钥匙",["40",0,39,"用钥匙开门"],["38",13],false,"关卡通路",[["40",0,"用钥匙开门"]],null,null,0]],"Hospital_FW_2F":[[-2608.96,1488.0,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-2659.8,1488.01],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"initial":-30.0}]},null,0],[2211.0,2113.0,0,90.0,210.0,"locked","需从门闩一侧打开","",["42",3,41,"从走廊侧拔东楼梯门栓，原路返回"],null,true,"门锁组件",[["42",3,"从走廊侧拔东楼梯门栓，原路返回"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[2216.0,2016.5],"deg":90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true},{"pivot":[2216.0,2209.0],"deg":-90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true}]},null,0],[516.0,1212.22,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[516.0,1263.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[341.0,943.0,0,180.0,210.0,"interact","沿中廊向南穿双门","",["42",14,41,"沿中廊向南穿双门"],null,true,"关卡门通路",[["42",14,"沿中廊向南穿双门"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[437.53,948.0],"deg":180.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true,"initial":-85.0},{"pivot":[244.97,948.01],"deg":-0.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"initial":60.0}]},null,0],[366.0,1888.0,0,0.0,194.63,"interact","","",null,null,true,"关卡门通路",[],{"h":221.19,"d":25.08,"frame":true,"doors":[{"pivot":[463.0,1884.74],"deg":-180.0,"w":98.15,"d":9.54,"z":0.76,"h":220.04,"j":-1.04,"swing":true},{"pivot":[269.0,1884.74],"deg":0.0,"w":98.17,"d":9.54,"z":0.76,"h":220.04,"j":-1.04,"swing":true}]},null,0],[-35.18,1263.13,0,90.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-35.17,1313.97],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-458.6,1488.42,0,180.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-509.45,1488.42],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[2299.45,1368.0,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[2253.26,1367.84],"deg":-0.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"initial":-85.0}]},null,0],[2424.45,1368.0,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[2376.97,1369.25],"deg":-0.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"initial":-10.0}]},null,0],[2549.45,1368.0,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[2503.17,1368.24],"deg":-0.0,"w":95.44,"d":5.35,"z":34.19,"h":174.05,"j":-0.19,"swing":true,"initial":-70.0}]},null,0],[2216.0,1013.04,0,90.0,105.18,"interact","进 C3 存档","",["42",7,41,"进 C3 存档"],null,true,"关卡门通路",[["42",7,"进 C3 存档"],["42",9,"出 C3 后向北"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,962.2],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"initial":-20.0}]},null,0],[1091.04,1788.0,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[1040.2,1788.01],"deg":0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[2216.0,1463.04,0,90.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,1412.2],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[1640.96,1788.0,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[1691.8,1787.99],"deg":-180.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[-2559.78,-662.0,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2508.5,-662.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-90.0}]},null,0],[-2384.0,212.22,0,90.0,104.98,"interact","通过门口","",["42",31,41,"通过门口"],null,true,"关卡门通路",[["42",31,"通过门口"],["42",35,"通过已开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2384.0,263.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-25.0}]},null,0],[-2034.0,-657.0,0,0.0,210.0,"interact","开休息室","",["42",38,41,"开休息室"],null,true,"关卡门通路",[["42",38,"开休息室"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[-1937.5,-662.0],"deg":-180.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true},{"pivot":[-2130.0,-662.0],"deg":0.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true}]},null,0],[-734.0,-386.96,0,90.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-734.01,-437.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"initial":30.0}]},null,0],[-1234.0,-486.96,0,90.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-1234.01,-537.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-434.0,-586.22,0,90.0,104.98,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-434.0,-637.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-159.78,2238.0,0,0.0,104.98,"locked","使用院长的储藏室钥匙","院长的储藏室钥匙",["52",9,53,"用钥匙开门"],["52",6],true,"门锁组件",[["52",9,"用钥匙开门"],["52",11,"通过已开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-108.5,2238.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[1861.0,213.0,0,90.0,210.0,"interact","在 C5 前向西穿双门","",["42",12,41,"在 C5 前向西穿双门"],null,true,"关卡门通路",[["42",12,"在 C5 前向西穿双门"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[1855.97,309.5],"deg":-90.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true},{"pivot":[1855.97,117.0],"deg":90.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true}]},null,0],[1521.0,1638.0,0,90.0,210.0,"locked","从 C1 侧解锁后折返","",["42",17,41,"从 C1 侧解锁后折返"],null,true,"门锁组件",[["42",17,"从 C1 侧解锁后折返"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[1516.03,1541.5],"deg":90.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true,"lock":true},{"pivot":[1516.03,1734.0],"deg":-90.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"lock":true}]},null,0],[1322.47,43.0,0,0.0,210.0,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":306.19,"d":10.0,"frame":true,"doors":[{"pivot":[1417.5,38.03],"deg":-180.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true,"lock":true},{"pivot":[1225.0,38.03],"deg":0.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"lock":true}]},null,0],[-434.0,-386.22,0,90.0,104.98,"locked","护士站","",["50",5,51,"护士站"],null,true,"门锁组件",[["50",5,"护士站"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-434.0,-438.0],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[1341.04,1488.0,0,180.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[1290.2,1488.01],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[2216.0,263.04,0,90.0,105.18,"interact","到门前触发剧情","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,212.2],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[1391.04,388.0,0,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[1340.2,388.01],"deg":0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[941.04,938.0,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[890.2,938.01],"deg":0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[-1039.0,213.0,0,90.0,210.0,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[-1033.97,116.5],"deg":90.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true,"lock":true},{"pivot":[-1033.97,309.0],"deg":-90.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"lock":true}]},null,0],[-689.0,802.22,0,90.0,104.98,"interact","开杂物间门","",["43",20,42,"开杂物间门"],null,true,"关卡门通路",[["43",20,"开杂物间门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-689.0,853.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-2084.0,957.22,0,90.0,104.98,"locked","使用L1房间钥匙","L1房间钥匙",["43",5,42,"用钥匙开门"],["42",40],true,"门锁组件",[["43",5,"用钥匙开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2084.0,1008.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-1558.96,1788.0,0,180.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-1609.8,1788.01],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-1704.78,1488.0,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1652.12,1489.13],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-759.35,1488.14,0,0.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-810.02,1487.89],"deg":0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-2608.96,1788.0,0,180.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-2659.8,1788.01],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-2384.0,762.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2384.0,813.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-1583.98,383.0,0,180.0,209.97,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":304.84,"d":10.0,"frame":true,"doors":[]},null,0],[516.0,763.04,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[516.2,711.99],"deg":87.63,"w":106.44,"d":6.08,"z":1.58,"h":222.11,"j":-2.73,"swing":false,"fixed":true}]},null,0],[711.0,2018.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[711.0,1967.0],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2216.0,713.04,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[2215.99,662.5],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-1434.0,467.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-1430.81,417.14],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-14,2122,0.0,90,94,"interact","进院长室侧间","",["42",22,41,"进院长室侧间"],null,true,"实测门框",[["42",22,"进院长室侧间"],["42",26,"原路返回"]],null,null,0],[-989.0,908.78,0,90.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[706.0,2463.78,0,90.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":222.27,"d":27.08,"frame":true,"doors":[]},null,0],[-2159.04,1788.0,0,0.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-2108.0,1775.99],"deg":178.08,"w":106.44,"d":6.09,"z":1.85,"h":222.22,"j":-2.73,"swing":false,"fixed":true}]},null,1],[366.0,1652.0,0.0,58.5,105,"interact","通过门口","",["42",19,41,"通过门口"],null,false,"关卡通路",[["42",19,"通过门口"],["42",29,"通过已开门"],["52",5,"通过已开门"]],null,null,0],[-2082.0,-532.0,0.0,28.3,105,"pass","通过已开门","",["43",2,42,"通过已开门"],null,false,"关卡通路",[["43",2,"通过已开门"]],null,null,0],[2037.0,2112.0,0.0,140.5,105,"locked","穿过已拔栓的东楼梯门","",["45",1,44,"穿过已拔栓的东楼梯门"],null,false,"关卡通路",[["45",1,"穿过已拔栓的东楼梯门"],["46-1",6,"返回东楼梯间"]],null,null,0],[2037.0,1652.0,0.0,96.1,105,"locked","穿过已从 C1 侧解锁的双门","",["45",2,44,"穿过已从 C1 侧解锁的双门"],null,false,"关卡通路",[["45",2,"穿过已从 C1 侧解锁的双门"],["46-1",5,"穿过南廊门"]],null,null,0],[-1134.0,-89.0,0.0,0.0,105,"interact","取发霉底片","",["50",7,51,"取发霉底片"],null,false,"关卡通路",[["50",7,"取发霉底片"]],null,null,0],[-1378.0,-467.0,0.0,41.4,105,"interact","通过门口","",["50",9,51,"通过门口"],null,false,"关卡通路",[["50",9,"通过门口"]],null,null,0],[357.0,2122.0,0.0,161.4,105,"pass","通过已开门","",["52",23,53,"通过已开门"],null,false,"关卡通路",[["52",23,"通过已开门"]],null,null,0]],"Hospital_FW_3F":[[-78.89,-557.0,0,0.0,104.19,"interact","","",null,null,true,"关卡门通路",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-27.6,-556.99],"deg":-180.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":true},{"pivot":[-131.23,-546.69],"deg":0.0,"w":106.84,"d":15.8,"z":-0.35,"h":222.61,"j":-1.55,"swing":true}]},null,0],[521.14,-557.0,0,0.0,104.19,"interact","","",null,null,true,"关卡门通路",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[572.44,-557.0],"deg":-180.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":true,"initial":-80.0},{"pivot":[564.59,-453.15],"deg":0.0,"w":106.84,"d":15.8,"z":-0.35,"h":222.61,"j":-1.55,"swing":true,"initial":-80.0}]},null,0],[861.0,33.0,0,0.0,210.0,"interact","过东侧双门","",["54",4,56,"过东侧双门"],null,true,"关卡门通路",[["54",4,"过东侧双门"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[764.5,37.97],"deg":-0.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true},{"pivot":[957.0,37.97],"deg":180.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true}]},null,0],[-1533.0,525.81,0,90.0,104.98,"interact","通过门口","",["46",11,45,"通过门口"],null,true,"关卡门通路",[["46",11,"通过门口"],["46",15,"通过已开门"],["51",6,"通过已开门"],["51",10,"通过已开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1533.0,474.53],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-20.0}]},null,0],[-2384.0,212.22,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2384.0,263.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-1533.0,924.22,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1533.0,975.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":15.0}]},null,0],[-2083.0,825.78,0,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2083.0,774.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-604.0,-387.04,0,90.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-603.99,-336.2],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[-1234.0,-486.96,0,90.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-1234.01,-537.8],"deg":90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-2384.0,812.63,0,90.0,104.98,"locked","开D1锁","",["51",14,52,"开D1锁"],null,true,"门锁组件",[["51",14,"开D1锁"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2384.0,863.91],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[346.0,1283.0,0,0.0,210.0,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[442.5,1288.03],"deg":-180.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true,"lock":true},{"pivot":[250.0,1288.03],"deg":0.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true,"lock":true}]},null,0],[-1884.0,-657.0,0,0.0,210.0,"interact","","",null,null,true,"关卡门通路",[],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[-1980.5,-662.03],"deg":0.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true},{"pivot":[-1788.0,-662.03],"deg":-180.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true}]},null,0],[166.0,672.96,0,90.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[166.0,723.81],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true,"initial":80.0}]},null,0],[-1484,-62,0.0,90,104,"interact","","",null,null,true,"关卡门通路",[],null,null,0],[-1484,-162,0.0,90,104,"interact","","",null,null,true,"关卡门通路",[],null,null,0],[1511.96,1254.1,0,180.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[1461.12,1254.11],"deg":-0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[221.04,-557.0,0,180.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[168.28,-546.86],"deg":0.0,"w":106.84,"d":15.8,"z":-0.35,"h":222.61,"j":-1.55,"swing":false,"fixed":true}]},null,0],[-2080.0,363.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2080.0,312.5],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2537,-460,0.0,134,94,"locked","开屋顶门","楼顶钥匙",["53",5,54,"开屋顶门"],["52",19],true,"实测门框",[["53",5,"开屋顶门"]],null,null,0],[516.0,527.89,0,90.0,104.19,"unknown","","",null,null,true,"静态门框",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[516.01,476.6],"deg":90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[516.0,807.89,0,90.0,104.19,"unknown","","",null,null,true,"静态门框",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[516.01,756.6],"deg":90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[516.0,1107.89,0,90.0,104.19,"unknown","","",null,null,true,"静态门框",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[516.01,1056.6],"deg":90.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[166.0,1122.96,0,90.0,105.18,"unknown","","",null,null,true,"静态门框",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[166.01,1173.8],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-1343.0,-58.0,0.0,132.3,105,"interact","通过门口","",["46",1,45,"通过门口"],null,false,"关卡通路",[["46",1,"通过门口"],["46",20,"通过已开门"],["51",1,"通过已开门"],["51",25,"通过已开门"],["53",1,"通过已开门"]],null,null,0],[342.0,493.0,0.0,0.0,105,"interact","随劳拉穿过双门","",["54",8,56,"随劳拉穿过双门"],null,false,"路线事件",[["54",8,"随劳拉穿过双门"]],null,null,0],[342.0,1132.0,0.0,0.0,105,"interact","通过门口","",["54",9,56,"通过门口"],null,false,"关卡通路",[["54",9,"通过门口"]],null,null,0]],"Hospital_FW_RF":[[-828.73,298.03,0,0.0,196.26,"interact","","",null,null,true,"关卡门通路",[],{"h":222.6,"d":0,"frame":false,"doors":[{"pivot":[-732.5,298.03],"deg":-180.0,"w":98.14,"d":6.52,"z":0.19,"h":222.6,"j":-1.74,"swing":true},{"pivot":[-925.0,298.03],"deg":0.0,"w":98.12,"d":6.52,"z":0.19,"h":222.6,"j":-1.69,"swing":true}]},null,0],[-2468.22,-499.3,0,0.0,104.98,"locked","使用楼顶钥匙","楼顶钥匙",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2519.5,-499.3],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-659.0,418.68,0,90.0,99.05,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":215.62,"d":23.93,"frame":true,"doors":[{"pivot":[-654.01,371.54],"deg":90.0,"w":100.24,"d":6.09,"z":-0.15,"h":215.78,"j":-2.57,"swing":false,"fixed":true}]},null,0],[-1792.0,-946.22,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1795.0,-997.0],"deg":90.0,"w":106.18,"d":4.97,"z":13.07,"h":210.97,"j":-1.24,"swing":false,"fixed":true}]},null,1]],"LakeviewHotel_FW_3F":[[1366.13,-119.86,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1417.95,-120.0],"deg":-180.0,"w":106.12,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2341.86,1804.18,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2342.0,1856.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[317.82,-420.14,0,0.0,105.03,"interact","进314","",["126",6,165,"进314"],null,true,"关卡门通路",[["126",6,"进314"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[266.5,-420.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-20.0}]},null,0],[1292.14,-644.18,0,90.0,105.03,"interact","进浴室","",["126",11,165,"进浴室"],null,true,"关卡门通路",[["126",11,"进浴室"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1292.0,-695.5],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-30.0}]},null,0],[2341.86,1204.18,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2342.0,1256.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2642.14,-944.18,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2642.0,-995.5],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2117.82,1079.86,0,0.0,105.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2066.0,1080.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[1141.86,104.18,0,90.0,105.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1142.0,156.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2866.18,-719.86,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2918.0,-720.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[3417.82,-1420.14,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3366.0,-1420.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-112.0,"reverse":-112.0}]},null,0],[2817.82,-1420.14,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2766.0,-1420.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2941.86,2304.18,0,90.0,105.03,"interact","302旁拉推车","",["126",18,165,"302旁拉推车"],null,true,"关卡门通路",[["126",18,"302旁拉推车"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2942.0,2356.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2942.14,-1644.18,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2942.0,-1696.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-1853.04,-970.01,0,90.0,210.0,"interact","","",null,null,true,"关卡门通路",[],{"h":230.5,"d":9.91,"frame":true,"doors":[{"pivot":[-1858.0,-1066.5],"deg":90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true},{"pivot":[-1858.0,-874.0],"deg":-90.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true}]},null,0],[-656.98,-270.01,0,90.0,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-656.99,-366.5],"deg":90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true},{"pivot":[-656.99,-173.5],"deg":-90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true}]},null,0],[3538.57,-1642.77,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3538.48,-1694.24],"deg":90.0,"w":106.12,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2640.92,-194.04,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2640.84,-245.5],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2118.58,1678.73,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2170.05,1678.63],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[541.86,-595.81,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[542.0,-544.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1067.82,-420.14,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1016.5,-420.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[3068.58,2080.29,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3120.05,2080.2],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[3664.97,2080.29,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3716.43,2080.2],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2166.2,2230.15,0,180.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2217.02,2230.0],"deg":180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2344.23,604.33,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2340.88,657.97],"deg":-90.0,"w":106.18,"d":4.97,"z":-1.56,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[3540.64,2304.33,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3546.43,2355.2],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1591.75,-270.01,0,90.0,194.96,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.41,"frame":true,"doors":[]},null,0],[464.97,-69.71,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[516.43,-69.8],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2064.97,-120.5,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2116.43,-120.59],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1116.75,779.68,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[1466.75,777.29,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[1066.75,-1315.77,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[1698.73,-1118.91,0,0.0,105.03,"unknown","","",null,null,true,"静态门框",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1647.05,-1117.67],"deg":0.0,"w":106.12,"d":4.97,"z":-0.24,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2865.01,778.77,0,180.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2812.88,773.19],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[3017.82,1529.85,0,180.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2965.72,1518.9],"deg":-5.91,"w":106.12,"d":4.96,"z":-0.0,"h":222.1,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-287.81,-417.99,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-236.34,-418.08],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.42,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-891.36,-1116.52,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-943.18,-1110.09],"deg":0.0,"w":106.12,"d":4.97,"z":1.7,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[1367.0,-271.0,0.0,139.8,105,"interact","通过门口","",["126",1,165,"通过门口"],null,false,"关卡通路",[["126",1,"通过门口"]],null,null,0]],"LakeviewHotel_FW_2F":[[2066.18,-119.86,0,0.0,105.03,"interact","入卫生间","",["127",5,166,"入卫生间"],null,true,"关卡门通路",[["127",5,"入卫生间"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2118.0,-120.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-28.51}]},null,0],[1141.86,-1095.82,0,90.0,105.03,"interact","通过门口","",["127",22,166,"通过门口"],null,true,"关卡门通路",[["127",22,"通过门口"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1142.0,-1044.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-15.0}]},null,0],[1491.99,-120.01,0,0.0,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[1395.5,-120.0],"deg":0.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true},{"pivot":[1588.5,-120.0],"deg":-180.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true}]},null,0],[-1557.86,-1194.18,0,90.0,105.03,"interact","通过门口","",["127",34,166,"通过门口"],null,true,"关卡门通路",[["127",34,"通过门口"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1558.0,-1246.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-123.0,"reverse":-123.0}]},null,0],[2642.14,-194.18,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2642.0,-246.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-25.44}]},null,0],[-1858.0,1575.04,0,0.0,210.0,"interact","","",null,null,true,"关卡门通路",[],{"h":230.5,"d":9.91,"frame":true,"doors":[{"pivot":[-1954.5,1580.0],"deg":-0.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true},{"pivot":[-1762.0,1580.0],"deg":180.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true}]},null,0],[392.0,-424.95,0,180.0,210.0,"interact","","",null,null,true,"关卡门通路",[],{"h":299.45,"d":9.91,"frame":true,"doors":[{"pivot":[291.8,-420.0],"deg":0.0,"w":98.9,"d":4.97,"z":0.0,"h":270.02,"j":-1.17,"swing":true},{"pivot":[486.7,-420.0],"deg":-180.0,"w":98.9,"d":4.97,"z":0.0,"h":270.02,"j":-1.67,"swing":true}]},null,0],[2865.16,28.02,0,0.0,105.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2916.98,27.87],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[1591.86,-695.82,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1592.0,-644.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2787.99,1305.74,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2784.41,1253.3],"deg":90.18,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2157.86,52.41,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2158.0,0.96],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1146.48,-269.99,0,90.0,194.96,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.41,"frame":true,"doors":[]},null,0],[1713.86,-870.21,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1661.42,-870.12],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-532.18,-570.14,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-583.63,-570.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-357.99,-270.01,0,90.0,194.96,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.41,"frame":true,"doors":[]},null,0],[-83.25,-1320.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[1742.0,1055.25,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[2812.76,-1419.66,0,180.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2864.57,-1419.8],"deg":180.0,"w":106.12,"d":4.97,"z":3.77,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2341.86,1804.18,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2342.01,1856.45],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2642.14,-944.18,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2642.0,-996.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2167.82,2229.86,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2116.37,2230.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2967.74,2229.86,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2916.28,2230.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2638.5,555.74,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2634.48,503.3],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2865.16,-723.11,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2916.98,-723.25],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[3417.82,-1420.14,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3366.58,-1413.25],"deg":-7.41,"w":106.12,"d":4.97,"z":2.06,"h":221.63,"j":-1.24,"swing":false,"fixed":true}]},null,1],[3542.14,-1644.18,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3542.0,-1695.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[2939.87,-1644.59,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2935.84,-1697.04],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2034.01,-1417.73,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2085.11,-1417.59],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-1857.98,-598.22,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1858.0,-653.22],"deg":104.36,"w":106.12,"d":4.97,"z":-0.0,"h":221.63,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2083.78,-820.0,0,180.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2033.0,-820.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-1158.0,604.22,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1158.0,655.64],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2158.0,655.78,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2158.0,604.36],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2008.0,1354.22,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2008.0,1405.64],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-1708.0,1055.78,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1708.0,1004.36],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2632.18,-1420.14,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2684.51,-1422.03],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[1496.0,-259.0,0.0,151.0,105,"interact","通过门口","",["127",18,166,"通过门口"],null,false,"关卡通路",[["127",18,"通过门口"]],null,null,0]],"LakeviewHotel_FW_BF":[[-2003.06,-905.38,0,90.0,119.25,"locked","到门前触发剧情","",["128",23,167,"门前触发剧情"],null,true,"门锁组件",[["128",23,"门前触发剧情"]],{"h":299.45,"d":9.91,"frame":true,"doors":[]},null,0],[-488.0,-2065.04,0,0.0,120.0,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":228.92,"d":9.91,"frame":true,"doors":[{"pivot":[-436.91,-2071.88],"deg":-178.81,"w":104.49,"d":5.99,"z":-0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-658.0,-944.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-658.0,-995.0],"deg":90.0,"w":106.18,"d":4.97,"z":-0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[317.0,-1624.96,0,180.0,120.0,"interact","吧台后进厨房","",["128",11,167,"吧台后进厨房"],null,true,"实测门洞",[["128",11,"吧台后进厨房"]],{"h":228.92,"d":9.91,"frame":true,"doors":[]},null,0],[-58.0,-1895.78,0,90.0,104.98,"interact","厨房西侧单门","",["128",13,167,"厨房西侧单门"],null,true,"实测门洞",[["128",13,"厨房西侧单门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[391.99,-720.01,0,0.0,194.96,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.41,"frame":true,"doors":[]},null,0],[-658.14,604.18,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-658.0,656.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1]],"LakeviewHotel_FW_EF":[[-2756.89,-2008.83,0,0.0,103.03,"interact","出电视间","",["129",10,168,"出电视间"],null,true,"关卡门通路",[["129",10,"出电视间"]],{"h":222.38,"d":25.36,"frame":true,"doors":[{"pivot":[-2809.02,-2007.47],"deg":0.0,"w":102.69,"d":4.79,"z":-0.8,"h":222.5,"j":0.47,"swing":true}]},null,0],[-3358.0,-1280.78,0,90.0,104.98,"interact","通过门口","",["129",5,168,"通过门口"],null,true,"关卡门通路",[["129",5,"通过门口"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3358.0,-1229.0],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[33.52,-2782.77,0,90.0,104.19,"interact","进门","",["129",17,168,"进门"],null,true,"关卡门通路",[["129",17,"进门"]],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[33.53,-2834.06],"deg":90.0,"w":105.92,"d":5.0,"z":-0.79,"h":222.5,"j":-1.83,"swing":true}]},null,0],[-2158.02,-600.04,0,0.0,118.53,"interact","开楼梯门","",["129",2,168,"开楼梯门"],null,true,"关卡门通路",[["129",2,"开楼梯门"]],{"h":228.92,"d":9.91,"frame":true,"doors":[{"pivot":[-2107.0,-605.0],"deg":-180.0,"w":104.7,"d":5.99,"z":-0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-3048.02,-929.44,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3048.02,-981.3],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-2832.98,-1401.31,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2883.96,-1400.98],"deg":0.0,"w":105.24,"d":4.97,"z":1.81,"h":222.49,"j":-1.38,"swing":false,"fixed":true}]},null,0],[-1562.94,-805.0,0,90.0,210.0,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":299.45,"d":9.91,"frame":true,"doors":[]},null,0],[-3351.77,-278.61,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3351.73,-226.83],"deg":-83.62,"w":106.91,"d":5.92,"z":-0.52,"h":223.87,"j":-1.38,"swing":false,"fixed":true}]},null,1],[-1848.46,-89.55,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1856.63,-141.3],"deg":92.59,"w":106.91,"d":5.92,"z":-0.52,"h":223.87,"j":-1.38,"swing":false,"fixed":true}]},null,1],[-2678.78,-205.0,0,0.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2613.28,-220.92],"deg":179.98,"w":131.47,"d":6.46,"z":55.25,"h":160.27,"j":0.0,"swing":false,"fixed":true}]},null,1],[-2282.22,-1405.0,0,0.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2334.07,-1405.0],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,1]],"LakeviewHotel_OW_GF":[[-65.0,-2544.95,0,0.0,202.54,"interact","","",null,null,true,"关卡门通路",[],{"h":283.47,"d":63.34,"frame":true,"doors":[{"pivot":[-165.55,-2545.66],"deg":0.0,"w":101.86,"d":4.97,"z":5.0,"h":283.36,"j":-1.16,"swing":true},{"pivot":[35.11,-2545.66],"deg":180.0,"w":101.86,"d":4.97,"z":5.0,"h":283.36,"j":-1.67,"swing":true,"initial":30.0}]},null,0],[1285.14,-1776.56,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1285.0,-1828.37],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[1832.6,616.9,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-1540.03,-1805.96,0,180.0,213.06,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":394.0,"d":9.91,"frame":true,"doors":[]},null,0],[-448.83,-812.91,0,77.92,271.59,"locked","剪断锁链开花园门","剪链钳",["113",4,143,"剪断锁链开花园门"],["110",15],true,"实测门框",[["113",4,"剪断锁链开花园门"],["113",18,"从同一扇花园门返回"]],{"h":204.75,"d":0,"frame":false,"doors":[{"pivot":[-476.84,-943.78],"deg":77.92,"w":136.28,"d":3.49,"z":-2.49,"h":203.89,"j":-2.56,"swing":true,"open":70.0,"reverse":-70.0,"lock":true},{"pivot":[-420.92,-682.51],"deg":-102.08,"w":135.31,"d":4.06,"z":-3.26,"h":204.75,"j":-2.56,"swing":true,"open":75.0,"reverse":-75.0,"lock":true}]},null,0],[2522,-279,0.0,0,94,"interact","穿过露台开口","",["115",3,145,"穿过露台开口"],null,true,"实测门框",[["115",3,"穿过露台开口"],["115",23,"回107室露台"]],null,null,0]],"LakeviewHotel_OW_1F":[[2409.18,-4350.86,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2461.0,-4351.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-90.0}]},null,0],[-815.51,-2958.53,0,90.0,95.28,"interact","","",null,null,true,"关卡门通路",[],{"h":189.27,"d":0,"frame":false,"doors":[{"pivot":[-815.51,-3004.95],"deg":90.0,"w":95.28,"d":3.55,"z":38.96,"h":189.27,"j":-1.22,"swing":true}]},null,0],[2185.14,-4575.18,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2185.0,-4626.5],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2484.86,-1326.82,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2485.0,-1275.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-80.0}]},null,0],[385.14,-3225.18,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[385.0,-3277.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[897.86,-3475.21,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[898.0,-3423.4],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2409.18,-3600.86,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2461.0,-3601.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2509.33,-2250.86,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2561.15,-2251.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2960.82,-5051.14,0,0.0,105.03,"locked","使用酒店102房间钥匙","酒店102房间钥匙",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2909.0,-5051.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2909.18,-1550.86,0,0.0,105.03,"locked","使用酒店107房间钥匙","酒店107房间钥匙",["114",18,144,"用钥匙开门"],["110",5],true,"门锁组件",[["114",18,"用钥匙开门"],["115-1",5,"从107室开门出来"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2961.0,-1551.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2360.82,-5051.14,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2309.0,-5051.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-15.0}]},null,0],[2185.14,-3825.18,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2185.0,-3876.5],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[1884.86,-1326.82,0,90.0,105.03,"interact","开杂物间门","",["106",5,136,"开杂物间门"],null,true,"关卡门通路",[["106",5,"开杂物间门"],["106",13,"通过已开门"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1885.0,-1275.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[385.14,-3475.18,0,90.0,105.03,"interact","开接待室西门","",["105",5,135,"通过门口"],null,true,"关卡门通路",[["105",5,"通过门口"],["105",15,"通过已开门"],["106",19,"开接待室西门"],["106",23,"原路返回"],["112",10,"开接待室西门"],["112",14,"原路返回"],["114",4,"开接待室西门"],["114",8,"原路返回"],["115-1",15,"开接待室西门"],["115-1",19,"原路返回"],["122",3,"开接待室西门"],["122",7,"从原门回大厅"],["124",4,"开接待室西门"],["124",8,"原路返回"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[385.0,-3527.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-515.14,-2976.82,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-515.0,-2925.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-816.09,-3209.37,0,90.0,95.28,"interact","","",null,null,true,"关卡门通路",[],{"h":189.27,"d":0,"frame":false,"doors":[{"pivot":[-816.09,-3255.79],"deg":90.0,"w":95.28,"d":3.55,"z":38.96,"h":189.27,"j":-1.22,"swing":true,"initial":-36.25}]},null,0],[1889.96,-4201.0,0,90.0,210.0,"locked","通过已开门","",["114",11,144,"通过已开门"],null,true,"门锁组件",[["114",11,"通过已开门"],["115-1",12,"穿过东翼门"]],{"h":299.45,"d":9.91,"frame":true,"doors":[{"pivot":[1885.0,-4297.73],"deg":90.0,"w":97.92,"d":4.97,"z":0.0,"h":270.02,"j":-1.16,"swing":true,"lock":true},{"pivot":[1885.0,-4104.73],"deg":-90.0,"w":97.92,"d":4.97,"z":0.0,"h":270.02,"j":-1.66,"swing":true,"lock":true}]},null,0],[1585.0,-3746.03,0,0.0,210.0,"interact","","",null,null,true,"关卡门通路",[],{"h":299.45,"d":9.91,"frame":true,"doors":[{"pivot":[1681.73,-3751.0],"deg":-180.0,"w":97.92,"d":4.97,"z":0.0,"h":270.02,"j":-1.16,"swing":true},{"pivot":[1488.73,-3751.0],"deg":0.0,"w":97.92,"d":4.97,"z":0.0,"h":270.02,"j":-1.66,"swing":true}]},null,0],[-1639.97,-2846.04,0,0.0,213.06,"interact","进入餐厅","",["105",21,135,"进入餐厅"],null,true,"关卡门通路",[["105",21,"进入餐厅"]],{"h":394.0,"d":9.91,"frame":true,"doors":[{"pivot":[-1736.75,-2851.0],"deg":0.0,"w":98.02,"d":4.97,"z":0.0,"h":270.02,"j":-1.16,"swing":true,"initial":90.0},{"pivot":[-1543.5,-2851.0],"deg":-180.0,"w":98.21,"d":4.97,"z":0.0,"h":270.02,"j":-1.66,"swing":true,"initial":-90.0}]},null,0],[-1615.03,-3755.96,0,0.0,213.06,"interact","","",null,null,true,"关卡门通路",[],{"h":394.0,"d":9.91,"frame":true,"doors":[{"pivot":[-1518.5,-3751.0],"deg":-180.0,"w":98.02,"d":4.97,"z":0.0,"h":270.02,"j":-1.16,"swing":true,"initial":-45.0},{"pivot":[-1711.0,-3751.0],"deg":0.0,"w":98.21,"d":4.97,"z":0.0,"h":270.02,"j":-1.66,"swing":true,"initial":45.0}]},null,0],[-65.0,-2544.95,0,0.0,202.54,"interact","","",null,null,true,"关卡门通路",[],{"h":283.47,"d":63.34,"frame":true,"doors":[{"pivot":[-165.55,-2545.66],"deg":0.0,"w":101.86,"d":4.97,"z":5.0,"h":283.36,"j":-1.16,"swing":true},{"pivot":[35.11,-2545.66],"deg":180.0,"w":101.86,"d":4.97,"z":5.0,"h":283.36,"j":-1.67,"swing":true,"initial":30.0}]},null,0],[1285.14,-1776.56,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1285.0,-1828.37],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[3085.0,-3075.75,0,90.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[2185.44,-3075.22,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2185.59,-3023.67],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-1015.03,-3755.96,0,0.0,213.06,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":394.0,"d":9.91,"frame":true,"doors":[]},null,0],[-69.75,-4751.0,0,0.0,222.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":270.01,"d":51.0,"frame":true,"doors":[]},null,0],[-1785.14,-3001.82,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1785.0,-2950.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[3085.0,-3826.25,0,90.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-1540.03,-1805.96,0,180.0,213.06,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":394.0,"d":9.91,"frame":true,"doors":[]},null,0],[2510.25,-5651.0,0,0.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-4575.75,0,90.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-3525.75,0,90.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-2775.75,0,90.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-2325.75,0,90.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[1885.14,-2375.18,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1885.0,-2426.83],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2485.14,-5275.18,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2485.0,-5327.08],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[3085.14,-5275.18,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[3085.0,-5327.03],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1063.82,-3300.94,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1115.42,-3301.08],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2075,-910,0.0,90,104,"unknown","","",null,null,true,"实测门框",[],null,null,0],[2300,-785,0.0,0,104,"unknown","","",null,null,true,"实测门框",[],null,null,0],[2960.25,-801.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3110.25,-5651.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-1890.82,-2846.39,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1839.0,-2846.53],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[1410.82,-2551.14,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1359.34,-2551.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-1583.0,-4082.0,0.0,49.8,105,"interact","通过门口","",["105",20,135,"通过门口"],null,false,"关卡通路",[["105",20,"通过门口"],["106",2,"通过已开门"],["112",2,"通过已开门"],["112",6,"通过已开门"]],null,null,0],[-1583.0,-2338.0,0.0,169.2,105,"pass","通过已开门","",["106",1,136,"通过已开门"],null,false,"关卡通路",[["106",1,"通过已开门"],["112",3,"通过已开门"],["112",5,"通过已开门"]],null,null,0],[2036.0,-4104.0,0.0,127.4,105,"interact","通过门口","",["106",3,136,"通过门口"],null,false,"关卡通路",[["106",3,"通过门口"],["106",15,"通过已开门"]],null,null,0]],"LakeviewHotel_OW_2F":[[2409.18,-2850.86,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2461.0,-2851.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-1990.82,-2350.86,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1939.0,-2351.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-3215.98,-5275.18,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-3216.13,-5327.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-2839.18,-3101.14,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2891.0,-3101.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-35.0}]},null,0],[-2615.14,-3576.82,0,90.0,105.03,"locked","需从门闩一侧打开","",["111",22,141,"从这侧拔栓"],null,true,"门锁组件",[["111",22,"从这侧拔栓"],["117",6,"通过已开门"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2615.0,-3525.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2185.14,-3825.18,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2185.0,-3877.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2185.14,-3075.18,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2185.0,-3127.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2509.18,-1400.86,0,0.0,105.03,"locked","使用酒店202房间钥匙","酒店202房间钥匙",["108",11,138,"用钥匙开门"],["107",31],true,"门锁组件",[["108",11,"用钥匙开门"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2561.0,-1401.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[1709.18,-1400.86,0,0.0,105.03,"interact","开201室","",["108",20,138,"开201室"],null,true,"关卡门通路",[["108",20,"开201室"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1761.0,-1401.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[684.86,-4726.82,0,90.0,105.03,"locked","需从门闩一侧打开","",["107",27,137,"从这侧拔栓"],null,true,"门锁组件",[["107",27,"从这侧拔栓"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[685.0,-4675.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-989.18,-4201.14,0,0.0,105.03,"interact","通过门口","",["109",14,139,"通过门口"],null,true,"关卡门通路",[["109",14,"通过门口"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1041.0,-4201.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-1615.14,-3026.82,0,90.0,105.03,"locked","使用员工电梯钥匙","员工电梯钥匙",["117",29,149,"用钥匙开门"],["117",18],true,"门锁组件",[["117",29,"用钥匙开门"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1615.0,-2975.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[2360.82,-5051.14,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2309.0,-5051.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2335.14,-2325.18,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2335.0,-2377.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-3089.18,-5051.14,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-3141.0,-5051.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-2615.14,-2976.82,0,90.0,105.03,"interact","通过门口","",["111",18,141,"通过门口"],null,true,"关卡门通路",[["111",18,"通过门口"],["117",2,"通过已开门"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2615.0,-2925.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-2839.18,-3701.14,0,0.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2891.0,-3701.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[1034.99,-3751.01,0,0.0,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[938.5,-3751.0],"deg":0.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"initial":25.0},{"pivot":[1131.5,-3751.0],"deg":180.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"initial":-85.0}]},null,0],[689.96,-3901.01,0,90.0,210.0,"locked","使用向阳侧房间钥匙","向阳侧房间钥匙",["107",3,137,"用钥匙开门"],["106",9],true,"门锁组件",[["107",3,"用钥匙开门"]],{"h":299.45,"d":9.91,"frame":true,"doors":[{"pivot":[685.0,-3997.73],"deg":90.0,"w":97.92,"d":4.97,"z":0.0,"h":270.02,"j":-1.16,"swing":true,"lock":true},{"pivot":[685.0,-3804.73],"deg":-90.0,"w":97.92,"d":4.97,"z":0.0,"h":270.02,"j":-1.66,"swing":true,"lock":true}]},null,0],[2785.01,-1001.01,0,90.0,194.96,"interact","进卧室","",["108",13,138,"进卧室"],null,true,"关卡门通路",[["108",13,"进卧室"]],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[2785.0,-1097.5],"deg":90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"initial":-10.0},{"pivot":[2785.0,-904.5],"deg":-90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true}]},null,0],[-2164.86,-2575.18,0,90.0,105.03,"interact","开217室","",["111",2,141,"开217室"],null,true,"关卡门通路",[["111",2,"开217室"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2165.0,-2627.0],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-2315.01,-2051.01,0,0.0,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-2411.5,-2051.0],"deg":0.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true},{"pivot":[-2218.5,-2051.0],"deg":-180.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true}]},null,0],[-810.04,-3901.01,0,90.0,210.0,"locked","从西侧打开日落翼门","",["109",16,139,"从西侧打开日落翼门"],null,true,"门锁组件",[["109",16,"从西侧打开日落翼门"],["115-2",3,"经过先前解锁的门"],["124-1",3,"经过先前解锁的门"]],{"h":299.45,"d":9.91,"frame":true,"doors":[{"pivot":[-815.07,-3998.36],"deg":90.0,"w":97.92,"d":4.97,"z":-0.09,"h":270.02,"j":-1.16,"swing":true,"lock":true},{"pivot":[-815.07,-3805.36],"deg":-90.0,"w":97.92,"d":4.97,"z":-0.09,"h":270.02,"j":-1.66,"swing":true,"lock":true}]},null,0],[-540.25,-4951.0,0,0.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-2466.24,-2276.89,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2466.09,-2224.8],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1260.02,-4498.73,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1208.92,-4498.59],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2184.05,-4576.38,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2183.91,-4628.21],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1884.86,-1826.82,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1884.48,-1774.93],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-3239.75,-5651.0,0,0.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[2960.89,-5050.93,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2909.8,-5050.79],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2409.18,-3600.86,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2460.98,-3601.17],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[1134.86,-4326.82,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1135.0,-4275.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2509.18,-2100.86,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2560.28,-2101.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2785.44,-1279.57,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2785.59,-1228.48],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2485.14,-5275.18,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[2485.0,-5326.28],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2315.14,-4226.82,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2314.92,-4174.8],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[2933,-1192,0.0,0,104,"unknown","","",null,null,true,"实测门框",[],null,null,0],[1341.91,-3101.0,0,90.0,170.0,"interact","书架解谜后从暗门进","",["107",14,137,"书架解谜后从暗门进"],null,true,"实测门洞",[["107",14,"书架解谜后从暗门进"],["107",21,"回阅读室"],["117",12,"从阅读室进入暗门"],["117",22,"穿暗门回阅读室"]],{"h":292.37,"d":13.82,"frame":true,"doors":[]},null,0],[1476,-2844,0.0,0,94,"interact","穿过暗门后进205","",["107",16,137,"穿过暗门后进205"],null,true,"实测门框",[["107",16,"穿过暗门后进205"],["117",14,"去205装红灯泡"]],null,null,0],[460.0,-4946.04,0,180.0,210.0,"interact","穿阳台门到室外","",["109",8,139,"穿阳台门到室外"],null,true,"实测门洞",[["109",8,"穿阳台门到室外"]],{"h":299.45,"d":9.91,"frame":true,"doors":[]},null,0],[1285.0,-2576.25,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3059.75,-801.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[1559.75,-801.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[2459.75,-801.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[2034.75,-801.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-3215.0,-3125.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-3215.0,-3725.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-3215.0,-4526.25,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-2025.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-2326.25,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-2775.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-3076.25,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-3525.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[3085.0,-3825.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[2509.75,-5651.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-739.4,-3151.95,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-791.29,-3150.46],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2491.01,-5048.73,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2542.86,-5048.59],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2017.94,-4826.71,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2018.08,-4878.39],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[1609.23,-3753.44,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[1661.02,-3753.58],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[1039.0,-3902.0,0.0,137.7,105,"interact","通过门口","",["107",4,137,"通过门口"],null,false,"关卡通路",[["107",4,"通过门口"],["107",23,"通过已开门"],["117",9,"通过已开门"],["117",26,"通过已开门"]],null,null,0],[860.0,-4723.0,0.0,119.4,105,"pass","通过已开门","",["108",5,138,"通过已开门"],null,false,"关卡通路",[["108",5,"通过已开门"],["109",6,"通过已开门"]],null,null,0],[1711.0,-1606.0,0.0,35.6,105,"pass","通过已开门","",["109",1,139,"通过已开门"],null,false,"关卡通路",[["109",1,"通过已开门"]],null,null,0],[-2301.0,-1888.0,0.0,0.0,105,"interact","应急梯","",["111",0,141,"应急梯"],null,false,"关卡通路",[["111",0,"应急梯"],["117",0,"通过已开门"]],null,null,0],[-1012.0,-3902.0,0.0,90.0,105,"interact","通过门口","",["111",27,141,"通过门口"],null,false,"关卡通路",[["111",27,"通过门口"]],null,null,0],[-1225.0,-3902.0,0.0,68.8,105,"pass","通过已开门","",["117",27,149,"通过已开门"],null,false,"关卡通路",[["117",27,"通过已开门"],["123",3,"通过已开门"],["123",7,"通过已开门"]],null,null,0],[-1920.0,-3002.0,0.0,0.0,105,"pass","通过已开门","",["123",5,161,"通过已开门"],null,false,"关卡通路",[["123",5,"通过已开门"]],null,null,0]],"LakeviewHotel_OW_3F":[[2459.75,-796.0,0,0.0,202.04,"interact","","",null,null,true,"关卡门通路",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[2176.6,-1019.1,0.0,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[909.18,-3750.86,0,0.0,105.03,"locked","使用酒店312房间钥匙","酒店312房间钥匙",["125",4,164,"用钥匙开门"],null,true,"门锁组件",[["125",4,"用钥匙开门"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[961.0,-3751.0],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-2465.14,-2275.01,0,90.0,105.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2465.0,-2223.19],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-739.18,-3151.14,0,0.0,105.03,"interact","开杂物间南门","",["110",13,140,"开杂物间南门"],null,true,"关卡门通路",[["110",13,"开杂物间南门"]],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-791.0,-3151.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-2314.86,-4601.0,0,90.0,194.63,"interact","通过门口","",["110",2,140,"通过门口"],null,true,"关卡门通路",[["110",2,"通过门口"],["110",7,"通过已开门"],["116",2,"通过已开门"]],{"h":222.56,"d":30.66,"frame":true,"doors":[{"pivot":[-2315.0,-4697.5],"deg":90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"initial":25.0},{"pivot":[-2315.0,-4504.5],"deg":-90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true}]},null,0],[-1109.01,-3900.99,0,90.0,194.96,"locked","用钥匙开门","3楼走廊钥匙",["125",2,164,"用钥匙开门"],["124",1],true,"关卡门通路",[["125",2,"用钥匙开门"]],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-1109.0,-3804.5],"deg":-90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"open":105.0,"reverse":0.0},{"pivot":[-1109.0,-3997.5],"deg":90.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"open":0.0,"reverse":-105.0}]},null,0],[-65.05,-3696.04,0,0.0,210.0,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":242.94,"d":9.91,"frame":true,"doors":[{"pivot":[31.5,-3703.02],"deg":-180.0,"w":98.01,"d":5.68,"z":0.0,"h":222.5,"j":-1.0,"swing":true,"lock":true},{"pivot":[-161.5,-3703.02],"deg":0.0,"w":98.01,"d":5.68,"z":0.0,"h":222.5,"j":-1.0,"swing":true,"lock":true}]},null,0],[-2315.01,-2051.01,0,0.0,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-2411.5,-2051.0],"deg":0.0,"w":98.06,"d":4.97,"z":-0.0,"h":222.49,"j":-1.07,"swing":true},{"pivot":[-2218.5,-2051.0],"deg":-180.0,"w":98.06,"d":4.97,"z":-0.0,"h":222.49,"j":-1.58,"swing":true}]},null,0],[-2839.18,-3101.14,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2892.0,-3101.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-3215.0,-2276.25,0,90.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[1009.75,-2851.0,0,0.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[659.75,-2851.0,0,0.0,202.04,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[685.05,-3526.49,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[684.91,-3577.59],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2164.86,-2575.18,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2165.0,-2627.19],"deg":90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-1614.56,-2977.57,0,90.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1614.41,-2926.48],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-141.01,-4048.73,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-192.11,-4048.59],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-2649.01,-2500.41,0,0.0,105.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2700.83,-2500.27],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-3215.0,-3125.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-3215.0,-2575.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-3215.0,-3725.75,0,90.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-738.9,-4051.14,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-790.58,-4051.0],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2615.14,-3224.9,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2614.98,-3173.47],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[608.99,-4048.73,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[557.07,-4048.59],"deg":0.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-1373.4,-4749.03,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1322.3,-4749.17],"deg":-180.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2615.14,-3574.9,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-2614.98,-3523.47],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-2323.0,-1876.0,0.0,0.0,105,"interact","应急梯下2F","",["110",26,140,"应急梯下2F"],null,false,"关卡通路",[["110",26,"应急梯下2F"],["116",17,"通过已开门"]],null,null,0],[-2323.0,-2270.0,0.0,121.9,105,"locked","从这侧拔栓","",["116",16,148,"从这侧拔栓"],null,false,"关卡通路",[["116",16,"从这侧拔栓"]],null,null,0]],"LakeviewHotel_OW_EF":[[-3135.78,-3851.0,0,0.0,104.98,"interact","从北门回保险箱","",["118-4",4,154,"出休息室北门"],null,true,"关卡门通路",[["118-4",4,"出休息室北门"],["119",12,"从北门回保险箱"],["119",17,"通过已开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3084.0,-3851.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-3815.0,-4926.78,0,90.0,104.98,"interact","进经理办公室","",["118-4",8,154,"进经理办公室"],null,true,"关卡门通路",[["118-4",8,"进经理办公室"],["119",8,"通过已开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3815.0,-4875.0],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"initial":-20.0}]},null,0],[-3815.0,-2776.78,0,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3815.0,-2725.0],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"lock":true}]},null,0],[-3289.22,-5051.0,0,0.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3341.0,-5051.0],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true,"lock":true}]},null,0],[-2614.99,-4255.96,0,0.0,118.53,"locked","用钥匙开楼梯间","地下室钥匙",["119",20,155,"用钥匙开楼梯间"],["38",13],true,"门锁组件",[["119",20,"用钥匙开楼梯间"]],{"h":228.92,"d":9.91,"frame":true,"doors":[{"pivot":[-2564.0,-4251.0],"deg":-180.0,"w":104.7,"d":5.99,"z":-0.0,"h":222.49,"j":-1.39,"swing":true,"lock":true}]},null,0],[-3815.0,-3276.78,0,90.0,104.98,"interact","等巡逻通过再出门","",["118",12,150,"进食品室"],null,true,"关卡门通路",[["118",12,"进食品室"],["118-3",4,"等巡逻通过再出门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3815.0,-3225.0],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-3815.0,-3926.78,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3815.0,-3875.0],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-3890.78,-2251.0,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3839.0,-2251.0],"deg":-180.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-3511.0,-4575.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3511.0,-4627.0],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-2739.4,-5051.28,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2791.18,-5051.28],"deg":0.0,"w":106.18,"d":4.97,"z":-0.47,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-3065.0,-2680.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-3068.05,-2732.73],"deg":90.0,"w":106.18,"d":4.97,"z":-0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-2015.7,-4453.4,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-3065.14,-2026.82,0,90.0,105.03,"unknown","","",null,null,true,"实测门洞",[],{"h":219.91,"d":30.66,"frame":true,"doors":[]},null,0],[-4089.18,-3151.14,0,0.0,105.03,"unknown","","",null,null,true,"实测门洞",[],{"h":219.91,"d":30.66,"frame":true,"doors":[]},null,0],[-3515.01,-5350.99,0,90.0,194.96,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.41,"frame":true,"doors":[]},null,0],[-2589.75,-5651.0,0,0.0,202.04,"unknown","","",null,null,true,"实测门洞",[],{"h":264.99,"d":48.6,"frame":true,"doors":[]},null,0],[-2305.0,-3735.22,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2305.0,-3787.0],"deg":90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,1]],"LakeviewHotel_OW_BF":[[-64.99,-4350.99,0,0.0,194.96,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[31.5,-4351.0],"deg":-180.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"lock":true},{"pivot":[-161.5,-4351.0],"deg":0.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"lock":true}]},null,0],[-515.0,-5526.78,0,90.0,104.98,"locked","使用维纳斯之泪酒吧钥匙","维纳斯之泪酒吧钥匙",["120-2",13,158,"开酒吧厨房门"],["120-2",7],true,"门锁组件",[["120-2",13,"开酒吧厨房门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-515.0,-5475.5],"deg":-90.0,"w":106.18,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-815.14,-3276.82,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-815.0,-3225.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-1115.0,-4575.22,0,90.0,104.98,"interact","进贮酒间","",["120-1",5,157,"进贮酒间"],null,true,"关卡门通路",[["120-1",5,"进贮酒间"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1115.0,-4627.0],"deg":90.0,"w":106.18,"d":4.97,"z":-0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-1440.0,-3146.04,0,180.0,120.0,"interact","","",null,null,true,"关卡门通路",[],{"h":228.92,"d":9.91,"frame":true,"doors":[{"pivot":[-1389.0,-3151.0],"deg":-180.0,"w":104.7,"d":5.99,"z":-0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-2460.05,-4550.99,0,90.0,118.53,"interact","出楼梯间","",["120",2,156,"出楼梯间"],null,true,"关卡门通路",[["120",2,"出楼梯间"]],{"h":228.92,"d":9.91,"frame":true,"doors":[{"pivot":[-2465.0,-4500.0],"deg":-90.0,"w":104.7,"d":5.99,"z":-0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-140.0,-5245.29,0,0.0,120.0,"interact","从厨房进酒吧","",["120-2",18,158,"从厨房进酒吧"],null,true,"关卡门通路",[["120-2",18,"从厨房进酒吧"]],{"h":228.92,"d":11.41,"frame":true,"doors":[{"pivot":[-190.87,-5250.94],"deg":-0.0,"w":104.49,"d":6.15,"z":-0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[-945.0,-5705.96,0,0.0,120.0,"interact","","",null,null,true,"关卡门通路",[],{"h":228.92,"d":9.91,"frame":true,"doors":[{"pivot":[-894.0,-5701.0],"deg":180.0,"w":104.7,"d":5.99,"z":-0.0,"h":222.49,"j":-1.39,"swing":true,"initial":45.0}]},null,0],[-926,-5604,0.0,0,94,"interact","先关蒸汽再进锅炉房","",["120-2",4,158,"先关蒸汽再进锅炉房"],null,true,"实测门框",[["120-2",4,"先关蒸汽再进锅炉房"],["120-2",10,"从锅炉房原门回来"]],null,null,0],[559.83,-3751.65,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[611.92,-3751.8],"deg":-180.0,"w":106.12,"d":4.97,"z":-1.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-1113.24,-3025.89,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1113.09,-2973.8],"deg":-90.0,"w":106.12,"d":4.97,"z":-1.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1]],"LakeviewHotel_OW_VF":[[-64.99,-4350.99,0,0.0,194.96,"locked","需从门闩一侧打开","",["121",13,159,"从这侧拔栓"],null,true,"门锁组件",[["121",13,"从这侧拔栓"]],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[31.5,-4351.0],"deg":-180.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"lock":true},{"pivot":[-161.5,-4351.0],"deg":0.0,"w":98.01,"d":4.97,"z":-0.0,"h":222.49,"j":-1.22,"swing":true,"lock":true}]},null,0],[-815.14,-3276.82,0,90.0,105.03,"interact","","",null,null,true,"关卡门通路",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-815.0,-3225.0],"deg":-90.0,"w":106.12,"d":4.97,"z":-0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-140.0,-5245.29,0,0.0,120.0,"interact","厨房出来","",["121",0,159,"厨房出来"],null,true,"关卡门通路",[["121",0,"厨房出来"]],{"h":228.92,"d":11.41,"frame":true,"doors":[{"pivot":[-190.87,-5250.94],"deg":-0.0,"w":104.49,"d":6.15,"z":-0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[559.83,-3751.65,0,0.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[611.92,-3751.8],"deg":-180.0,"w":106.12,"d":4.97,"z":-1.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-1113.24,-3025.89,0,90.0,105.03,"unknown","","",null,null,true,"静态门扇",[],{"h":219.91,"d":30.66,"frame":true,"doors":[{"pivot":[-1113.09,-2973.8],"deg":-90.0,"w":106.12,"d":4.97,"z":-1.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1]],"Scene_LabEntry":[[1153.77,890.71,0,90.0,105.18,"interact","到门前触发剧情","",["88",14,107,"左转开剧情门"],null,true,"门锁组件",[["88",14,"左转开剧情门"]],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[1153.77,840.16],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[604.47,1309.96,0,90.0,105.18,"interact","开厨房旁的门","",["88",11,107,"开厨房旁的门"],null,true,"关卡门通路",[["88",11,"开厨房旁的门"]],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[604.47,1361.22],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":18.08}]},null,0],[95.0,1479.82,0,90.0,103.03,"interact","开报纸门","",["88",8,107,"开报纸门"],null,true,"关卡门通路",[["88",8,"开报纸门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[95.0,1530.5],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[384.5,2032.3,0.0,0.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-1239.22,-1325.0,0,0.0,104.98,"interact","开门进长廊","",["88",4,107,"开门进长廊"],null,true,"关卡门通路",[["88",4,"开门进长廊"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1290.5,-1325.0],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":true}]},null,0],[315.5,2032.3,0.0,0.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-1115.0,-659.82,0,90.0,103.03,"unknown","由剧情控制","",null,null,true,"关卡事件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1110.24,-711.26],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1355.0,-950.18,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1359.16,-899.39],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1150.0,1280.04,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[1150.0,1228.09],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1115.0,-59.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1110.2,-110.89],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1355.0,249.82,0,90.0,103.03,"unknown","由剧情控制","",null,null,true,"关卡事件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1359.32,300.54],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-589.82,465.0,0,0.0,103.03,"unknown","由剧情控制","",null,null,true,"关卡事件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-640.19,461.05],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-805.18,700.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-754.16,704.65],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-130.0,1664.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-133.79,1715.62],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[605.16,1510.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[605.0,1458.09],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1]],"Scene_LabBoss":[[1185.46,1730.87,0,90.0,103.03,"interact","进客厅","",["88-2",14,109,"进客厅"],null,true,"关卡门通路",[["88-2",14,"进客厅"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1186.13,1783.01],"deg":-90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-764.0,1631.76,0,90.0,103.03,"interact","开公寓门","",["88-2",2,109,"开公寓门"],null,true,"关卡门通路",[["88-2",2,"开公寓门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-764.66,1579.62],"deg":90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[31.39,-2319.49,0,90.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[30.73,-2371.62],"deg":90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[2487.39,779.52,0,0.0,103.03,"interact","走廊尽头开门","",["88-2",19,109,"走廊尽头开门"],null,true,"关卡门通路",[["88-2",19,"走廊尽头开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2539.52,778.86],"deg":-180.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[788.4,2131.0,0,0.0,103.03,"interact","走旁边的门","",["88-2",12,109,"走旁边的门"],null,true,"关卡门通路",[["88-2",12,"走旁边的门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[736.27,2131.66],"deg":0.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[1938.0,1781.23,0,90.0,103.03,"interact","出客厅","",["88-2",17,109,"出客厅"],null,true,"关卡门通路",[["88-2",17,"出客厅"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1937.34,1729.1],"deg":90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[4289.61,-619.73,0,90.0,103.03,"interact","开右边的门","",["88-3",15,110,"开右边的门"],null,true,"关卡门通路",[["88-3",15,"开右边的门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[4290.27,-567.59],"deg":-90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[1484.42,-1064.87,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1536.56,-1065.54],"deg":-180.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[1884.42,-1064.87,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1936.56,-1065.54],"deg":-180.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[4185.98,-970.61,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[4133.85,-969.95],"deg":0.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-65.0,-2868.37,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-117.13,-2867.71],"deg":0.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[428.36,-746.15,0,90.0,103.03,"interact","开内侧门","",["88-1",3,108,"开内侧门"],null,true,"关卡门通路",[["88-1",3,"开内侧门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[429.03,-694.02],"deg":-90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[3759.18,-358.07,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3707.04,-357.4],"deg":0.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-761.97,2729.0,0,0.0,103.03,"interact","穿过门口","",["88-2",6,109,"穿过门口"],null,true,"关卡门通路",[["88-2",6,"穿过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-709.84,2728.34],"deg":-180.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-561.98,-3217.39,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-614.11,-3216.73],"deg":0.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-859.47,-1571.12,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-910.51,-1576.03],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[389.04,278.94,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[338.0,274.03],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1]],"Labyrinth_MainArea":[[2579.0,-1185.11,0,90.0,104.19,"locked","从东面回中央大厅","",["92-1",1,117,"从东面回中央大厅"],null,true,"门锁组件",[["92-1",1,"从东面回中央大厅"],["100-1",1,"从东面回中央大厅"]],{"h":222.79,"d":27.51,"frame":true,"doors":[{"pivot":[2579.01,-1236.4],"deg":90.0,"w":105.92,"d":5.43,"z":0.0,"h":222.5,"j":-1.83,"swing":true,"lock":true}]},null,0],[3125,2714,0.0,90,104,"locked","通过门口","",["89",1,113,"通过门口"],null,true,"门锁组件",[["89",1,"通过门口"]],null,null,0],[3125,2646,0.0,90,104,"locked","初始上锁","",null,null,true,"门锁组件",[],null,null,0],[478.0,-2765.0,0.0,90.0,105,"interact","门前触发剧情","",["89",7,113,"门前触发剧情"],null,false,"关卡通路",[["89",7,"门前触发剧情"],["102",5,"出东门上楼"]],null,null,0],[38.0,-3017.0,0.0,0.0,105,"interact","互动触发剧情","",["102",3,128,"互动触发剧情"],null,false,"路线事件",[["102",3,"互动触发剧情"]],null,null,0]],"Labyrinth_DisgustPath":[[3304.93,282.18,0,90.0,103.03,"interact","进推车房","",["91",27,115,"进推车房"],null,true,"关卡门通路",[["91",27,"进推车房"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3304.93,231.5],"deg":90.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[-690.82,2242.0,0,0.0,103.03,"interact","通过门口","",["91",7,115,"通过门口"],null,true,"关卡门通路",[["91",7,"通过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-741.5,2242.0],"deg":0.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true,"initial":-75.58}]},null,0],[1568.18,-1354.0,0,0.0,103.03,"interact","通过门口","",["91",43,115,"通过门口"],null,true,"关卡门通路",[["91",43,"通过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1517.5,-1354.0],"deg":-0.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"initial":-30.0}]},null,0],[-4107.0,-2999.18,0,90.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-4107.0,-2948.5],"deg":-90.0,"w":106.18,"d":5.47,"z":1.96,"h":222.5,"j":-1.4,"swing":true}]},null,0],[1021.54,1922.0,0,0.0,103.03,"interact","通过门口","",["91",10,115,"通过门口"],null,true,"关卡门通路",[["91",10,"通过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[970.86,1922.0],"deg":0.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[2067.68,1482.0,0,0.0,103.03,"locked","需从门闩一侧打开","",["91",19,115,"从这侧拔栓"],null,true,"门锁组件",[["91",19,"从这侧拔栓"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2118.36,1482.0],"deg":-180.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[913.82,-1787.0,0,0.0,103.03,"locked","使用铁钥匙","铁钥匙",["91",46,115,"用钥匙开门"],["91",15],true,"门锁组件",[["91",46,"用钥匙开门"],["92",6,"通过已开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[964.5,-1787.0],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-982.82,-1954.0,0,0.0,103.03,"interact","通过门口","",["90",6,114,"通过门口"],null,true,"关卡门通路",[["90",6,"通过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1033.5,-1954.0],"deg":0.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[-312.0,-1488.82,0,90.0,103.03,"interact","回吊笼房","",["92",8,116,"回吊笼房"],null,true,"关卡门通路",[["92",8,"回吊笼房"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-312.0,-1539.5],"deg":90.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"initial":-60.58}]},null,0],[-1652.0,-1486.82,0,90.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1652.0,-1537.5],"deg":90.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[3405.0,-196.81,0,90.0,103.03,"interact","开冰箱房侧门","",["91",38,115,"开冰箱房侧门"],null,true,"关卡门通路",[["91",38,"开冰箱房侧门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3405.0,-146.12],"deg":-90.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[-814.33,2542.12,0,0.0,103.03,"locked","需从门闩一侧打开","",["91",4,115,"从这侧拔栓"],null,true,"门锁组件",[["91",4,"从这侧拔栓"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-763.65,2542.13],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-1716.82,2539.86,0,0.0,103.03,"interact","再穿南门","",["90",22,114,"再穿南门"],null,true,"关卡门通路",[["90",22,"再穿南门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1767.5,2539.86],"deg":0.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[-987.18,-926.0,0,0.0,103.03,"interact","从南门出去","",["90",14,114,"从南门出去"],null,true,"关卡门通路",[["90",14,"从南门出去"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-936.5,-926.0],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[1524.18,2354.0,0,0.0,103.03,"interact","南门进办公室","",["91",13,115,"南门进办公室"],null,true,"关卡门通路",[["91",13,"南门进办公室"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1473.5,2354.0],"deg":0.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[-1770.14,2250.99,0,0.0,194.96,"interact","过双门","",["90",20,114,"过双门"],null,true,"关卡门通路",[["90",20,"过双门"]],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-1866.63,2251.0],"deg":0.0,"w":97.72,"d":4.98,"z":0.0,"h":222.49,"j":-1.15,"swing":true},{"pivot":[-1673.63,2251.0],"deg":-180.0,"w":98.21,"d":4.98,"z":0.0,"h":222.49,"j":-1.66,"swing":true}]},null,0]],"Labyrinth_FearPathUp":[[-1259.82,1434.0,0,0.0,103.03,"interact","从南门绕行","",["95",2,120,"从南门绕行"],null,true,"关卡门通路",[["95",2,"从南门绕行"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1311.74,1434.0],"deg":0.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[-619.82,2629.0,0,0.0,103.03,"interact","推门向北","",["93",3,118,"推门向北"],null,true,"关卡门通路",[["93",3,"推门向北"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-670.5,2629.0],"deg":0.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[-785.0,-590.82,0,90.0,103.03,"interact","穿门","",["97",4,122,"穿门"],null,true,"关卡门通路",[["97",4,"穿门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-785.0,-642.74],"deg":90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[334.12,-221.0,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[386.05,-221.0],"deg":-180.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true,"initial":-15.19}]},null,0],[690.0,-770.82,0,90.0,103.03,"interact","开西门","",["99",3,124,"开西门"],null,true,"关卡门通路",[["99",3,"开西门"],["99",9,"通过已开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[690.0,-822.74],"deg":90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true,"initial":-83.83}]},null,0],[-465.0,448.82,0,90.0,103.03,"interact","右手门","",["93",8,118,"右手门"],null,true,"关卡门通路",[["93",8,"右手门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-465.0,500.74],"deg":-90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[-195.18,1434.0,0,0.0,103.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-143.26,1434.0],"deg":-180.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[195.0,448.82,0,90.0,103.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[195.0,500.74],"deg":-90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[480.0,1593.82,0,90.0,103.03,"interact","开东门","",["93",14,118,"开东门"],null,true,"关卡门通路",[["93",14,"开东门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[480.0,1645.74],"deg":-90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[-500.0,2864.18,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-505.0,2814.0],"deg":90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-755.0,2853.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-750.0,2904.0],"deg":-90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-2650.0,1309.18,0,90.0,103.03,"unknown","","",null,null,true,"实测门洞",[],{"h":222.38,"d":27.51,"frame":true,"doors":[]},null,0],[354.82,1119.0,0,0.0,103.03,"unknown","","",null,null,true,"实测门洞",[],{"h":222.38,"d":27.51,"frame":true,"doors":[]},null,0],[2207.5,1386.68,0,90.0,103.03,"unknown","","",null,null,true,"静态门框",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2207.88,1336.5],"deg":90.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-1600.04,1281.85,0,90.0,269.63,"locked","开手铐转阀","小钥匙",["97",1,122,"开手铐转阀"],["96",5],true,"静态门扇",[["97",1,"开手铐转阀"]],{"h":665.57,"d":24.01,"frame":true,"doors":[{"pivot":[-1598.93,1415.47],"deg":-90.0,"w":271.87,"d":8.9,"z":4.35,"h":321.71,"j":-1.91,"swing":false,"fixed":true}]},null,0]],"Labyrinth_FearPathDown":[[-220.04,-260.99,0,90.0,103.97,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-220.0,-311.5],"deg":90.0,"w":104.12,"d":5.86,"z":5.03,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[-1325.04,-215.99,0,90.0,103.97,"locked","需从门闩一侧打开","",["96",8,121,"从这侧拔栓"],null,true,"门锁组件",[["96",8,"从这侧拔栓"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-1325.0,-266.5],"deg":90.0,"w":104.12,"d":5.86,"z":5.03,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[2140.0,1619.0,0,0.0,195.28,"interact","朝北开南侧双门","",["98",12,123,"朝北开南侧双门"],null,true,"关卡门通路",[["98",12,"朝北开南侧双门"],["100",5,"从南侧双门出去"]],{"h":222.55,"d":21.92,"frame":true,"doors":[{"pivot":[2043.5,1618.93],"deg":0.0,"w":97.93,"d":5.88,"z":5.0,"h":222.78,"j":-2.08,"swing":true},{"pivot":[2236.0,1618.93],"deg":-180.0,"w":97.93,"d":5.88,"z":5.0,"h":222.78,"j":-1.54,"swing":true}]},null,0],[1995,1625,0.0,0,112,"unknown","","",null,null,true,"实测门框",[],null,null,0],[2255.0,451.0,0,0.0,205.04,"unknown","","",null,null,true,"实测门洞",[],{"h":222.55,"d":26.31,"frame":true,"doors":[]},null,0]],"Labyrinth_AngerPath":[[-5188.0,3054.18,0,90.0,103.03,"interact","进第一段","",["101",4,127,"进第一段"],null,true,"关卡门通路",[["101",4,"进第一段"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-5188.0,3003.5],"deg":90.0,"w":106.18,"d":5.47,"z":5.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[-6213.18,1459.0,0,0.0,103.03,"interact","通过门口","",["101",8,127,"通过门口"],null,true,"关卡门通路",[["101",8,"通过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-6162.5,1459.0],"deg":-180.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true,"initial":50.3}]},null,0],[-5613.0,-2916.18,0,90.0,103.03,"interact","第二间","",["101",14,127,"第二间"],null,true,"关卡门通路",[["101",14,"第二间"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-5613.0,-2865.5],"deg":-90.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true,"initial":51.23}]},null,0],[-1242.82,-2311.0,0,0.0,103.03,"interact","第三间","",["101",26,127,"第三间"],null,true,"关卡门通路",[["101",26,"第三间"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1293.5,-2311.0],"deg":0.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true,"initial":55.07}]},null,0],[-4777.82,-3083.95,0,0.0,103.03,"locked","开门回第二间","",["101",19,127,"开门回第二间"],null,true,"门锁组件",[["101",19,"开门回第二间"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-4828.5,-3083.95],"deg":0.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-5722.83,142.73,0,0.0,103.03,"locked","试开红门迎战","",["101",12,127,"试开红门迎战"],null,true,"门锁组件",[["101",12,"试开红门迎战"]],{"h":222.38,"d":25.36,"frame":true,"doors":[{"pivot":[-5774.7,144.09],"deg":0.0,"w":102.69,"d":4.79,"z":5.0,"h":222.5,"j":0.47,"swing":true,"lock":true}]},null,0],[-4313.16,-2415.83,0,90.0,103.03,"locked","通过门口","",["101",24,127,"通过门口"],null,true,"门锁组件",[["101",24,"通过门口"]],{"h":222.38,"d":25.36,"frame":true,"doors":[{"pivot":[-4314.52,-2467.6],"deg":90.0,"w":102.69,"d":4.79,"z":5.0,"h":222.5,"j":0.47,"swing":true,"lock":true}]},null,0],[-6058.01,884.01,0,90.0,194.96,"interact","通过门口","",["101",10,127,"通过门口"],null,true,"关卡门通路",[["101",10,"通过门口"]],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-6057.81,980.67],"deg":-90.0,"w":97.28,"d":3.0,"z":5.0,"h":222.27,"j":-0.82,"swing":true,"initial":42.91},{"pivot":[-6057.81,787.3],"deg":90.0,"w":97.28,"d":3.0,"z":5.0,"h":222.27,"j":-0.82,"swing":true,"initial":-46.94}]},null,0],[-6258.18,419.0,0,0.0,103.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-6207.5,419.0],"deg":-180.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-5423.0,3048.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-5420.3,3100.93],"deg":-90.0,"w":106.18,"d":5.47,"z":6.52,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-5302.82,2809.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-5352.84,2814.43],"deg":0.0,"w":106.18,"d":5.47,"z":4.29,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-1707.82,-1011.0,0,0.0,103.03,"locked","第三场战斗结束后，出口解除封锁。","",["101",32,127,"离开第三间"],null,true,"关卡事件",[["101",32,"离开第三间"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1655.95,-1011.09],"deg":-180.0,"w":102.69,"d":4.79,"z":4.36,"h":222.5,"j":0.47,"swing":false,"fixed":true}]},[["101",32,"pass"]],0],[-6373.0,633.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-6368.0,685.0],"deg":-90.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-5402.2,1044.62,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-5402.2,994.15],"deg":90.0,"w":106.17,"d":4.97,"z":5.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0]],"Scene_LockerLobby":[[908.11,-934.52,0,0.0,103.0,"interact","到门前触发剧情","",["103-1",1,130,"推开血门"],null,true,"门锁组件",[["103-1",1,"推开血门"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[858.29,-930.12],"deg":0.0,"w":106.44,"d":6.09,"z":-3.7,"h":222.44,"j":-2.73,"swing":true}]},null,0],[911.04,-123.0,0,0.0,105.18,"interact","推第二扇门","",["103-1",5,130,"推第二扇门"],null,true,"关卡门通路",[["103-1",5,"推第二扇门"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[860.2,-122.99],"deg":0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0]],"Scene_ColdStore":[[278.42,910.56,0,90.0,106.44,"interact","","",null,null,true,"关卡门通路",[],{"h":222.44,"d":0,"frame":false,"doors":[{"pivot":[278.42,860.07],"deg":90.0,"w":106.44,"d":6.09,"z":46.85,"h":222.44,"j":-2.73,"swing":true}]},null,0],[1078.75,907.06,0,90.0,106.44,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.44,"d":0,"frame":false,"doors":[{"pivot":[1078.75,957.55],"deg":-90.0,"w":106.44,"d":6.09,"z":46.85,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-224.86,-1224.8,0,0.0,151.41,"locked","推开冷库滑门","",["103-2",11,131,"推开冷库滑门"],null,true,"实测门框",[["103-2",11,"推开冷库滑门"]],{"h":233.72,"d":0,"frame":false,"doors":[{"pivot":[-300.56,-1224.8],"deg":0.0,"w":151.41,"d":7.01,"z":0.83,"h":233.72,"j":0.0,"swing":false,"rail":[-95.0,0.0,0.0],"lock":true}]},null,0],[-74.14,-1222.84,0,0.0,151.41,"locked","","",null,null,true,"关卡门扇组件",[],{"h":233.72,"d":0,"frame":false,"doors":[{"pivot":[1.56,-1222.84],"deg":-180.0,"w":151.41,"d":7.01,"z":0.4,"h":233.72,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"lock":true}]},null,0]],"Scene_Lake":[[-1118,616,0.0,0,94,"locked","需从门闩一侧打开","",["103-3",1,132,"开外门"],null,true,"门锁组件",[["103-3",1,"开外门"]],null,null,0],[272.2,1064.5,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-146.3,610.6,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0]],"Toluca_Prison_OW_1F_Main":[[2434.34,-922.01,0,90.0,103.97,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[2434.3,-871.5],"deg":-90.0,"w":104.12,"d":5.86,"z":-2.97,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[-3432.0,-299.83,0,90.0,104.12,"interact","","",null,null,true,"关卡门通路",[],{"h":222.69,"d":0,"frame":false,"doors":[{"pivot":[-3432.0,-350.18],"deg":90.0,"w":104.12,"d":5.86,"z":50.03,"h":222.69,"j":-1.71,"swing":true,"initial":-10.0}]},null,0],[-2401.0,568.08,0,90.0,92.53,"interact","","",null,null,true,"关卡门通路",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-2401.0,619.5],"deg":-90.0,"w":93.53,"d":8.5,"z":-1.97,"h":222.71,"j":4.09,"swing":true,"initial":82.51}]},null,0],[-2107.0,27.0,0,90.0,195.28,"interact","开主牢区双门","",["75",4,84,"开主牢区双门"],null,true,"关卡门通路",[["75",4,"开主牢区双门"],["78",12,"通过已开门"]],{"h":222.55,"d":21.92,"frame":true,"doors":[{"pivot":[-2106.93,123.5],"deg":-90.0,"w":98.13,"d":4.99,"z":0.0,"h":222.78,"j":-1.84,"swing":true},{"pivot":[-2106.93,-69.0],"deg":90.0,"w":98.13,"d":4.99,"z":0.0,"h":222.78,"j":-1.86,"swing":true}]},null,0],[1.01,-1104.78,0,180.0,103.97,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[51.52,-1104.74],"deg":180.0,"w":104.12,"d":5.86,"z":0.03,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[-2682.33,1353.98,0,0.0,103.97,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-2732.84,1353.95],"deg":0.0,"w":104.12,"d":5.86,"z":0.03,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[-1608.29,272.8,0,0.0,105.12,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[-1557.8,272.86],"deg":-180.0,"w":106.32,"d":8.4,"z":1.03,"h":221.32,"j":-3.01,"swing":true,"lock":true}]},null,0],[1064.01,591.01,0,0.0,105.12,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[1114.5,591.07],"deg":-180.0,"w":106.34,"d":8.38,"z":1.07,"h":221.32,"j":-3.11,"swing":true,"lock":true}]},null,0],[-433.31,-1649.84,0,0.0,105.12,"locked","开无眼野猪门","天平指向野猪",["81",11,93,"开无眼野猪门"],null,true,"门锁组件",[["81",11,"开无眼野猪门"]],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[-483.8,-1649.93],"deg":0.0,"w":106.18,"d":8.36,"z":-0.94,"h":221.29,"j":-2.89,"swing":true,"lock":true}]},null,0],[-1776.81,-1294.91,0,90.0,92.53,"locked","需从门闩一侧打开","",["87",1,103,"从这侧拔栓"],null,true,"门锁组件",[["87",1,"从这侧拔栓"]],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-1776.81,-1243.49],"deg":-90.0,"w":93.53,"d":8.5,"z":0.03,"h":222.71,"j":4.09,"swing":true,"lock":true}]},null,0],[2479.0,-1253.0,0,90.0,195.28,"interact","进庭院","",["75",7,84,"进庭院"],null,true,"关卡门通路",[["75",7,"进庭院"],["75",13,"通过已开门"],["78",15,"通过已开门"],["78",21,"通过已开门"],["81",3,"通过已开门"],["81",9,"通过已开门"],["85",3,"通过已开门"],["85",9,"通过已开门"],["87",2,"通过已开门"]],{"h":222.55,"d":21.92,"frame":true,"doors":[{"pivot":[2479.07,-1156.5],"deg":-90.0,"w":98.13,"d":4.99,"z":2.0,"h":222.78,"j":-1.84,"swing":true},{"pivot":[2479.07,-1349.0],"deg":90.0,"w":98.13,"d":4.99,"z":2.0,"h":222.78,"j":-1.86,"swing":true}]},null,0],[-308.67,-202.29,0,0.0,107.56,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":228.52,"d":16.98,"frame":true,"doors":[{"pivot":[-366.0,-197.92],"deg":0.0,"w":113.77,"d":6.51,"z":-1.04,"h":231.44,"j":0.0,"swing":false,"bars":true,"fixed":true}]},null,0],[-723.67,-202.29,0,0.0,107.56,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":228.52,"d":16.98,"frame":true,"doors":[{"pivot":[-785.0,-195.92],"deg":0.0,"w":113.77,"d":6.51,"z":-1.04,"h":231.44,"j":0.0,"swing":false,"bars":true,"fixed":true}]},null,0],[-3581.36,605.02,0,90.0,219.99,"interact","出食堂双门","",["74",1,83,"出食堂双门"],null,true,"实测门洞",[["74",1,"出食堂双门"]],{"h":232.44,"d":18.96,"frame":true,"doors":[]},null,0],[-2405,653,0.0,90,94,"interact","进武器库","",["74",3,83,"进武器库"],null,true,"实测门框",[["74",3,"进武器库"],["74",7,"通过已开门"],["78",2,"通过已开门"],["78",9,"通过已开门"]],null,null,0],[1054,733,0.0,0,94,"locked","开无头蛇门","天平指向蛇",["75",17,84,"开无头蛇门"],null,true,"实测门框",[["75",17,"开无头蛇门"]],null,null,0],[-1643,401,0.0,0,94,"locked","开无角牛门","天平指向牛",["78",25,88,"开无角牛门"],null,true,"实测门框",[["78",25,"开无角牛门"]],null,null,0],[-15,-1004,0.0,0,94,"locked","从楼梯侧解锁","",["81",1,93,"从楼梯侧解锁"],null,true,"实测门框",[["81",1,"从楼梯侧解锁"],["85",1,"通过已开门"]],null,null,0],[-1303.18,-1109.91,0,0.0,107.49,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1247.0,-1115.97],"deg":-180.0,"w":113.77,"d":6.51,"z":0.96,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true}]},null,0],[-19.32,207.34,0,0.0,107.06,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.47,"d":16.9,"frame":true,"doors":[{"pivot":[-73.0,200.08],"deg":0.0,"w":113.77,"d":6.51,"z":0.96,"h":231.44,"j":0.0,"swing":false,"rail":[-95.0,0.0,0.0],"bars":true}]},null,0],[-714.57,205.0,0,0.0,107.49,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-775.0,197.08],"deg":0.0,"w":113.77,"d":6.51,"z":1.96,"h":231.44,"j":0.0,"swing":false,"rail":[-95.0,0.0,0.0],"bars":true}]},null,0],[-374.57,210.0,0,0.0,107.49,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-431.0,197.08],"deg":0.0,"w":113.77,"d":6.51,"z":-0.04,"h":231.44,"j":0.0,"swing":false,"rail":[-95.0,0.0,0.0],"bars":true}]},null,0],[-1314.57,208.0,0,0.0,107.49,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1260.0,198.92],"deg":-180.0,"w":113.77,"d":6.51,"z":1.96,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true}]},null,0],[-1299.25,-204.98,0,0.0,107.49,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1243.0,-196.08],"deg":-180.0,"w":113.77,"d":6.51,"z":1.96,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true}]},null,0]],"Toluca_Prison_OW_1F_Serpent":[[97.04,4308.92,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[106.68,4368.0],"deg":-90.0,"w":118.49,"d":6.35,"z":2.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[97.04,3863.92,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[108.68,3923.0],"deg":-90.0,"w":118.49,"d":6.35,"z":2.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[97.04,3423.92,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[105.68,3483.45],"deg":-90.0,"w":118.49,"d":6.35,"z":1.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[97.04,3033.92,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[104.68,3094.0],"deg":-90.0,"w":118.49,"d":6.35,"z":1.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[448.0,3005.0,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[439.32,2947.0],"deg":90.0,"w":118.49,"d":6.35,"z":1.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[448.0,3360.0,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[439.32,3301.0],"deg":90.0,"w":118.49,"d":6.35,"z":1.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[448.0,4220.0,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[439.32,4164.0],"deg":90.0,"w":118.49,"d":6.35,"z":1.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[-723.04,3018.08,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-731.68,2960.0],"deg":90.0,"w":118.49,"d":6.35,"z":2.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[-723.04,3423.08,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-732.68,3364.0],"deg":90.0,"w":118.49,"d":6.35,"z":2.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[-723.04,4278.08,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-732.68,4219.0],"deg":90.0,"w":118.49,"d":6.35,"z":2.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[-723.04,3848.08,0,90.0,118.51,"interact","","",null,null,true,"关卡门通路",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-731.68,3789.0],"deg":90.0,"w":118.49,"d":6.35,"z":2.72,"h":232.66,"j":0.03,"swing":false,"fixed":true}]},null,0],[1292.99,4286.39,0,0.0,103.97,"interact","开警卫室门","",["76",4,85,"开警卫室门"],null,true,"关卡门通路",[["76",4,"开警卫室门"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[1343.5,4286.43],"deg":-180.0,"w":104.12,"d":5.86,"z":0.03,"h":222.69,"j":-1.71,"swing":true,"initial":-51.41}]},null,0],[-2682.33,1353.98,0,0.0,103.97,"locked","由检查点北门返回","",["77",17,87,"由检查点北门返回"],null,true,"门锁组件",[["77",17,"由检查点北门返回"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-2732.84,1353.95],"deg":0.0,"w":104.12,"d":5.86,"z":0.03,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[619.08,2340.0,0,0.0,92.53,"locked","从南门出来","",["76-1",10,86,"从南门出来"],null,true,"门锁组件",[["76-1",10,"从南门出来"]],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[670.5,2340.0],"deg":-180.0,"w":93.53,"d":8.5,"z":-1.97,"h":222.71,"j":4.09,"swing":true,"lock":true}]},null,0],[-283.0,1797.92,0,90.0,92.53,"locked","电闸跳闸后开门","",["76-1",5,86,"电闸跳闸后开门"],null,true,"门锁组件",[["76-1",5,"电闸跳闸后开门"]],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-283.0,1746.5],"deg":90.0,"w":93.53,"d":8.5,"z":0.03,"h":222.71,"j":4.09,"swing":true,"lock":true}]},null,0],[-2720.99,2460.04,0,0.0,103.97,"interact","","",null,null,true,"关卡门通路",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-2771.5,2460.0],"deg":0.0,"w":104.12,"d":5.86,"z":-1.97,"h":222.69,"j":-1.71,"swing":true}]},null,0],[913.95,4777.92,0,90.0,92.53,"locked","需从门闩一侧打开","",["76",8,85,"从警卫室内拔栓出西门"],null,true,"门锁组件",[["76",8,"从警卫室内拔栓出西门"]],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[913.95,4829.34],"deg":-90.0,"w":93.53,"d":8.5,"z":0.03,"h":222.71,"j":4.09,"swing":true,"lock":true}]},null,0],[-1386.01,3059.96,0,0.0,103.97,"interact","开岗亭南门","",["76",16,85,"开岗亭南门"],null,true,"关卡门通路",[["76",16,"开岗亭南门"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-1335.5,3060.0],"deg":180.0,"w":104.12,"d":5.86,"z":1.03,"h":222.69,"j":-1.71,"swing":true,"initial":15.0}]},null,0],[1064.01,591.01,0,0.0,105.12,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[1114.5,591.07],"deg":-180.0,"w":106.34,"d":8.38,"z":1.07,"h":221.32,"j":-3.11,"swing":true,"lock":true}]},null,0],[-2114.82,1864.96,0,0.0,103.97,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-2166.21,1866.0],"deg":0.0,"w":106.01,"d":5.86,"z":0.03,"h":222.69,"j":-1.74,"swing":false,"fixed":true}]},null,0],[-1815.82,1864.96,0,0.0,103.97,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-1867.12,1871.0],"deg":0.0,"w":105.14,"d":5.86,"z":0.03,"h":222.69,"j":-1.73,"swing":false,"fixed":true}]},null,0],[-2076.21,2311.47,0,90.0,92.53,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-2076.21,2260.06],"deg":90.0,"w":93.53,"d":8.5,"z":-1.97,"h":222.71,"j":4.09,"swing":false,"fixed":true}]},null,0],[-1551.0,2824.92,0,90.0,92.53,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-1551.0,2773.5],"deg":90.0,"w":93.53,"d":8.5,"z":-1.97,"h":222.71,"j":4.09,"swing":false,"fixed":true}]},null,0],[-263.35,2635.0,0,90.0,164.93,"interact","趁通电前过横闸","",["76",12,85,"趁通电前过横闸"],null,true,"实测门洞",[["76",12,"趁通电前过横闸"]],{"h":237.07,"d":20.0,"frame":true,"doors":[]},null,0],[95.0,4685.43,0,90.0,107.49,"locked","进已开放的E1","",["76-1",14,86,"进已开放的E1"],null,true,"实测门框",[["76-1",14,"进已开放的E1"]],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[102.08,4744.0],"deg":-90.0,"w":113.77,"d":6.51,"z":2.96,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true,"lock":true}]},null,0],[-726.0,4703.68,0,90.0,107.49,"locked","由E19出牢门","",["77",3,87,"由E19出牢门"],null,true,"实测门框",[["77",3,"由E19出牢门"]],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-730.08,4647.25],"deg":90.0,"w":113.77,"d":6.51,"z":1.96,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,-95.0,0.0],"bars":true,"lock":true}]},null,0],[-1685,3557,0.0,90,94,"interact","从栅门进E10","",["77",8,87,"从栅门进E10"],null,true,"实测门框",[["77",8,"从栅门进E10"]],null,null,0],[-2661,2521,0.0,0,94,"interact","进证人检查点","",["77",15,87,"进证人检查点"],null,true,"实测门框",[["77",15,"进证人检查点"]],null,null,0],[-1280.92,2461.32,0,0.0,92.53,"unknown","","",null,null,true,"实测门洞",[],{"h":222.75,"d":28.64,"frame":true,"doors":[]},null,0],[-2090.55,2674.25,0,90.0,164.93,"unknown","","",null,null,true,"实测门洞",[],{"h":239.5,"d":14.9,"frame":true,"doors":[]},null,0],[456.0,2655.0,0,90.0,164.93,"unknown","","",null,null,true,"实测门洞",[],{"h":239.5,"d":20.0,"frame":true,"doors":[]},null,0],[1065.39,3146.03,0,0.0,105.12,"unknown","","",null,null,true,"实测门洞",[],{"h":222.27,"d":19.83,"frame":true,"doors":[]},null,0],[448.0,3785.0,0,90.0,118.51,"unknown","","",null,null,true,"实测门洞",[],{"h":228.89,"d":10.0,"frame":true,"doors":[]},null,0],[-1534.49,4916.62,0,0.0,107.49,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1475.0,4909.92],"deg":-180.0,"w":113.77,"d":6.51,"z":0.96,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true,"lock":true}]},null,0],[-1676.71,4590.33,0,90.0,107.49,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1670.01,4650.82],"deg":-90.0,"w":113.77,"d":6.51,"z":0.96,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true,"lock":true}]},null,0],[-1673.7,4140.94,0,90.0,107.49,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1667.71,4201.59],"deg":-90.0,"w":113.77,"d":6.51,"z":0.96,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true,"lock":true}]},null,0],[-1675.7,3810.94,0,90.0,107.49,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1669.71,3871.89],"deg":-90.0,"w":113.77,"d":6.51,"z":-0.04,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true,"lock":true}]},null,0],[-1676.0,3371.43,0,90.0,107.49,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1669.71,3430.52],"deg":-90.0,"w":113.77,"d":6.51,"z":-1.04,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true,"lock":true}]},null,0],[-1220.49,4918.62,0,0.0,107.49,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":5.97,"frame":true,"doors":[{"pivot":[-1164.0,4909.92],"deg":-180.0,"w":113.77,"d":6.51,"z":3.96,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true,"lock":true}]},null,0]],"Toluca_Prison_OW_2F":[[1205.13,1573.35,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[1206.41,1621.11],"deg":-90.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true}]},null,0],[1316.67,1331.81,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[1366.0,1332.1],"deg":-180.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true,"initial":90.0}]},null,0],[1191.67,1331.81,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[1239.43,1330.53],"deg":-180.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true}]},null,0],[1207.13,1966.19,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[1208.41,2013.94],"deg":-90.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true}]},null,0],[1210.13,1822.35,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[1211.2,1870.89],"deg":-90.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true,"initial":30.0}]},null,0],[1207.13,1694.35,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[1208.41,1742.11],"deg":-90.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true}]},null,0],[2001.28,2010.0,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[1950.44,2010.01],"deg":0.0,"w":106.44,"d":6.09,"z":-2.08,"h":222.44,"j":-2.73,"swing":true}]},null,0],[269.62,825.23,0,0.0,195.28,"locked","取重砝码后从淋浴房内通过双门","",["80-2",14,92,"取重砝码后从淋浴房内通过双门"],null,true,"门锁组件",[["80-2",14,"取重砝码后从淋浴房内通过双门"]],{"h":222.55,"d":21.92,"frame":true,"doors":[{"pivot":[173.12,825.16],"deg":0.0,"w":97.93,"d":5.88,"z":0.0,"h":222.78,"j":-2.08,"swing":true,"open":100.0,"lock":true},{"pivot":[365.62,825.16],"deg":-180.0,"w":97.93,"d":5.88,"z":0.0,"h":222.78,"j":-1.54,"swing":true,"reverse":-100.0,"lock":true}]},null,0],[-466.0,-287.62,0,90.0,92.48,"interact","进D5","",["79",18,89,"进D5"],null,true,"关卡门通路",[["79",18,"进D5"],["80",2,"通过已开门"]],{"h":222.63,"d":28.63,"frame":true,"doors":[{"pivot":[-465.81,-236.19],"deg":-90.0,"w":93.47,"d":6.42,"z":3.03,"h":222.56,"j":4.12,"swing":true}]},null,0],[-147.57,-957.53,0,90.0,103.97,"locked","使用D区钥匙","D区钥匙",["79",15,89,"用D区钥匙开北门"],["79",6],true,"门锁组件",[["79",15,"用D区钥匙开北门"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-147.53,-1008.04],"deg":90.0,"w":104.12,"d":5.86,"z":4.03,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[1214.0,-23.08,0,90.0,92.53,"interact","开警卫室","",["79",4,89,"开警卫室"],null,true,"关卡门通路",[["79",4,"开警卫室"],["79",12,"通过已开门"]],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[1214.0,-74.5],"deg":90.0,"w":93.53,"d":8.5,"z":1.7,"h":222.71,"j":4.09,"swing":true}]},null,0],[-1464.51,-402.62,0,90.0,92.53,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-1464.51,-454.04],"deg":90.0,"w":93.53,"d":8.5,"z":3.47,"h":222.71,"j":4.09,"swing":true,"lock":true}]},null,0],[-1774.0,-971.08,0,90.0,92.53,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-1774.0,-1022.5],"deg":90.0,"w":93.53,"d":8.5,"z":3.03,"h":222.71,"j":4.09,"swing":true,"lock":true}]},null,0],[-2082.0,31.0,0,90.0,195.28,"locked","需从门闩一侧打开","",["84-1",4,99,"从里面打开通往C区的门"],null,true,"门锁组件",[["84-1",4,"从里面打开通往C区的门"]],{"h":222.55,"d":21.92,"frame":true,"doors":[{"pivot":[-2081.93,-65.5],"deg":90.0,"w":97.93,"d":5.88,"z":0.0,"h":222.78,"j":-2.08,"swing":true,"lock":true},{"pivot":[-2081.93,127.0],"deg":-90.0,"w":97.93,"d":5.88,"z":0.0,"h":222.78,"j":-1.54,"swing":true,"lock":true}]},null,0],[-1485,-301,0.0,90,94,"locked","在D区一侧拔栓","",["80",5,90,"在D区一侧拔栓"],null,true,"实测门框",[["80",5,"在D区一侧拔栓"]],null,null,0],[590,589,0.0,0,94,"locked","小刀钥匙开C4","小刀钥匙",["80",9,90,"小刀钥匙开C4"],["79",20],true,"实测门框",[["80",9,"小刀钥匙开C4"]],null,null,0],[-2579.85,-1181.67,0,0.0,222.03,"interact","穿过北侧开口","",["83-1",2,97,"穿过北侧开口"],null,true,"实测门洞",[["83-1",2,"穿过北侧开口"]],{"h":302.72,"d":53.54,"frame":true,"doors":[]},null,0],[-2293.98,-536.24,0,0.0,222.03,"interact","从南侧开口出去","",["83-1",5,97,"从南侧开口出去"],null,true,"实测门洞",[["83-1",5,"从南侧开口出去"]],{"h":302.72,"d":29.45,"frame":true,"doors":[]},null,0],[1066.43,1329.85,0,0.0,95.62,"unknown","","",null,null,true,"实测门洞",[],{"h":241.9,"d":11.61,"frame":true,"doors":[]},null,0],[740.66,-780.01,0,0.0,107.02,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":16.02,"frame":true,"doors":[{"pivot":[797.0,-783.08],"deg":-180.0,"w":113.77,"d":6.51,"z":3.96,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true,"lock":true}]},null,0],[585.68,490.34,0,0.0,107.06,"locked","","",null,null,true,"关卡门扇组件",[],{"h":227.47,"d":16.9,"frame":true,"doors":[{"pivot":[644.0,484.92],"deg":-180.0,"w":113.77,"d":6.51,"z":2.76,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true,"lock":true}]},null,0],[-729.32,490.34,0,0.0,107.06,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.47,"d":16.9,"frame":true,"doors":[{"pivot":[-667.0,486.92],"deg":-180.0,"w":113.77,"d":6.51,"z":0.96,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true}]},null,0]],"Toluca_Prison_OW_1F_Boar":[[-401.08,-2051.0,0,0.0,92.53,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-452.5,-2051.0],"deg":0.0,"w":93.53,"d":8.5,"z":0.03,"h":222.71,"j":4.09,"swing":true,"lock":true}]},null,0],[639.99,-2589.04,0,0.0,103.97,"interact","","",null,null,true,"关卡门通路",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[690.5,-2589.0],"deg":-180.0,"w":104.12,"d":5.86,"z":-0.66,"h":222.69,"j":-1.71,"swing":true}]},null,0],[-3873.96,-2192.01,0,90.0,103.97,"interact","","",null,null,true,"关卡门通路",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-3874.0,-2141.5],"deg":-90.0,"w":104.12,"d":5.86,"z":-1.97,"h":222.69,"j":-1.71,"swing":true,"initial":50.0}]},null,0],[-3875.96,-2495.01,0,90.0,103.97,"interact","","",null,null,true,"关卡门通路",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-3876.0,-2444.5],"deg":-90.0,"w":104.12,"d":5.86,"z":-1.97,"h":222.69,"j":-1.71,"swing":true}]},null,0],[-4735.01,-3004.04,0,0.0,103.97,"interact","","",null,null,true,"关卡门通路",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-4684.5,-3004.0],"deg":180.0,"w":104.12,"d":5.86,"z":-1.97,"h":222.69,"j":-1.71,"swing":true,"initial":15.0}]},null,0],[-4470.96,-2062.01,0,90.0,103.97,"interact","","",null,null,true,"关卡门通路",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-4471.0,-2011.5],"deg":-90.0,"w":104.12,"d":5.86,"z":-0.97,"h":222.69,"j":-1.71,"swing":true}]},null,0],[-5228.09,-4963.06,0,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-5278.94,-4963.05],"deg":0.0,"w":106.44,"d":6.09,"z":-2.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-4753.0,-3460.0,0,0.0,210.0,"interact","进医务室","",["82-1",7,95,"进医务室"],null,true,"关卡门通路",[["82-1",7,"进医务室"],["83",8,"通过已开门"]],{"h":228.49,"d":10.0,"frame":true,"doors":[{"pivot":[-4849.65,-3463.09],"deg":-0.0,"w":98.14,"d":6.52,"z":-1.81,"h":222.6,"j":-1.74,"swing":true,"initial":-19.88},{"pivot":[-4657.13,-3463.09],"deg":-180.0,"w":98.12,"d":6.52,"z":-1.81,"h":222.6,"j":-1.69,"swing":true,"initial":10.0}]},null,0],[-3754.45,-2720.0,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-3707.87,-2720.75],"deg":-180.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true,"initial":-48.17}]},null,0],[-3629.45,-2720.0,0,0.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-3580.7,-2720.91],"deg":-180.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true,"initial":39.79}]},null,0],[-3356.79,-2720.0,0,0.0,95.62,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-3309.04,-2721.27],"deg":-180.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true,"lock":true}]},null,0],[-3504.45,-2720.0,0,0.0,95.62,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-3456.7,-2721.27],"deg":-180.0,"w":95.44,"d":5.35,"z":32.19,"h":174.05,"j":-0.19,"swing":true,"lock":true}]},null,0],[-433.31,-1649.84,0,0.0,105.12,"locked","无眼野猪门","",["82",0,94,"无眼野猪门"],null,true,"门锁组件",[["82",0,"无眼野猪门"]],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[-483.8,-1649.93],"deg":0.0,"w":106.18,"d":8.36,"z":-0.94,"h":221.29,"j":-2.89,"swing":true,"lock":true}]},null,0],[-1708.01,-2913.3,0,0.0,105.12,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[-1761.0,-2912.96],"deg":0.0,"w":107.73,"d":5.88,"z":-29.77,"h":222.78,"j":-1.7,"swing":false,"fixed":true}]},null,0],[-111.6,-2785.01,0,0.0,92.48,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.63,"d":28.63,"frame":true,"doors":[{"pivot":[-62.95,-2786.07],"deg":-180.0,"w":97.93,"d":5.88,"z":-1.58,"h":222.78,"j":-1.54,"swing":false,"fixed":true}]},null,0],[-5533.25,-1590.04,0,90.0,186.0,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":261.64,"d":46.04,"frame":true,"doors":[]},null,0],[-3359.2,-2032.75,0,0.0,95.62,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-3311.43,-2034.14],"deg":-180.0,"w":95.44,"d":5.35,"z":33.2,"h":174.05,"j":-0.19,"swing":false,"fixed":true}]},null,0],[-3481.58,-2032.75,0,0.0,95.62,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-3434.02,-2034.14],"deg":-180.0,"w":95.44,"d":5.35,"z":33.2,"h":174.05,"j":-0.19,"swing":false,"fixed":true}]},null,0],[-3606.84,-2032.75,0,0.0,95.62,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-3559.11,-2034.14],"deg":-180.0,"w":95.44,"d":5.35,"z":33.2,"h":174.05,"j":-0.19,"swing":false,"fixed":true}]},null,0],[-3874,-2038,0.0,90,94,"interact","开男厕门","",["82",16,94,"开男厕门"],null,true,"实测门框",[["82",16,"开男厕门"],["82-1",1,"通过已开门"]],null,null,0],[-3868.89,-1578.32,0,90.0,108.98,"locked","打开典狱长楼梯铁门","上层钥匙",["83",13,96,"开典狱长楼梯门"],["82-1",15],true,"滑门组件与门洞",[["83",13,"开典狱长楼梯门"]],{"h":227.57,"d":14.02,"frame":true,"doors":[{"pivot":[-3864.92,-1519.0],"deg":-90.0,"w":113.77,"d":6.51,"z":-1.04,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true,"lock":true}]},null,0],[-4382.35,-4963.06,0,0.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-4431.0,-3915.0,0,0.0,140.75,"unknown","","",null,null,true,"实测门洞",[],{"h":222.24,"d":27.5,"frame":true,"doors":[]},null,0],[-5103.14,-4442.28,0,90.0,104.98,"unknown","","",null,null,true,"静态门框",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-5103.8,-4494.23],"deg":90.0,"w":106.11,"d":4.97,"z":-0.81,"h":220.39,"j":-1.5,"swing":false,"fixed":true}]},null,0],[-1781.0,-3224.98,0,90.0,219.99,"unknown","","",null,null,true,"静态门扇",[],{"h":232.42,"d":10.0,"frame":true,"doors":[{"pivot":[-1786.0,-3344.65],"deg":90.0,"w":234.63,"d":28.64,"z":-30.0,"h":236.79,"j":0.0,"swing":false,"fixed":true}]},null,1],[-1632.01,-2558.04,0,180.0,103.97,"unknown","","",null,null,true,"静态门扇",[],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[-1581.5,-2558.0],"deg":180.0,"w":104.12,"d":5.86,"z":-29.97,"h":222.69,"j":-1.71,"swing":false,"fixed":true}]},null,1]],"Toluca_Prison_OW_3F":[[-2666.19,-745.01,0,90.0,103.97,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.7,"d":28.71,"frame":true,"doors":[{"pivot":[-2676.29,-803.27],"deg":90.0,"w":106.56,"d":6.07,"z":-1.97,"h":222.56,"j":4.7,"swing":false,"fixed":true}]},null,0],[-2656.01,-105.99,0,90.0,105.12,"interact","从西侧进办公室","",["84",2,98,"从西侧进办公室"],null,true,"实测门洞",[["84",2,"从西侧进办公室"],["84",18,"由原门返回"]],{"h":222.27,"d":26.92,"frame":true,"doors":[]},null,0]],"Toluca_Prison_OW_BF":[[374.04,-725.01,0,90.0,103.97,"locked","从控制室内开侧门","",["86-1",3,102,"从控制室内开侧门"],null,true,"门锁组件",[["86-1",3,"从控制室内开侧门"]],{"h":222.7,"d":25.27,"frame":true,"doors":[{"pivot":[374.0,-674.5],"deg":-90.0,"w":104.12,"d":5.86,"z":-1.97,"h":222.69,"j":-1.71,"swing":true,"lock":true}]},null,0],[-848.92,148.0,0,0.0,92.48,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.63,"d":28.63,"frame":true,"doors":[{"pivot":[-797.5,147.81],"deg":-180.0,"w":93.47,"d":6.42,"z":-2.97,"h":222.56,"j":4.12,"swing":true,"lock":true}]},null,0],[-1308.92,148.0,0,0.0,92.48,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.63,"d":28.63,"frame":true,"doors":[{"pivot":[-1257.5,147.81],"deg":-180.0,"w":93.47,"d":6.42,"z":-2.97,"h":222.56,"j":4.12,"swing":true,"lock":true}]},null,0],[1313.62,640.02,0,90.0,105.12,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":26.92,"frame":true,"doors":[{"pivot":[1313.52,690.51],"deg":-90.0,"w":106.16,"d":8.42,"z":15.09,"h":221.29,"j":-2.89,"swing":true,"lock":true}]},null,0],[1310,730,0.0,90,94,"locked","开无翼鸽门","天平指向鸽",["86",2,101,"开无翼鸽门"],null,true,"实测门框",[["86",2,"开无翼鸽门"]],null,null,0],[-1327,233,0.0,0,94,"interact","进F6","",["86-1",7,102,"进F6"],null,true,"实测门框",[["86-1",7,"进F6"],["86-1",9,"通过已开门"]],null,null,0],[-1938.99,-936.34,0,90.0,107.02,"interact","进F9房门","",["86-1",13,102,"进F9房门"],null,true,"实测门框",[["86-1",13,"进F9房门"]],{"h":245.78,"d":16.02,"frame":true,"doors":[{"pivot":[-1933.92,-876.0],"deg":-90.0,"w":113.77,"d":6.51,"z":3.96,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true}]},null,0],[-1938.99,-1315.34,0,90.0,107.02,"locked","","",null,null,true,"关卡门扇组件",[],{"h":245.78,"d":16.02,"frame":true,"doors":[{"pivot":[-1935.92,-1256.0],"deg":-90.0,"w":113.77,"d":6.51,"z":3.96,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true,"lock":true}]},null,0],[658.47,-1420.62,0,0.0,107.02,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":16.02,"frame":true,"doors":[{"pivot":[719.0,-1415.08],"deg":-180.0,"w":113.77,"d":6.51,"z":-1.04,"h":231.44,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true}]},null,0],[-925.34,-1186.02,0,0.0,107.02,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":16.02,"frame":true,"doors":[{"pivot":[-870.0,-1190.18],"deg":-180.0,"w":113.77,"d":6.51,"z":-3.13,"h":210.99,"j":0.0,"swing":false,"rail":[95.0,0.0,0.0],"bars":true}]},null,0],[-1933.99,-574.84,0,90.0,107.02,"interact","","",null,null,true,"关卡门扇组件",[],{"h":227.57,"d":16.02,"frame":true,"doors":[{"pivot":[-1929.92,-519.0],"deg":-90.0,"w":113.77,"d":6.51,"z":3.96,"h":231.44,"j":0.0,"swing":false,"rail":[0.0,95.0,0.0],"bars":true}]},null,0],[182.84,-1748.19,0,0.0,107.02,"unknown","","",null,null,true,"静态门扇",[],{"h":227.57,"d":16.02,"frame":true,"doors":[{"pivot":[129.59,-1751.79],"deg":0.0,"w":107.04,"d":6.51,"z":2.09,"h":224.49,"j":0.0,"swing":false,"bars":true,"fixed":true}]},null,1]],"Scene_Morgue":[[1161.0,-50.0,0,90.0,195.28,"interact","穿第二道门","",["87-1",4,104,"穿第二道门"],null,true,"关卡门通路",[["87-1",4,"穿第二道门"]],{"h":222.55,"d":21.92,"frame":true,"doors":[{"pivot":[1161.07,46.5],"deg":-90.0,"w":98.13,"d":4.99,"z":0.0,"h":222.78,"j":-1.84,"swing":true},{"pivot":[1161.07,-146.0],"deg":90.0,"w":98.13,"d":4.99,"z":0.0,"h":222.78,"j":-1.86,"swing":true}]},null,0],[606.0,-50.0,0,90.0,195.28,"interact","推开双门","",["87-1",2,104,"推开双门"],null,true,"关卡门通路",[["87-1",2,"推开双门"]],{"h":222.55,"d":21.92,"frame":true,"doors":[{"pivot":[606.07,46.5],"deg":-90.0,"w":98.13,"d":4.99,"z":0.0,"h":222.78,"j":-1.84,"swing":true},{"pivot":[606.07,-146.0],"deg":90.0,"w":98.13,"d":4.99,"z":0.0,"h":222.78,"j":-1.86,"swing":true}]},null,0],[-231.92,90.0,0,0.0,92.53,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-182.0,89.93],"deg":-180.0,"w":104.51,"d":4.99,"z":0.0,"h":222.78,"j":-1.93,"swing":false,"fixed":true}]},null,0],[-231.92,-195.0,0,0.0,92.53,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[-182.0,-195.07],"deg":-180.0,"w":104.51,"d":4.99,"z":0.0,"h":222.78,"j":-1.93,"swing":false,"fixed":true}]},null,0],[214.08,90.0,0,0.0,92.53,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[264.0,89.93],"deg":-180.0,"w":104.51,"d":4.99,"z":0.0,"h":222.78,"j":-1.93,"swing":false,"fixed":true}]},null,0],[214.08,-195.0,0,0.0,92.53,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.75,"d":28.64,"frame":true,"doors":[{"pivot":[264.0,-195.07],"deg":-180.0,"w":104.51,"d":4.99,"z":0.0,"h":222.78,"j":-1.93,"swing":false,"fixed":true}]},null,0]],"Scene_Lift":[[-282.96,167.91,0,90.0,211.07,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":599.74,"d":17.46,"frame":true,"doors":[]},null,0],[5.0,-121.45,0,0.0,300.32,"interact","进电梯","",["87-3",1,106,"进电梯"],null,true,"实测门洞",[["87-3",1,"进电梯"]],{"h":1200.24,"d":56.38,"frame":true,"doors":[]},null,0]],"Woodside_1F":[[-116.43,861.02,0,0.0,103.03,"locked","从院内解锁回楼梯间","",["23",6,22,"从院内解锁回楼梯间"],null,true,"门锁组件",[["23",6,"从院内解锁回楼梯间"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-167.12,861.01],"deg":0.0,"w":105.92,"d":5.0,"z":0.0,"h":222.5,"j":-1.83,"swing":true,"lock":true}]},null,0],[3767.03,425.4,0,90.0,103.03,"locked","从东廊开侧门","",["15",14,14,"从东廊开侧门"],null,true,"门锁组件",[["15",14,"从东廊开侧门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3767.01,476.09],"deg":-90.0,"w":105.92,"d":5.0,"z":7.44,"h":222.5,"j":-1.83,"swing":true,"lock":true}]},null,0],[3410.18,-1549.0,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3358.26,-1549.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":-56.03}]},null,0],[-1239.82,-1849.0,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1291.74,-1849.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":90.0}]},null,0],[2459.82,1751.0,0,0.0,103.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2511.74,1751.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"open":99.75,"lock":true}]},null,0],[3610.18,1751.0,0,0.0,103.03,"interact","进108室","",["16",9,15,"进108室"],null,true,"关卡门通路",[["16",9,"进108室"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3558.26,1751.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":100.0,"open":100.0,"reverse":-100.0}]},null,0],[2060.18,-1329.0,0,0.0,103.03,"interact","通过门口","",["15",10,14,"通过门口"],null,true,"关卡门通路",[["15",10,"通过门口"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2008.26,-1329.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[1209.82,1471.0,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1260.5,1471.0],"deg":180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"initial":105.0,"open":105.0,"reverse":-105.0}]},null,0],[2654.98,901.49,0,71.16,106.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":0,"frame":false,"doors":[{"pivot":[2671.67,950.41],"deg":-108.84,"w":106.18,"d":5.47,"z":0.38,"h":222.5,"j":-1.4,"swing":true}]},null,0],[939.82,-2149.0,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[990.5,-2149.0],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[659.82,1751.0,0,0.0,103.03,"interact","开前台侧门","",["12",7,11,"开前台侧门"],null,true,"关卡门通路",[["12",7,"开前台侧门"],["12",11,"原路返回"],["15",19,"开前台侧门"],["15",23,"原路返回"],["16",17,"开前台侧门"],["16",21,"原路返回"],["23",10,"接待处侧门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[710.5,1751.0],"deg":180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"initial":60.0}]},null,0],[1333.71,1640.77,0,90.0,103.03,"locked","通过东廊门","",["16",2,15,"通过东廊门"],null,true,"门锁组件",[["16",2,"通过东廊门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1333.81,1691.45],"deg":-90.0,"w":106.21,"d":6.54,"z":-0.03,"h":222.15,"j":-1.12,"swing":true,"open":110.0,"reverse":-110.0,"lock":true}]},null,0],[-690.18,-1549.0,0,0.0,103.03,"interact","开浴室门见艾迪","",["22",12,21,"开浴室门见艾迪"],null,true,"关卡门通路",[["22",12,"开浴室门见艾迪"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-639.5,-1549.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"open":120.0,"reverse":-120.0}]},null,0],[-1689.82,2151.0,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1741.74,2151.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":10.0}]},null,0],[935.62,-1156.6,0,180.0,215.16,"locked","开北侧庭院门","",["22",2,21,"开北侧庭院门"],null,true,"门锁组件",[["22",2,"开北侧庭院门"]],{"h":232.36,"d":15.2,"frame":true,"doors":[{"pivot":[1031.5,-1149.0],"deg":-180.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true},{"pivot":[839.0,-1149.0],"deg":0.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true}]},null,0],[934.38,1358.61,0,180.0,215.16,"locked","使用滑道庭院钥匙","滑道庭院钥匙",["15",4,14,"用钥匙开门"],["13",9],true,"门锁组件",[["15",4,"用钥匙开门"],["15",16,"通过已开门"]],{"h":232.36,"d":15.2,"frame":true,"doors":[{"pivot":[838.5,1351.0],"deg":0.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true},{"pivot":[1031.0,1351.0],"deg":-180.0,"w":97.41,"d":4.97,"z":0.0,"h":222.49,"j":-1.0,"swing":true,"lock":true}]},null,0],[3785.0,1071.18,0,90.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3785.0,1019.26],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":60.0}]},null,0],[765,111,0.0,90,104,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],null,null,0],[1760.18,1751.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1708.26,1751.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[2059.82,1531.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2111.74,1531.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-534.98,2000.79,0,90.0,239.75,"unknown","由剧情控制","",null,null,true,"实测门洞",[],{"h":289.55,"d":40.35,"frame":true,"doors":[]},null,0],[2596.2,2342.9,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[2995.18,-2219.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2943.26,-2219.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-215.0,2276.18,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-215.0,2224.26],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1764.43,-1194.32,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[1764.43,-1142.54],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[3432.37,1925.9,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3432.37,1977.82],"deg":-90.0,"w":106.18,"d":5.47,"z":0.96,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[2659.82,-1549.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2711.74,-1549.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[3785.0,-878.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3785.0,-930.74],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[459.82,-2079.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[511.74,-2079.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[10.18,-1849.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-41.74,-1849.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-790.18,-2079.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-738.26,-2079.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-2990.18,1851.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-2938.26,1851.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[559.96,1351.01,0,180.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[3910.0,-549.0,0,0.0,194.99,"unknown","","",null,null,true,"实测门洞",[],{"h":221.88,"d":27.51,"frame":true,"doors":[]},null,0],[185.46,3228.87,-173.86,0.0,193.42,"locked","打开林边公寓正门","林边公寓钥匙",["11",30,10,"用林边公寓钥匙开正门"],["11",24],true,"入口双门与门锁组件",[["11",30,"用林边公寓钥匙开正门"],["12",0,"进入公寓大厅"]],{"h":279.23,"d":47.37,"frame":true,"doors":[{"pivot":[91.98,3225.35],"deg":0.0,"w":100.5,"d":15.4,"z":-169.71,"h":275.58,"j":-3.8,"swing":true,"lock":true},{"pivot":[278.98,3225.33],"deg":-180.0,"w":96.38,"d":14.48,"z":-169.71,"h":275.58,"j":-3.73,"swing":true,"lock":true}]},null,0],[3485.0,2325.96,0,90.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[2720.31,955.26,0,0.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[1385.0,-1439.18,0,90.0,103.03,"unknown","","",null,null,true,"静态门框",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1385.1,-1388.5],"deg":-90.0,"w":106.21,"d":6.54,"z":-0.03,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,0],[1259.82,-1329.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1310.5,-1329.0],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,1],[2332.62,2076.11,0,90.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2332.62,2024.19],"deg":90.0,"w":106.17,"d":4.97,"z":0.96,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,1],[2635.0,1931.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[2639.16,1879.14],"deg":90.0,"w":106.17,"d":4.97,"z":-0.1,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,1],[1609.82,-1549.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1661.74,-1549.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[910.0,-2311.0,0.0,178.6,105,"interact","一楼北楼梯","",["22",0,21,"一楼北楼梯"],null,false,"关卡通路",[["22",0,"一楼北楼梯"]],null,null,0],[-1254.0,-1986.0,0.0,75.8,105,"interact","通过门口","",["22",7,21,"通过门口"],null,false,"关卡通路",[["22",7,"通过门口"]],null,null,0]],"Woodside_2F":[[2909.84,-359.3,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2960.63,-359.3],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":true,"initial":90.0}]},null,0],[2260.21,560.7,0,0.0,103.03,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2209.53,560.79],"deg":0.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":true,"lock":true}]},null,0],[1709.84,-359.3,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1760.53,-359.4],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":true}]},null,0],[2909.84,560.7,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2960.53,560.6],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":true}]},null,0],[1610.18,-1464.0,0,0.0,103.03,"interact","通过门口","",["17",6,16,"通过门口"],null,true,"关卡门通路",[["17",6,"通过门口"],["18",8,"通过已开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1558.26,-1464.0],"deg":-0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":-10.0}]},null,0],[-789.82,-2079.0,0,0.0,103.03,"interact","开217室门","",["17",11,16,"开217室门"],null,true,"关卡门通路",[["17",11,"开217室门"],["18",2,"通过已开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-841.74,-2079.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[1259.82,-1244.23,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1310.5,-1244.23],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true}]},null,0],[-1684.82,2151.0,0,0.0,103.03,"interact","开202室门","",["13",4,12,"开202室门"],null,true,"关卡门通路",[["13",4,"开202室门"],["14",5,"通过已开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-1736.74,2151.0],"deg":-0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":-75.0}]},null,0],[3610.18,1751.0,0,0.0,103.03,"interact","开208室","",["18",21,17,"开208室"],null,true,"关卡门通路",[["18",21,"开208室"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3558.26,1751.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":90.0}]},null,0],[-689.24,-973.99,0,180.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-740.52,-973.99],"deg":-0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[3065.18,-1244.0,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3013.26,-1244.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true}]},null,0],[-2574.83,699.73,0,0.0,103.03,"locked","到门前触发剧情","",null,null,true,"门锁组件",[],{"h":222.38,"d":25.36,"frame":true,"doors":[{"pivot":[-2625.5,701.09],"deg":0.0,"w":102.69,"d":4.79,"z":0.0,"h":222.5,"j":0.47,"swing":true,"open":150.0,"lock":true}]},null,0],[3785.0,1076.18,0,90.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3785.0,1024.26],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"initial":15.0}]},null,0],[-89.24,-974.0,0,180.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-140.52,-974.0],"deg":-0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[2059.82,-1244.0,0,0.0,103.03,"locked","使用212公寓钥匙","212公寓钥匙",["18",10,17,"用钥匙开门"],["18",6],true,"门锁组件",[["18",10,"用钥匙开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2111.74,-1244.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[-2965.18,1851.0,0,0.0,103.03,"locked","使用201公寓钥匙","201公寓钥匙",["24",4,23,"用钥匙开门"],["23",15],true,"门锁组件",[["24",4,"用钥匙开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-2913.26,1851.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[2460.41,1750.6,0,0.0,103.03,"locked","使用钢制钥匙","钢制钥匙",["19",6,18,"用钥匙开门"],["19",4],true,"门锁组件",[["19",6,"用钥匙开门"]],{"h":222.38,"d":28.32,"frame":true,"doors":[{"pivot":[2511.74,1750.98],"deg":-180.0,"w":105.37,"d":7.06,"z":0.0,"h":222.69,"j":0.0,"swing":true,"lock":true}]},null,0],[1334.91,1640.77,0,90.0,103.03,"locked","需从门闩一侧打开","",["20",3,19,"从这侧拔栓"],null,true,"门锁组件",[["20",3,"从这侧拔栓"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1335.01,1691.45],"deg":-90.0,"w":106.21,"d":6.54,"z":-0.03,"h":222.15,"j":-1.12,"swing":true,"lock":true}]},null,0],[934.82,-1579.0,0,0.0,103.03,"locked","经过213室旁的门","",["20",5,19,"经过213室旁的门"],null,true,"门锁组件",[["20",5,"经过213室旁的门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[985.5,-1579.1],"deg":-180.0,"w":106.21,"d":6.54,"z":-0.03,"h":222.15,"j":-1.12,"swing":true,"open":150.0,"reverse":-150.0,"lock":true}]},null,0],[909.6,-2149.03,0,0.0,100.72,"locked","使用2楼小楼梯钥匙","2楼小楼梯钥匙",["20",7,19,"开北楼梯门"],["19",10],true,"门锁组件",[["20",7,"开北楼梯门"]],{"h":220.37,"d":29.68,"frame":true,"doors":[{"pivot":[960.5,-2149.0],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"lock":true},{"pivot":[960.5,-2149.0],"deg":-180.0,"w":110.14,"d":11.52,"z":0.25,"h":224.68,"j":-3.06,"swing":true,"lock":true}]},null,0],[135.0,2001.0,0,90.0,194.99,"locked","使用2楼走廊钥匙","2楼走廊钥匙",["17",3,16,"用钥匙开门"],["16",5],true,"门锁组件",[["17",3,"用钥匙开门"]],{"h":221.88,"d":27.51,"frame":true,"doors":[{"pivot":[134.9,1904.13],"deg":90.0,"w":98.06,"d":6.54,"z":-0.03,"h":222.15,"j":-1.12,"swing":true,"lock":true},{"pivot":[135.0,2097.69],"deg":-90.0,"w":97.83,"d":6.54,"z":-0.03,"h":222.15,"j":-0.89,"swing":true,"lock":true}]},null,0],[-2815.0,1351.0,0,90.0,194.99,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-2813.5,1253.53],"deg":90.0,"w":194.94,"d":3.0,"z":-0.0,"h":222.27,"j":0.0,"swing":false,"fixed":true}]},null,0],[-189.82,2151.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-241.74,2151.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[2820.0,-1128.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[2820.0,-1180.74],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[3410.18,-1464.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3358.26,-1464.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[3735.0,2075.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[3736.18,2024.45],"deg":90.0,"w":106.18,"d":5.47,"z":1.44,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1209.82,1531.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1260.5,1531.0],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[460.18,-2079.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[408.26,-2079.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[10.18,-1849.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-41.74,-1849.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-534.82,-1849.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-586.74,-1849.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1820.0,-1883.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1820.0,-1935.74],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1859.53,-2424.01,0,180.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1808.85,-2424.01],"deg":-0.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[2235.0,-859.04,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[2235.0,-807.26],"deg":-90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1765.0,-1108.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[1765.0,-1160.74],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[-125.04,1851.0,0,0.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":222.27,"d":23.93,"frame":true,"doors":[]},null,0],[2030.04,1531.01,0,180.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[3910.0,-549.0,0,0.0,194.99,"unknown","","",null,null,true,"实测门洞",[],{"h":221.88,"d":27.51,"frame":true,"doors":[]},null,0],[2919.96,-894.0,0,0.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[2260.18,-359.0,0,0.0,103.03,"unknown","","",null,null,true,"实测门洞",[],{"h":222.38,"d":27.51,"frame":true,"doors":[]},null,0],[2335.31,2525.92,0,90.0,92.53,"unknown","","",null,null,true,"实测门洞",[],{"h":220.55,"d":28.64,"frame":true,"doors":[]},null,0],[3009.92,3021.0,0,0.0,92.53,"unknown","","",null,null,true,"实测门洞",[],{"h":220.55,"d":28.64,"frame":true,"doors":[]},null,0],[2585.0,2226.08,0,90.0,92.48,"unknown","","",null,null,true,"实测门洞",[],{"h":220.44,"d":28.63,"frame":true,"doors":[]},null,0],[2335.0,1975.92,0,90.0,92.48,"unknown","","",null,null,true,"实测门洞",[],{"h":220.44,"d":28.63,"frame":true,"doors":[]},null,0],[2659.66,-1462.79,0,0.0,103.03,"unknown","","",null,null,true,"实测门洞",[],{"h":222.38,"d":27.51,"frame":true,"doors":[]},null,0],[1709.84,560.7,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1760.53,560.6],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,1],[-2245.0,1476.04,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-2219.25,1530.98],"deg":-90.0,"w":111.94,"d":4.52,"z":12.65,"h":223.93,"j":-0.71,"swing":false,"fixed":true}]},null,1],[-1884.21,2601.0,0,180.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-1935.5,2601.0],"deg":-0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[-2012.14,2486.79,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-2012.14,2435.51],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[-1865.01,2245.97,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-1866.5,2298.21],"deg":-90.0,"w":106.34,"d":3.0,"z":-0.0,"h":222.53,"j":0.0,"swing":false,"fixed":true}]},null,1],[790.0,1026.18,0,90.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[790.0,974.26],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[1725.18,956.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1673.26,956.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[1610.18,1751.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1558.26,1751.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[1739.82,1241.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1791.74,1241.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[1845.0,-798.96,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[1844.36,-852.13],"deg":90.0,"w":106.34,"d":3.0,"z":1.2,"h":222.53,"j":0.0,"swing":false,"fixed":true}]},null,1],[1860.04,-2049.0,0,0.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[1913.15,-2047.5],"deg":180.0,"w":106.34,"d":3.0,"z":-0.0,"h":222.53,"j":0.0,"swing":false,"fixed":true}]},null,1],[-789.85,-3023.99,0,180.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-840.54,-3023.99],"deg":-0.0,"w":106.18,"d":5.47,"z":8.46,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[2910.0,-201.0,0.0,48.1,105,"interact","通过门口","",["18",14,17,"通过门口"],null,false,"关卡通路",[["18",14,"通过门口"]],null,null,0],[3065.0,-1415.0,0.0,54.7,105,"interact","通过门口","",["18",17,17,"通过门口"],null,false,"关卡通路",[["18",17,"通过门口"]],null,null,0]],"Woodside_3F":[[2909.84,-359.93,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2960.43,-359.93],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":true,"initial":-90.0}]},null,0],[2260.21,-354.73,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2209.53,-354.64],"deg":0.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":true}]},null,0],[1709.84,-349.3,0,0.0,103.03,"interact","","",null,null,true,"关卡门通路",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1760.53,-349.4],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":true}]},null,0],[460.18,-2081.19,0,0.0,103.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[408.26,-2081.19],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":true,"lock":true}]},null,0],[1259.82,-1329.03,0,0.0,103.03,"locked","从内开门","",["21",19,20,"从内开门"],null,true,"门锁组件",[["21",19,"从内开门"]],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1310.5,-1329.03],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-125.18,1851.0,0,0.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-74.5,1851.0],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.0,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[793.0,-2499.0,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[3659.96,-1883.27,0,0.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[3608.32,-1883.14],"deg":0.0,"w":106.18,"d":5.47,"z":2.87,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1085.0,-1773.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1085.0,-1825.74],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1965.54,-1325.86,0,0.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":32.15,"frame":true,"doors":[{"pivot":[1913.65,-1326.57],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[3786.05,-874.49,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[3785.0,-926.07],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[760.0,-1953.82,0,90.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[759.9,-2004.5],"deg":90.0,"w":106.21,"d":6.54,"z":-0.03,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,0],[3452.17,-1546.42,0,0.0,126.3,"interact","出309到走廊","",["21",7,20,"出309到走廊"],null,true,"实测门洞",[["21",7,"出309到走廊"]],{"h":205.81,"d":25.2,"frame":true,"doors":[]},null,0],[910.4,-2148.97,0,0.0,100.72,"unknown","","",null,null,true,"实测门洞",[],{"h":220.37,"d":29.68,"frame":true,"doors":[]},null,0],[1837.0,-674.04,0,90.0,105.18,"unknown","","",null,null,true,"实测门洞",[],{"h":220.86,"d":23.93,"frame":true,"doors":[]},null,0],[940.0,106.0,0,0.0,194.99,"unknown","","",null,null,true,"实测门洞",[],{"h":221.88,"d":27.51,"frame":true,"doors":[]},null,0],[130.0,-1857.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[-820.18,-1849.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门框",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-768.26,-1849.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,0],[1197.0,-1556.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[2087.0,1461.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[3232.0,1461.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[-2284.0,1300.0,0.0,90.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[68.0,2181.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[2217.0,1782.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[3398.0,1782.0,0.0,0.0,95,"unknown","","",null,null,false,"静态门框",[],null,null,0],[-839.99,3046.01,0,180.0,108.82,"unknown","","",null,null,true,"静态门扇",[],{"h":229.84,"d":30.0,"frame":true,"doors":[{"pivot":[-919.12,3078.05],"deg":0.0,"w":107.05,"d":4.52,"z":13.06,"h":247.54,"j":-0.68,"swing":false,"fixed":true}]},null,1],[-691.68,-949.92,0,180.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-640.4,-949.92],"deg":180.0,"w":106.18,"d":4.97,"z":2.66,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[-92.57,-949.92,0,180.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-41.29,-949.92],"deg":180.0,"w":106.18,"d":4.97,"z":2.66,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,1],[1709.84,560.7,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[1760.53,560.6],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,1],[2260.21,560.7,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2209.53,560.79],"deg":0.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,1],[2909.84,560.7,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2960.53,560.6],"deg":-180.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,1],[3755.19,423.5,0,90.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3755.18,474.18],"deg":-90.0,"w":105.92,"d":5.0,"z":8.76,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,1],[9.82,-1849.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[61.74,-1849.0],"deg":-180.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[-589.82,-2079.0,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-641.74,-2079.0],"deg":0.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[2659.86,-1548.45,0,0.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":31.04,"frame":true,"doors":[{"pivot":[2608.56,-1548.23],"deg":0.0,"w":106.18,"d":7.1,"z":2.87,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[2760.21,-2404.3,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[2709.53,-2404.21],"deg":0.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,1],[3146.22,-1143.31,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[3145.0,-1194.0],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[3830.21,-2013.31,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[3830.33,-1961.91],"deg":-90.0,"w":106.18,"d":5.47,"z":2.87,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[3460.21,-2404.3,0,0.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[3409.53,-2404.21],"deg":0.0,"w":106.21,"d":6.54,"z":8.57,"h":222.15,"j":-1.12,"swing":false,"fixed":true}]},null,1],[3505.31,-1123.31,0,90.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[3505.0,-1174.0],"deg":90.0,"w":106.18,"d":5.47,"z":-0.0,"h":222.5,"j":-1.4,"swing":false,"fixed":true}]},null,1],[2910.0,-201.0,0.0,58.0,105,"interact","经阳台去312","",["21",12,20,"经阳台去312"],null,false,"关卡通路",[["21",12,"经阳台去312"]],null,null,0],[2260.0,-201.0,0.0,105.5,105,"interact","通过门口","",["21",13,20,"通过门口"],null,false,"关卡通路",[["21",13,"通过门口"]],null,null,0]],"Place_flower_0":[[3748.87,49611.07,0,0.0,189.42,"interact","","",null,null,true,"关卡门通路",[],{"h":235.91,"d":25.65,"frame":true,"doors":[{"pivot":[3845.58,49620.09],"deg":-180.0,"w":95.85,"d":7.11,"z":-0.9,"h":234.88,"j":0.0,"swing":true},{"pivot":[3653.97,49619.99],"deg":0.0,"w":95.86,"d":7.11,"z":-0.75,"h":234.88,"j":-0.0,"swing":true}]},null,0],[4285.65,50602.93,0,90.0,104.69,"unknown","","",null,null,true,"静态门扇",[],{"h":214.81,"d":29.38,"frame":true,"doors":[{"pivot":[4289.69,50543.84],"deg":90.0,"w":111.55,"d":15.16,"z":1.84,"h":221.13,"j":0.0,"swing":false,"fixed":true}]},null,1]],"Place_martin_0":[[-8605.0,29955.78,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-8604.6,29904.5],"deg":90.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":true}]},null,0],[-8230.27,30330.0,0,0.0,104.27,"interact","","",null,null,true,"关卡门通路",[],{"h":221.0,"d":25.21,"frame":true,"doors":[{"pivot":[-8179.34,30330.4],"deg":-180.0,"w":106.81,"d":7.28,"z":0.0,"h":221.19,"j":-1.38,"swing":true}]},null,0],[-9505.39,29880.22,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-9505.14,29829.25],"deg":90.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":true,"initial":50.0}]},null,0],[-8905.33,30779.85,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-8904.95,30728.71],"deg":90.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":true,"initial":20.0}]},null,0],[-9504.79,30556.54,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":26.88,"frame":true,"doors":[{"pivot":[-9504.37,30505.76],"deg":90.0,"w":107.54,"d":7.76,"z":0.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-8903.95,29957.34,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-8904.55,29906.55],"deg":90.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-7400.29,30964.92,0,90.0,310.38,"unknown","","",null,null,true,"实测门洞",[],{"h":221.92,"d":36.39,"frame":true,"doors":[]},null,0]],"Place_gate_0":[[-101.5,36181.6,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0]],"Place_coffee_0":[[-5444.51,41095.0,0,180.0,110.0,"interact","","",null,null,true,"关卡门通路",[],{"h":256.0,"d":16.0,"frame":true,"doors":[{"pivot":[-5499.51,41095.0],"deg":-0.0,"w":110.0,"d":13.0,"z":4.0,"h":256.0,"j":0.0,"swing":true,"initial":30.0}]},null,0],[-4770.0,41195.0,0,45.0,218.0,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":267.62,"d":24.33,"frame":true,"doors":[]},null,0],[-4805.4,41159.6,0.0,45.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-4670.0,41870.0,0,90.0,110.0,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":256.0,"d":16.0,"frame":true,"doors":[]},null,0],[-5510.0,42129.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-5510.0,42180.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-5980.0,41919.82,0,90.0,111.55,"unknown","","",null,null,true,"静态门扇",[],{"h":220.51,"d":26.09,"frame":true,"doors":[{"pivot":[-5966.26,41864.08],"deg":90.0,"w":112.35,"d":16.39,"z":-0.0,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,1]],"Place_bar_0":[[-13924.22,46650.0,0,0.0,104.98,"locked","使用尼利酒吧钥匙","尼利酒吧钥匙",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13975.5,46649.6],"deg":0.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":true,"lock":true}]},null,0],[-14000.96,47341.62,0,45.0,187.48,"interact","","",null,null,true,"关卡门通路",[],{"h":202.57,"d":16.04,"frame":true,"doors":[{"pivot":[-14067.26,47274.98],"deg":45.0,"w":93.64,"d":5.95,"z":6.4,"h":202.5,"j":0.36,"swing":true,"bars":true},{"pivot":[-13934.66,47408.26],"deg":-135.0,"w":93.64,"d":5.95,"z":6.4,"h":202.5,"j":0.36,"swing":true,"bars":true}]},null,0],[-13329.74,46651.09,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13382.27,46651.41],"deg":0.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0]],"Place_bar_1":[[-13084.21,45921.0,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13135.5,45921.0],"deg":0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-13040.5,46350.5,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-12989.62,46350.54],"deg":-180.0,"w":107.54,"d":7.33,"z":-0.3,"h":222.7,"j":-1.39,"swing":true,"initial":85.09}]},null,0],[-13924.22,46650.0,0,0.0,104.98,"locked","使用尼利酒吧钥匙","尼利酒吧钥匙",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13975.5,46649.6],"deg":0.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":true,"lock":true}]},null,0],[-14087.16,46274.77,0,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-14087.17,46325.79],"deg":-90.0,"w":105.92,"d":5.0,"z":-0.12,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[-13329.74,46651.09,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13382.27,46651.41],"deg":0.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-13278.83,46350.48,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13331.36,46350.8],"deg":0.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0]],"Place_music_0":[[-16838.0,34232.22,0,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-16838.0,34283.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-15993.3,34004.49,0,90.0,161.01,"interact","","",null,null,true,"关卡门通路",[],{"h":215.05,"d":8.3,"frame":true,"doors":[{"pivot":[-15995.29,34085.19],"deg":-90.0,"w":81.45,"d":3.0,"z":11.82,"h":214.96,"j":-0.44,"swing":true},{"pivot":[-15995.29,33923.57],"deg":90.0,"w":81.45,"d":3.0,"z":11.96,"h":214.96,"j":-0.43,"swing":true}]},null,0],[-16699.28,33195.0,0,0.0,107.05,"unknown","","",null,null,true,"静态门扇",[],{"h":216.44,"d":10.0,"frame":true,"doors":[{"pivot":[-16755.0,33189.6],"deg":0.0,"w":111.81,"d":7.33,"z":0.0,"h":216.26,"j":-1.45,"swing":false,"fixed":true}]},null,1]],"Place_bigjay_0":[[-11953.34,39461.58,0,179.84,104.19,"interact","","",null,null,true,"关卡门通路",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-11902.13,39461.43],"deg":179.84,"w":105.39,"d":4.97,"z":-5.72,"h":222.49,"j":-1.31,"swing":true,"open":-90.0,"reverse":90.0}]},null,0],[-13919.66,38994.54,0,90.0,174.8,"interact","","",null,null,true,"关卡门通路",[],{"h":215.47,"d":0,"frame":false,"doors":[{"pivot":[-13919.66,38909.46],"deg":90.0,"w":87.01,"d":4.05,"z":2.28,"h":215.47,"j":-2.12,"swing":true,"initial":-7.0},{"pivot":[-13919.66,39080.0],"deg":-90.0,"w":87.79,"d":4.05,"z":2.28,"h":215.47,"j":-2.12,"swing":true}]},null,0],[-13525.42,39389.66,0,0.0,174.8,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":215.47,"d":0,"frame":false,"doors":[{"pivot":[-13610.48,39389.66],"deg":0.0,"w":87.01,"d":4.05,"z":2.28,"h":215.47,"j":-2.12,"swing":true,"lock":true},{"pivot":[-13439.98,39389.66],"deg":-180.0,"w":87.79,"d":4.05,"z":2.28,"h":215.47,"j":-2.12,"swing":true,"lock":true}]},null,0],[-11949.96,38320.0,0,180.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-12003.8,38313.18],"deg":0.0,"w":107.21,"d":13.83,"z":-7.0,"h":224.96,"j":0.0,"swing":false,"fixed":true}]},null,1]],"Place_pet_0":[[-12924.04,37849.53,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-12975.33,37849.53],"deg":0.0,"w":105.84,"d":4.97,"z":-5.8,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-13677.89,38000.0,0,90.0,161.01,"interact","","",null,null,true,"关卡门通路",[],{"h":215.05,"d":8.3,"frame":true,"doors":[{"pivot":[-13675.88,37919.38],"deg":90.0,"w":81.45,"d":3.0,"z":9.45,"h":214.96,"j":-0.44,"swing":true,"initial":-20.0},{"pivot":[-13675.89,38080.92],"deg":-90.0,"w":81.45,"d":3.0,"z":9.59,"h":214.96,"j":-0.43,"swing":true}]},null,0]],"Place_pet_1":[[-13896.6,36952.0,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0]],"Place_market_0":[[-16232.08,41382.54,0,45.0,162.67,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.25,"d":12.41,"frame":true,"doors":[{"pivot":[-16174.65,41440.37],"deg":-135.0,"w":81.45,"d":3.0,"z":10.49,"h":222.66,"j":-0.12,"swing":true,"lock":true},{"pivot":[-16289.9,41325.11],"deg":45.0,"w":81.45,"d":3.0,"z":10.49,"h":222.66,"j":-0.12,"swing":true,"lock":true}]},null,0],[-16321.96,42830.0,0,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-16372.8,42830.01],"deg":0.0,"w":106.44,"d":6.09,"z":6.96,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-17379.67,42686.41,0,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-17381.17,42635.26],"deg":90.0,"w":106.18,"d":4.97,"z":7.38,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,1]],"Place_burger_0":[[-12520.22,50797.93,0,90.0,107.05,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":220.32,"d":32.34,"frame":true,"doors":[{"pivot":[-12518.73,50744.75],"deg":90.0,"w":106.37,"d":5.0,"z":-1.0,"h":219.33,"j":0.0,"swing":true,"open":85.0,"reverse":-85.0,"lock":true}]},null,0],[-12520.69,51534.44,0,90.0,107.05,"interact","","",null,null,true,"关卡门通路",[],{"h":220.32,"d":32.34,"frame":true,"doors":[{"pivot":[-12519.2,51481.26],"deg":90.0,"w":106.37,"d":5.0,"z":-1.0,"h":219.33,"j":0.0,"swing":true,"open":85.0,"reverse":-85.0}]},null,0],[-12973.99,50213.7,0,0.0,178.09,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":225.08,"d":8.3,"frame":true,"doors":[{"pivot":[-13064.53,50211.76],"deg":0.0,"w":90.41,"d":3.0,"z":9.9,"h":225.82,"j":-0.0,"swing":true,"lock":true},{"pivot":[-12884.23,50211.76],"deg":-180.0,"w":90.34,"d":3.0,"z":9.9,"h":225.82,"j":-0.0,"swing":true,"lock":true}]},null,0],[-11930.0,51228.98,0,90.0,112.05,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.03,"d":10.0,"frame":true,"doors":[]},null,0]],"Place_rv_0":[[-22023,53725,0.0,54,122,"unknown","","",null,null,true,"实测门框",[],null,null,0]],"Place_sanders_0":[[-16083.0,47773.0,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0]],"Place_car_0":[[-7449.55,43856.21,0,90.0,109.15,"interact","","",null,null,true,"关卡门通路",[],{"h":217.56,"d":0,"frame":false,"doors":[{"pivot":[-7449.55,43802.35],"deg":90.0,"w":109.15,"d":5.07,"z":-8.75,"h":217.56,"j":-0.71,"swing":true,"initial":-25.0}]},null,0],[-6328.78,44815.8,0,180.0,110.88,"unknown","","",null,null,true,"静态门扇",[],{"h":172.07,"d":14.74,"frame":true,"doors":[{"pivot":[-6380.22,44809.78],"deg":0.0,"w":108.87,"d":3.61,"z":3.53,"h":188.15,"j":-1.98,"swing":false,"fixed":true}]},null,1],[-7964.98,43390.0,0,0.0,111.51,"unknown","","",null,null,true,"静态门扇",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-8020.0,43388.88],"deg":0.0,"w":112.35,"d":16.39,"z":-10.0,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,1]],"day":[[-16220.31,53198.43,15,0.0,100.89,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":203.55,"d":0,"frame":false,"doors":[{"pivot":[-16170.51,53198.43],"deg":-180.0,"w":100.89,"d":5.07,"z":21.17,"h":203.55,"j":-0.65,"swing":true,"lock":true}]},null,0],[2109.3,50453.8,12.3,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[2109.3,50353.8,12.3,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[3748.87,49611.07,18,0.0,189.42,"interact","","",null,null,true,"关卡门通路",[],{"h":235.91,"d":25.65,"frame":true,"doors":[{"pivot":[3845.58,49620.09],"deg":-180.0,"w":95.85,"d":7.11,"z":17.1,"h":234.88,"j":0.0,"swing":true},{"pivot":[3653.97,49619.99],"deg":0.0,"w":95.86,"d":7.11,"z":17.25,"h":234.88,"j":-0.0,"swing":true}]},null,0],[-12520.22,50797.93,14,90.0,107.05,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":220.32,"d":32.34,"frame":true,"doors":[{"pivot":[-12518.73,50744.75],"deg":90.0,"w":106.37,"d":5.0,"z":13.0,"h":219.33,"j":0.0,"swing":true,"open":85.0,"reverse":-85.0,"lock":true}]},null,0],[-12520.69,51534.44,14,90.0,107.05,"interact","","",null,null,true,"关卡门通路",[],{"h":220.32,"d":32.34,"frame":true,"doors":[{"pivot":[-12519.2,51481.26],"deg":90.0,"w":106.37,"d":5.0,"z":13.0,"h":219.33,"j":0.0,"swing":true,"open":85.0,"reverse":-85.0}]},null,0],[-11953.34,39461.58,19,179.84,104.19,"interact","","",null,null,true,"关卡门通路",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-11902.13,39461.43],"deg":179.84,"w":105.39,"d":4.97,"z":13.28,"h":222.49,"j":-1.31,"swing":true,"open":-90.0,"reverse":90.0}]},null,0],[-5444.51,41095.0,25,180.0,110.0,"interact","进咖啡馆","",["6",28,5,"进咖啡馆"],null,true,"关卡门通路",[["6",28,"进咖啡馆"],["7",2,"出咖啡馆"]],{"h":256.0,"d":16.0,"frame":true,"doors":[{"pivot":[-5499.51,41095.0],"deg":-0.0,"w":110.0,"d":13.0,"z":29.0,"h":256.0,"j":0.0,"swing":true,"initial":30.0}]},null,0],[-4734.6,41230.4,15.1,45.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-4805.4,41159.6,14.4,45.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-8605.0,29955.78,10,90.0,104.98,"interact","进走廊","",["6",4,5,"进走廊"],null,true,"关卡门通路",[["6",4,"进走廊"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-8604.6,29904.5],"deg":90.0,"w":107.54,"d":7.33,"z":10.0,"h":222.7,"j":-1.39,"swing":true}]},null,0],[-8230.27,30330.0,10,0.0,104.27,"interact","进厨房","",["6",2,5,"进厨房"],null,true,"关卡门通路",[["6",2,"进厨房"]],{"h":221.0,"d":25.21,"frame":true,"doors":[{"pivot":[-8179.34,30330.4],"deg":-180.0,"w":106.81,"d":7.28,"z":10.0,"h":221.19,"j":-1.38,"swing":true}]},null,0],[-9505.39,29880.22,10,90.0,104.98,"interact","战后开门","",["6",10,5,"战后开门"],null,true,"关卡门通路",[["6",10,"战后开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-9505.14,29829.25],"deg":90.0,"w":107.54,"d":7.33,"z":10.0,"h":222.7,"j":-1.39,"swing":true,"initial":50.0}]},null,0],[-8905.33,30779.85,10,90.0,104.98,"interact","进首战房间","",["6",7,5,"进首战房间"],null,true,"关卡门通路",[["6",7,"进首战房间"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-8904.95,30728.71],"deg":90.0,"w":107.54,"d":7.33,"z":10.0,"h":222.7,"j":-1.39,"swing":true,"initial":20.0}]},null,0],[-13084.21,45921.0,55,0.0,104.98,"interact","开后门进巷","",["11",15,10,"开后门进巷"],null,true,"关卡门通路",[["11",15,"开后门进巷"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13135.5,45921.0],"deg":0.0,"w":106.18,"d":4.97,"z":55.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-13040.5,46350.5,55,0.0,104.98,"interact","穿过小房间","",["11",11,10,"穿过小房间"],null,true,"关卡门通路",[["11",11,"穿过小房间"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-12989.62,46350.54],"deg":-180.0,"w":107.54,"d":7.33,"z":54.7,"h":222.7,"j":-1.39,"swing":true,"initial":85.09}]},null,0],[-13924.22,46650.0,55,0.0,104.98,"locked","使用尼利酒吧钥匙","尼利酒吧钥匙",["11",3,10,"钥匙开吧台西门"],["10",71],true,"门锁组件",[["11",3,"钥匙开吧台西门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13975.5,46649.6],"deg":0.0,"w":107.54,"d":7.33,"z":55.0,"h":222.7,"j":-1.39,"swing":true,"lock":true}]},null,0],[-12924.04,37849.53,22,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-12975.33,37849.53],"deg":0.0,"w":105.84,"d":4.97,"z":16.2,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-13677.89,38000.0,22,90.0,161.01,"interact","","",null,null,true,"关卡门通路",[],{"h":215.05,"d":8.3,"frame":true,"doors":[{"pivot":[-13675.88,37919.38],"deg":90.0,"w":81.45,"d":3.0,"z":31.45,"h":214.96,"j":-0.44,"swing":true,"initial":-20.0},{"pivot":[-13675.89,38080.92],"deg":-90.0,"w":81.45,"d":3.0,"z":31.59,"h":214.96,"j":-0.43,"swing":true}]},null,0],[-6684.1,33653.8,-1.0,0.0,100,"interact","开后院木门","",["5",10,4,"开后院木门"],null,false,"关卡门通路",[["5",10,"开后院木门"]],null,null,0],[-16838.0,34232.22,25,90.0,104.98,"locked","需从门闩一侧打开","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-16838.0,34283.5],"deg":-90.0,"w":106.18,"d":4.97,"z":25.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-15993.3,34004.49,25,90.0,161.01,"interact","开唱片店大门","",["8",7,7,"开唱片店大门"],null,true,"关卡门通路",[["8",7,"开唱片店大门"],["9",6,"原门出店"]],{"h":215.05,"d":8.3,"frame":true,"doors":[{"pivot":[-15995.29,34085.19],"deg":-90.0,"w":81.45,"d":3.0,"z":36.82,"h":214.96,"j":-0.44,"swing":true},{"pivot":[-15995.29,33923.57],"deg":90.0,"w":81.45,"d":3.0,"z":36.96,"h":214.96,"j":-0.43,"swing":true}]},null,0],[-12973.99,50213.7,14,0.0,178.09,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":225.08,"d":8.3,"frame":true,"doors":[{"pivot":[-13064.53,50211.76],"deg":0.0,"w":90.41,"d":3.0,"z":23.9,"h":225.82,"j":-0.0,"swing":true,"lock":true},{"pivot":[-12884.23,50211.76],"deg":-180.0,"w":90.34,"d":3.0,"z":23.9,"h":225.82,"j":-0.0,"swing":true,"lock":true}]},null,0],[-13919.66,38994.54,19,90.0,174.8,"interact","","",null,null,true,"关卡门通路",[],{"h":215.47,"d":0,"frame":false,"doors":[{"pivot":[-13919.66,38909.46],"deg":90.0,"w":87.01,"d":4.05,"z":21.28,"h":215.47,"j":-2.12,"swing":true,"initial":-7.0},{"pivot":[-13919.66,39080.0],"deg":-90.0,"w":87.79,"d":4.05,"z":21.28,"h":215.47,"j":-2.12,"swing":true}]},null,0],[-13525.42,39389.66,19,0.0,174.8,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":215.47,"d":0,"frame":false,"doors":[{"pivot":[-13610.48,39389.66],"deg":0.0,"w":87.01,"d":4.05,"z":21.28,"h":215.47,"j":-2.12,"swing":true,"lock":true},{"pivot":[-13439.98,39389.66],"deg":-180.0,"w":87.79,"d":4.05,"z":21.28,"h":215.47,"j":-2.12,"swing":true,"lock":true}]},null,0],[-16232.08,41382.54,18,45.0,162.67,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.25,"d":12.41,"frame":true,"doors":[{"pivot":[-16174.65,41440.37],"deg":-135.0,"w":81.45,"d":3.0,"z":28.49,"h":222.66,"j":-0.12,"swing":true,"lock":true},{"pivot":[-16289.9,41325.11],"deg":45.0,"w":81.45,"d":3.0,"z":28.49,"h":222.66,"j":-0.12,"swing":true,"lock":true}]},null,0],[-16321.96,42830.0,18,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-16372.8,42830.01],"deg":0.0,"w":106.44,"d":6.09,"z":24.96,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-18313.99,53157.63,15,0.0,105.18,"interact","进索尔街公寓","",["9",12,8,"进索尔街公寓"],null,true,"关卡门通路",[["9",12,"进索尔街公寓"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18367.16,53155.97],"deg":0.0,"w":105.88,"d":9.99,"z":17.09,"h":222.53,"j":0.0,"swing":true}]},null,0],[-7449.55,43856.21,10,90.0,109.15,"interact","开铁门","",["11",22,10,"开铁门"],null,true,"关卡门通路",[["11",22,"开铁门"]],{"h":217.56,"d":0,"frame":false,"doors":[{"pivot":[-7449.55,43802.35],"deg":90.0,"w":109.15,"d":5.07,"z":1.25,"h":217.56,"j":-0.71,"swing":true,"initial":-25.0}]},null,0],[-14000.96,47341.62,55,45.0,187.48,"interact","从西南角斜双门进去","",["7",9,6,"从西南角斜双门进去"],null,true,"关卡门通路",[["7",9,"从西南角斜双门进去"],["8",2,"从原斜双门出去"],["10",65,"从西南角斜双门回来"]],{"h":202.57,"d":16.04,"frame":true,"doors":[{"pivot":[-14067.26,47274.98],"deg":45.0,"w":93.64,"d":5.95,"z":61.4,"h":202.5,"j":0.36,"swing":true,"bars":true},{"pivot":[-13934.66,47408.26],"deg":-135.0,"w":93.64,"d":5.95,"z":61.4,"h":202.5,"j":0.36,"swing":true,"bars":true}]},null,0],[-1626.0,49221.0,7.6,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-1775.0,45775.0,13.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-1833.6,49756.0,8.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-14087.16,46274.77,55,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-14087.17,46325.79],"deg":-90.0,"w":105.92,"d":5.0,"z":54.88,"h":222.5,"j":-1.83,"swing":false,"fixed":true}]},null,0],[-13962.8,43257.0,10.6,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13358.2,45195.0,12.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-101.5,36181.6,-0.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-11911.5,51229.8,8.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-17609.0,39223.0,7.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-12340.2,39355.4,10.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-7050.0,41117.0,12.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-7947.2,41133.2,14.8,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-7498.6,41231.6,17.6,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-8599.2,41126.9,13.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-11114.0,41094.0,11.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-9491.0,41103.0,11.4,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-10840.0,41103.0,10.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-8693.0,42069.0,9.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-12340.0,41095.4,11.4,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-4674.1,41868.3,15.2,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-3820.3,47175.1,13.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-6202.2,41300.4,25.0,0.0,96,"interact","由剧情控制","",["11",27,10,"穿过风暴打开的出口"],null,false,"关卡事件",[["11",27,"穿过风暴打开的出口"]],null,null,0],[-9504.79,30556.54,10,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":26.88,"frame":true,"doors":[{"pivot":[-9504.37,30505.76],"deg":90.0,"w":107.54,"d":7.76,"z":10.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-13329.74,46651.09,55,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13382.27,46651.41],"deg":0.0,"w":107.54,"d":7.33,"z":55.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-13278.83,46350.48,55,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13331.36,46350.8],"deg":0.0,"w":107.54,"d":7.33,"z":55.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-13866.0,37474.0,26.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13055.9,34691.0,16.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15984.0,34981.0,7.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15850.4,36330.2,9.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-14598.4,31865.3,-1.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15949.6,35868.3,10.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13896.6,36952.0,11.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13966.7,34533.0,10.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13951.4,33480.0,13.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-8903.95,29957.34,10,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-8904.55,29906.55],"deg":90.0,"w":107.54,"d":7.33,"z":10.0,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-9594.8,34019.0,8.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-17370.0,51403.5,7.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16083.0,47773.0,12.2,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-9809.1,41887.0,17.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13862.2,41183.5,15.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16008.3,44475.2,9.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16024.9,39387.8,15.8,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15998.0,45501.0,13.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16171.8,43750.7,8.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-5510.0,42129.22,25,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-5510.0,42180.5],"deg":-90.0,"w":106.18,"d":4.97,"z":25.0,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-6205.0,39335.0,10.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-4442.0,33800.0,25.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-964.1,33990.0,35.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-33554.76,34838.78,23,0.0,109.24,"interact","","",null,null,true,"关卡门通路",[],{"h":175.23,"d":14.74,"frame":true,"doors":[{"pivot":[-33502.72,34844.82],"deg":-180.0,"w":108.87,"d":3.61,"z":13.81,"h":188.15,"j":-1.98,"swing":true}]},null,0],[-28985.21,25593.41,16,0.0,105.18,"locked","从车库内解锁北侧小门","",["34-garage",47,33,"从车库内解锁北侧小门"],null,true,"门锁组件",[["34-garage",47,"从车库内解锁北侧小门"],["72-garage",47,"从车库内解锁北侧小门"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-28934.36,25593.41],"deg":-180.0,"w":106.44,"d":6.09,"z":14.85,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-28898.38,26497.88,16,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-28949.22,26497.88],"deg":0.0,"w":106.44,"d":6.09,"z":14.85,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-52846.83,26018.75,215,100.57,104.98,"interact","进员工间","",["72",66,78,"进员工间"],null,true,"关卡门通路",[["72",66,"进员工间"],["72",68,"原路返回"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-52837.43,25968.34],"deg":100.57,"w":107.73,"d":6.59,"z":215.0,"h":222.49,"j":-1.01,"swing":true}]},null,0],[-52269.22,25871.44,215,10.57,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-52319.63,25862.03],"deg":10.57,"w":107.73,"d":6.59,"z":215.0,"h":222.49,"j":-1.01,"swing":true}]},null,0],[-52072.2,25709.84,215,100.57,192.01,"interact","进保龄球馆","",["72",55,78,"进保龄球馆"],null,true,"关卡门通路",[["72",55,"进保龄球馆"],["72",79,"原路返回"]],{"h":227.6,"d":30.0,"frame":true,"doors":[{"pivot":[-52093.43,25803.26],"deg":-79.76,"w":95.85,"d":7.11,"z":215.01,"h":227.6,"j":0.0,"swing":true},{"pivot":[-52059.26,25614.71],"deg":100.24,"w":95.86,"d":7.11,"z":215.01,"h":227.6,"j":-0.0,"swing":true}]},null,0],[-60532.4,19742.1,249.5,17.0,100,"locked","使用历史资料馆钥匙","历史资料馆钥匙",["72",91,78,"开资料馆正门"],["72",18],false,"门锁组件",[["72",91,"开资料馆正门"]],null,null,0],[-55736.5,24741.1,212.9,10.6,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-52764.14,25575.62,215,100.57,194.96,"interact","穿过双门","",["72",57,78,"穿过双门"],null,true,"关卡门通路",[["72",57,"穿过双门"],["72",77,"原路返回"]],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-52781.83,25670.48],"deg":-79.43,"w":97.79,"d":4.97,"z":215.0,"h":222.49,"j":-1.24,"swing":true},{"pivot":[-52746.51,25481.24],"deg":100.57,"w":97.79,"d":4.97,"z":215.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-60436.7,19771.3,244.5,17.0,100,"locked","使用历史资料馆钥匙","历史资料馆钥匙",null,null,false,"门锁组件",[],null,null,0],[-38224.4,44212.5,308.1,0.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-40449.7,43784.3,276.7,0.0,100,"interact","进棚屋后推开南门","",["36",24,35,"进棚屋后推开南门"],null,false,"关卡门通路",[["36",24,"进棚屋后推开南门"]],null,null,0],[-26031.0,23530.6,-446.6,90.0,100,"locked","穿园门","",["72",11,78,"穿园门"],null,false,"门锁组件",[["72",11,"穿园门"]],null,null,0],[-29363.75,20326.14,-444,0.0,281.44,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":269.04,"d":0,"frame":false,"doors":[{"pivot":[-29502.0,20326.18],"deg":0.0,"w":141.22,"d":3.49,"z":-444.25,"h":268.07,"j":-2.65,"swing":true,"open":90.0,"reverse":-90.0,"lock":true},{"pivot":[-29226.0,20326.1],"deg":-180.0,"w":140.22,"d":5.11,"z":-444.0,"h":269.04,"j":-2.65,"swing":true,"open":90.0,"reverse":-90.0,"lock":true}]},null,0],[-26031.0,23430.6,-447.6,90.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-45154.54,46475.35,300,90.0,104.98,"interact","等玛丽亚开门","",["36",47,35,"等玛丽亚开门"],null,true,"关卡门通路",[["36",47,"等玛丽亚开门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-45154.54,46424.07],"deg":90.0,"w":106.18,"d":4.97,"z":302.77,"h":219.24,"j":-1.24,"swing":true}]},null,0],[-46050.0,46470.58,300,90.0,104.98,"interact","进入化妆间","",["36",49,35,"进入化妆间"],null,true,"关卡门通路",[["36",49,"进入化妆间"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-46050.0,46521.86],"deg":-90.0,"w":106.18,"d":4.97,"z":300.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-46324.22,46000.0,300,0.0,104.98,"locked","穿过更衣室","",["36",55,35,"穿过更衣室"],null,true,"门锁组件",[["36",55,"穿过更衣室"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-46375.5,46000.0],"deg":-0.0,"w":106.18,"d":4.97,"z":300.0,"h":222.49,"j":-1.24,"swing":true,"initial":-46.81,"lock":true}]},null,0],[-44772.58,43791.6,300,0.0,104.98,"interact","告知玛丽亚后出门","",["37",4,36,"告知玛丽亚后出门"],null,true,"关卡门通路",[["37",4,"告知玛丽亚后出门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-44823.86,43791.6],"deg":0.0,"w":106.18,"d":4.97,"z":297.86,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-30213.86,31962.26,28,90.0,101.85,"interact","","",null,null,true,"关卡门通路",[],{"h":213.24,"d":32.34,"frame":true,"doors":[{"pivot":[-30203.14,31907.35],"deg":90.0,"w":106.86,"d":8.79,"z":20.14,"h":213.43,"j":-0.11,"swing":true,"initial":-90.0}]},null,0],[-27363.7,23837.4,-454.1,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-31977.94,32127.04,21,90.0,352.62,"locked","用门钥匙开旅馆东门","门钥匙",["35",40,34,"用门钥匙开旅馆东门"],["35",35],true,"门锁组件",[["35",40,"用门钥匙开旅馆东门"]],{"h":242.48,"d":0,"frame":false,"doors":[{"pivot":[-31978.08,32303.07],"deg":-90.0,"w":176.31,"d":7.79,"z":31.8,"h":237.74,"j":-1.59,"swing":true},{"pivot":[-31977.8,31951.07],"deg":90.0,"w":176.31,"d":7.48,"z":27.06,"h":242.48,"j":-1.65,"swing":true}]},null,0],[-49890.04,33050.0,200,90.0,210.0,"locked","追劳拉出大厅","",["37",90,36,"追劳拉出大厅"],null,true,"门锁组件",[["37",90,"追劳拉出大厅"]],{"h":230.77,"d":9.91,"frame":true,"doors":[{"pivot":[-49899.91,33146.48],"deg":-90.0,"w":97.67,"d":5.77,"z":200.25,"h":222.59,"j":-1.24,"swing":true,"lock":true},{"pivot":[-49899.91,32953.53],"deg":90.0,"w":97.67,"d":5.77,"z":200.25,"h":222.59,"j":-1.24,"swing":true,"lock":true}]},null,0],[-24458.6,32391.9,-402.2,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-34510.3,34933.4,157.6,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-36025.1,37482.0,143.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-33434.7,25784.9,12.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44896.5,31614.1,197.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44743.3,31020.3,202.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44141.0,31020.3,200.4,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-53473.4,20743.0,200.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-52984.44,26756.02,215,100.57,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-52975.03,26705.61],"deg":100.57,"w":105.84,"d":4.97,"z":215.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-49033.55,28687.41,220,105.0,111.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-49012.89,28633.92],"deg":105.0,"w":112.35,"d":16.39,"z":215.44,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,0],[-46873.4,26993.9,212.8,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-48861.5,27068.1,224.4,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-48394.52,27896.09,220,105.0,111.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-48413.95,27948.88],"deg":-75.0,"w":112.35,"d":16.39,"z":226.7,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,0],[-47627.69,27625.08,220,105.0,111.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-47607.29,27572.55],"deg":105.0,"w":112.35,"d":16.39,"z":216.44,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,0],[-36554.1,42708.9,291.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-27187.07,23973.11,-439,0.0,95.62,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-27139.72,23971.55],"deg":-180.0,"w":95.44,"d":5.35,"z":-420.06,"h":174.05,"j":-0.19,"swing":false,"fixed":true}]},null,0],[-23779.0,20310.1,-450.8,0.0,96,"locked","东门在去栈桥途中开启，见到玛丽亚后关闭。","",["34",17,33,"穿东门上湖边栈道"],null,false,"关卡事件",[["34",17,"穿东门上湖边栈道"]],null,[["34",17,"pass"],["34",24,"locked"]],0],[-26751.06,23834.85,-439,90.0,95.62,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-26755.45,23881.74],"deg":-90.0,"w":98.12,"d":6.52,"z":-460.06,"h":222.6,"j":-1.69,"swing":false,"fixed":true}]},null,0],[-46360.0,45084.22,300,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-46361.99,45135.0],"deg":-90.0,"w":106.44,"d":6.09,"z":299.85,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-45399.96,46300.0,300,180.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-45345.25,46301.21],"deg":-180.0,"w":106.37,"d":11.01,"z":304.88,"h":219.33,"j":0.0,"swing":false,"fixed":true}]},null,0],[-44649.99,44524.61,300,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-44650.0,44575.3],"deg":-90.0,"w":106.44,"d":6.09,"z":299.85,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-44649.99,44324.96,300,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-44650.0,44375.33],"deg":-90.0,"w":106.44,"d":6.09,"z":299.85,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-48094.8,43324.2,200.8,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-47951.1,43330.0,196.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-47416.2,44508.6,189.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44153.3,42375.2,184.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44643.7,40923.2,189.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-47727.1,39055.7,206.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-46689.1,39121.8,194.4,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-36248.8,29222.9,20.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-29361.9,31950.0,36.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-39256.2,29988.8,26.2,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-39117.8,29404.3,37.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-38985.8,28820.5,40.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[19987.2,30078.5,-439.7,145.0,100,"interact","进小院","",["3",2,2,"进小院"],null,false,"关卡门通路",[["3",2,"进小院"],["3",15,"出小院"]],null,null,0],[19075.7,29594.7,-410.5,60.0,100,"locked","使用汽车配件钥匙","汽车配件钥匙",["3",19,2,"用钥匙开红门"],["3",10],false,"门锁组件",[["3",19,"用钥匙开红门"]],null,null,0],[20395.16,30568.75,-432.15,146.96,105.92,"locked","需从门闩一侧打开","",["3",12,2,"从屋内拔栓出左门"],null,true,"门锁组件",[["3",12,"从屋内拔栓出左门"]],{"h":222.5,"d":0,"frame":false,"doors":[{"pivot":[20438.02,30540.87],"deg":146.96,"w":105.92,"d":5.0,"z":-432.15,"h":222.5,"j":-1.83,"swing":true,"lock":true}]},null,0],[57623.8,49153.5,3116.9,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[49895.3,29874.4,-356.6,147.7,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[45087.6,28219.8,-479.3,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[49979.8,29820.9,-356.6,147.7,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[45087.6,28319.8,-479.3,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[47910.8,29363.5,-360.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-7400.3,30964.9,-2.0,90.0,310,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-22023,53725,32.6,54,122,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-46455,44830,322.2,90,98,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-43949,34878,211.8,0,280,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-34405.07,32090.09,21,180.0,105.18,"interact","","",null,null,true,"关卡门扇组件",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-34353.18,32077.43],"deg":-180.0,"w":107.2,"d":6.08,"z":28.61,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-32523.84,29639.12,21,0.0,104.98,"interact","","",null,null,true,"关卡门扇组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-32472.52,29649.22],"deg":-180.0,"w":106.18,"d":4.97,"z":19.96,"h":222.49,"j":-1.39,"swing":true,"initial":40.33}]},null,0],[-32269.47,29774.67,21,90.0,103.03,"locked","","",null,null,true,"关卡门扇组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-32269.47,29825.35],"deg":-90.0,"w":106.17,"d":4.97,"z":13.38,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-21699.54,39277.87,76.14,0.0,193.42,"locked","打开林边公寓正门","林边公寓钥匙",["11",30,10,"用林边公寓钥匙开正门"],["11",24],true,"入口双门与门锁组件",[["11",30,"用林边公寓钥匙开正门"],["12",0,"进入公寓大厅"]],{"h":279.23,"d":47.37,"frame":true,"doors":[{"pivot":[-21793.02,39274.35],"deg":0.0,"w":100.5,"d":15.4,"z":80.29,"h":275.58,"j":-3.8,"swing":true,"lock":true},{"pivot":[-21606.02,39274.33],"deg":-180.0,"w":96.38,"d":14.48,"z":80.29,"h":275.58,"j":-3.73,"swing":true,"lock":true}]},null,0],[4285.65,50602.93,18,90.0,104.69,"unknown","","",null,null,true,"静态门扇",[],{"h":214.81,"d":29.38,"frame":true,"doors":[{"pivot":[4289.69,50543.84],"deg":90.0,"w":111.55,"d":15.16,"z":19.84,"h":221.13,"j":0.0,"swing":false,"fixed":true}]},null,1],[-5980.0,41919.82,25,90.0,111.55,"unknown","","",null,null,true,"静态门扇",[],{"h":220.51,"d":26.09,"frame":true,"doors":[{"pivot":[-5966.26,41864.08],"deg":90.0,"w":112.35,"d":16.39,"z":25.0,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,1],[-16699.28,33195.0,25,0.0,107.05,"unknown","","",null,null,true,"静态门扇",[],{"h":216.44,"d":10.0,"frame":true,"doors":[{"pivot":[-16755.0,33189.6],"deg":0.0,"w":111.81,"d":7.33,"z":25.0,"h":216.26,"j":-1.45,"swing":false,"fixed":true}]},null,1],[-11949.96,38320.0,19,180.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-12003.8,38313.18],"deg":0.0,"w":107.21,"d":13.83,"z":12.0,"h":224.96,"j":0.0,"swing":false,"fixed":true}]},null,1],[-17379.67,42686.41,18,90.0,104.98,"unknown","","",null,null,true,"静态门扇",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-17381.17,42635.26],"deg":90.0,"w":106.18,"d":4.97,"z":25.38,"h":222.49,"j":-1.39,"swing":false,"fixed":true}]},null,1],[-6328.78,44815.8,10,180.0,110.88,"unknown","","",null,null,true,"静态门扇",[],{"h":172.07,"d":14.74,"frame":true,"doors":[{"pivot":[-6380.22,44809.78],"deg":0.0,"w":108.87,"d":3.61,"z":13.53,"h":188.15,"j":-1.98,"swing":false,"fixed":true}]},null,1],[-7964.98,43390.0,10,0.0,111.51,"unknown","","",null,null,true,"静态门扇",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-8020.0,43388.88],"deg":0.0,"w":112.35,"d":16.39,"z":0.0,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,1],[-34869.84,32330.39,21,180.0,103.03,"unknown","","",null,null,true,"静态门扇",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-34920.02,32330.39],"deg":-0.0,"w":106.17,"d":4.97,"z":25.05,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,1],[-34945.04,32475.25,21,90.0,118.51,"unknown","","",null,null,true,"静态门扇",[],{"h":228.89,"d":10.02,"frame":true,"doors":[{"pivot":[-34942.27,32534.6],"deg":-90.0,"w":118.51,"d":11.53,"z":24.81,"h":228.89,"j":0.0,"swing":false,"fixed":true}]},null,1],[-33105.39,32074.74,21,0.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-33053.11,32072.43],"deg":180.0,"w":107.2,"d":6.08,"z":26.03,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1],[-34206.37,32074.74,21,0.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-34153.11,32072.84],"deg":180.0,"w":107.2,"d":6.08,"z":25.7,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1],[-32405.64,31314.72,21,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,31260.61],"deg":90.0,"w":107.2,"d":6.08,"z":20.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1],[-32405.64,31114.65,21,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,31061.29],"deg":90.0,"w":107.2,"d":6.08,"z":20.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1],[-32405.64,30015.36,21,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,29962.55],"deg":90.0,"w":107.2,"d":6.08,"z":20.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1],[-46774.95,44649.99,300,0.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-46832.07,44642.35],"deg":1.1,"w":113.86,"d":4.98,"z":301.0,"h":222.49,"j":-1.93,"swing":false,"fixed":true}]},null,1],[-27080.1,23973.11,-439,0.0,95.62,"unknown","","",null,null,true,"静态门扇",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-27033.56,23968.55],"deg":-180.0,"w":95.44,"d":5.35,"z":-420.06,"h":174.05,"j":-0.19,"swing":false,"fixed":true}]},null,1],[-48056.54,28819.77,220,15.0,111.51,"unknown","","",null,null,true,"静态门扇",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-48003.04,28840.43],"deg":-165.0,"w":112.35,"d":16.39,"z":215.44,"h":221.9,"j":0.0,"swing":false,"fixed":true}]},null,1],[49880.6,29373.3,-397.4,150.1,105,"interact","进墓园","",["2",15,1,"进墓园"],null,false,"关卡通路",[["2",15,"进墓园"]],null,null,0],[44877.2,27732.2,-411.5,87.2,105,"interact","出墓园","",["2",19,1,"出墓园"],null,false,"关卡通路",[["2",19,"出墓园"]],null,null,0],[13115.1,31325.6,-286.5,30.2,105,"interact","穿过沿河双门","",["4",6,3,"穿过沿河双门"],null,false,"关卡通路",[["4",6,"穿过沿河双门"]],null,null,0],[-23841.3,26299.4,-89.0,174.1,105,"interact","入园","",["34",10,33,"入园"],null,false,"关卡通路",[["34",10,"入园"],["72",4,"进公园"]],null,null,0],[-29414.0,19975.0,-442.0,13.4,105,"interact","见玛丽亚后出门","",["34",28,33,"见玛丽亚后出门"],null,false,"关卡通路",[["34",28,"见玛丽亚后出门"]],null,null,0],[-22898.0,28434.5,-89.0,90.1,105,"interact","出隧道","",["72",1,78,"出隧道"],null,false,"关卡通路",[["72",1,"出隧道"]],null,null,0]],"town-saul-0":[[-18450.03,53624.22,0,90.0,104.98,"locked","需从门闩一侧打开","",["10",2,9,"从里面开门回走廊"],null,true,"门锁组件",[["10",2,"从里面开门回走廊"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-18450.04,53675.5],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-16220.31,53198.43,0,0.0,100.89,"locked","需从门闩一侧打开","",["10",59,9,"从里面开后院栅门"],null,true,"门锁组件",[["10",59,"从里面开后院栅门"]],{"h":203.55,"d":0,"frame":false,"doors":[{"pivot":[-16170.51,53198.43],"deg":-180.0,"w":100.89,"d":5.07,"z":6.17,"h":203.55,"j":-0.65,"swing":true,"lock":true}]},null,0],[-17025.59,53598.46,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-16973.67,53597.79],"deg":-180.0,"w":107.2,"d":6.08,"z":-0.37,"h":222.7,"j":-1.06,"swing":true,"initial":10.0}]},null,0],[-17365.55,53499.54,0,90.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-17365.95,53551.54],"deg":-90.0,"w":107.2,"d":6.08,"z":-0.37,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-17075.59,54049.88,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-17023.6,54048.53],"deg":-180.0,"w":107.2,"d":6.08,"z":-0.37,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-18313.99,53157.63,0,0.0,105.18,"interact","进索尔街公寓","",["9",12,8,"进索尔街公寓"],null,true,"关卡门通路",[["9",12,"进索尔街公寓"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18367.16,53155.97],"deg":0.0,"w":105.88,"d":9.99,"z":2.09,"h":222.53,"j":0.0,"swing":true}]},null,0],[-18450.04,54675.32,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18450.44,54727.31],"deg":-90.0,"w":107.2,"d":6.08,"z":-0.37,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-19023.16,53949.2,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-19074.44,53948.79],"deg":0.0,"w":107.54,"d":7.33,"z":0.03,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-16755.0,53895.09,0,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":219.23,"d":37.94,"frame":true,"doors":[{"pivot":[-16758.2,53951.16],"deg":-90.0,"w":111.71,"d":17.05,"z":0.0,"h":275.0,"j":0.0,"swing":false,"fixed":true}]},null,0],[-16957.0,53129.1,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-18810.04,53800.0,0,0.0,105.18,"interact","从里间进办公室","",["9",19,8,"从里间进办公室"],null,true,"实测门洞",[["9",19,"从里间进办公室"]],{"h":222.27,"d":23.93,"frame":true,"doors":[]},null,0]],"town-saul-1":[[-18450.04,54774.96,0,90.0,105.18,"locked","使用公寓钥匙","公寓钥匙",["10",18,9,"开 5 室"],["9",23],true,"门锁组件",[["10",18,"开 5 室"]],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18449.37,54826.95],"deg":-90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true,"lock":true}]},null,0],[-16924.89,53749.82,0,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-16976.88,53750.49],"deg":0.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true,"lock":true}]},null,0],[-16974.76,54049.88,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-16923.16,54049.76],"deg":-180.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-17675.13,53749.82,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-17727.12,53749.42],"deg":0.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-18448.59,53874.82,0,90.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18448.19,53822.82],"deg":90.0,"w":107.2,"d":6.08,"z":-0.26,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-18935.0,53964.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18939.64,54016.42],"deg":-90.0,"w":109.63,"d":7.33,"z":6.2,"h":219.84,"j":-1.42,"swing":false,"fixed":true}]},null,0],[-17350.0,53614.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-17354.33,53666.94],"deg":-90.67,"w":107.54,"d":7.33,"z":-0.31,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0]],"town-saul-2":[[-17974.96,54043.0,0,0.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18025.8,54043.01],"deg":0.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":true}]},null,0],[-18449.29,54774.77,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18449.69,54826.77],"deg":-90.0,"w":107.2,"d":6.08,"z":-2.63,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-18449.29,53574.97,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-18449.69,53626.96],"deg":-90.0,"w":107.2,"d":6.08,"z":-2.63,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-18654.55,54190.99,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-18707.32,54190.71],"deg":0.0,"w":107.54,"d":7.33,"z":0.35,"h":222.7,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-18756.96,53800.04,0,0.0,133.34,"unknown","","",null,null,true,"实测门洞",[],{"h":217.94,"d":30.09,"frame":true,"doors":[]},null,0],[-18905.04,54191.0,0,0.0,105.18,"interact","进浴室","",["10",39,9,"进浴室"],null,true,"实测门洞",[["10",39,"进浴室"]],{"h":222.27,"d":23.93,"frame":true,"doors":[]},null,0],[-18200.0,53814.22,0,90.0,104.98,"unknown","","",null,null,true,"实测门洞",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0]],"Place_bluestairs_0":[[-24458.6,32391.9,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0]],"Place_park_0":[[-29363.75,20326.14,0,0.0,281.44,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":269.04,"d":0,"frame":false,"doors":[{"pivot":[-29502.0,20326.18],"deg":0.0,"w":141.22,"d":3.49,"z":-0.25,"h":268.07,"j":-2.65,"swing":true,"open":90.0,"reverse":-90.0,"lock":true},{"pivot":[-29226.0,20326.1],"deg":-180.0,"w":140.22,"d":5.11,"z":0.0,"h":269.04,"j":-2.65,"swing":true,"open":90.0,"reverse":-90.0,"lock":true}]},null,0]],"Place_bowl_0":[[-52846.83,26018.75,0,100.57,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-52837.43,25968.34],"deg":100.57,"w":107.73,"d":6.59,"z":0.0,"h":222.49,"j":-1.01,"swing":true}]},null,0],[-52269.22,25871.44,0,10.57,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-52319.63,25862.03],"deg":10.57,"w":107.73,"d":6.59,"z":0.0,"h":222.49,"j":-1.01,"swing":true}]},null,0],[-52072.2,25709.84,0,100.57,192.01,"interact","","",null,null,true,"关卡门通路",[],{"h":227.6,"d":30.0,"frame":true,"doors":[{"pivot":[-52093.43,25803.26],"deg":-79.76,"w":95.85,"d":7.11,"z":0.01,"h":227.6,"j":0.0,"swing":true},{"pivot":[-52059.26,25614.71],"deg":100.24,"w":95.86,"d":7.11,"z":0.01,"h":227.6,"j":-0.0,"swing":true}]},null,0],[-52764.14,25575.62,0,100.57,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-52781.83,25670.48],"deg":-79.43,"w":97.79,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true},{"pivot":[-52746.51,25481.24],"deg":100.57,"w":97.79,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-52984.44,26756.02,0,100.57,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-52975.03,26705.61],"deg":100.57,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0]],"Place_garage_0":[[-28985.21,25593.41,0,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-28934.36,25593.41],"deg":-180.0,"w":106.44,"d":6.09,"z":-1.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0],[-28898.38,26497.88,0,0.0,105.18,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-28949.22,26497.88],"deg":0.0,"w":106.44,"d":6.09,"z":-1.15,"h":222.44,"j":-2.73,"swing":true,"lock":true}]},null,0]],"Place_baldwin_0":[[-30213.86,31962.26,0,90.0,101.85,"interact","","",null,null,true,"关卡门通路",[],{"h":213.24,"d":32.34,"frame":true,"doors":[{"pivot":[-30203.14,31907.35],"deg":90.0,"w":106.86,"d":8.79,"z":-7.86,"h":213.43,"j":-0.11,"swing":true,"initial":-90.0}]},null,0],[-29362.86,31950.0,0,90.0,194.63,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":221.19,"d":25.08,"frame":true,"doors":[]},null,0]],"Place_jack_0":[[-49033.55,28687.41,0,105.0,111.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-49012.89,28633.92],"deg":105.0,"w":112.35,"d":16.39,"z":-4.56,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,0],[-46873.61,26993.71,0,15.0,111.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.73,"d":26.09,"frame":true,"doors":[]},null,0],[-48861.5,27068.1,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-48394.52,27896.09,0,105.0,111.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-48413.95,27948.88],"deg":-75.0,"w":112.35,"d":16.39,"z":6.7,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,0],[-47627.69,27625.08,0,105.0,111.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-47607.29,27572.55],"deg":105.0,"w":112.35,"d":16.39,"z":-3.56,"h":221.9,"j":-0.0,"swing":false,"fixed":true}]},null,0],[-48056.54,28819.77,0,15.0,111.51,"unknown","","",null,null,true,"静态门扇",[],{"h":220.73,"d":26.09,"frame":true,"doors":[{"pivot":[-48003.04,28840.43],"deg":-165.0,"w":112.35,"d":16.39,"z":-4.56,"h":221.9,"j":0.0,"swing":false,"fixed":true}]},null,1]],"Place_doghouse_0":[[-33554.76,34838.78,0,0.0,109.24,"interact","","",null,null,true,"关卡门通路",[],{"h":175.23,"d":14.74,"frame":true,"doors":[{"pivot":[-33502.72,34844.82],"deg":-180.0,"w":108.87,"d":3.61,"z":-9.19,"h":188.15,"j":-1.98,"swing":true}]},null,0]],"Place_heaven_0":[[-45154.54,46475.35,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-45154.54,46424.07],"deg":90.0,"w":106.18,"d":4.97,"z":2.77,"h":219.24,"j":-1.24,"swing":true}]},null,0],[-46050.0,46470.58,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-46050.0,46521.86],"deg":-90.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-46324.22,46000.0,0,0.0,104.98,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-46375.5,46000.0],"deg":-0.0,"w":106.18,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-46.81,"lock":true}]},null,0],[-46360.0,45084.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-46361.99,45135.0],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-45399.96,46300.0,0,180.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-45345.25,46301.21],"deg":-180.0,"w":106.37,"d":11.01,"z":4.88,"h":219.33,"j":0.0,"swing":false,"fixed":true}]},null,0],[-46455,44830,0.0,90,98,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-46774.95,44649.99,0,0.0,105.18,"unknown","","",null,null,true,"静态门扇",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-46832.07,44642.35],"deg":1.1,"w":113.86,"d":4.98,"z":1.0,"h":222.49,"j":-1.93,"swing":false,"fixed":true}]},null,1]],"Place_heaven_1":[[-44772.58,43791.6,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-44823.86,43791.6],"deg":0.0,"w":106.18,"d":4.97,"z":-2.14,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-46356.5,45083.9,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-45399.96,46300.0,0,180.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-45345.25,46301.21],"deg":-180.0,"w":106.37,"d":11.01,"z":4.88,"h":219.33,"j":0.0,"swing":false,"fixed":true}]},null,0],[-44649.99,44524.61,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-44650.0,44575.3],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-44649.99,44324.96,0,90.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.27,"d":23.93,"frame":true,"doors":[{"pivot":[-44650.0,44375.33],"deg":-90.0,"w":106.44,"d":6.09,"z":-0.15,"h":222.44,"j":-2.73,"swing":false,"fixed":true}]},null,0],[-46455,44830,0.0,90,98,"unknown","","",null,null,true,"实测门框",[],null,null,0]],"Place_moon_0":[[-44896.5,31614.1,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44743.3,31020.3,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44141.0,31020.3,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-43949,34878,0.0,0,280,"unknown","","",null,null,true,"实测门框",[],null,null,0]],"town-motel-0":[[-33118.3,29242.05,0,90.0,104.19,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-33119.77,29295.08],"deg":-90.0,"w":105.88,"d":10.12,"z":-1.55,"h":222.53,"j":0.0,"swing":true,"lock":true}]},null,0],[-32269.47,29774.67,0,90.0,103.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-32269.47,29825.35],"deg":-90.0,"w":106.17,"d":4.97,"z":-7.62,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-34405.07,32090.09,0,180.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-34353.18,32077.43],"deg":-180.0,"w":107.2,"d":6.08,"z":7.61,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-32523.84,29639.12,0,0.0,104.98,"interact","进接待室","",["35",5,34,"进接待室"],null,true,"关卡门通路",[["35",5,"进接待室"],["35",7,"出接待室"],["35",34,"返回接待室"],["35",36,"拿钥匙离开"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-32472.52,29649.22],"deg":-180.0,"w":106.18,"d":4.97,"z":-1.04,"h":222.49,"j":-1.39,"swing":true,"initial":40.33}]},null,0],[-31977.94,32127.04,0,90.0,352.62,"locked","用门钥匙开旅馆东门","门钥匙",["35",40,34,"用门钥匙开旅馆东门"],["35",35],true,"门锁组件",[["35",40,"用门钥匙开旅馆东门"]],{"h":242.48,"d":0,"frame":false,"doors":[{"pivot":[-31978.08,32303.07],"deg":-90.0,"w":176.31,"d":7.79,"z":10.8,"h":237.74,"j":-1.59,"swing":true},{"pivot":[-31977.8,31951.07],"deg":90.0,"w":176.31,"d":7.48,"z":6.06,"h":242.48,"j":-1.65,"swing":true}]},null,0],[-34206.37,32074.74,0,0.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-34153.11,32072.84],"deg":180.0,"w":107.2,"d":6.08,"z":4.7,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-34869.84,32330.39,0,180.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-34920.02,32330.39],"deg":-0.0,"w":106.17,"d":4.97,"z":4.05,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-32405.64,30015.36,0,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,29962.55],"deg":90.0,"w":107.2,"d":6.08,"z":-1.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-33105.39,32074.74,0,0.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-33053.11,32072.43],"deg":180.0,"w":107.2,"d":6.08,"z":5.03,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-32405.64,31114.65,0,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,31061.29],"deg":90.0,"w":107.2,"d":6.08,"z":-1.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-34945.04,32475.25,0,90.0,118.51,"unknown","","",null,null,true,"静态门扇",[],{"h":228.89,"d":10.02,"frame":true,"doors":[{"pivot":[-34942.27,32534.6],"deg":-90.0,"w":118.51,"d":11.53,"z":3.81,"h":228.89,"j":0.0,"swing":false,"fixed":true}]},null,1],[-32405.64,31314.72,0,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,31260.61],"deg":90.0,"w":107.2,"d":6.08,"z":-1.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1]],"town-motel-1":[[-34383.78,29595.16,0,90.0,104.19,"locked","从内打开 108 室门","",["35",26,34,"从内打开 108 室门"],null,true,"门锁组件",[["35",26,"从内打开 108 室门"]],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-34384.67,29543.15],"deg":90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":true,"lock":true}]},null,0],[-34535.04,30805.0,0,0.0,105.18,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-34483.22,30807.27],"deg":-180.0,"w":106.17,"d":4.97,"z":-0.12,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-34383.78,30245.16,0,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-34384.41,30297.8],"deg":-90.0,"w":107.2,"d":6.08,"z":0.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1]],"town-theater-0":[[-49499.22,33700.0,0,180.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-49550.5,33700.0],"deg":-0.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-48825.78,33700.0,0,180.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48774.5,33700.0],"deg":180.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-48876.2,34523.5,0.0,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-48350.0,31675.78,0,90.0,104.98,"interact","移开柜子出门","",["37",35,36,"移开柜子出门"],null,true,"关卡门通路",[["37",35,"移开柜子出门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48350.0,31624.5],"deg":90.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-48499.22,31299.31,0,180.0,104.98,"locked","需从门闩一侧打开","",["37",82,36,"下楼回大厅"],null,true,"门锁组件",[["37",82,"下楼回大厅"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48550.5,31299.31],"deg":-0.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"lock":true}]},null,0],[-48876.2,34124.1,0.0,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-49324.0,34256.8,0.0,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-48350.0,34150.78,0,90.0,104.98,"interact","出影厅上楼","",["37",56,36,"出影厅上楼"],null,true,"关卡门通路",[["37",56,"出影厅上楼"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48350.0,34099.5],"deg":90.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-48200.0,32495.04,0,180.0,210.0,"interact","进第一影厅","",["37",40,36,"进第一影厅"],null,true,"关卡门通路",[["37",40,"进第一影厅"]],{"h":230.77,"d":9.91,"frame":true,"doors":[{"pivot":[-48296.49,32500.0],"deg":-0.0,"w":97.72,"d":5.03,"z":-0.0,"h":222.49,"j":-1.27,"swing":true},{"pivot":[-48103.5,32501.04],"deg":180.0,"w":97.72,"d":7.1,"z":-0.0,"h":222.49,"j":-1.22,"swing":true}]},null,0],[-46149.99,32750.01,0,180.0,194.96,"interact","穿双门换影厅","",["37",50,36,"穿双门换影厅"],null,true,"关卡门通路",[["37",50,"穿双门换影厅"]],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-46053.5,32750.0],"deg":180.0,"w":97.37,"d":4.97,"z":0.0,"h":222.49,"j":-1.14,"swing":true},{"pivot":[-46246.0,32750.0],"deg":-0.0,"w":97.37,"d":4.97,"z":0.0,"h":222.49,"j":-1.14,"swing":true}]},null,0],[-49890.04,33050.0,0,90.0,210.0,"locked","追劳拉出大厅","",["37",90,36,"追劳拉出大厅"],null,true,"门锁组件",[["37",90,"追劳拉出大厅"]],{"h":230.77,"d":9.91,"frame":true,"doors":[{"pivot":[-49899.91,33146.48],"deg":-90.0,"w":97.67,"d":5.77,"z":0.25,"h":222.59,"j":-1.24,"swing":true,"lock":true},{"pivot":[-49899.91,32953.53],"deg":90.0,"w":97.67,"d":5.77,"z":0.25,"h":222.59,"j":-1.24,"swing":true,"lock":true}]},null,0],[-46144.99,34350.01,0,0.0,194.96,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.41,"frame":true,"doors":[]},null,0],[-48650.0,31450.78,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48650.0,31399.5],"deg":90.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-48948.7,32194.6,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-49730.0,32804.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-49730.0,32855.5],"deg":-90.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-48199.99,33095.04,0,180.0,210.0,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":230.77,"d":9.91,"frame":true,"doors":[]},null,0],[-49890.04,32560.0,0,90.0,210.0,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":230.77,"d":9.91,"frame":true,"doors":[]},null,0],[-48499.19,34000.0,0,0.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48550.47,34000.0],"deg":0.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-46150.01,31349.99,0,0.0,194.96,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.41,"frame":true,"doors":[]},null,0],[-49320.9,34521.6,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-48050.0,33174.22,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48050.0,33225.5],"deg":-90.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":false,"fixed":true}]},null,0],[-49320.9,34124.7,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-49625.4,32194.8,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0]],"town-theater-1":[[-48340.0,33749.22,0,90.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-48340.0,33800.5],"deg":-90.0,"w":105.84,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-48500.01,34299.99,0,0.0,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-48596.5,34300.0],"deg":0.0,"w":97.79,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true},{"pivot":[-48404.0,34300.0],"deg":-180.0,"w":97.79,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true}]},null,0],[-48500.01,33999.99,0,0.0,194.96,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.41,"frame":true,"doors":[{"pivot":[-48596.5,34000.0],"deg":0.0,"w":97.79,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":-83.97},{"pivot":[-48404.0,34000.0],"deg":-180.0,"w":97.79,"d":4.97,"z":0.0,"h":222.49,"j":-1.24,"swing":true,"initial":82.43}]},null,0]],"Place_saveOW_0":[[-43503.19,44273.74,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[]},null,0],[-43937,42784,0.0,90,286,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-43679,43079,0.0,0,157,"unknown","","",null,null,true,"实测门框",[],null,null,0]],"Place_lakeside_0":[[-40993.68,49914.66,0,135.0,117.1,"interact","","",null,null,true,"关卡门通路",[],{"h":230.35,"d":18.85,"frame":true,"doors":[{"pivot":[-40948.59,49880.45],"deg":135.0,"w":121.18,"d":5.14,"z":4.29,"h":230.68,"j":-1.6,"swing":true,"initial":-30.0}]},null,0],[-38805.33,50450.44,0,90.0,174.8,"interact","","",null,null,true,"关卡门通路",[],{"h":215.47,"d":0,"frame":false,"doors":[{"pivot":[-38805.33,50535.5],"deg":-90.0,"w":87.01,"d":4.05,"z":6.32,"h":215.47,"j":-2.12,"swing":true},{"pivot":[-38805.33,50365.0],"deg":90.0,"w":87.79,"d":4.05,"z":6.32,"h":215.47,"j":-2.12,"swing":true}]},null,0],[-39966.49,49692.77,0,0.0,85.26,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":210.1,"d":0,"frame":false,"doors":[{"pivot":[-39924.46,49692.77],"deg":180.0,"w":85.26,"d":8.16,"z":9.28,"h":210.1,"j":-0.6,"swing":true,"lock":true}]},null,0],[-40060.0,49699.9,0.0,180.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-39472.9,50845.5,0.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0]],"Place_rvOW_0":[[-21841,52844,0.0,-10,89,"unknown","","",null,null,true,"实测门框",[],null,null,0]],"Place_burgOW_0":[[-12974.59,50233.59,0,0.0,178.09,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":225.08,"d":8.3,"frame":true,"doors":[{"pivot":[-13065.13,50231.65],"deg":0.0,"w":90.41,"d":3.0,"z":7.9,"h":225.82,"j":-0.0,"swing":true,"lock":true},{"pivot":[-12884.83,50231.65],"deg":-180.0,"w":90.34,"d":3.0,"z":7.9,"h":225.82,"j":-0.0,"swing":true,"lock":true}]},null,0],[-12515.0,50800.52,0,90.0,113.16,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.03,"d":10.0,"frame":true,"doors":[{"pivot":[-12521.23,50851.91],"deg":-90.0,"w":106.37,"d":5.0,"z":-2.14,"h":219.33,"j":-2.61,"swing":false,"fixed":true}]},null,0],[-12515.0,51535.52,0,90.0,113.16,"unknown","","",null,null,true,"实测门洞",[],{"h":222.03,"d":10.0,"frame":true,"doors":[]},null,0]],"Place_barOW_0":[[-13094.02,45918.95,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13042.74,45918.95],"deg":-180.0,"w":106.18,"d":4.97,"z":-2.2,"h":222.49,"j":-1.39,"swing":true,"initial":25.0}]},null,0],[-14001.78,47342.44,0,45.0,187.48,"interact","","",null,null,true,"关卡门通路",[],{"h":202.57,"d":16.04,"frame":true,"doors":[{"pivot":[-14067.26,47274.98],"deg":45.0,"w":93.64,"d":5.95,"z":5.91,"h":202.5,"j":0.36,"swing":true,"bars":true},{"pivot":[-13934.66,47408.26],"deg":-135.0,"w":93.64,"d":5.95,"z":5.91,"h":202.5,"j":0.36,"swing":true,"bars":true}]},null,0],[-13933.79,46656.91,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13985.22,46656.54],"deg":-0.0,"w":107.54,"d":7.33,"z":-0.7,"h":222.7,"j":-1.39,"swing":true,"initial":-22.71}]},null,0],[-13334.87,46657.17,0,0.0,104.98,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13386.15,46656.77],"deg":0.0,"w":107.54,"d":7.33,"z":0.0,"h":222.7,"j":-1.39,"swing":true,"lock":true}]},null,0],[-14100.07,46281.04,0,90.0,104.98,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.5,"d":36.11,"frame":true,"doors":[]},null,0]],"Place_laundry_0":[[-9474.86,41093.42,0,0.0,104.98,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-9526.14,41091.99],"deg":0.0,"w":105.88,"d":10.33,"z":1.53,"h":222.53,"j":0.0,"swing":true,"lock":true}]},null,0],[-10539.98,41870.0,0,90.0,118.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-10534.3,41809.73],"deg":90.0,"w":120.54,"d":14.89,"z":-5.0,"h":258.66,"j":0.0,"swing":false,"fixed":true}]},null,0],[-10970.02,41980.0,0,90.0,118.51,"unknown","","",null,null,true,"静态门扇",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-10974.97,42040.02],"deg":-90.0,"w":120.54,"d":14.89,"z":-5.0,"h":258.66,"j":0.0,"swing":false,"fixed":true}]},null,1]],"Place_lost_0":[[-16023.22,39389.04,0,135.22,104.69,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":214.81,"d":29.38,"frame":true,"doors":[{"pivot":[-16061.44,39424.96],"deg":-45.66,"w":111.11,"d":5.01,"z":9.5,"h":221.55,"j":-3.03,"swing":false,"fixed":true}]},null,0]],"Place_tunnel_0":[[-14897.77,29507.58,0,0.0,107.65,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":216.89,"d":0,"frame":false,"doors":[{"pivot":[-14843.61,29507.58],"deg":-180.0,"w":107.65,"d":8.88,"z":-18.97,"h":216.89,"j":0.33,"swing":true,"lock":true}]},null,0]],"night":[[-28657.4,52268.8,-3.0,90.0,100,"interact","进铁网隧道","",["69",43,75,"进铁网隧道"],null,false,"关卡门通路",[["69",43,"进铁网隧道"]],null,null,0],[-13094.02,45918.95,65,0.0,104.98,"interact","出后门","",["70",51,76,"出后门"],null,true,"关卡门通路",[["70",51,"出后门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13042.74,45918.95],"deg":-180.0,"w":106.18,"d":4.97,"z":62.8,"h":222.49,"j":-1.39,"swing":true,"initial":25.0}]},null,0],[-14001.78,47342.44,65,45.0,187.48,"interact","从西南角斜双门进去","",["70",37,76,"从西南角斜双门进去"],null,true,"关卡门通路",[["70",37,"从西南角斜双门进去"]],{"h":202.57,"d":16.04,"frame":true,"doors":[{"pivot":[-14067.26,47274.98],"deg":45.0,"w":93.64,"d":5.95,"z":70.91,"h":202.5,"j":0.36,"swing":true,"bars":true},{"pivot":[-13934.66,47408.26],"deg":-135.0,"w":93.64,"d":5.95,"z":70.91,"h":202.5,"j":0.36,"swing":true,"bars":true}]},null,0],[-47952.6,43333.8,188.1,90.0,100,"interact","开围挡铁门","",["69",5,75,"开围挡铁门"],null,false,"关卡门通路",[["69",5,"开围挡铁门"]],null,null,0],[-16960.5,53127.5,15.2,0.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-23286.1,52198.5,-1.1,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-14897.77,29507.58,25,0.0,107.65,"locked","用扳手开门","扳手",["71",13,77,"用扳手开门"],["70",78],true,"门锁组件",[["71",13,"用扳手开门"]],{"h":216.89,"d":0,"frame":false,"doors":[{"pivot":[-14843.61,29507.58],"deg":-180.0,"w":107.65,"d":8.88,"z":6.03,"h":216.89,"j":0.33,"swing":true,"lock":true}]},null,0],[-14599.3,32121.0,2.1,3.7,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-46050.0,46475.0,295.0,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-40993.68,49914.66,254,135.0,117.1,"interact","餐厅正门进入","",["69",29,75,"餐厅正门进入"],null,true,"关卡门通路",[["69",29,"餐厅正门进入"]],{"h":230.35,"d":18.85,"frame":true,"doors":[{"pivot":[-40948.59,49880.45],"deg":135.0,"w":121.18,"d":5.14,"z":258.29,"h":230.68,"j":-1.6,"swing":true,"initial":-30.0}]},null,0],[-38805.33,50450.44,254,90.0,174.8,"interact","从后门出去","",["69",36,75,"从后门出去"],null,true,"关卡门通路",[["69",36,"从后门出去"]],{"h":215.47,"d":0,"frame":false,"doors":[{"pivot":[-38805.33,50535.5],"deg":-90.0,"w":87.01,"d":4.05,"z":260.32,"h":215.47,"j":-2.12,"swing":true},{"pivot":[-38805.33,50365.0],"deg":90.0,"w":87.79,"d":4.05,"z":260.32,"h":215.47,"j":-2.12,"swing":true}]},null,0],[-39966.49,49692.77,254,0.0,85.26,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":210.1,"d":0,"frame":false,"doors":[{"pivot":[-39924.46,49692.77],"deg":180.0,"w":85.26,"d":8.16,"z":263.28,"h":210.1,"j":-0.6,"swing":true,"lock":true}]},null,0],[-40060.0,49699.9,255.6,180.0,100,"locked","初始上锁","",null,null,false,"门锁组件",[],null,null,0],[-9474.86,41093.42,23,0.0,104.98,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-9526.14,41091.99],"deg":0.0,"w":105.88,"d":10.33,"z":24.53,"h":222.53,"j":0.0,"swing":true,"lock":true}]},null,0],[-13915.0,38945.0,14.9,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-13575.0,39385.0,14.9,0.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-13915.0,39045.0,14.9,90.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-13475.0,39385.0,16.2,0.0,100,"interact","","",null,null,false,"关卡门通路",[],null,null,0],[-12974.59,50233.59,12,0.0,178.09,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":225.08,"d":8.3,"frame":true,"doors":[{"pivot":[-13065.13,50231.65],"deg":0.0,"w":90.41,"d":3.0,"z":19.9,"h":225.82,"j":-0.0,"swing":true,"lock":true},{"pivot":[-12884.83,50231.65],"deg":-180.0,"w":90.34,"d":3.0,"z":19.9,"h":225.82,"j":-0.0,"swing":true,"lock":true}]},null,0],[-43503.2,44273.7,196.0,0.0,105,"interact","从存档室出去","",["69",20,75,"从存档室出去"],null,true,"关卡门通路",[["69",20,"从存档室出去"]],null,null,0],[-13933.79,46656.91,65,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13985.22,46656.54],"deg":-0.0,"w":107.54,"d":7.33,"z":64.3,"h":222.7,"j":-1.39,"swing":true,"initial":-22.71}]},null,0],[-13334.87,46657.17,65,0.0,104.98,"locked","穿过吧台旁的门","",["70",46,76,"穿过吧台旁的门"],null,true,"门锁组件",[["70",46,"穿过吧台旁的门"]],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-13386.15,46656.77],"deg":0.0,"w":107.54,"d":7.33,"z":65.0,"h":222.7,"j":-1.39,"swing":true,"lock":true}]},null,0],[-43941.5,45520.8,284.6,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-45295.1,47761.2,205.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-14105.8,46282.3,34.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-12903.8,43794.2,4.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-44774.9,43797.0,226.2,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-17029.0,53593.1,11.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-17362.9,53495.7,12.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13896.2,37506.2,17.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15947.3,35870.6,10.5,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15851.0,36328.6,13.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15992.9,34003.1,13.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13949.0,33479.3,21.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13943.7,32029.3,18.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-14074.2,31288.6,19.2,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15874.8,29781.6,16.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13894.3,36756.1,17.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16093.0,32121.1,22.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16285.9,31595.4,14.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13967.4,34530.9,12.8,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13794.9,34005.3,13.9,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13929.1,32709.5,24.8,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13898.3,36950.9,16.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-15985.6,34998.5,13.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-39472.9,50845.5,251.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-35324.0,47476.5,319.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-32798.0,47385.8,184.1,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-12338.5,41111.2,11.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-13858.9,41186.2,14.6,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16245.7,41386.8,15.3,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-10539.98,41870.0,23,90.0,118.51,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-10534.3,41809.73],"deg":90.0,"w":120.54,"d":14.89,"z":18.0,"h":258.66,"j":0.0,"swing":false,"fixed":true}]},null,0],[-12804.3,38880.4,15.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-16023.22,39389.04,15,135.22,104.69,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":214.81,"d":29.38,"frame":true,"doors":[{"pivot":[-16061.44,39424.96],"deg":-45.66,"w":111.11,"d":5.01,"z":24.5,"h":221.55,"j":-3.03,"swing":false,"fixed":true}]},null,0],[-8598.8,41118.0,12.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-12344.0,39339.8,13.6,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-12515.0,50800.52,12,90.0,113.16,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.03,"d":10.0,"frame":true,"doors":[{"pivot":[-12521.23,50851.91],"deg":-90.0,"w":106.37,"d":5.0,"z":9.86,"h":219.33,"j":-2.61,"swing":false,"fixed":true}]},null,0],[-13276.9,52026.5,7.0,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-45150.0,46470.0,297.7,0.0,96,"dead","假门，无法通过","",null,null,false,"关卡假门对象",[],null,null,0],[-21841,52844,37.7,-10,89,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-12515.0,51535.5,4.8,90.0,113,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-43937,42784,186.6,90,286,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-43679,43079,189.3,0,157,"unknown","","",null,null,true,"实测门框",[],null,null,0],[-10970.02,41980.0,23,90.0,118.51,"unknown","","",null,null,true,"静态门扇",[],{"h":228.89,"d":10.0,"frame":true,"doors":[{"pivot":[-10974.97,42040.02],"deg":-90.0,"w":120.54,"d":14.89,"z":18.0,"h":258.66,"j":0.0,"swing":false,"fixed":true}]},null,1],[-14906.4,32024.4,2.7,0.0,105,"interact","过围挡门","",["71",5,77,"过围挡门"],null,false,"关卡通路",[["71",5,"过围挡门"]],null,null,0]],"Place_motelNight_0":[[-33118.3,29242.05,0,90.0,104.19,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-33119.77,29295.08],"deg":-90.0,"w":105.88,"d":10.12,"z":-1.55,"h":222.53,"j":0.0,"swing":true,"lock":true}]},null,0],[-32269.47,29774.67,0,90.0,103.03,"locked","初始上锁","",null,null,true,"门锁组件",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-32269.47,29825.35],"deg":-90.0,"w":106.17,"d":4.97,"z":-7.62,"h":222.5,"j":-1.39,"swing":true,"lock":true}]},null,0],[-34405.07,32090.09,0,180.0,105.18,"interact","","",null,null,true,"关卡门通路",[],{"h":220.86,"d":23.93,"frame":true,"doors":[{"pivot":[-34353.18,32077.43],"deg":-180.0,"w":107.2,"d":6.08,"z":7.61,"h":222.7,"j":-1.06,"swing":true}]},null,0],[-32523.84,29639.12,0,0.0,104.98,"interact","","",null,null,true,"关卡门通路",[],{"h":222.5,"d":25.38,"frame":true,"doors":[{"pivot":[-32472.52,29649.22],"deg":-180.0,"w":106.18,"d":4.97,"z":-1.04,"h":222.49,"j":-1.39,"swing":true,"initial":40.33}]},null,0],[-31977.94,32127.04,0,90.0,352.62,"interact","","",null,null,true,"门锁组件",[],{"h":242.48,"d":0,"frame":false,"doors":[{"pivot":[-31978.08,32303.07],"deg":-90.0,"w":176.31,"d":7.79,"z":10.8,"h":237.74,"j":-1.59,"swing":true},{"pivot":[-31977.8,31951.07],"deg":90.0,"w":176.31,"d":7.48,"z":6.06,"h":242.48,"j":-1.65,"swing":true}]},null,0],[-34206.37,32074.74,0,0.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-34153.11,32072.84],"deg":180.0,"w":107.2,"d":6.08,"z":4.7,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-34869.84,32330.39,0,180.0,103.03,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.38,"d":27.51,"frame":true,"doors":[{"pivot":[-34920.02,32330.39],"deg":-0.0,"w":106.17,"d":4.97,"z":4.05,"h":222.5,"j":-1.39,"swing":false,"fixed":true}]},null,0],[-32405.64,30015.36,0,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,29962.55],"deg":90.0,"w":107.2,"d":6.08,"z":-1.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-33105.39,32074.74,0,0.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-33053.11,32072.43],"deg":180.0,"w":107.2,"d":6.08,"z":5.03,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-32405.64,31114.65,0,90.0,104.19,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,31061.29],"deg":90.0,"w":107.2,"d":6.08,"z":-1.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,0],[-34945.04,32475.25,0,90.0,118.51,"unknown","","",null,null,true,"静态门扇",[],{"h":228.89,"d":10.02,"frame":true,"doors":[{"pivot":[-34942.27,32534.6],"deg":-90.0,"w":118.51,"d":11.53,"z":3.81,"h":228.89,"j":0.0,"swing":false,"fixed":true}]},null,1],[-32405.64,31314.72,0,90.0,104.19,"unknown","","",null,null,true,"静态门扇",[],{"h":222.79,"d":25.29,"frame":true,"doors":[{"pivot":[-32407.74,31260.61],"deg":90.0,"w":107.2,"d":6.08,"z":-1.0,"h":222.7,"j":-1.06,"swing":false,"fixed":true}]},null,1]],"Place_parkNight_0":[[-27362.33,23834.85,0,90.0,95.62,"interact","","",null,null,true,"关卡门通路",[],{"h":241.9,"d":11.61,"frame":true,"doors":[]},null,0],[-27187.07,23973.11,0,0.0,95.62,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-27139.72,23971.55],"deg":-180.0,"w":95.44,"d":5.35,"z":18.94,"h":174.05,"j":-0.19,"swing":false,"fixed":true}]},null,0],[-26751.06,23834.85,0,90.0,95.62,"dead","假门，无法通过","",null,null,true,"关卡假门对象",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-26755.45,23881.74],"deg":-90.0,"w":98.12,"d":6.52,"z":-21.06,"h":222.6,"j":-1.69,"swing":false,"fixed":true}]},null,0],[-27080.1,23973.11,0,0.0,95.62,"unknown","","",null,null,true,"静态门扇",[],{"h":241.9,"d":11.61,"frame":true,"doors":[{"pivot":[-27033.56,23968.55],"deg":-180.0,"w":95.44,"d":5.35,"z":18.94,"h":174.05,"j":-0.19,"swing":false,"fixed":true}]},null,1]]};
 const $=k=>document.getElementById(k);
 const modes={pass:['可通过','#9aefd2','#14483d'],interact:['可互动','#ffe0a0','#68431b'],locked:['未解锁','#ffc08d','#64341f'],dead:['死路','#ffbbb3','#632b28'],unknown:['待确认','#e1e5dc','#3b4945'],track:['车底爬行点','#ffb39e','#613128']};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const ref=k=>AtlasJourney.descriptor(k);
 function stageNo(k){
  const d=ref(k);return d?.optional?ref(d.back||k.split('-')[0])?.no:d?.no
 }
 function distanceAt(route,key,node){
  if(route.join&&key===route.join.b.key)node+=route.join.node;
  return route.marks[route.ix[node]]
 }
 function stateAt(row,route,progress){
  if(row.vehicle)return 'track';
  const label=row.initial;
  if(!row.script&&(label==='dead'||label==='unknown'))return label;
  const current=stageNo(route.key);
  function hit(key,node){
   if(key===route.key)return progress+.04>=distanceAt(route,key,node);
   if(ref(key)?.optional)return false;
   return stageNo(key)<current
  }
  if(row.key==='林边公寓钥匙'&&route.key==='11')return hit('11',24)?'interact':'locked';
  if(row.script){
   let result=label;
   for(const [key,node,mode] of row.script)if(hit(key,node))result=mode;
   return result
  }
  if(row.events.some(([key,t])=>hit(key,t)))return 'pass';
  if(label==='locked'&&row.obtain&&hit(...row.obtain))return 'interact';
  return label
 }
 function openSpan(raw){
  const [x,y,z,angle,width,initial,task,key,event,obtain,cut,evidence,events,native,script,drawOnly]=raw;
  return {x,y,z,angle,width,initial,task,key,event,obtain,cut,evidence,events,native,script,drawOnly}
 }
 function mount(host){
  const stage=$('walkScene'),button=$('walkAccess'),group=stage.parentElement;
  let mesh=null,leafKey='',list=[],now,scene,progress=0,hits=[],selection=null,revision='',active=new Set(),view='route',choice='any',animate=false;
  const panel=document.createElement('div'),card=document.createElement('div');
  panel.id='accessPanel';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label','通行状态与车底位置');
  card.id='accessCard';card.hidden=true;
  group.append(panel,card);
  const priority=q=>q.vehicle?2:q.memo?0:q.event?1:q.initial==='unknown'?5:q.initial==='dead'?4:3;
  const mode=()=>state.passages||'route';
  function bind(route,level){
   now=route;scene=level;progress=0;selection=null;revision='';active.clear();hits=[];card.hidden=panel.hidden=true;
   button.setAttribute('aria-expanded','false');
   const key=level.world||route.mid;
   list=(table[key]||[]).map(openSpan);mesh=null;leafKey='';
   const labels=level.labels||[];
   for(const p of list){
    p.memo=p.events.find(r=>r[0]===route.key);
    const spot=labels.reduce((m,n)=>Math.hypot(p.x-n[0],p.y-n[1])<Math.hypot(p.x-m[0],p.y-m[1])?n:m,[Infinity,Infinity,'']);
    p.place=Math.hypot(p.x-spot[0],p.y-spot[1])<1160?spot[2]:'';
    p.at=p.memo&&distanceAt(route,p.memo[0],p.memo[1]);
    p.focus=p.memo||p.event||p.initial!=='dead'?p.event?.[0]:'';
    if(p.place&&/^\d+[a-z]?$/i.test(p.place))p.place+=' 室';
    if(p.place==='男'||p.place==='女')p.place+='厕';
    p.base=[p.x,p.y,p.z];
    const nodes=route.area?route.nodes.slice(route.ix[route.area.start],route.ix[route.area.end]+1):route.nodes;
    p.closest=Math.min(...nodes.map(a=>Math.hypot(a[0]-p.x,a[1]-p.y)));
    p.near=!!p.memo||p.closest<(level.street?406:260);
   }
   const traffic=ValleyView.field(level)?.vehicles||{};
   for(const [uid,a] of Object.entries(traffic)){
    if(a[0]!=='track')continue;
    const [,,x,y,z,cx,cy,cz,id]=a,pt=[x,y,z];
    const roof=Math.max(z+73,cz*2-z+6);
    list.push({x,y,z,base:pt,uid,vehicle:true,place:a[1],roof,near:true,task:a[1]+'车底',events:[],endpoint:[cx,cy,cz],foot:id,closest:Math.min(...route.nodes.map(a=>Math.hypot(a[0]-x,a[1]-y)))})
   }
   list.sort((a,b)=>priority(a)-priority(b)||a.closest-b.closest);
   list.forEach((q,i)=>q.id=i);
   view=mode();choice='any';button.hidden=!list.length;
  }
  function message(q){
   if(q.script||q.evidence==='关卡事件')return q.task+(q.script?'':'，当前门况待确认。');
   if(q.vehicle)return '关卡中的爬行点位于车身下方，敌人可能沿行动路线钻到这里。与对应的卧躯只计一次。';
   if(q.condition==='dead')return '关卡标为假门，不能从这里通过。';
   if(q.condition==='unknown')return q.evidence==='通路与门型标记冲突'?'任务通路和门型记录有冲突，通行状态待确认。':'找到了门框，尚无确定的通行条件。';
   const note=q.memo?.[2]||q.task||'';
   if(q.condition==='pass')return (q.key?'已按路线使用'+q.key+'。':'')+(q.event?'按当前任务进度可通过。':'可直接通过。');
   if(q.key)return q.condition==='interact'?'已到取得'+q.key+'的步骤，可在门前使用。':'需要'+q.key+'。'+(q.obtain?'第 '+q.obtain[0].split('-')[0]+' 图取得。':'');
   if(q.condition==='locked')return note&&note!=='初始上锁'?note+'。':'初始上锁，尚未确认开门条件。';
   return note&&note!=='通过门口'?note+'。':'关卡设有门通路，可在门前尝试互动。'
  }
  function title(q){
   if(q.vehicle)return q.place+'下方';
   if(q.key==='上层钥匙')return '典狱长楼梯门';
   if(q.key==='林边公寓钥匙')return '林边公寓正门';
   if(q.key==='公寓钥匙'&&scene.structure==='saul')return '5 室门';
   const n=q.memo?.[2]||q.task;
   const text=q.key&&q.condition==='locked'?('需要'+q.key):n&&!['通过门口','通过已开门','初始上锁','假门，无法通过','不同记录有冲突，通行状态待确认','用钥匙开门'].includes(n)?n:'';
   return text?text:(q.place?(q.place+'附近'):'门口')+(q.id==null?'':' · '+(q.id+1))
  }
  function isShown(q){
   if(q.drawOnly)return false;
   if(q.vehicle)return active.has(q.uid)&&state.vehicleWarnings!==false;
   if(mode()==='off')return false;
   return mode()==='all'||q.near||selection===q
  }
  function visibleList(){
   return list.filter(p=>!p.drawOnly&&(p.vehicle?active.has(p.uid):view==='all'||p.near))
  }
  function update(t,ids){
   progress=t;active=ids;
   const cache=[];
   for(const q of list){
    const v=stateAt(q,now,t);
    if(q.condition!==v&&q===selection)revision='';
    q.condition=v;
    const motion=v==='pass'?1:q.memo&&q.event&&q.key!=='林边公寓钥匙'&&v!=='dead'&&v!=='unknown'&&!q.script?Math.max(0,Math.min(1,(t-q.at+64)/64)):0;
    const f=motion*motion*(3-2*motion);
    if(q.native&&q.fraction!==f){q.fraction=f;mesh=null}
    if(q.vehicle&&!active.has(q.uid))continue;
    if(q.memo||q.vehicle)cache.push(q.id+v)
   }
   const changed=cache.join('-')+'/'+mode()+'/'+active.size;
   if(revision!==changed){
    revision=changed;
    const n=list.filter(p=>p.memo).length;
    button.innerHTML='通行'+(n?' <b>'+n+'</b>':'');
    button.title='查看门锁、死路和车底位置';
    button.setAttribute('aria-label','通行状态，本段经过 '+n+' 处门口');
    button.dataset.passed=String(list.filter(q=>q.memo&&q.condition==='pass').length);
    if(!panel.hidden)drawPanel();
    if(selection)renderCard()
   }
  }
  const swatch=q=>'<i data-tone="'+q.condition+'" style="--sig:'+modes[q.condition][1]+';--box:'+modes[q.condition][2]+'">'+modes[q.condition][0]+'</i>';
  function drawPanel(){
   const at=panel.querySelector('.accessList')?.scrollTop||0;
   const rows=visibleList(),cars=rows.filter(q=>q.vehicle).length;
   const filtered=rows.filter(q=>choice==='any'||q.condition===choice);
   const filter=(k,title)=>'<button data-pick="'+k+'" aria-pressed="'+(choice===k)+'">'+title+'</button>';
   const pick=(k,title)=>'<button data-mode-door="'+k+'" aria-pressed="'+(mode()===k)+'">'+title+'</button>';
   panel.innerHTML='<div class="passHead"><b>门与通行</b><button type="button" data-close aria-label="关闭通行详情">×</button></div>'+
    '<div class="passDisplay">'+pick('route','沿线')+pick('all',scene.world?'全图':'全层')+pick('off','隐藏标记')+'</div>'+
    '<p>按攻略进度推算。选择一项可定位，拖动进度条能回看开门前后。</p>'+
    (cars?'<label class="underChoice"><input type="checkbox" data-under '+(state.vehicleWarnings!==false?'checked':'')+'>标出车底爬行点 · '+cars+'</label>':'')+
    '<div class="passKeys">'+filter('any','全部 '+rows.length)+Object.keys(modes).map(k=>{const n=rows.filter(q=>q.condition===k).length;return n?filter(k,(k==='track'?'车底':modes[k][0])+' '+n):''}).join('')+'</div>'+
    '<div class="accessList">'+(filtered.map(q=>'<button type="button" data-place="'+q.id+'">'+swatch(q)+'<span><b>'+esc(title(q))+'</b><small>'+esc(message(q))+'</small></span><em>›</em></button>').join('')||'<p>当前范围没有相关记录。</p>')+'</div>';
   panel.querySelector('.accessList').scrollTop=at;
  }
  function renderCard(){
   if(!selection){card.hidden=true;return}
   const p=selection,e=p.memo||p.event;
   const item=p.obtain&&p.condition==='locked'?'<button data-key>查看钥匙步骤</button>':'';
   const tip=e?'<button data-gate>前往通行步骤</button>':'';
   card.hidden=false;
   const measurement=DoorGeometry.caption(p);
   card.innerHTML='<div class="passHead">'+swatch(p)+'<b>'+esc(title(p))+'</b><button data-close aria-label="关闭位置说明">×</button></div><p>'+esc(message(p))+'</p>'+(measurement?'<p class="passMeasure">'+esc(measurement)+'</p>':'')+'<div class="passButtons">'+item+tip+'<button data-list>通行列表</button></div>';
  }
  function dismiss(){
   const open=!card.hidden||!panel.hidden;
   card.hidden=panel.hidden=true;selection=null;button.setAttribute('aria-expanded','false');if(open)host.refresh();return open
  }
  function show(){
   if(!panel.hidden){dismiss();return}
   host.pause();host.clear();selection=null;choice='any';view=mode()==='off'?'route':mode();card.hidden=true;
   panel.hidden=false;drawPanel();button.setAttribute('aria-expanded','true');host.refresh()
  }
  function select(q,move){
   host.pause();host.clear();selection=q;panel.hidden=true;button.setAttribute('aria-expanded','false');
   if(move)host.focus(q.base);
   renderCard();host.refresh()
  }
  function jump(a){
   if(!a)return;
   const [key,j]=a;dismiss();host.go(key,{node:j})
  }
  panel.onclick=e=>{
   const el=e.target.closest('button');if(!el)return;
   const d=el.dataset;
   if(d.close!==undefined)dismiss();
   else if(d.place!==undefined)select(list[+d.place],true);
   else if(d.modeDoor){state.passages=d.modeDoor;if(d.modeDoor!=='off')view=d.modeDoor;choice='any';persist();drawPanel();host.refresh()}
   else if(d.pick){choice=d.pick;drawPanel();panel.querySelector('.accessList').scrollTop=0}
  };
  panel.onchange=e=>{if(e.target.matches('[data-under]')){state.vehicleWarnings=e.target.checked;persist();host.refresh()}};
  card.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const d=b.dataset;
   if(d.close!==undefined)dismiss();else if(d.list!==undefined)show();else if(d.key!==undefined)jump(selection?.obtain);else if(d.gate!==undefined)jump(selection?.memo||selection?.event)
  };
  button.onclick=show;
  function surface(){return mesh||(mesh=DoorGeometry.make(list))}
  function leaves(ctx,pr,k){
   if(mode()==='off'||k<.09)return;
   for(const a of list){
    if(a.native?.doors?.length||!a.cut||a.vehicle||!a.event||a.condition==='unknown'||a.condition==='dead')continue;
    const [x,y,z]=a.base,pt=pr(a.base);
    if(pt[0]<-120||pt[0]>stage.clientWidth+120||pt[1]<-140||pt[1]>stage.clientHeight+165)continue;
    const ajar=a.condition==='pass'?1:a.memo?Math.min(1,Math.max(0,(progress-a.at+79)/79)):0;
    const d=a.angle*Math.PI/180,w=a.width;
    if(ajar>.7)continue;
    const hinge=[x-Math.cos(d)*w/2,y-Math.sin(d)*w/2,z+6],angle=d;
    const end=[hinge[0]+Math.cos(angle)*w,hinge[1]+Math.sin(angle)*w,hinge[2]];
    const h=Math.max(3,Math.min(8,host.limit()));
    const polygon=[pr(hinge),pr(end),pr([end[0],end[1],z+h]),pr([hinge[0],hinge[1],z+h])];
    ctx.save();ctx.fillStyle=ajar>.87?'#5f736bdb':'#a56e43ed';ctx.strokeStyle='#6c4f38';ctx.lineWidth=.86;
    ctx.beginPath();for(let j=0;j<4;j++)ctx[j?'lineTo':'moveTo'](...polygon[j]);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(...polygon[2]);ctx.lineTo(...polygon[3]);ctx.strokeStyle=ajar>.87?'#96d9be':'#f3c48e';ctx.lineWidth=Math.max(1.5,Math.min(4,k*6));ctx.stroke();ctx.restore()
   }
  }
  function badge(ctx,x,y,status,size){
   const [,fg,bg]=modes[status];ctx.save();ctx.translate(x,y);ctx.scale(size/18,size/18);
   ctx.fillStyle=bg;ctx.strokeStyle=fg;ctx.lineWidth=1.15;ctx.lineCap='round';ctx.lineJoin='round';
   ctx.beginPath();ctx.roundRect(-9,-9,18,18,5);ctx.fill();ctx.stroke();ctx.beginPath();ctx.lineWidth=1.7;
   if(status==='dead'){ctx.moveTo(-3.6,-3.6);ctx.lineTo(3.6,3.6);ctx.moveTo(3.6,-3.6);ctx.lineTo(-3.6,3.6)}
   else if(status==='pass'){ctx.moveTo(-4,.1);ctx.lineTo(-1.5,3);ctx.lineTo(4,-3)}
   else if(status==='unknown'){ctx.font='bold 13px sans-serif';ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',0,.8)}
   else if(status==='locked'){ctx.arc(0,-1.5,3,Math.PI,2*Math.PI);ctx.moveTo(-4,-1);ctx.lineTo(4,-1);ctx.lineTo(4,4.8);ctx.lineTo(-4,4.8);ctx.closePath()}
   else{ctx.rect(-3.6,-5,7.2,10);ctx.moveTo(.5,.2);ctx.lineTo(1.3,.2)}
   ctx.stroke();ctx.restore()
  }
  function paint(ctx,project,k,width,height,blocked){
   hits=[];if(!panel.hidden)return;
   const small=width<530;
   let n=0;
   for(const p of list){
    if(!isShown(p))continue;
    const chosen=p===selection;
    if(!chosen&&!p.vehicle&&(k<(p.memo?.052:.14)||!p.memo&&mode()==='route'&&p.condition!=='dead'))continue;
    if(!chosen&&p.vehicle&&k<.025)continue;
    const at=project(p.vehicle?[p.x,p.y,p.roof]:p.base);
    const [x,y]=at;if(x<3||y<3||x>width-3||y>height-3)continue;
    const size=chosen?24:p.memo?18:16,w=p.vehicle?47:size,h=p.vehicle?21:size;
    if(!chosen&&n>=(small?10:26))break;
    const positions=p.vehicle?[[0,-25],[35,0],[-35,0],[0,25]]:[[0,-19],[18,0],[-18,0],[0,19],[0,0]];
    const spot=positions.find(([dx,dy])=>x+dx>w*.54&&x+dx<width-w*.54&&y+dy>h*.54&&y+dy<height-h*.54&&!blocked.some(([a,b,c,d])=>x+dx+w/2+2>a&&x+dx-w/2<a+c+2&&y+dy+h/2+2>b&&y+dy-h/2<b+d+2));
    if(!spot&&!chosen)continue;
    const [dx,dy]=spot||[0,0],X=x+dx,Y=y+dy;
    ctx.save();const [,fg,bg]=modes[p.condition];
    if(dx||dy){
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=bg;ctx.lineWidth=2;ctx.stroke();
     ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle=fg;ctx.lineWidth=1;ctx.stroke()
    }
    if(p.vehicle){
     ctx.fillStyle=bg;ctx.strokeStyle=fg;ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(X-w/2,Y-h/2,w,h,5);ctx.fill();ctx.stroke();
     ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 12px Body,sans-serif';ctx.fillStyle=fg;ctx.fillText('车底',X,Y+.4)
    }else badge(ctx,X,Y,p.condition,size);
    ctx.restore();
    const rect=[X-w/2,Y-h/2,w,h];hits.push({rect,p});blocked.push(rect);n++
   }
  }
  function tap(x,y,touch){
   if(!panel.hidden){dismiss();return true}
   const pad=touch?7:1;
   const row=hits.find(({rect:[a,b,c,d]})=>x>=a-pad&&y>=b-pad&&x<=a+c+pad&&y<=b+d+pad);
   if(!row){if(selection)dismiss();return false}select(row.p,false);return true
  }
  return {bind,update,leaves,surface,paint,tap,dismiss,close(){button.onclick=null;card.remove();panel.remove()}}
 }
 return {mount,stateAt}
})();

'use strict';
// Isometric cutaways for the main itinerary. Geometry stays in chapter
// coordinates. Zoom, orbit, floor separation and arrows are view operations.
window.WalkView=(()=>{
 const $=id=>document.getElementById(id),root=$('walk'),body=$('walkBody');
 const btn=(id,text,label,cls='')=>'<button type="button" id="'+id+'" class="'+cls+'"'+(label?' aria-label="'+label+'" title="'+label+'"':'')+'>'+text+'</button>';
 body.innerHTML='<header class="walkHead"><strong id="walkNo" class="routeNo"></strong>'+
  '<div class="walkTitle"><small id="walkMeta"></small><h2 id="walkTitle"></h2></div>'+
  '<div class="walkNav">'+btn('walkBefore','‹','上一段')+
  '<div class="walkSwitch"><span id="walkCounter"></span><select id="walkRoute" aria-label="切换路线段"></select></div>'+
  btn('walkAfter','›','下一段')+'</div>'+
  '<div class="walkActions">'+btn('walkClose','×','返回打开立体图前的位置')+'</div></header>'+
  '<div id="walkTransfer" role="status" hidden></div><div class="walkGrid"><section class="walkStage">'+
  '<div id="walkScene" tabindex="0" role="group" aria-label="立体走线。拖动旋转，双指平移和缩放，方向键旋转。">'+
  '<canvas id="walkSolid" aria-hidden="true"></canvas><canvas id="walkLine" aria-hidden="true"></canvas></div>'+
  '<div class="walkViews" role="group" aria-label="取景范围">'+btn('walkTrail','本段','查看当前路线')+btn('walkNear','分步','放大当前这一步')+btn('walkFloor','本层','查看整个楼层')+btn('walkStack','分层','分开展示各层与换层位置')+'</div>'+
  '<div class="walkZoom">'+btn('walkIn','＋','放大')+btn('walkOut','−','缩小')+btn('walkReset','复位','恢复初始视角')+'</div>'+
  '<div class="walkTools">'+btn('walkPan','平移','切换旋转与平移')+btn('walkTop','俯视','切换正上方视角')+btn('walkNames','<span>房间</span>标注','显示或隐藏房间名称')+btn('walkBelt','传送带','切换动态传送带')+
   '<span id="walkGesture">拖动旋转　滚轮或双指缩放</span></div>'+
  '<div class="walkLegend"><i></i>去程<i></i>折返<i></i><span id="walkGold">通行点</span></div>'+
  '<div class="walkFilter">'+btn('walkAccess','通行','门与通行状态')+btn('walkFoes','敌人','立体敌情')+btn('walkPins','物资与收藏','物资与收藏')+'</div>'+
  '</section><aside class="walkSide" aria-label="本段步骤">'+
  '<div id="walkSteps"></div><div id="walkEnd"></div></aside></div>'+
  '<div id="walkNotes" aria-label="走法与提醒"><div class="walkCard readArea">'+
  '<span class="stepForReader"><small id="walkStatus"></small><span id="walkCurrent" aria-live="polite"></span></span>'+
  '<div class="readBody" id="walkAdvice"><div class="blurb"><b>走法</b><p id="walkHint"></p></div><div class="blurb risk"><b>沿途</b><p id="walkRisk"></p></div></div>'+
  '<button type="button" class="moreNotes" aria-expanded="false" aria-controls="walkAdvice" hidden>展开</button></div></div>'+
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
  if(!f.render)f.render=Object.fromEntries(['base','wall','prop','steps','bridge','perch','apron','paths','inside','facade'].map(k=>[k,shape(f[k]||[])]));
  return f.render
 }
 function compile(raw){
  if(compileCache.has(raw))return compileCache.get(raw);
  const p=page(raw),modes=raw.nodes.map(()=>'-');
  for(let i=1;i<raw.ix.length;i++)for(let a=raw.ix[i-1]+1;a<=raw.ix[i];a++)modes[a]=p.path[i][2];
  // Build parallel outbound and return lanes in plan coordinates. Using a
  // fixed scale keeps the animation and labels in sync while the view turns.
  const unit=.16,limits={start:0,end:raw.nodes.length,bounds:raw.clearance.map(x=>x*unit)};
  const lanes=raw.grade?raw.nodes.slice(1).map((p,j)=>({source:j+1,b:[p[0]*unit,p[1]*unit],mode:modes[j+1]})):RouteFlow.layout(raw.nodes.map(([x,y])=>[x*unit,y*unit]),modes,8.8,[],limits);
  // Preserve measured changes in Z even where both ends of a ladder
  // have identical XY. Planar lane layout legitimately skips those edges.
  if(raw.flights){
   for(const [start,end]of raw.flights){
    const a=raw.ix[start],b=raw.ix[end];
    for(let i=lanes.length-1;i>=0;i--)if(lanes[i].source>a&&lanes[i].source<=b)lanes.splice(i,1);
    for(let j=a+1;j<=b;j++)lanes.push({source:j,b:[raw.nodes[j][0]*unit,raw.nodes[j][1]*unit],mode:modes[j],rise:true})
   }
   lanes.sort((a,b)=>a.source-b.source)
  }
  const segs=[],from=raw.nodes[0],marks=[0];
  let prev=from,total=0;
  for(const e of lanes){
   const u=raw.nodes[e.source-1],v=raw.nodes[e.source],x=e.b[0]/unit,y=e.b[1]/unit;
   const t=e.rise?1:clamp(((x-u[0])*(v[0]-u[0])+(y-u[1])*(v[1]-u[1]))/(dist(u,v)**2||1),0,1);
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
  RouteSpaces.prepare(data);compileCache.set(raw,data);return data
 }
 function pose(s){
  const edges=route.segs;
  let lo=0,hi=edges.length-1;
  while(lo<hi){const k=(lo+hi+1)>>1;if(s>=edges[k].start)lo=k;else hi=k-1}
  const e=edges[lo];
  return {at:mix(e.a,e.b,clamp((s-e.start)/e.len,0,1)),e}
 }
 let model=null,route,whole,shownSteps=[],level,index,steps,step=0,progress=0,W=0,H=0,dpr=1,raf=0,dirty=true,last=0,delay=0;
 let architecture=null,pilot=null,orientation=null,journey=null,rail=null,valley=null,access=null,transport=0;
 let deck=null,playing=false,chain=true,view='trail',pan=false,top=false,names=true,cam,hits=[],floorHits=[],fitCache=[],shown=[],projected=[];
 let gesture=null,contacts=new Map(),activePin=null,foes=null,belt=null,flowRuns=[];
 const area=()=>model.sections.filter(q=>!q.branch);
 const neighbour=n=>route.back?model.sections.find(v=>v.key===route.back):route.branch?model.sections.find(v=>v.key===(route.yard?'87':route.branch===1?'92-1':'100-1')):area()[index+n]||AtlasJourney.adjacent(route.key,n);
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
  const [l,r]=stepPair();
  if(!route.area)return [l,r];
  const a=clamp(l,route.area.from,route.area.to),b=clamp(r,route.area.from,route.area.to);
  if(b-a<1)return [a,Math.min(route.area.to,steps[step+1]?.at||route.total)];
  return [a,b]
 }
 function stepPair(){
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
 let wardStage=0,streetReturn=null;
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
  if(stacked()||view==='floor'||(level.local&&view==='trail')){
   for(const f of shown){
    if(f.world){pts.push(...ValleyView.cameraFrame(f));continue}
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
   if(route.area)pts.push(...route.nodes.slice(route.ix[route.area.start],route.ix[route.area.end]+1));
   else pts.push(...route.nodes);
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
   if(!top&&level.world&&view==='floor'){cam.yaw=0;cam.tilt=.94}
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
   cam.k=clamp(Math.max(cam.k,Math.min(W,H)/1260),level?.world?Math.min(cam.base*.34,.65*Math.min(W/146900,H/61000)):cam.base*.34,Math.max(1.4,cam.base*9))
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
  if(cam.reframe)fit();else{const target=project(pivot);cam.x+=screen[0]-target[0];cam.y+=screen[1]-target[1]}
  controls();queue()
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
   $('walkNotes').querySelector('.walkCard').prepend(group)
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
  const k=clamp(value,level?.world?Math.min(cam.base*.34,.65*Math.min(W/146900,H/61000)):cam.base*.34,Math.max(1.4,cam.base*9)),factor=k/cam.k;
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
  base.lineWidth=.75;base.strokeStyle=level?.world?'#8ec6ac0b':'#8ec6ac11';base.stroke();base.restore()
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
  if(f.street){
   ctx.fillStyle='#887b68';ctx.fill(obj.paths.flat,'evenodd');
   ctx.fillStyle='#dbc7a1';ctx.fill(obj.inside.flat,'evenodd');
   ctx.fillStyle='#667269';ctx.fill(obj.facade.flat,'evenodd')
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
  if(route.area){
   const next=whole.spaces[route.area.j+1],prev=whole.spaces[route.area.j-1];
   const ahead=!!(next&&model.floors[next.mid].structure);
   const area=ahead?next:prev,target=area&&model.floors[area.mid];
   if(!target?.structure||target===level)return null;
   const near={...RouteSpaces.cut(whole,area,target),threshold:area.after?whole.marks[whole.ix[area.start+1]]:area.from};
   const a=project((ahead?route:near).segs.at(-1).b,ahead?level:target,33);
   const b=project((ahead?near:route).segs[0].a,ahead?target:level,33);
   return {a,b,kind:whole.key==='10'&&Math.max(area.j,route.area.j)===3?'ladder':'stair',near,target,ahead,title:(ahead?'接 ':'来自 ')+target.name+(ahead?' ›':'')}
  }
  const transitions=['ladder','stair','drop','lift'];
  const ahead=transitions.includes(route.link);
  const near=neighbour(ahead?1:-1);
  if(!near||near.external||(!ahead&&!transitions.includes(near.link)))return null;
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
   boxes.push(rect);floorHits.push({rect,key:c.near.key,threshold:c.near.threshold});break
  }
  floorHits.push({rect:[x-8,y-8,16,16],key:c.near.key,threshold:c.near.threshold})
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
 function storyLayer(){
  if(level.structure)return [level.storey,0];
  const i=pose(progress).e.source||0;
  const stage=route.up?.findIndex(([a,b])=>i>=a&&i<=b);
  const floor=stage>=0?stage+1:0;
  const alley=route.key==='11'&&progress>=route.marks[route.ix[24]]-.01?1:0;
  return [floor,alley]
 }
 function drawScene(){
  grid();base.lineJoin='round';base.lineCap='round';
  const floors=[...shown.filter(f=>f!==level),level];
  const [upper,alley]=storyLayer();
  stage.dataset.storey=String(upper+1);stage.dataset.alley=String(alley);
  const track=level.world?route.segs.map(e=>({...e,p:project(e.a,level,33),q:project(e.b,level,33)})):null;
  const drawn=architecture?.draw(ValleyView.mapTiles(level,floors.map(f=>({id:f.keyName,track:f===level&&!stacked()?route.segs:null,alpha:f===level?1:level.structure?.78:f.z===level.z?.47:.31,project:v=>project(v,f)}))),{w:W,h:H,dpr,altitude:cam.cz,hardware:access?.surface(),levelId:level.keyName,segments:track,c:cam.c,s:cam.s,t:cam.t,u:cam.u,k:cam.k,upper,alley,ward:wardStage,gate:route.mid==='Toluca_Prison_OW_2F'&&['80-2','83-1','84-1'].includes(route.key)?1:route.mid==='LakeviewHotel_OW_2F'&&(route.key!=='107'||current()?.i>=13)?2:0});
  if(!drawn){
   for(const f of shown)if(f!==level){
    base.globalAlpha=f.z===level.z?.52:.27;
    paintFloor(f,true)
   }
   base.globalAlpha=1;paintFloor(level,false);pixels(base)
  }
  projected=track?track.map(s=>({...s,d:dist(s.p,s.q)})):route.segs.map(e=>{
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
  const key=e.order?String(shownSteps.indexOf(e)+1):e.step==null?save?'存':'Ⅱ':String(e.step+1);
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
 const districtEntries={
  '索尔街公寓':['9',12],'杰克旅馆':['35',2],'白日梦剧院':['37',30],
  '林边公寓':['12',0],'蓝溪公寓':['25',0],'布鲁克黑文医院':['38',0],'历史资料馆':['73',0]
 };
 function stackLandmarks(blocks){
  if(!stacked()||!level.structure||!names||W<330||H<277)return;
  ink.save();ink.font='600 12px Body,sans-serif';ink.textBaseline='middle';ink.textAlign='center';
  for(const part of whole.spaces){
   const layer=model.floors[part.mid];
   if(!layer.structure||part===route.area)continue;
   const marks=steps.filter(t=>t.i>=part.start&&t.i<=part.end);
   const selected=marks.find(e=>/出后院|双门离开|出剧院|开院门|点唱机按钮|号按钮|取.*钥匙|砸窗进|移梯穿缝|座位上的照片|开 5 室/.test(e.label))||marks[0];
   if(!selected)continue;
   const point=whole.nodes[whole.ix[selected.i]];
   const [x,y]=project([point[0],point[1],0],layer,40);
   if(!inside([x,y],5))continue;
   const text=selected.label.replace('出后院回索尔街','后院出口').replace('拿座位上的照片','座位照片');
   const w=ink.measureText(text).width+16,h=23;
   for(const [left,top]of [[x+18,y-h/2],[x-w-18,y-h/2],[x-w/2,y-37],[x-w/2,y+14]]){
    const rect=[left,top,w,h];
    if(!visibleBox(rect)||blocks.some(b=>intersect(b,rect,5))||roadIntersects(rect))continue;
    const at=[clamp(x,left,left+w),clamp(y,top,top+h)];
    line(ink,[[x,y],at],'#153831',3);line(ink,[[x,y],at],'#b0ecda',1.2);
    dot(ink,[x,y],3,'#144539','#aff5d8');
    pill(ink,left,top,w,h,5,'#152f2cf2','#76ac9b',1);ink.fillStyle='#d7f4e6';
    ink.fillText(text,left+w/2,top+h/2+.5);
    hits.push({rect,index:steps.indexOf(selected)});blocks.push(rect);break
   }
  }
  ink.restore()
 }
 function routeLabels(blocks){
  const panorama=!!level.world&&cam.k<.015;
  const tiny=W<620||H<385,compact=stacked()||H<278;
  const here=pose(progress);
  const point=project(here.at,level,33);
  const candidates=steps.map((e,i)=>({e,i,at:project(pose(e.at).at,level,33)})).filter(q=>RouteSpaces.eventAt(route,q.e)&&inside(q.at,1.5));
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
  const allowed=compact?2:panorama?3:view==='near'?3:tiny?4:Math.min(12,Math.max(5,Math.floor(W*H/70000)));
  let n=0;
  for(const {e,i,at} of ranked){
   if(n>=allowed||view==='near'&&Math.abs(i-step)>1)continue;
   if(label(e,at,1,blocks,tiny)){n++;shown.add(i)}
  }
  if(!compact&&!panorama&&view!=='near')for(const {e,i,at}of ranked){
   if(shown.has(i)||n>=(tiny?8:16))continue;
   if(label(e,at,2,blocks,tiny))n++
  }
  if(names&&(!compact||W>326&&H>314)&&cam.k>(level.world?.0001:level.street?.014:level.survey?.037:.069)){
   const fs=clamp(cam.k*67,compact?10:11.5,15);
   ink.font='600 '+fs+'px Body,sans-serif';ink.textAlign='center';ink.textBaseline='middle';
   let used=0;
   const overview=level.world&&cam.k<.018;
   const area=ValleyView.field(level);
   const labels=level.world?(overview?area.regions:area.sites.concat(level.labels)):level.labels;
   const labelNames=new Set();
   for(const [a,b,t,z=0]of labels){
    if(labelNames.has(t))continue;
    if(level.stairsOnly||level.block==='Scene_Crossing'||steps.some(v=>v.label===t))continue;
    if(used>=(compact?4:level.street?15:23))break;
    const [x,y]=project([a,b,z],level,5);if(!inside([x,y],20))continue;
    const visit=level.world==='day'&&!overview&&districtEntries[t];
    const label=visit?t+' ›':t;
    const w=ink.measureText(label).width+7;
    const rect=[x-w/2,y-fs*.78,w,fs*1.56];
    if(!visibleBox(rect)||blocks.some(q=>intersect(q,rect,4))||roadIntersects(rect))continue;
    blocks.push(rect);used++;labelNames.add(t);
    if(level.street||level.survey||level.local){
     pill(ink,rect[0]-2,rect[1]-1,w+4,rect[3]+2,4,'#112b29da',visit?'#82c2a8':'#ccdec465',.8);
     ink.fillStyle=visit?'#adffdd':'#f8f1dc';ink.fillText(label,x,y);
     if(visit)floorHits.push({rect,entry:visit})
    }else{
     ink.strokeStyle='#f7edd2e8';ink.lineWidth=2.8;ink.strokeText(t,x,y);ink.fillStyle='#544638';ink.fillText(t,x,y)
    }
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
  if(vertical){if(!route.area)previewConnection(vertical);connector(vertical)}
  if(!stacked())access?.leaves(ink,v=>project(v),cam.k);
  if(stacked()&&level.structure)ThroughBuilding.renderStack(ink,project,whole,route,model,progress,blocks);
  const nearRoute=drawRoute();
  const here=pose(progress);
  orientation?.draw({key:route.key,mid:route.mid,level,route,steps,step,here:here.at,bearing:[here.e.a,here.e.b],progress,ward:wardStage,project:pt=>project(pt,level,33),zoom:cam.k,W,H,view,playing,blocks,focused:!!(deck.selected||foes?.selected)});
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
  const simpleMarkers=stacked()||!!level.world&&cam.k<.015;
  blocks.push(...deck.paint(ink,q=>project(q.pt),W,H,cam.k,{minimal:simpleMarkers,path:nearRoute}));
  if(foes)blocks.push(...foes.paint(ink,q=>project(q.pt),cam.yaw,cam.tilt,cam.k,W,H,simpleMarkers));
  wardOverlay(blocks);latches(blocks);compass(blocks);floorTabs(blocks);if(vertical)landing(vertical,blocks);routeLabels(blocks);stackLandmarks(blocks);
  if(!deck.selected&&!foes?.selected)activePin=null;
  if(!stacked()&&!activePin)access?.paint(ink,p=>project(p,level,16),cam.k,W,H,blocks);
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
  access?.update(progress,foes?.shownIds()||new Set());
  const hardware=access?.surface();
  if(hardware!==lastDoors){lastDoors=hardware;dirty=true}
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
   cam.k=clamp(snapshot.scale,level?.world?Math.min(cam.base*.34,.65*Math.min(W/146900,H/61000)):cam.base*.34,Math.max(1.4,cam.base*9));
   const [x,y]=project(snapshot.pivot);cam.x+=W*.5-x;cam.y+=H*.5-y;cam.reframe=false;
   queue()
  }
  if(foes?.selected)focus(foes.selected);else if(deck.selected)focus(deck.selected);else if(pilot?.following)pointHere();
  if(!force)controls()
 }
 function bookmark(){
  const t=current();
  if(!t)return;
  const here=foes?.selected?foes.link:deck.selected?{pin:deck.selected.id}:wardStage?{}:ThroughBuilding.checkpoint(route,t);
  FloorTour.bookmark(route.key,wardStage?{...here,ward:wardStage}:level.world&&view==='floor'?{...here,world:true}:stacked()&&level.structure?{...here,stack:true}:here)
 }
 function controls(){
  if(!inked())return;
  for(const k of ['Trail','Near','Floor','Stack'])pressed('walk'+k,view===k.toLowerCase());
  $('walkStack').hidden=layers().length<2;
  $('walkStack').textContent=level.structure?'整栋路线':'分层';
  $('walkTrail').textContent=level.structure?'本层路线':'本段';
  $('walkFloor').textContent=level.street?'全图':'本层';
  valley?.sync(view);
  $('walkFloor').title=level.street?'查看整张区域地图':'查看整个楼层';
  $('walkGold').textContent=stacked()?'换层':wardOpen()?'补给支路':'通行点';
  pressed('walkNames',names);pressed('walkTop',top);pressed('walkPan',pan);pressed('walkAuto',chain);
  $('walkNames').hidden=!level.labels.length||stacked();
  $('walkGesture').textContent=pan?'拖动平移　滚轮或双指缩放':'拖动旋转　滚轮或双指缩放';
  $('walkPlay').textContent=playing?'Ⅱ　暂停':progress>=route.total-.001?'▶　重播':progress>0?'▶　继续':'▶　播放';
  $('walkPlay').setAttribute('aria-pressed',String(playing));
  const entry=RouteSpaces.destination(route.key);
  const button=$('walkAfter'),text=entry&&progress>=route.total-1?entry[1]+' ›':'下一段 ›';
  if(button.textContent!==text)button.textContent=text;
  $('walkBefore').disabled=!neighbour(-1);$('walkAfter').disabled=!neighbour(1);
  $('walkPrev').disabled=step===0&&!neighbour(-1);$('walkNext').disabled=step===steps.length-1&&!neighbour(1)&&progress===route.total;
  $('walkAuto').disabled=!!route.branch||!neighbour(1);
  pilot?.sync(pan,top,cam.yaw);
  if(current())pilot?.setIndex(Math.max(0,shownSteps.indexOf(current())),shownSteps.length);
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
  $('walkTitle').textContent=p.name;journey?.set(raw.key);
  const shown=AtlasJourney.descriptor(raw.key);
  $('walkNo').textContent=raw.branch?'支':chapterNumber(shown?.n||Number(raw.key.split('-')[0]));
  $('walkMeta').textContent=chapterCaption(shown?.ch||p.ch,f.name===p.name?'':f.name);
  const title=root.querySelector('.pilotFloor b');if(title)title.textContent=f.street||f.local?'区域':'楼层';
  $('walkCounter').textContent=route.local?'局部图':route.back?'车库支线':route.yard?'落点 · '+(route.branch===4?'西侧':'东侧'):route.branch?'补给支路 '+route.branch:'段落 '+pad(index+1)+' / '+pad(area().length);
  $('walkRoute').value=route.key;
  $('walkRoute').title=p.name;
  const next=neighbour(1);
  const list=model.sections.filter(v=>v.branch&&v!==route&&v.key!==route.key&&(v.yard?raw.key==='87'||raw.key==='87-1'||route.yard:raw.key==='92-1'&&v.branch===1||raw.key==='100-1'&&v.branch>=2));
  const choices=Object.entries(model.floors).filter(([mid,f])=>level.structure
   ?f.structure===level.structure||mid===whole.mid
   :model.sections.some(r=>r.mid===mid&&!r.branch)||whole.spaces?.some(q=>q.mid===mid)||(mid===raw.mid&&raw.branch));
  pilot?.layout(choices.map(([id,f])=>({id,title:level.structure&&f.street?'返回街区':f.name})),route.mid);
  const dest=next&&(next.external?'第 '+next.ch+' 章 · '+next.title:route.back?'返回 '+page(next).name:route.yard?'返回绞刑架':route.branch?'回到魔方':next.mid!==raw.mid?floorOf(next).name+' · '+page(next).tags[0].label:page(next).name);
  $('walkEnd').innerHTML=(list.length?'<div class="walkExtra">'+list.map(v=>'<button type="button" data-goto="'+v.key+'">'+esc(v.yard?('选错绳·'+(v.branch===4?'西':'东')):floorOf(v).name)+' ↗</button>').join('')+'</div>':'')+
   (next?'<button type="button" class="walkContinue" data-goto="'+next.key+'"><b>'+esc(route.branch?'主线':next.external&&next.ch!==p.ch?'下一章':actions[raw.link]||'下段')+'</b><span>'+esc(dest)+'</span> ›</button>':'<div class="walkFinish">主线终点 · 最终战</div>');
  const stepsBox=$('walkSteps');
  shownSteps=ThroughBuilding.display(whole,route.area);
  stepsBox.innerHTML=steps.map((t,i)=>{
   const kind=t.action?.type||(t.back?'back':'go');
   const jumpTo=i===steps.length-1&&RouteSpaces.destination(route.key);
   const icon=t.order?pad(shownSteps.indexOf(t)+1):t.step==null?(kind==='save'?'存':'Ⅱ'):pad(t.step+1);
   const go=whole.spaces?.find(z=>z.start+(z.after?1:0)===t.i&&z.mid!==whole.mid);
   const block=level.structure&&go?'<small class="storeyName">'+(model.floors[go.mid].storey===0&&go.j>1&&level.structure==='saul'?'后院':(model.floors[go.mid].storey+1)+'F')+'</small>':'';
   return '<button type="button" data-event="'+i+'" data-tone="'+kind+'"'+(shownSteps.includes(t)?'':' hidden')+'><i>'+icon+'</i><span>'+esc(jumpTo?jumpTo[1]:t.label)+'</span>'+block+(block?'':jumpTo?'<small>'+jumpTo[2]+' ↗</small>':kind==='back'?'<small>折返</small>':t.action&&t.step!=null?'<small>'+(kind==='save'?'存档':'观察')+'</small>':'')+'</button>'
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
  const prefix=t.order?'步骤 '+pad(Math.max(1,shownSteps.indexOf(t)+1))+' / '+pad(shownSteps.length):t.step!=null?'步骤 '+pad(t.step+1)+' / '+pad(p.tags.length):t.action.type==='save'?'沿途存档':'等待巡逻';
  const upstairs=route.up?.find(([a,b])=>t.i>=a&&t.i<=b);
  $('walkStatus').textContent=prefix+'　·　'+(upstairs?upstairs[2]:t.back?'折返':level.name);
  $('walkCurrent').textContent=t.label;
  const note=(route.note&&route.note!==hint?'<small>'+esc(route.note)+'</small>':'');
  $('walkHint').innerHTML=prefixNote+esc(hint.replace(/\{(\w+)\}/g,(_,k)=>answer(k)))+note;
  if(wardStage){
   const [title,tip]=roomHints[wardStage-1];
   $('walkHint').textContent=tip;
   $('walkStatus').textContent='隔间预览　·　'+title
  }
  $('walkRisk').textContent=(p.risk||'').replace(/\{(\w+)\}/g,(_,k)=>answer(k));
  $('walkRisk').parentElement.hidden=!p.risk;
  $('walkHint').scrollTop=0;
  window.AtlasUI?.notes('walkAdvice',route.key);
  const box=$('walkSteps'),spot=box.children[step];
  for(const b of box.children){
   if(b===spot)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
  }
  if(spot){
   const a=spot.getBoundingClientRect(),b=box.getBoundingClientRect();
   if(a.top<b.top||a.bottom>b.bottom)box.scrollTop+=(a.top+a.bottom-b.top-b.bottom)/2;
   if(a.left<b.left||a.right>b.right)box.scrollLeft+=(a.left+a.right-b.left-b.right)/2
  }
  rail?.at(Math.max(0,shownSteps.indexOf(t)),t.label,shownSteps.length);
  if(view==='near'&&!pilot?.following&&!keepCamera){const preserve=!cam.reframe;arrange();fit(!preserve);if(preserve)cam.reframe=false}
  bookmark();controls()
 }
 function switchSpace(q,first=false){
  route=ThroughBuilding.show(RouteSpaces.cut(whole,q,q?model.floors[q.mid]:floorOf(whole)),whole,progress);level=floorOf(route);
  index=area().findIndex(s=>s.key===route.key);
  body.dataset.route=route.key;
  stage.dataset.space=route.mid;
  if(q)stage.dataset.span=String(q.j);else delete stage.dataset.span;
  if(first)return;
  deck.visible(false);deck.clear();foes?.clear();activePin=null;cam.lock=null;
  if(view==='floor'||stacked()&&layers().length<2)view='trail';
  valley?.change(route,level);access?.bind(route,level);
  header();levelChanged();phaseButtons();rail?.refresh(route.key);
  step=-1;dirty=true;
  if(playing)delay=Math.max(delay,650)
 }
 let seekSpan=null,lastDoors=null;
 function limitsOf(){
  if(!route?.area)return [0,route.total];
  if(!level.structure)return [route.area.from,route.area.to];
  const parts=whole.spaces.filter(q=>model.floors[q.mid].structure);
  return [parts[0].from,parts.at(-1).to]
 }
 function setProgress(s,forced){
  if(wardStage&&s<route.total-.0001)closeWard();
  progress=clamp(s,0,route.total);
  const part=RouteSpaces.section(whole,progress),handoff=(route.area||null)!==part;
  if(handoff)switchSpace(part);
  else if(whole.join&&route.key!==(progress>=whole.join.distance-.00001?'10':'9')){
   route=ThroughBuilding.show(route,whole,progress);
   body.dataset.route=route.key;index=area().findIndex(s=>s.key===route.key);
   header();rail?.refresh(route.key);access?.bind(route,level);points();step=-1
  }
  if(route.up||route.key==='11'){
   const [upper,alley]=storyLayer();
   if(stage.dataset.storey!==String(upper+1)||stage.dataset.alley!==String(alley))dirty=true
  }
  if(route.p.foeSections?.length){
   let vertex=0;
   for(const section of route.p.foeSections)if(progress+.0001>=route.marks[route.ix[section.start]])vertex=section.start;
   foes?.at(vertex)
  }
  const where=forced??steps.reduce((i,t,j)=>t.at<=progress+.0001?j:i,0);
  if(where!==step){setStep(where);if(!pilot?.following)entryFocus()}
  if(handoff){
   arrange();fit(true);if(pilot?.following)pointHere(true);
   if(!playing)bookmark()
  }
  if(route.grade)valley?.at(progress,pose(progress).at);
  const [lo,hi]=seekSpan||limitsOf();
  const at=clamp((progress-lo)/Math.max(.001,hi-lo),0,1);
  const seek=$('walkSeek');seek.value=Math.round(at*10000);
  seek.setAttribute('aria-label',level.structure?'室内完整路线进度':route.area?'当前街区进度':'路线进度');
  seek.setAttribute('aria-valuetext',current().label+'，'+Math.round(at*100)+'%');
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
 function entryFocus(){
  if(route.key!=='11'||step!==steps.length-1||stacked()||view==='floor'||!W||!H)return;
  const a=route.nodes.at(-1);cam.cx=a[0];cam.cy=a[1]+50;cam.cz=a[2]+150;
  cam.k=Math.min(.86,W/1440,H/805);cam.yaw=-.08;cam.tilt=.48;top=false;
  cam.x=W/2;cam.y=H*.55;axis();cam.reframe=false;dirty=true;
  queue()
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
  const dest=RouteSpaces.destination(route.key);
  if(dest&&i===steps.length-1){load(dest[0]);return}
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
  if(progress>=route.total-.001)jump(whole.join&&level.world?Math.max(0,steps.indexOf(shownSteps[0])):0);
  playing=true;delay=last=0;if(view==='near'&&!pilot?.following){arrange();fit(true)}controls();queue(false)
 }
 function points(){
  const all=level.pins.map(([id,x,y,z,place])=>{
   const q=BOOK.points[id];
   if(level.street&&q.category==='quest'&&!route.p.questIDs?.includes(q.id))return null;
   if(q.cubePhoto&&route.key!=='100-1'||q.cemetery&&route.key!=='102')return null;
   const east=level.ward?.east.includes(id),sealed=east&&!wardOpen();
   return {id,pt:[x,y,z],room:level.name,detail:sealed?'I7 撞墙后':place===level.name?'':place,
    reveal:sealed?wardInventory:null,note:east?'等首领撞开东墙，从北段缺口进入。':''
   }
  }).filter(Boolean);
  deck.update(all,level.name+' · 物资与收藏')
 }
 function assignModel(data){
  model=AtlasPilot.decorate(data);
  for(const [id,f]of Object.entries(model.floors)){f.keyName=id;ValleyView.connect(f)}
  const menu=arr=>arr.map(s=>'<option value="'+s.key+'">'+esc(s.back?pad(+s.back)+'　'+s.name:number(s.key)+'　'+floorOf(s).name+'　'+page(s).name)+'</option>').join('');
  const extra=model.sections.filter(s=>s.branch);
  $('walkRoute').innerHTML=menu(area())+(extra.length?'<optgroup label="可选支路">'+menu(extra)+'</optgroup>':'')
 }
 async function transfer(key,where,run,ticket){
  pause();
  const p=AtlasJourney.descriptor(key);
  if(!p)return;
  body.setAttribute('aria-busy','true');
  const tip=$('walkTransfer');tip.hidden=false;tip.textContent='进入 '+p.title+'…';
  try{
   const other=await FloorTour.chapter(key);
   if(transport!==ticket||!inked())return;
   if(!other?.sections?.some(s=>s.key===key)&&!AtlasPilot.decorate(other).sections.some(s=>s.key===key))throw Error('章节中缺少指定段落');
   assignModel(other);view=level.street&&view==='floor'&&p.level===level.name?'floor':'trail';
   load(key,where,run)
  }catch(error){
   if(transport!==ticket||!inked())return;
   tip.textContent='这段暂时无法载入，';
   const retry=document.createElement('button');retry.textContent='重试';retry.onclick=()=>load(key,where,run);tip.append(retry);
   body.removeAttribute('aria-busy')
  }
 }
 function load(key,where=null,run=false){
  const ticket=++transport;seekSpan=null;
  $('walkTransfer').hidden=true;body.removeAttribute('aria-busy');
  if(!model.sections.some(s=>s.key===key)&&AtlasJourney.descriptor(key)){
   transfer(key,where,run,ticket);return
  }
  if(route?.back===key&&!where){
   if(streetReturn?.key===key){
    where={fraction:streetReturn.progress/Math.max(1,streetReturn.total),step:streetReturn.step};
    view=streetReturn.view
   }else where={step:route.at||0}
  }
  const saved=streetReturn,from=route;
  if(route&&!route.back&&model.sections.find(v=>v.key===key)?.back===route.key)
   streetReturn={key:route.key,total:route.total,progress,step:current()?.step||0,view,cam:{...cam},w:W,h:H};
  else if(!model.sections.find(v=>v.key===key)?.back)streetReturn=null;
  if(from?.key!==key&&key.includes('-s'))view='trail';
  lastTap=null;clear();last=0;playing=run;delay=run?1050:0;activePin=null;
  const raw=model.sections.find(s=>s.key===key)||model.sections[0];
  const source=compile(raw);
  whole=ThroughBuilding.route(model,compile,source);steps=whole.events;
  where=RouteSpaces.target(source,where,model);
  let [startPoint,j]=ThroughBuilding.position(whole,source,where,steps);
  progress=startPoint;
  switchSpace(RouteSpaces.section(whole,startPoint),true);
  const arrival=CameraBridge.spatial(route,where?.camera);
  if(where?.stack&&level.structure)view='stack';
  else if(where?.world&&level.world)view='floor';
  else if(arrival?.view&&arrival.view!=='stack')view=arrival.view;
  valley?.change(route,level);access?.bind(route,level);
  wardStage=raw.key==='54'&&[1,2,3].includes(where?.ward)?where.ward:0;
  if(wardStage)view='near';
  cam={yaw:-.4,tilt:.91,cx:0,cy:0,cz:0,x:0,y:0,k:1,base:1};
  if(stacked()&&layers().length<2)view='trail';
  if(!run)stage.focus({preventScroll:true});
  deck.visible(false);header();levelChanged();phaseButtons();rail?.refresh(route.key);
  j=wardStage?steps.length-1:j;
  step=j;resize(true);step=-1;
  setProgress(wardStage?route.total:startPoint,j);
  if(arrival&&!where?.ward){
   const {pt,yaw,tilt}=arrival;
   cam.cx=pt[0];cam.cy=pt[1];cam.cz=pt[2];cam.x=W*.5;cam.y=H*.5;
   cam.k=clamp(arrival.k,level.world?.001:.006,Math.max(1.4,cam.base*9));
   if(Number.isFinite(yaw)&&Number.isFinite(tilt)){cam.yaw=yaw;cam.tilt=tilt;top=!!arrival.top;axis()}
   cam.reframe=false;dirty=true
  }
  if(saved&&from?.back===key&&saved.key===key&&W===saved.w&&H===saved.h&&!pilot.following){
   cam={...saved.cam};axis();dirty=true
  }
  if(pilot.following)pointHere(true);
  else if(!arrival&&!where?.camera)entryFocus();
  if(where?.foe>=0)foes.focusById(where.foe,where.slot);
  else if(where?.pin>=0)deck.focus(where.pin);
  controls();bookmark();queue();
  if(where?.studio&&foes.selected)foes.studio(where.look)
 }
 function open(data,key,where){
  assignModel(data);
  journey=window.AtlasUI?.journey;
  valley=ValleyView.mount({redraw:()=>queue(),seek:t=>{pause();foes?.clear();deck.clear();setProgress(route.total*t);controls();bookmark()},
   move:([x,y,label,z])=>{
    pause();pilot.follow(false);clear();cam.cx=x;cam.cy=y;cam.cz=z||0;cam.x=W/2;cam.y=H*.5;
    cam.k=Math.max(.017,Math.min(W,H)/9220);cam.reframe=false;queue()
   }});
  access=AtlasPassage.mount({pause,refresh:()=>queue(false),go:load,
   clear(){deck?.visible(false);deck?.clear();foes?.visible(false);foes?.clear();activePin=null},
   focus(p){fitMode('trail');pilot.follow(false);cam.k=Math.max(cam.k,Math.min(W,H)/1050);
    cam.cx=p[0];cam.cy=p[1];cam.cz=p[2];cam.x=W*.5;cam.y=H*.52;cam.reframe=false;queue()},
   limit(){const h=SceneAtlas.pref.height;return h===1?Math.max(.21,Math.min(.62,cam.t*.38/Math.max(.08,cam.u)))*320:h===1.35?1800:h===0?8:85}
  });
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
  orientation=Wayfinder.mount(root,stage,{
   get model(){return model},pause,go:load,focus:jump,refresh:()=>queue(false),
   chooseLandmark:pt=>{
    pause();if(stacked())fitMode('trail');
    pilot.follow(false);const at=project(pt,level,12);
    cam.x+=W/2-at[0];cam.y+=H*.51-at[1];cam.reframe=false;
    if(cam.k<Math.min(W,H)/2250)zoom(Math.min(W,H)/2250);
    controls();queue()
   },
   building:async id=>{
    pause();if(inked())FloorTour.tower(id,0)
   },
   flat:paper
  });
  rail=RouteRail.make({space:true,go:load,pause});
  load(key,where)
 }
 function close(){
  playing=false;last=0;clear();cancelAnimationFrame(raf);raf=0;
  ++transport;rail?.close();rail=null;access?.close();access=null;journey=null;valley?.close();valley=null;
  orientation?.close();orientation=null;streetReturn=null;
  pilot?.close();pilot=null;
  architecture?.close();architecture=null;
  belt?.close();belt=null;foes?.close();foes=null;flowRuns=[];
  deck?.close();deck=null;model=route=whole=level=null;fitCache=[];W=H=0;hits=[];floorHits=[];projected=[];shown=[];
  for(const c of [solid,overlay]){c.width=1;c.height=1}
 }
 function selectFloor(f){
  if(!f)return;
  if(f===level){fitMode('floor');return}
  const zone=whole.spaces?.filter(q=>model.floors[q.mid]===f).sort((a,b)=>Math.abs(a.from-progress)-Math.abs(b.from-progress))[0];
  if(zone){pause();setProgress(zone.after?whole.marks[whole.ix[zone.start+1]]:zone.from);return}
  if(f.structure){
   const row=area().find(q=>q.spaces?.some(t=>t.mid===f.keyName));
   if(row){load(row.key,{node:row.spaces.find(t=>t.mid===f.keyName).start});return}
  }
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
   cam.k=clamp(orig.k*dist(a.p,b.p)/gesture.gap,level?.world?Math.min(cam.base*.34,.65*Math.min(W/146900,H/61000)):cam.base*.34,Math.max(1.4,cam.base*9));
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
  if(level){if(level.entry){pause();load(level.entry[0],{node:level.entry[1]})}else if(level.threshold!=null){pause();setProgress(level.threshold)}else if(level.key)load(level.key);else selectFloor(level.f);return}
  if(access?.tap(x,y,touch)||foes?.tap(x,y,touch)||deck.tap(x,y,touch))return;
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
 function paper(){
  if(!inked())return;
  const now=current(),pin=foes?.selected||deck.selected;
  const between=Math.abs(progress-now.at)>.035;
  const spot=between||now.detail?{cursor:ThroughBuilding.cursor(whole,progress)}:ThroughBuilding.checkpoint(route,now);
  const saved=!cam.reframe&&!pin?CameraBridge.paper(route,cameraPivot(),cam,view,top):null;
  FloorTour.flat(route.key,spot,pin,saved)
 }

 $('walkPins').addEventListener('click',()=>{access?.dismiss();foes?.visible(false);foes?.clear()});
 $('walkFoes').addEventListener('click',()=>access?.dismiss());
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
 $('walkAuto').onclick=()=>{chain=!chain;state.auto=chain;$('auto').setAttribute('aria-pressed',String(chain));persist();controls()};
 $('walkSpeed').addEventListener('change',()=>{state.speed=+$('walkSpeed').value;$('speed').value=String(state.speed);persist()});
 $('walkPrev').onclick=()=>jump(step-1);
 $('walkNext').onclick=()=>jump(step+1);
 $('walkPlay').onclick=play;
 $('walkSeek').addEventListener('pointerdown',()=>{seekSpan=limitsOf()});
 const finishSeek=()=>{if(seekSpan&&inked()){seekSpan=null;setProgress(progress)}else seekSpan=null};
 for(const event of ['pointerup','pointercancel','change','blur'])$('walkSeek').addEventListener(event,finishSeek);
 $('walkSeek').oninput=e=>{pause();foes?.clear();deck.clear();const [lo,hi]=seekSpan||limitsOf();setProgress(lo+(hi-lo)*Number(e.target.value)/10000);controls();bookmark()};
 let sizing=0;
 new ResizeObserver(()=>{
  if(sizing||!inked())return;
  sizing=requestAnimationFrame(()=>{sizing=0;if(inked())resize()})
 }).observe(stage);
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();pause()}});
 return {open,close,pause,paper,visit:load,showRail:()=>rail?.show(),get key(){return route?.key},
  snapshot:()=>({key:route?.key,ratio:route?.total?progress/route.total:0,spot:current(),view}),
  refreshSettings(){if(inked()&&route){const r=route.key;compileCache.delete(model.sections.find(s=>s.key===r));load(r,{fraction:progress/route.total,ward:wardStage})}},
  dismiss:()=>access?.dismiss()||foes?.dismiss()||deck?.dismiss()}
})();
