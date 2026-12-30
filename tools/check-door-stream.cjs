'use strict';
// Reconstruct updates as bufferSubData applies them and compare the full
// Float32 payload, not only the bounds. Includes an opening and a reverse.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..'),text=f=>fs.readFileSync(path.join(dir,f),'utf8'),source=text('walk.js');
const read=name=>JSON.parse(source.split(' const '+name+'=')[1].split(';\n')[0]);
const tables=read('table'),lifts=read('lifts');
const library=source.slice(source.indexOf('window.DoorGeometry='),source.indexOf('\n})();',source.indexOf('window.DoorGeometry='))+6);
let groups=0,checks=0,updates=0,uploaded=0,all=0;
const windows=new Set();
for(const f of [...fs.readdirSync(path.join(dir,'assets/3d')).map(x=>'assets/3d/'+x),'assets/world/day.js','assets/world/night.js']){
 const env=vm.createContext({window:{WALK_FLOORS:{}},atob});
 vm.runInContext(text(f),env);vm.runInContext(library,env);
 const W=env.window,keys=f.includes('/world/')?[path.basename(f,'.js')]:Object.keys(Object.values(W.WALK_FLOORS)[0].floors);
 for(const k of keys){
  const list=(tables[k]||[]).map(row=>({native:row[13],x:row[0],y:row[1],z:row[2],fraction:0})).filter(r=>r.native?.doors?.length);
  for(const q of lifts[k]||[])list.push({native:{doors:q.measured},x:0,y:0,z:0,fraction:0});
  if(!list.length||windows.has(k))continue;
  windows.add(k);groups++;
  let previous=W.DoorGeometry.make(list);
  assert.equal(previous,W.DoorGeometry.make(list,previous));
  const choices=[0,list.length-1].filter((n,i,a)=>!i||a[0]!==n);
  for(const i of choices){
   for(const f of [.35,.78,1,.5,0]){
    list[i].fraction=f;
    const result=W.DoorGeometry.make(list,previous),exact=W.DoorGeometry.make(list);
    const data=Buffer.from(exact.v.buffer,exact.v.byteOffset,exact.v.byteLength);
    const updated=Buffer.from(result.v.buffer,result.v.byteOffset,result.v.byteLength);
    assert(updated.equals(data),k+' vertex values');assert.deepEqual(result.parts,exact.parts);
    all+=data.length;
    if(previous===result){checks++;continue}
    if(result.prior===previous.stamp){
     const gl=previous.v.slice();
     for(const [offset,size]of result.changes){gl.set(result.v.subarray(offset,offset+size),offset);uploaded+=size*4}
     assert(Buffer.from(gl.buffer).equals(data),k+' GPU range');updates++
    }else uploaded+=data.length;
    previous=result;checks++
   }
  }
 }
}
assert(groups>60&&checks>500&&updates>100&&uploaded<all);
console.log('Door geometry',groups,'areas,',checks,'checks,',updates,'incremental uploads,',uploaded,'of',all,'bytes')
