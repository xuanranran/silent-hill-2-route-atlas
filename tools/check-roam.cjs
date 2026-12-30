'use strict';
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..');
const box={console,localStorage:{getItem(){},setItem(){}},matchMedia(){return {matches:false}}};box.window=box;
vm.createContext(box);
for(const name of ['data','behaviour','study-index','study','nurse3d','patrol'])vm.runInContext(fs.readFileSync(path.join(dir,name+'.js'),'utf8'),box,{filename:name});
const {FieldRoutes:world,BOOK,FloorWander:roam,FieldPatrol:player,FieldSurvey:survey}=box;
const idmap=new Map(BOOK.points.map((p,id)=>[p.enc,id])),uniq=new Map(),never=new Set(),kinds={},places=new Map();
let motions=0,samples=0,loops=0,paused=0,visits=0,maxSpeed=0;
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const norm=(v,n)=>assert(v&&v.length===n&&v.every(Number.isFinite),'finite transform');
const row=(id,record,mid)=>{
 const p=BOOK.points[idmap.get(id)],type=p.symbol;
 const variant=record.styles?.[0]||({mandarin:'under',nurse:'nurse',lying:'lf',creeper:'creeper',mannequin:'doll',spider:'wall'})[type];
 return player.init({uid:id,id:idmap.get(id),pt:record.roam.points[0].p,p,entry:BOOK.encounters[id],type,variant,
  pose:variant==='under'?'under':'floor',yaw:0,clock:0},mid,null)
};
for(const [mid,layer] of Object.entries(world))for(const [id,c] of Object.entries(layer.entries)){
 if(c.sleepMode==='Never'){never.add(id);assert(!c.sleep)}
 if(!c.roam)continue;
 assert(!c.hold&&!c.sleep&&!c.event&&!c.stop&&!c.vehicle);
 assert(!c.roam.points.some(p=>p.enter!=null||p.vault!=null||p.rise||p.hide!=null));
 assert(c.roam.length>=163&&c.roam.clearance>=7.5);
 assert.deepEqual(c.roam.points[0].p,c.roam.points.at(-1).p);
 const q=row(id,c,mid),cycle=q.roaming;
 assert(cycle&&cycle.parts.length>0&&Number.isFinite(cycle.period));
 assert(Math.abs(cycle.walkLength-c.roam.length)<Math.max(2,c.roam.length*.012));
 assert(cycle.parts[0].kind==='move');
 if(!places.has(mid))places.set(mid,[]);
 places.get(mid).push(q);
 if(!uniq.has(id)){uniq.set(id,c.roam);kinds[c.roam.mode]=(kinds[c.roam.mode]||0)+1}
 else{
  const v=uniq.get(id);
  assert.deepEqual(v.points.map(p=>p.p.slice(0,2)),c.roam.points.map(p=>p.p.slice(0,2)));
  assert.equal(v.mode,c.roam.mode)
 }
 for(const s of cycle.parts){
  assert(box.BookStudy.index.has(s.code),String(s.code));
  assert(s.duration>0);
  if(s.kind==='turn')assert(Number.isFinite(s.change));
 }
 q.roamTime=0;q.roamRounds=0;
 const at=(dt,on=true,yaw=.21)=>player.sample(q,dt,on,false,0,yaw,.93,null,false);
 const initial=at(0);
 let last=initial,walked=0,t=0;const run=cycle.period*2;
 while(t<run-.0001){
  const dt=Math.min(63,run-t),now=at(dt);t+=dt;
  norm(now.at,3);norm(now.axes,9);assert(now.activeArea&&!now.ghost&&!now.gone);
  const d=distance(last.at,now.at);assert(d<83,'jump '+(q.id+1)+' '+d);samples++;
  if(dt>40)maxSpeed=Math.max(maxSpeed,d*1000/dt);
  walked+=d;last=now
 }
 assert(distance(initial.at,last.at)<.06,'loop seam '+(q.id+1));
 assert(walked>c.roam.length*1.85,'not walking '+(q.id+1));
 assert(distance(at(3100,false,-1.2).at,last.at)<.01,'paused');paused++;
 assert(distance(at(900,false,1.2).at,last.at)<.01,'camera motion');
 const physical=at(181);
 const again=row(id,c,mid),other=player.sample(again,0,true,false,0,-.25,1.2,null,false);
 assert(distance(physical.at,other.at)<.01,'lost contact on rebind '+(q.id+1));
 player.reset(q,'anchor');
 const anchor=player.sample(q,0,true,true,0,1,1,null,false);
 assert(!anchor.activeArea&&anchor.state==='初始位置');
 player.reset(q,'roam');assert(player.sample(q,0,true,true,0,1,1,null,false).activeArea);
 visits++;motions+=cycle.parts.length;loops+=2
}
assert.equal(uniq.size,117);assert.equal(never.size,26);
assert.equal(visits,149);assert.equal(kinds.links,36);
let scaled=0,contacts=0,pieces=0;
for(const [mid,rows]of places){
 if(!rows.some(q=>q.survey.roam.room))continue;
 for(let step=0;step<900;step++){
  const items=rows.map(q=>({q,movement:player.sample(q,100,true,false,0,.1,.92,null,false)}));
  const exact=items.map(v=>v.movement.at.slice());
  roam.separate(items,100);
  for(let i=0;i<items.length;i++){
   const item=items[i];norm(item.movement.at,3);
   const shift=distance(exact[i],item.movement.at);
   assert(shift<=36.01);
   if(shift>.2)scaled++;pieces++
  }
  for(let i=0;i<items.length;i++)for(let j=0;j<i;j++){
   const a=items[i],b=items[j];
   if(a.q.survey.roam.withIds?.includes(b.q.uid)&&distance(exact[i],exact[j])<45)contacts++;
  }
 }
}
assert(scaled>0&&contacts>0);
roam.set('event');
for(const rows of places.values())for(const q of rows)assert(!roam.valid(q,false));
roam.set('area');
assert(survey.strides.turns.nurse.length>4);
console.log('Continuous on-map patrols',{actors:uniq.size,locations:visits,motions,samples,loops,paused,kinds,maxSpeed:Math.round(maxSpeed),contacts,adjustments:scaled,neighbourSamples:pieces});
