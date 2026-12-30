'use strict';
// Regression tests run without the local motion bank or a browser. The
// optional browser cache is verified separately against the user's sources.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const sandbox=vm.createContext({console,matchMedia:()=>({matches:false}),localStorage:{getItem(){},setItem(){}}});
sandbox.window=sandbox;
for(const n of ['data','routes','behaviour','study-index','study','nurse3d','patrol'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),sandbox,{filename:n});
const {BOOK,PLATES,FieldSurvey:lib,FieldRoutes:tables,FieldPatrol:player,BookStudy:study}=sandbox;
const registry=new Map(BOOK.points.filter(p=>p.enc).map(p=>[p.enc,p]));
const move=new Set(),hiding=new Map(),loop=new Set(),exits=new Set(),room=new Set(),tested=new Set();
const sunrise=BOOK.points[1272].enc;
let checks=0;
function ensureVector(v,n=3){assert(v&&v.length===n&&v.every(Number.isFinite))}
const contents=JSON.stringify(tables);
assert(!/(?:SHProto|PersistentLevel|\\Users\\|\.uasset|\.ueanim|\.uemodel)/i.test(contents));
for(const [floor,area]of Object.entries(tables)){
 const ids=new Set();
 for(const v of area.extra){assert(!ids.has(v[0]));ids.add(v[0]);assert.equal(v[1],0)}
 for(const [uid,t] of Object.entries(area.entries)){
  const entry=BOOK.encounters[uid],symbol=registry.get(uid).symbol;
  assert(entry&&!entry.inactive,uid+' cannot be reactivated by a path');
  if(t.hides){
   hiding.set(uid,Math.max(hiding.get(uid)||0,t.hides.length));
   for(const h of t.hides){ensureVector(h.at);if(h.sequence!=null&&lib.local)assert(study.index.has(h.sequence))}
   assert(t.hides.filter(v=>v.role==='first').length<=1)
  }
  if(!t.points)continue;
  assert(!t.hold);move.add(uid);
  for(const p of t.points){
   ensureVector(p.p);ensureVector(p.normal);
   assert(Math.abs(Math.hypot(...p.normal)-1)<.002,uid+' contact plane');
   if(p.enter!=null&&lib.local)assert(study.index.has(p.enter));
   if(p.hide!=null)assert(t.hides?.[p.hide])
  }
  if(t.loop!=null){
   assert(!t.once&&t.loop>0&&t.loop<t.points.length-1);
   assert.deepEqual(t.points[t.loop].p,t.points.at(-1).p);
   loop.add(uid)
  }
  if(t.stop==='退场'){assert(!t.loop);exits.add(uid)}
  if(t.roomPath){
   const other=tables[t.roomPath].entries[uid].points;
   assert.equal(other.length,t.points.length);
   for(const [i,q]of t.points.entries())assert.deepEqual(q.p.slice(0,2),other[i].p.slice(0,2));
   room.add(uid)
  }
  for(const b of t.trips||[])ensureVector(b,8);
  for(const [i,boxes]of t.checkpoints||[]){
   assert(i>0&&i<=t.points.length);
   for(const b of boxes)ensureVector(b,8)
  }
  const base={lying:'lf',mannequin:'doll',creeper:'creeper',spider:'wall',nurse:'nurse',pyramid:'sword',mandarin:entry.under?'under':'over'}[symbol];
  const q={uid,pt:t.points[0].p,entry,type:symbol,variant:t.styles?.[0]||base,yaw:0,pose:'floor',clock:0};
  player.init(q,floor,null);
  if(t.low&&symbol==='lying')assert.equal(q.pose,'crawl');
  assert(q.timeline?.end>0&&Number.isFinite(q.timeline.end),floor+' '+uid);
  player.reset(q,'play');
  for(let j=0;j<=9;j++){
   const now=player.sample(q,j?q.timeline.end/9:0,true,true,0,-.64,.82,null,false);
   ensureVector(now.at);
   if(now.axes)ensureVector(now.axes,9);
   assert(!now.gone||t.stop==='退场');
   checks++
  }
  const paused=player.sample(q,1000,false,true,0,0,1,null,false);
  const same=player.sample(q,2000,false,true,0,0,1,null,false);
  assert.deepEqual(paused.at,same.at);
  tested.add(symbol)
 }
}
const first=tables.LakeviewHotel_OW_2F.entries[sunrise];
assert.equal(first.points.length,4);
assert(first.once&&!first.loop);
assert.equal(first.stop,'退场');
assert.deepEqual(Array.from(first.points,n=>n.p[2]),[0,2.7,344.8,473.3]);
assert(first.points[2].normal[2]<-.98&&first.points[3].normal[1]<-.98);
assert(PLATES[106].foes.some(r=>r[0]===sunrise));
for(const r of PLATES.slice(107,109)){
 assert(!r.foes.some(v=>v[0]===sunrise));
 assert(!r.foeSections?.some(x=>x.ids.includes(sunrise)))
}
const hotel=tables.LakeviewHotel_OW_2F.entries;
const chase=PLATES[108].foes.filter(([id])=>hotel[id]?.event==='return');
assert.equal(chase.length,4);
assert(chase.every(([uid])=>hotel[uid].serial.length===2));
assert(tables.Street_Neely.entries[BOOK.points[1054].enc].vehicle.roof.length>=3);
assert(tables.BlueCreek_2F.entries[BOOK.points[900].enc].hides[0].label==='低伏');
assert.equal(BOOK.points.filter(q=>q.enc&&!BOOK.encounters[q.enc].inactive).length,496);
if(lib.local){
 assert.equal(study.index.size,1320);
 assert.equal(lib.clips.reduce((s,v)=>s+v[4],0),91721);
 for(const [id]of lib.clips)assert(fs.existsSync(path.join(root,'assets/study/move/m'+id+'.js')));
 assert.equal(Object.keys(lib.extra).length,6)
}
assert.deepEqual([move.size,loop.size,hiding.size,exits.size,room.size],[244,23,196,8,14]);
const special=tables.Street_Neely.entries[BOOK.points[1047].enc];
assert.equal(special.event,'laundry');assert.deepEqual(Array.from(special.delay),[3,8]);assert.equal(special.checkEvery,.3);
assert(special.points.some(q=>q.vault===437)&&special.points.some(q=>q.rise));
assert.equal(lib.gait[1151][0],80);
for(const [id,[speed,keys]]of Object.entries(lib.gait)){
 assert(speed>0&&keys[0]===0&&keys.at(-1)===10000&&keys.every((x,j)=>!j||x>=keys[j-1]),id)
}
const hidden=[...hiding.values()].reduce((a,b)=>a+b,0);assert.equal(hidden,931);
console.log('Actor departures, floor alignment, action points, gated spawns and pause', {tests:checks,types:tested.size,paths:move.size,loops:loop.size,covered:hiding.size,hidden});
