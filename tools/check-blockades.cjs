'use strict';
// Validate floor and phase filtering independently from the browser.
// Original map and route coordinates are in 2048- and 800-unit space.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
assert(html.indexOf('blockades.js?v=540')>0&&html.indexOf('blockades.js?v=540')<html.indexOf('app.js?v=540'));
const ctx=vm.createContext({window:{}});
for(const f of ['data.js','routes.js','blockades.js'])vm.runInContext(read(f),ctx);
const {BOOK,PLATES}=ctx.window;
const layer=vm.runInContext('Blockades',ctx);
const flow=Function(read('flow.js')+';return RouteFlow')();
const sheet=PLATES.flatMap((p,i)=>[p,...(p.continuations||[])].map((page,j)=>[String(i+1)+(j?'-'+j:''),page]));
const pages=sheet.map(v=>v[1]),maps=new Map(BOOK.maps.map(m=>[m.id,m]));
const totals={native:0,rooms:0,streets:0,withoutWaves:0,controls:0,unique:0,indoor:0,outdoor:0,paired:0,routeFrames:0,indoorFrames:0,contacts:0};
const barriers=new Map();
const pairs=new Map();
function geometry(q){
 const [x,y,w,h]=q.box;
 const a=/^translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\) scale\(([-\d.]+) ([-\d.]+)\)/.exec(q.transform);
 assert(a||!q.transform,q.transform);
 const center=a?[+a[1],+a[2]]:[x+w/2,y+h/2],alpha=(a?+a[3]:0)*Math.PI/180;
 const sx=a?+a[4]:1,sy=a?+a[5]:1;
 const ends=q.src.endsWith('01_C_TB.webp')?[[12/512,.5],[500/512,.5]]:
  q.src.endsWith('02_A.webp')?[[.5,26/256],[.5,230/256]]:[[.5,30/256],[.5,234/256]];
 const points=ends.map(([u,v])=>{
  const dx=(u-.5)*w*sx,dy=(v-.5)*h*sy,c=Math.cos(alpha),s=Math.sin(alpha);
  return [(center[0]+c*dx-s*dy)/2.56,(center[1]+s*dx+c*dy)/2.56]
 });
 return {center,points}
}
const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
const crosses=(a,b,u,v)=>side(a,b,u)*side(a,b,v)<0&&side(u,v,a)*side(u,v,b)<0;
for(const m of BOOK.maps){
 const all=layer.resolve(m,null,null);
 assert.equal(all.count,(m.marks||[]).filter(q=>q.group==='Blocked').length,m.id);
 if(!all.count){totals.withoutWaves++;continue}
 totals.native++;totals.unique+=all.count;
 if(all.street){totals.streets++;totals.outdoor+=all.count}
 else{totals.rooms++;totals.indoor+=all.count}
 const names=new Set();
 for(const q of all.marks){
  assert(!q.objective&&!q.hiddenSlot&&q.opacity>0&&q.box[2]>0&&q.box[3]>0);
  assert(/Map_Marker_Blocked_(01_[AC]_TB|02_A)\.webp$/.test(q.src)&&fs.existsSync(path.join(root,q.src)));
  assert(!all.skip.has(q.name));
  for(const id of q.roadIDs||[q.name]){assert(!names.has(id));names.add(id);totals.controls++}
  const {center,points}=geometry(q);
  assert(center[0]>=0&&center[1]>=0&&center[0]<m.width&&center[1]<m.height,m.id+' '+q.name);
  barriers.set(q,points);
  if(!all.street)for(const other of m.marks){
   if(!['Path','Opened','OneWay'].includes(other.group))continue;
   const [x,y]=geometry(other).center;
   if(Math.hypot(center[0]-x,center[1]-y)>5)continue;
   assert(all.skip.has(other.name),m.id+' pair under wave '+q.name);
   pairs.set(q,other);totals.paired++
  }
 }
}
const states=new Map();
for(const [i,[ref,p]]of sheet.entries()){
 const m=maps.get(p.mid),active=layer.resolve(m,p,ref);
 states.set(ref,active);
 if(!active.marks.length)continue;
 totals.routeFrames++;if(!active.street)totals.indoorFrames++;
 const raw=layer.resolve(m,p,ref,true),extra=layer.resolve(m,p,ref,false,'full');
 assert.equal(raw.count,active.marks.length,ref);assert.equal(raw.skip.size,0);
 assert.equal(extra.count,active.street?active.count:raw.count);
 assert.equal(active.count,active.marks.filter(q=>!active.skip.has(q.name)).length);
 for(const name of active.skip)assert(m.marks.some(q=>q.name===name),ref+' missing '+name);
 for(const q of active.marks){
  if(pairs.has(q))assert(active.skip.has(q.name)||active.skip.has(pairs.get(q).name),ref+' pair '+q.name);
  if(active.skip.has(q.name))continue;
  const bar=barriers.get(q);
  assert(!p.path.slice(1).some((b,j)=>crosses(...bar,p.path[j],b)),ref+' passes '+q.name)
 }
 for(const k of [.2,.32,.425,.73,1,1.51,2.25,5,16])for(const gap of [7.3,8.6]){
  const project=([x,y])=>[x*k,y*k];
  const {route}=flow.track(pages,i,project,gap,m.marks);
  for(const q of active.marks){
   if(active.skip.has(q.name))continue;
   const [a,b]=barriers.get(q).map(project);
   assert(!route.some(t=>crosses(a,b,t.a,t.b)),ref+' lane crosses '+q.name+' at '+k);
   totals.contacts++
  }
 }
}
assert.equal(totals.controls,455);assert.equal(totals.unique,453);assert.equal(totals.native,41);
assert.equal(totals.indoor,357);assert.equal(totals.rooms,36);assert.equal(totals.outdoor,96);
assert.equal(totals.paired,13);assert.equal(totals.withoutWaves,28);assert.equal(totals.routeFrames,146);assert.equal(totals.indoorFrames,127);
assert.equal(states.get('25').count,22);assert.equal(states.get('25').marks.length,24);
function shown(ref,name){
 const s=states.get(ref);assert(s.marks.some(m=>m.name===name),ref+' '+name);return !s.skip.has(name)
}
for(const [name,before,after] of [
 ['BC_F2_Blockade_Traversal_Disgust','29','30'],['BC_F2_Entrance_Door_Terrace_212_Blocked','26','32'],
 ['BC_F3_BLOCKED_Door','28','27'],['BC_F1_BLOCKED_BF','33','31'],['BLOCKEDPATH_FEAR','60','61'],
 ['Gen_BLOCKED_PATH_3','76','76-1'],['Broken_path','86','86-1'],['BLOCKED_PATH','89','92-1'],
 ['BLOCKED_PATH_3','100','98'],['DOUBLE_DOORS_3_CONFERENCE_BLOCKED','116','125']
])assert(!shown(before,name)&&shown(after,name),name);
assert(shown('25','BC_F2_BLOCKED_Corridor_D_01')&&shown('25','BC_F2_RedDoors')&&shown('25','BC_F2_BLOCKED_Door_206'));
console.log(JSON.stringify(totals));
