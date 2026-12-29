'use strict';
// CPU-rendered orthographic cutaways. All levels share the registered game
// XY plane. Z is expanded to make the transitions readable in a single view.
window.BuildingView=(()=>{
 const $=id=>document.getElementById(id);
 const pane=$('building'),stage=$('buildingScene'),solid=$('buildingSolid'),way=$('buildingWay');
 const canvas=solid.getContext('2d'),ui=way.getContext('2d');
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const delta=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 const pad=n=>String(n).padStart(2,'0');
 const profiles={
  saul:{levels:[0,1,2,0],paint:[0,3,1,2],run:[0,1,2,3],names:['入口与后院','5 室与 7 室','9 室与屋顶'],
   marks:[['从索尔街','入口'],['拿 5 室','5 室钥匙'],['读租户','7 室'],['用钥匙开 5','5 室'],['取「2」','点唱机按钮'],['内开栅','出口']],exit:'回到索尔街',
   summary:'索尔街正门 → 后院栅门',yaw:.47,tilt:.405,gap:1510},
  motel:{levels:[0,1,0,0],paint:[0,3,1],run:[0,1,2],names:['停车场与接待处','外廊与客房'],
   marks:[['从内森','入口'],['砸窗','108 室'],['读工具','107 室'],['开保险箱','门钥匙'],['用钥匙开院','东门']],exit:'走出旅馆东门',
   summary:'正门 → 108 室 → 东门',yaw:.55,tilt:.56,gap:1490},
  theater:{levels:[0,1,0],paint:[0,2,1],run:[0,1,2],names:['影厅与大厅','放映层'],
   marks:[['从高窗','高窗'],['拿座位','座椅照片'],['翻进放','放映室'],['移梯','梯子'],['从大厅','出口']],exit:'从正门上街',
   summary:'高窗 → 放映层 → 大厅',yaw:-.76,tilt:.47,gap:1950}
 };
 let architecture=null,pilot=null,lastTap=null,orientation=null;
 let scene,cam,W=0,H=0,dpr=1,frame=0,dirty=true,last=0,playing=false,progress=0,step=0,single=-1,top=false,pan=false;
 let hits=[],contacts=new Map(),pointer=null,baseDist=0;
 let deck=null,pinLevel=null,foes=null,belt=null;
 const compiled=new Map();
 const ringPath=(ring)=>{const p=new Path2D();p.moveTo(...ring[0]);for(let i=1;i<ring.length;i++)p.lineTo(...ring[i]);p.closePath();return p};
 function readRings(d,origin){
  return (d.match(/M[^Z]+Z/g)||[]).map(str=>{
   const v=str.match(/-?\d+(?:\.\d+)?/g).map(Number),ring=[];
   for(let i=0;i<v.length;i+=2)ring.push([v[i]+origin[0],v[i+1]+origin[1]]);
   return ring
  }).filter(v=>v.length>=3)
 }
 function rect(x,y,w,h,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*c*w/2-v*s*h/2,y+v*c*h/2+u*s*w/2])
 }
 function form(rings,h,bottom,tone){
  const cap=new Path2D(),edges=[];
  for(const ring of rings){
   cap.addPath(ringPath(ring));
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],l=delta(a,b);
    if(l>1)edges.push([a,b,(b[0]-a[0])/l,(b[1]-a[1])/l])
   }
  }
  return {rings,cap,edges,h,bottom,tone}
 }
 function compile(id){
  if(compiled.has(id))return compiled.get(id);
  const b=window.ROOMS.find(v=>v.id===id),m=window.BOOK.maps.find(q=>q.id===b.mid),spec=profiles[id];
  const origins=b.floors.map(f=>f.paper.map((v,i)=>Math.round((v-m.offset[i])/m.scale[i])));
  const toWorld=(j,[x,y])=>[x+origins[j][0],y+origins[j][1],spec.levels[j]];
  const layers=spec.names.map((name,k)=>({name,k,slabs:[],walls:[],props:[],ports:[],stairs:[],nodes:[]}));
  for(const j of spec.paint){
   const f=b.floors[j],layer=layers[spec.levels[j]],rings=k=>readRings(f[k],origins[j]);
   const floor=rings('foot');
   layer.slabs.push(form(floor,0,-83,'base'));
   layer.nodes.push(...floor.flat().map(([x,y])=>[x,y,layer.k]));
   layer.walls.push(form(rings('walls'),133,0,'wall'));
   const furniture=rings('furniture');
   if(furniture.length)layer.props.push(form(furniture,61,0,'prop'));
   for(const [x,y,a,t,w] of f.ports){
    const [u,v]=toWorld(j,[x,y]),turn=a/180*Math.PI;
    layer.ports.push({u,v,turn,t,w});
    layer.props.push(form([rect(u,v,w,19,turn)],16,3,t==='单向窗'?'red':'gold'));
   }
   for(const [x,y,r,t,axis]of f.stair){
    layer.stairs.push([toWorld(j,[x,y]),toWorld(j,[r,t]),axis])
   }
  }
  const nodes=[],events=[],links=[],segments=[];
  function vertex(q){if(!nodes.length||q.some((v,j)=>v!==nodes.at(-1)[j]))nodes.push(q);return nodes.length-1}
  function join(A,B,kind){
   const start=nodes.length-1;
   const stops=kind==='indoor'?[[-17823,54350,.5],[-17975,54350,.5]]:
    kind==='fire'?[[-18957,53064,1],[-18901,53064,1.04],[-18402,53064,1.96],[-18313,53064,2],[-18313,52934,2]]:
    kind==='auditorium'?[[-48076,34400,.5],[-47994,34400,.5],[-47994,34597,.5],[-48076,34597,.5]]:
    kind==='lobby'?[[-48924,31003,.5],[-49006,31003,.5],[-49006,31200,.5],[-48924,31200,.5]]:
    kind==='motel'?(A[2]===0?[[-34276,31102,0],[-34276,30650,1]]:[[-34276,30650,1],[-34276,31102,0]]):[];
   for(const p of stops)vertex(p);
   const end=vertex(B);links.push({kind,points:nodes.slice(start,end+1),start,end});
  }
  const regular=site=>site.lines.find(q=>!q[0])[1];
  for(const [position,j]of spec.run.entries()){
   const f=b.floors[j],line=regular(f),poly=line.map(p=>toWorld(j,p));
   if(id==='saul'){
    if(!j)vertex([poly[0][0],poly[0][1]-130,0]);
    if(!j)poly[poly.length-1]=[-17823,54050,0];
    if(j===1){poly[0]=[-17975,54052,1];poly[poly.length-1]=[-18957,52934,1]}
    if(j===2)poly[0]=[-18965,52934,2]
   }
   if(id==='motel'){
    if(j===0)poly[poly.length-1]=[-34276,31188,0];
    if(j===1)poly[0]=poly[poly.length-1]=[-34279,30525,1];
    if(j===2)poly[0]=[-34276,31188,0]
   }
   if(id==='theater'){
    if(j===0)poly[poly.length-1]=[-48350,34400,0];
    if(j===1){poly[0]=[-48350,34597,1];poly[poly.length-1]=[-48650,31003,1]}
    if(j===2)poly[0]=[-48650,31200,0]
   }
   if(position){
    const kind=id==='saul'?['','indoor','fire','ladder'][position]:id==='motel'?'motel':position===1?'auditorium':'lobby';
    join(nodes.at(-1),poly[0],kind)
   }
   const indices=poly.map(vertex);
   let prior=0;
   for(const [slot,s]of f.steps.entries()){
    const ix=line.findIndex((p,b)=>b>=prior&&delta(p,s.xy)<1.05);if(ix<0)throw Error(b.name+' · '+s.name);
    prior=ix;
    events.push({name:s.name,note:s.note||f.note,at:indices[ix],level:spec.levels[j],part:j,slot,kind:s.kind})
   }
  }
  const exit=nodes.at(-1);
  if(id==='motel')vertex([exit[0]+210,exit[1],0]);
  if(id==='theater')vertex([exit[0]-175,exit[1],0]);
  events.push({name:spec.exit,note:id==='saul'?'已从三楼经屋顶长梯离开。出栅门后向东走，返回尼利酒吧。':
   id==='motel'?'出东门右转，沿曼森街往南。在卡茨街右转去断路处。':'已从一楼双门出剧院，跟随劳拉前往医院。',at:nodes.length-1,level:0,part:spec.run.at(-1),slot:b.floors[spec.run.at(-1)].steps.length-1,kind:'exit'});
  let total=0;const lengths=[0];
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],c=nodes[i],lift=a[2]!==c[2],len=Math.hypot(delta(a,c),(a[2]-c[2])*520);
   segments.push({a,b:c,level:Math.min(a[2],c[2]),lift,start:total,len});
   total+=len;lengths.push(total)
  }
  for(const e of events){e.pos=lengths[e.at]/total;e.point=nodes[e.at]}
  const marks=spec.marks.map(([prefix,name])=>({name,index:events.findIndex(e=>e.name.startsWith(prefix))})).filter(v=>v.index>=0);
  const pins=spec.paint.flatMap(j=>Object.entries(b.floors[j].items).map(([id,item])=>({
   id,pt:toWorld(j,item.xy),room:(spec.levels[j]+1)+'F · '+spec.names[spec.levels[j]],note:item.note
  })));
  const model={id,b,spec,layers,nodes,segments,events,links,total,marks,pins};
  compiled.set(id,model);return model
 }
 const tones={
  base:['#e6dcc1','#856f51','#b89d72','#e0cc9e'],wall:['#fff4d9','#897c64','#c3b69b','#fff7df'],
  prop:['#bc9670','#72573f','#9b7553','#dcc099'],gold:['#ffca6f','#9c5d2b','#c48836','#ffe398'],
  red:['#dd7254','#763d30','#b35241','#ffb99b'],concrete:['#c9c4ae','#6c6859','#95886b','#fffce0']
 };
 const floorZ=k=>single>=0?0:k*cam.gap;
 function project([x,y,k],h=0){
  x-=cam.cx;y-=cam.cy;
  return [cam.x+(x*cam.c-y*cam.s)*cam.zoom,cam.y+((x*cam.s+y*cam.c)*cam.t-(floorZ(k)+h)*cam.u)*cam.zoom]
 }
 function depth([x,y]){return x*cam.s+y*cam.c}
 function plane(ctx,k,h=0){
  const [x,y]=project([0,0,k],h),r=cam.zoom;
  ctx.setTransform(r*cam.c*dpr,r*cam.s*cam.t*dpr,-r*cam.s*dpr,r*cam.c*cam.t*dpr,x*dpr,y*dpr)
 }
 function pixels(ctx){ctx.setTransform(dpr,0,0,dpr,0,0)}
 function stroke(ctx,pts,color,width,dash=[]){
  ctx.beginPath();ctx.moveTo(...pts[0]);for(const q of pts.slice(1))ctx.lineTo(...q);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';
  if(dash.length)ctx.setLineDash(dash);
  ctx.stroke();
  if(dash.length)ctx.setLineDash([])
 }
 function face(ctx,v,color,ink=null,width=.6){
  ctx.beginPath();ctx.moveTo(...v[0]);
  for(let i=1;i<v.length;i++)ctx.lineTo(...v[i]);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
  if(ink){ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke()}
 }
 function disk(ctx,p,r,fill,ink,sw=1){
  ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  if(ink){ctx.strokeStyle=ink;ctx.lineWidth=sw;ctx.stroke()}
 }
 function paintShapes(objects,level,drawAll=false){
  const faces=[];
  for(const item of objects){
   const palette=tones[item.tone];
   for(const [a,b,u,v] of item.edges){
    const factor=Math.abs(u*cam.c-v*cam.s);
    faces.push({a,b,level,value:(depth(a)+depth(b))/2,top:item.h,low:item.bottom,paint:palette[factor>.62?2:1]})
   }
  }
  if(cam.t<.999){
   pixels(canvas);
   faces.sort((a,b)=>a.value-b.value);
   for(const {a,b,top,low,paint}of faces){
    const x=[...a,level],y=[...b,level];
    face(canvas,[project(x,low),project(y,low),project(y,top),project(x,top)],paint,'#362e2444',.45)
   }
  }
  for(const item of objects){
   const palette=tones[item.tone];
   plane(canvas,level,item.h);
   canvas.fillStyle=palette[0];canvas.fill(item.cap,'evenodd');
   canvas.strokeStyle=drawAll?'#55422dc4':'#493623aa';canvas.lineWidth=(drawAll?.95:.68)/cam.zoom;canvas.stroke(item.cap);
   if(item.tone==='base'){
    canvas.save();canvas.clip(item.cap,'evenodd');canvas.fillStyle='#72533116';
    const gap=92;
    for(let i=Math.floor((cam.cy-7100)/gap)*gap;i<cam.cy+7100;i+=gap)canvas.fillRect(cam.cx-7100,i,14200,4);
    for(let i=Math.floor((cam.cx-7100)/gap)*gap;i<cam.cx+7100;i+=gap)canvas.fillRect(i,cam.cy-7100,4,14200);
    canvas.restore()
   }
  }
  pixels(canvas)
 }
 function floorPlate(layer){
  const k=layer.k;
  for(const t of layer.slabs){
   canvas.save();plane(canvas,k,-100);canvas.shadowColor='#061c1ac9';canvas.shadowBlur=22*dpr;canvas.shadowOffsetY=12*dpr;
   canvas.fillStyle='#273b34';canvas.fill(t.cap,'evenodd');canvas.restore()
  }
  paintShapes(layer.slabs,k,true);
  // Cast the cut walls onto the floor and let the stairs and ports stand clear.
  plane(canvas,k,0);
  for(const t of [...layer.walls,...layer.props]){
   if(t.h<20)continue;
   canvas.save();canvas.translate(-t.h*.29,t.h*.43);canvas.fillStyle='#4635252e';canvas.fill(t.cap,'evenodd');canvas.restore()
  }
  for(const [[x,y],[u,v],a]of layer.stairs){
   canvas.fillStyle='#a68d6c';canvas.fillRect(x,y,u-x,v-y);
   for(let i=1;i<12;i++){
    const xx=x+(u-x)*i/12,yy=y+(v-y)*i/12;
    stroke(canvas,a==='y'?[[x,yy],[u,yy]]:[[xx,y],[xx,v]],'#f1dfb8',6)
   }
  }
  paintShapes(layer.props,k);
  paintShapes(layer.walls,k,true);
  // Lintels and window sills are built from the same registered apertures.
  for(const v of layer.ports){
   const {u,w,turn,t}=v;
   const color=t==='单向窗'?'#ef734b':/窗/.test(t)?'#539a9f':'#be7b38';
   const p=[Math.cos(turn)*w/2,Math.sin(turn)*w/2],height=/窗/.test(t)?75:130;
   const ends=[-1,1].map(s=>[u+p[0]*s,v.v+p[1]*s,k]);
   for(const a of ends)stroke(canvas,[project(a,2),project(a,124)],color,Math.max(1.4,10*cam.zoom));
   stroke(canvas,ends.map(c=>project(c,height)),color,Math.max(1.7,11*cam.zoom))
  }
 }

 function connection(t){
  const kind=t.kind,ladder=kind==='ladder';
  for(let j=1;j<t.points.length;j++){
   const a=t.points[j-1],b=t.points[j],d=Math.max(1,delta(a,b)),dk=Math.abs(b[2]-a[2]),count=ladder?25:Math.max(1,Math.round(17*dk));
   const width=ladder?81:kind==='fire'?110:kind==='motel'?138:110;
   const offset=ladder?[0,width/2]:[-(b[1]-a[1])/d*width/2,(b[0]-a[0])/d*width/2];
   const side=(f,hand,h=0)=>{
    const p=mix(a,b,f);
    return project([p[0]+offset[0]*hand,p[1]+offset[1]*hand,p[2]],h)
   };
   if(ladder){
    for(const s of [-1,1]){
     stroke(canvas,[side(0,s,46),side(1,s)],'#3c3b2d',5);
     stroke(canvas,[side(0,s,46),side(1,s)],'#d9ae65',2.7)
    }
    for(let i=1;i<=count;i++)stroke(canvas,[side(i/count,-1),side(i/count,1)],'#e6ce9a',2);
    continue
   }
   for(let k=0;k<count;k++){
    const i=b[2]<a[2]?count-k-1:k,l=i/count,r=(i+1)/count;
    const rise=(b[2]-a[2])/count*cam.gap;
    face(canvas,[side(l,-1),side(l,1),side(l,1,rise),side(l,-1,rise)],kind==='fire'?'#5d7772':'#917b5e','#533f2e66');
    face(canvas,[side(l,-1,rise),side(l,1,rise),side(r,1),side(r,-1)],kind==='fire'?'#bbcdc2':'#e6d4ad','#5b4e3c')
   }
   for(const s of [-1,1]){
    stroke(canvas,[side(0,s),side(1,s)],'#a9916d',2.6);
    for(let k=0;k<=count;k+=3)stroke(canvas,[side(k/count,s),side(k/count,s,73)],'#59766b',1.3);
    stroke(canvas,[side(0,s,73),side(1,s,73)],'#b3c5b1',1.7)
   }
  }
 }
 function camera(fit=false){
  cam.c=Math.cos(cam.yaw);cam.s=Math.sin(cam.yaw);
  cam.t=Math.sin(cam.pitch);cam.u=Math.cos(cam.pitch);
  if(fit){
   const layers=scene.layers.filter(l=>single<0||l.k===single);
   const nodes=layers.flatMap(l=>l.nodes).concat(scene.nodes.filter(p=>single<0||p[2]===single));
   const range=(points,j)=>[Math.min(...points.map(t=>t[j])),Math.max(...points.map(t=>t[j]))];
   const centre=(points,j)=>range(points,j).reduce((a,b)=>a+b)/2;
   cam.cx=centre(nodes,0);cam.cy=centre(nodes,1);cam.zoom=1;cam.x=0;cam.y=0;
   const test=nodes.flatMap(t=>[project(t,-76),project(t,134)]);
   const [l,r]=range(test,0),[a,b]=range(test,1);
   const side=W<570?22:Math.min(134,W*.13),head=H<390?44:62;
   const factor=Math.min(Math.max(89,W-side*2)/(r-l),Math.max(112,H-head*2)/(b-a));
   cam.base=factor;cam.zoom=factor;
   cam.x=W*.5-centre(test,0)*factor;
   cam.y=H*.5-centre(test,1)*factor;
   cam.focus=single<0?(scene.layers.length-1)/2:single;
   cam.home=[cam.x,cam.y-floorZ(cam.focus)*cam.u*cam.zoom]
  }
 }
 function floorGrid(){
  pixels(canvas);
  canvas.clearRect(0,0,W,H);
  const size=clamp(320*cam.zoom,32,100);
  const cx=cam.x%size,cy=cam.y%size;
  const step=cam.t*size;
  canvas.save();
  canvas.translate(cx,cy);
  const max=1.4*Math.hypot(W,H)/Math.max(cam.t,.22);
  const u=cam.c*max,v=cam.s*max;
  for(let t=-Math.floor(max/size);t<Math.floor(max/size);t++){
   const x=cam.c*size*t,y=cam.s*size*t;
   stroke(canvas,[[x-v,(y+u)*cam.t],[x+v,(y-u)*cam.t]],'#94c9b20b',.8);
   stroke(canvas,[[-y-u,(x-v)*cam.t],[-y+u,(x+v)*cam.t]],'#94c9b20b',.8)
  }
  canvas.restore()
 }
 function paintBase(){
  floorGrid();
  if(single<0){
   const corners=scene.layers[0].nodes;
   const xx=corners.map(q=>q[0]),yy=corners.map(q=>q[1]);
   for(const x of [Math.min(...xx),Math.max(...xx)])for(const y of [Math.min(...yy),Math.max(...yy)]){
    const a=project([x,y,0]),b=project([x,y,scene.layers.length-1]);
    stroke(canvas,[a,b],'#abdbc833',1,[3,6]);
    disk(canvas,a,2,'#92bea99c');disk(canvas,b,2,'#92bea99c')
   }
  }
  const layers=scene.layers.filter(l=>single<0||single===l.k);
  const drawn=architecture?.draw(layers.map(l=>({id:'town-'+scene.id+'-'+l.k,project:v=>project([v[0],v[1],l.k])})),{w:W,h:H,dpr,c:cam.c,s:cam.s,t:cam.t,u:cam.u,k:cam.zoom});
  for(const layer of layers){
   if(!drawn)floorPlate(layer);
   if(single<0)for(const item of scene.links){
    if(layer.k===Math.min(item.points[0][2],item.points.at(-1)[2])&&item.kind!=='ladder')connection(item)
   }
  }
  if(single<0)for(const item of scene.links.filter(q=>q.kind==='ladder'))connection(item);
  pixels(canvas);
  drawNorth()
 }
 function drawNorth(){
  if(H<408||W<470)return;
  canvas.save();
  const x=W-39,y=241;
  canvas.translate(x,y);
  disk(canvas,[0,0],18,'#0f221f70','#a6c7b366');
  const a=Math.atan2(-cam.c*cam.t,cam.s)+Math.PI/2;
  canvas.rotate(a);
  face(canvas,[[0,-14],[5,6],[0,3],[-5,6]],'#c3dad1');
  face(canvas,[[0,3],[0,-14],[5,6]],'#6ed6b4');
  canvas.restore();
  canvas.font='600 10px Body,sans-serif';canvas.textAlign='center';canvas.fillStyle='#c2d1c6';canvas.fillText('N',x+Math.sin(a)*25,y-Math.cos(a)*25+3)
 }
 function rounded(ctx,x,y,w,h,r,col,edge){
  ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);
  ctx.fillStyle=col;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke()}
 }
 function position(){
  const n=progress*scene.total;
  const edge=scene.segments.find(q=>q.start+q.len>=n)||scene.segments.at(-1);
  return {edge,point:mix(edge.a,edge.b,clamp((n-edge.start)/edge.len,0,1))}
 }
 function paintRoute(){
  pixels(ui);ui.clearRect(0,0,W,H);hits=[];
  const ratio=clamp(cam.zoom*4.8,.62,1.4);
  const width=ratio*4.35;
  const pen=q=>project(q,59);
  const show=e=>single<0||e.a[2]===single&&e.b[2]===single;
  const paths=scene.segments.filter(show);
  const strokePaths=[];
  for(const e of paths){
   const a=pen(e.a),b=pen(e.b);
   stroke(ui,[a,b],'#092c29',width+3);strokePaths.push([a,b,width,e.lift?'cross':'go'])
  }
  for(const e of paths){
   const a=pen(e.a),b=pen(e.b),end=progress*scene.total;
   stroke(ui,[a,b],e.lift?'#ffc26d':'#66f1c7',width);
   if(end>=e.start){
    stroke(ui,[a,mix(a,b,clamp((end-e.start)/e.len,0,1))],e.lift?'#ffe8ba':'#d3fff2',width*.56)
   }
  }
  const current=scene.events[step],walk=position(),here=pen(walk.point);
  const zones=[[0,0,Math.min(W,268),60],[W-72,0,72,164],[0,H-57,W,57]];
  const storey=single>=0?single:clamp(Math.round(walk.point[2]),0,scene.layers.length-1);
  const floorKey='town-'+scene.id+'-'+storey;
  if(orientation&&Wayfinder.plans[floorKey]){
   const level=Wayfinder.plans[floorKey].drawing,origin=[walk.point[0],walk.point[1],storey];
   orientation.draw({key:'building-'+scene.id,mid:floorKey,level:{...level,name:scene.spec.names[storey]},tower:true,storey,
    route:{nodes:scene.nodes,segs:scene.segments,p:{name:scene.b.name}},steps:scene.events,step,here:origin,bearing:[walk.edge.a,walk.edge.b],
    progress:progress*scene.total,project:p=>project([p[0],p[1],storey],59),zoom:cam.zoom,W,H,playing,blocks:zones,focused:!!(deck?.selected||foes?.selected)})
  }
  const clash=(r,s)=>r[0]<s[0]+s[2]+3&&s[0]<r[0]+r[2]+3&&r[1]<s[1]+s[3]+3&&s[1]<r[1]+r[3]+3;
  const font=W<520?11:12;
  ui.textBaseline='middle';ui.textAlign='center';
  for(const layer of scene.layers){
   if(single>=0&&layer.k!==single)continue;
   const p=layer.nodes.map(t=>project(t));
   const x0=Math.min(...p.map(q=>q[0])),y0=Math.min(...p.map(q=>q[1])),y1=Math.max(...p.map(q=>q[1]));
   const side=(W>660&&x0>120)?105:38;
   const x=clamp(x0-side-16,9,W-side-10),y=clamp((y0+y1)/2-13,55,H-85);
   if(x0>W||y0>H||y1<0||H<300)continue;
   const rect=[x,y,side,26],now=current.level===layer.k;
   if(zones.some(a=>clash(a,rect)))continue;
   rounded(ui,...rect,6,now?'#a1edcd':'#182f2dea',now?'#d0ffeb':'#6f9589');
   ui.fillStyle=now?'#102b25':'#dceae0';
   ui.font='bold '+(side>42?'12':'13')+'px Body,sans-serif';
   ui.fillText((layer.k+1)+'F'+(side>42?' · '+layer.name:''),x+side/2,y+13.5,side-10);
   zones.push(rect);hits.push({r:rect,floor:layer.k})
  }
  if(single<0||Math.abs(walk.point[2]-single)<.001)zones.push([here[0]-10,here[1]-10,20,20]);
  if(deck)zones.push(...deck.paint(ui,q=>project(q.pt,55),W,H,cam.zoom));
  if(foes)zones.push(...foes.paint(ui,q=>project(q.pt,q.h),cam.yaw,cam.pitch,cam.zoom,W,H,single<0));
  const key=[{name:current.name,index:step},...scene.marks.filter(v=>v.index!==step)];
  for(const v of key){
   const obj=scene.events[v.index];
   if(single>=0&&obj.level!==single)continue;
   const active=v.index===step;
   const [x,y]=pen(obj.point);
   if(x<-5||y<-5||x>W+5||y>H+5)continue;
   const col=active?'#ffdb92':'#a2f2d6';
   if(!active)disk(ui,[x,y],3.3,col,'#193831',1.4);
   if(!active&&W<470&&single<0&&obj.level===current.level)continue;
   ui.font=(active?'bold ':'500 ')+font+'px Body,sans-serif';
   const str=v.name,bw=Math.min(180,Math.ceil(ui.measureText(str).width)+18),bh=font+12;
   const side=x>W*.5?1:-1;
   let best,score=Infinity;
   for(const d of [18,38,65,98,139]){
    for(const [ax,ay]of [[side,-1],[side,1],[side,0],[0,-1],[0,1],[-side,-1],[-side,1]]){
     const r=[x+(ax===1?d:ax===-1?-bw-d:-bw/2),y+ay*(d+bh*.5)-bh/2,bw,bh];
     if(r[0]<6||r[1]<6||r[0]+bw>W-6||r[1]+bh>H-6||zones.some(a=>clash(a,r)))continue;
     let cost=d+.14*Math.abs(ay)*d+(ax!==side?19:0);
     for(const t of paths){
      const a=pen(t.a),b=pen(t.b);
      if(Math.max(a[0],b[0])>=r[0]&&Math.min(a[0],b[0])<=r[0]+bw&&Math.max(a[1],b[1])>=r[1]&&Math.min(a[1],b[1])<=r[1]+bh)cost+=55
     }
     if(cost<score){score=cost;best=r}
    }
   }
   if(!best||!active&&score>96)continue;
   const [l,t]=best;
   const tail=[clamp(x,l,l+bw),clamp(y,t,t+bh)];
   stroke(ui,[[x,y],tail],'#0b2926',2.5);
   stroke(ui,[[x,y],tail],col,1.15);
   rounded(ui,l,t,bw,bh,5,active?'#4d3719f5':'#133b33f2',col);
   ui.fillStyle=col;ui.fillText(str,l+bw/2,t+bh/2+.5,bw-10);zones.push(best);hits.push({r:best,index:v.index})
  }
  belt?.update(W,H,dpr,[strokePaths],zones);
  if(!foes?.selected&&(single<0||Math.abs(walk.point[2]-single)<.01)){
   const angle=Math.atan2(pen(walk.edge.b)[1]-pen(walk.edge.a)[1],pen(walk.edge.b)[0]-pen(walk.edge.a)[0]);
   disk(ui,here,12,'#0c322bca','#c9ffeb',1.5);
   ui.save();ui.translate(...here);ui.rotate(angle);
   face(ui,[[-5,-6],[8,0],[-5,6],[-2,0]],'#fbffec');ui.restore()
  }
 }

 function clearInput(){contacts.clear();pointer=null}
 function queue(base=true){
  if(!scene||!pane.open)return;
  dirty=dirty||base;
  if(!frame)frame=requestAnimationFrame(paint)
 }
 function paint(time){
  frame=0;
  if(!scene||!pane.open)return;
  if(playing){
   const dt=last?clamp(time-last,0,90):0;
   last=time;
   const next=Math.min(1,progress+dt*Number($('modelSpeed').value)/Math.max(26000,scene.total*3.7));
   moveTo(next);
   if(progress>=1)pause()
  }
  if(dirty){paintBase();dirty=false}
  paintRoute();
  if(playing)queue(false)
 }
 function resize(force=false){
  if(!pane.open||!scene)return;
  const r=stage.getBoundingClientRect();
  const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(5100000/Math.max(1,r.width*r.height)));
  if(!r.width||!r.height||!force&&W===r.width&&H===r.height&&dpr===ratio)return;
  let snapshot=null;
  if(!force&&W&&H&&cam&&cam.zoom&&cam.home){
   const z=floorZ(cam.focus),manual=Math.abs(cam.zoom-cam.base)>.0001||Math.abs(cam.x-cam.home[0])>1||Math.abs(cam.y-z*cam.u*cam.zoom-cam.home[1])>1;
   if(manual){
    const x=(W*.5-cam.x)/cam.zoom,y=((H*.5-cam.y)/cam.zoom+z*cam.u)/Math.max(.11,cam.t);
    snapshot={pivot:[cam.cx+x*cam.c+y*cam.s,cam.cy-x*cam.s+y*cam.c,cam.focus],k:cam.zoom}
   }
  }
  W=r.width;H=r.height;dpr=ratio;
  for(const c of [solid,way]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
  clearInput();camera(true);
  if(snapshot){
   cam.zoom=clamp(snapshot.k,cam.base*.5,Math.max(.95,cam.base*7));
   const [x,y]=project(snapshot.pivot);cam.x+=W*.5-x;cam.y+=H*.5-y
  }
  if(pilot?.following)pointHere();queue()
 }
 function pointHere(explicit=false){
  if(!scene||!cam||step<0)return;
  if(explicit){
   foes?.clear();deck?.clear();
   if(single>=0&&scene.events[step].level!==single)choose(scene.events[step].level,true);
   cam.zoom=clamp(Math.max(cam.zoom,Math.min(W,H)/1340),cam.base*.5,Math.max(.95,cam.base*7))
  }
  const pt=position().point;
  const [x,y]=project(pt,59);cam.x+=W*.5-x;cam.y+=H*.52-y;dirty=true;
  if(explicit){buttons();queue()}
 }
 function rotate(yaw,pitch,keep=false){
  const auto=Math.abs(cam.zoom-cam.base)<.00001&&Math.abs(cam.x-cam.home[0])<1&&Math.abs(cam.y-floorZ(cam.focus)*cam.u*cam.zoom-cam.home[1])<1;
  const h=floorZ(cam.focus),x=(W*.5-cam.x)/cam.zoom,y=((H*.5-cam.y)/cam.zoom+h*cam.u)/Math.max(.11,cam.t);
  const pivot=[cam.cx+x*cam.c+y*cam.s,cam.cy-x*cam.s+y*cam.c,cam.focus];
  cam.yaw=yaw;cam.pitch=clamp(pitch,.19,Math.PI/2);camera();
  if(auto&&!keep&&!pointer&&!pilot.following)camera(true);
  else{const q=project(pivot);cam.x+=W*.5-q[0];cam.y+=H*.5-q[1]}
  if(pilot.following)pointHere();
  if(top&&cam.pitch<Math.PI/2-.001)top=false;
  pilot.sync(pan,top,cam.yaw)
  queue()
 }
 function magnify(v,x=W/2,y=H/2){
  const target=clamp(v,cam.base*.5,Math.max(.95,cam.base*7));
  const ratio=target/cam.zoom;
  cam.x=x+(cam.x-x)*ratio;cam.y=y+(cam.y-y)*ratio;cam.zoom=target;queue()
 }
 function items(){
  if(!scene||!deck||pinLevel===single)return;
  pinLevel=single;
  if(foes){
   foes.bind(null,single<0?'整栋 · 敌情':(single+1)+'F · 敌情',scene.id,scene.actors);
   foes.at(scene.events[step]?.part??0)
  }
  deck.update(scene.pins.filter(q=>single===-1||single===q.pt[2]),single===-1?'整栋 · 物资与收藏':(single+1)+'F · '+scene.spec.names[single])
 }
 function focusEnemy(q){
  pilot?.follow(false);pause();
  const changed=single!==q.pt[2];
  single=q.pt[2];top=false;cam.pitch=.78;camera(true);items();buttons();
  cam.zoom=clamp(Math.max(cam.base*1.6,.48),.4,1.1);
  const [x,y]=project(q.pt,q.h);
  cam.x+=W*(W<500?.5:.65)-x;cam.y+=H*(W<500?.37:.53)-y;queue();
  Building.bookmark(scene.id,step,q.id);
  if(changed)foes?.focusById(q.id)
 }
 function focusItem(q){
  pilot?.follow(false);pause();foes?.clear();single=q.pt[2];top=false;cam.pitch=Math.max(.81,cam.pitch);camera(true);
  const level=single;
  items();buttons();
  cam.zoom=Math.min(cam.base*5,Math.max(cam.base*1.5,.46));
  const [x,y]=project(q.pt,55);cam.x+=W*.5-x;cam.y+=H*.5-y;queue();
  if(!deck.selected&&single===level)deck.focus(q.id)
 }
 function buttons(){
  items();
  $('modelPlay').textContent=playing?'Ⅱ　暂停':progress>=1?'▶　重播':progress>0?'▶　继续':'▶　播放';
  $('modelPlay').setAttribute('aria-pressed',String(playing));
  $('modelPrev').disabled=step===0;$('modelNext').disabled=step===scene.events.length-1;
  pilot?.sync(pan,top,cam.yaw);pilot?.setIndex(Math.max(0,step),scene.events.length);
  $('modelTop').setAttribute('aria-pressed',String(top));
  $('modelPan').setAttribute('aria-pressed',String(pan));
  for(const el of $('buildingLevels').children)el.setAttribute('aria-pressed',String(+el.dataset.modelLevel===single))
 }
 function pause(){playing=false;last=0;if(scene)buttons()}
 function resetCamera(){
  pilot?.follow(false);clearInput();foes?.clear();pan=false;top=false;single=-1;
  cam={yaw:scene.spec.yaw,pitch:scene.spec.tilt,gap:scene.spec.gap};
  camera(true);buttons();queue()
 }
 function choose(k,keepRunning=false){
  if(!keepRunning){pilot?.follow(false);pause()}
  foes?.clear();single=k;
  if(k<0&&top){top=false;cam.yaw=scene.spec.yaw;cam.pitch=scene.spec.tilt}
  if(single>=0&&cam.pitch<.63)cam.pitch=.68;
  camera(true);
  if(!keepRunning&&k>=0&&scene.events[step]?.level!==k){
   const target=scene.events.findIndex(v=>v.level===k);
   if(target>=0)moveTo(scene.events[target].pos,target)
  }
  buttons();queue()
 }
 function setStep(k){
  step=clamp(k,0,scene.events.length-1);
  const v=scene.events[step];
  if(single>=0&&single!==v.level)choose(v.level,true);
  foes?.at(v.part);
  $('modelCount').textContent=pad(step+1)+' / '+pad(scene.events.length)+'　·　'+(v.level+1)+'F'+(v.part===3?' 后院':'');
  $('modelCurrent').textContent=v.name;
  $('modelHint').textContent=v.note.replace(/\{(\w+)\}/g,(_,name)=>answer(name));
  const list=$('modelList'),cur=list.children[step];
  for(const a of list.children){
   if(a===cur)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')
  }
  if(cur){
   const a=cur.getBoundingClientRect(),r=list.getBoundingClientRect();
   if(a.top<r.top||a.bottom>r.bottom)list.scrollTop+=(a.top+a.bottom-r.top-r.bottom)/2;
   if(a.left<r.left||a.right>r.right)list.scrollLeft+=(a.left+a.right-r.left-r.right)/2
  }
  buttons();
  Building.bookmark(scene.id,step)
 }
 function moveTo(t,k){
  progress=clamp(t,0,1);
  $('modelSeek').value=Math.round(progress*10000);
  if(k===undefined){
   k=0;
   for(let j=1;j<scene.events.length;j++)if(scene.events[j].pos<=progress+1e-7)k=j
  }
  if(step!==k)setStep(k);
  if(pilot?.following&&!pointer)pointHere()
 }
 function jump(k){
  if(!scene)return;
  pause();foes?.clear();deck?.clear();
  k=clamp(k,0,scene.events.length-1);
  const v=scene.events[k];moveTo(k===0?0:v.pos,k);
  const xy=project(v.point,59);
  if(xy[0]<24||xy[0]>W-24||xy[1]<60||xy[1]>H-55){cam.x+=W/2-xy[0];cam.y+=H/2-xy[1];queue()}
  queue(false)
 }
 function play(){
  if(!scene)return;
  if(playing){pause();return}
  if(foes?.selected)resetCamera();
  foes?.visible(false);foes?.clear();
  if(progress>=1)jump(0);
  if(single>=0&&scene.events[step].level!==single)choose(scene.events[step].level);
  playing=true;last=0;buttons();queue(false)
 }
 function open(id,where){
  scene=compile(id);pinLevel=null;
  lastTap=null;
  $('buildingPins').hidden=false;
  deck=PinDeck.deck(stage,$('buildingPins'),()=>queue(false),focusItem);
  scene.actors=FoeDeck.city(scene.b,scene.spec);
  foes=FoeDeck.mount(stage,$('buildingFoes'),{
   city:true,floor:()=>single,pause,redraw:()=>queue(false),home:resetCamera,
   release:()=>{if(scene)Building.bookmark(scene.id,step)},
   closePins:()=>{deck.visible(false);deck.clear()},focus:focusEnemy,
   phase:t=>{foes.visible(false);const j=scene.events.findIndex(v=>v.part===t.start);if(j>=0)jump(j)}
  });
  belt=RouteBelt.create(stage,$('modelBelt'),$('modelSpeed'));
  pilot=AtlasPilot.mount(pane,{
   refresh:()=>queue(),retry:()=>architecture.retry(),track:on=>{if(on)pointHere(true);pilot.notice(on?'已开启镜头跟随':'已关闭镜头跟随')},
   north:()=>{rotate(0,cam.pitch,true);buttons()},pan:v=>{pan=v;buttons()},pause,locate:()=>pointHere(true),
   nudge:(x,y)=>{cam.x+=x*44;cam.y+=y*44;queue()},anchor:()=>'#building-'+scene.id+(foes?.selected?'-foe-'+(foes.selected.id+1):step>0?'-step-'+(step+1):'')
  });
  architecture=SceneAtlas.mount(stage,()=>queue(),pilot.statusChange);
  orientation=Wayfinder.mount(pane,stage,{
   tower:true,pause,focus:jump,refresh:()=>queue(false),
   chooseLandmark:pt=>{
    pause();pilot.follow(false);foes?.clear();deck?.clear();
    const k=single>=0?single:clamp(Math.round(position().point[2]),0,scene.layers.length-1);
    if(single<0)choose(k);
    const [x,y]=project([pt[0],pt[1],k],24);cam.x+=W*.5-x;cam.y+=H*.52-y;queue()
   }
  });
  $('buildingLoad').hidden=true;
  $('buildingTitle').textContent=scene.b.name+' · 整栋路线';
  $('buildingDistrict').textContent=(id==='saul'?'南谷东部':'南谷西部')+'　/　3D　·　'+scene.layers.length+' 层';
  $('buildingLevels').innerHTML=['整栋',...scene.layers.map(q=>(q.k+1)+'F')].map((v,i)=>'<button data-model-level="'+(i-1)+'" type="button">'+v+'</button>').join('');
  $('modelList').innerHTML=scene.events.map((t,j)=>'<button type="button" data-model-spot="'+j+'"><i>'+pad(j+1)+'</i><span>'+esc(t.name)+'</span><small>'+(t.level+1)+'F</small></button>').join('');
  $('modelList').scrollTop=$('modelList').scrollLeft=0;
  let j=Number.isInteger(where)?where:scene.events.findIndex(q=>q.part===where?.i&&q.slot===where?.j);
  step=-1;progress=0;playing=false;last=0;
  resetCamera();resize(true);
  jump(j<0?0:j);
  if(where?.foe>=0&&foes.focusById(where.foe)&&where.studio)foes.studio()
 }
 function close(){
  pause();clearInput();cancelAnimationFrame(frame);frame=0;
  orientation?.close();orientation=null;
  pilot?.close();pilot=null;
  architecture?.close();architecture=null;
  belt?.close();belt=null;foes?.close();foes=null;
  deck?.close();deck=null;pinLevel=null;$('buildingPins').hidden=true;
  scene=null;W=H=0;hits=[];
  for(const c of [solid,way]){c.width=1;c.height=1}
 }
 function localPoint(e){const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function bindAnchor(){
  const [a,b]=contacts.values();
  if(!a){pointer=null;return}
  const xy=b?mix(a.xy,b.xy,.5):a.xy;
  pointer={xy,drag:a.drag||!!b,yaw:cam.yaw,pitch:cam.pitch,x:cam.x,y:cam.y,zoom:cam.zoom};
  baseDist=b?delta(a.xy,b.xy):0
 }
 stage.addEventListener('pointerdown',e=>{
  if(!scene||e.button>2)return;
  e.preventDefault();
  const xy=localPoint(e);
  stage.setPointerCapture(e.pointerId);
  contacts.set(e.pointerId,{xy,start:xy,moved:false,drag:pan||e.shiftKey||e.button>0});
  if(contacts.size>1)for(const t of contacts.values())t.moved=true;
  bindAnchor()
 });
 stage.addEventListener('pointermove',e=>{
  const t=contacts.get(e.pointerId);
  if(!t&&!contacts.size&&scene&&e.pointerType==='mouse'){
   const p=localPoint(e);if(foes?.point(...p))deck?.point(-999,-999);else deck?.point(...p)
  }
  if(!t||!pointer||!scene)return;
  const xy=localPoint(e);t.xy=xy;
  if(!t.moved&&delta(t.start,xy)<(e.pointerType==='touch'?6:3))return;
  t.moved=true;
  const [a,b]=contacts.values();
  const p=b?mix(a.xy,b.xy,.5):a.xy;
  const dx=p[0]-pointer.xy[0],dy=p[1]-pointer.xy[1];
  if(b&&baseDist>1){
   pilot.follow(false);
   const zoom=clamp(pointer.zoom*delta(a.xy,b.xy)/baseDist,cam.base*.5,Math.max(.95,cam.base*7));
   cam.x=p[0]+(pointer.x-pointer.xy[0])*zoom/pointer.zoom;
   cam.y=p[1]+(pointer.y-pointer.xy[1])*zoom/pointer.zoom;
   cam.zoom=zoom;queue();
   if(zoom===cam.base*.5||zoom===Math.max(.95,cam.base*7))bindAnchor()
  }else if(pointer.drag){pilot.follow(false);cam.x=pointer.x+dx;cam.y=pointer.y+dy;queue()}
  else rotate(pointer.yaw-dx*Math.PI/Math.max(270,W*.69),pointer.pitch-dy/Math.max(194,H*.59))
 });
 function end(e){
  const t=contacts.get(e.pointerId);if(!t)return;
  const multi=contacts.size>1;contacts.delete(e.pointerId);
  if(multi)for(const q of contacts.values()){q.moved=true;q.drag=true}
  bindAnchor();
  if(e.type!=='pointerup'||t.moved||!scene||e.button!==0)return;
  const [x,y]=localPoint(e);
  if(foes?.tap(x,y,e.pointerType!=='mouse')||deck?.tap(x,y,e.pointerType!=='mouse'))return;
  for(const {r:[l,u,w,h],index,floor}of hits)if(x>=l-2&&y>=u-2&&x<=l+w+2&&y<=u+h+2){
   if(index!=null)jump(index);else if(floor!=null)choose(single===floor?-1:floor);return
  }
  const stamp=performance.now();
  if(lastTap&&stamp-lastTap.at<330&&delta(lastTap.xy,[x,y])<25){
   pilot.follow(false);magnify(cam.zoom*1.55,x,y);lastTap=null
  }else lastTap={at:stamp,xy:[x,y]}
 }
 for(const key of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(key,end);
 for(const key of ['contextmenu','gesturestart','gesturechange','touchmove'])stage.addEventListener(key,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
 stage.addEventListener('wheel',e=>{
  if(!scene)return;e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?19:e.deltaMode===2?H*.4:1);
  magnify(cam.zoom*Math.exp(-clamp(d,-230,230)*(e.ctrlKey?.009:.00185)),...(pilot.following?[W*.5,H*.52]:localPoint(e)))
 },{passive:false});
 pane.addEventListener('keydown',e=>{
  if(!scene||e.target.closest('button,input,select')||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft')rotate(cam.yaw-.14,cam.pitch);
  else if(e.key==='ArrowRight')rotate(cam.yaw+.14,cam.pitch);
  else if(e.key==='ArrowUp')rotate(cam.yaw,cam.pitch+.1);
  else if(e.key==='ArrowDown')rotate(cam.yaw,cam.pitch-.1);
  else if(e.key===' ')play();else if(e.key==='+'||e.key==='=')magnify(cam.zoom*1.2);
  else if(e.key==='-')magnify(cam.zoom/1.2);else if(e.key==='Home')resetCamera();else return;
  e.preventDefault()
 });
 $('modelTop').onclick=()=>{
  if(!scene)return;
  if(top){
   const was=cam.beforeTop;
   top=false;cam.yaw=was?.yaw??scene.spec.yaw;cam.pitch=was?.pitch??scene.spec.tilt;
   choose(was?.floor??single);return
  }
  cam.beforeTop={floor:single,yaw:cam.yaw,pitch:cam.pitch};
  top=true;cam.yaw=0;cam.pitch=Math.PI/2;choose(single<0?scene.events[step].level:single)
 };
 $('modelReset').onclick=()=>{if(scene)resetCamera()};
 $('modelPan').onclick=()=>{if(scene){pan=true;buttons()}};
 $('modelIn').onclick=()=>{if(scene)magnify(cam.zoom*1.26)};
 $('modelOut').onclick=()=>{if(scene)magnify(cam.zoom/1.26)};
 $('buildingLevels').onclick=e=>{
  const t=e.target.closest('[data-model-level]');if(!t||!scene)return;
  const k=Number(t.dataset.modelLevel);
  if(k<0)resetCamera();else choose(k)
 };
 $('modelList').onclick=e=>{const t=e.target.closest('[data-model-spot]');if(t)jump(+t.dataset.modelSpot)};
 $('modelPrev').onclick=()=>jump(step-1);$('modelNext').onclick=()=>jump(step+1);$('modelPlay').onclick=play;
 $('modelSeek').oninput=e=>{if(!scene)return;pause();moveTo(+e.target.value/10000);queue(false)};
 $('buildingPins').addEventListener('click',()=>{foes?.visible(false);foes?.clear()});
 stage.addEventListener('pointerleave',()=>{deck?.point(-999,-999);foes?.point(-999,-999)});
 window.addEventListener('blur',clearInput);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();pause()}});
 new ResizeObserver(()=>resize()).observe(stage);
 return {open,close,dismiss:()=>foes?.dismiss()||deck?.dismiss(),current:()=>scene?scene.events[step]:null,enemy:()=>foes?.selected}
})();
