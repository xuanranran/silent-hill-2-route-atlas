'use strict';
// Verify every referenced panel in isolation from the GPU. The regular reader
// may lazily load chapters in any order, so each group must carry its own axes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const base=path.resolve(__dirname,'..');
const source=f=>fs.readFileSync(path.join(base,f),'utf8').replace(/^\uFEFF/,'');
const script=source('walk.js').replace(/\r\n/g,'\n');
const readTable=name=>JSON.parse(script.split(' const '+name+'=')[1].split(';\n')[0]);
const doorSource=script.slice(script.indexOf('window.DoorGeometry='),script.indexOf('\n})();',script.indexOf('window.DoorGeometry='))+6);
const tables=readTable('table'),lifts=readTable('lifts');
const files=[...fs.readdirSync(path.join(base,'assets/3d')).map(s=>'assets/3d/'+s),'assets/world/day.js','assets/world/night.js'];
let panels=0,leaves=0,liftCount=0,doors=0,fittings=0,verified=0,hidden=0;
const distinct=new Set(),chapterSets=new Set();
for(const f of files){
 const sandbox=vm.createContext({window:{WALK_FLOORS:{}},atob});
 vm.runInContext(source(f),sandbox);vm.runInContext(doorSource,sandbox);
 const W=sandbox.window;
 const keys=f.includes('/world/')?[path.basename(f,'.js')]:Object.keys(Object.values(W.WALK_FLOORS)[0].floors);
 const sourcePackets=W.SHMeasure||{axes:{},shapes:{}};
 const sizeByKey=new Map();
 for(const [tag,b64]of Object.entries(sourcePackets.shapes)){
  const buffer=Buffer.from(b64,'base64');
  const n=buffer.readUInt16LE(),length=buffer.readUInt16LE(2);
  assert.equal(n*10+length*2+4,buffer.length);assert(n&&length&&length%3===0);
  for(let k=0;k<length;k++)assert(buffer.readUInt16LE(4+10*n+2*k)<n,'component index');
  for(let k=0;k<n;k++)assert([300,301,302].includes(buffer.readUInt16LE(4+10*k+8)),'unknown panel surface');
  sizeByKey.set(tag,length);
  distinct.add(tag)
 }
 for(const k of keys){
  const duplicate=chapterSets.has(k);
  const hw=Array.from(tables[k]||[],row=>row[13]).filter(a=>a?.doors?.length);
  if(!duplicate)for(const x of hw)doors+=x.doors.length;
  for(const stop of lifts[k]||[]){
   assert(stop.measured&&[2,4].includes(stop.measured.length),'missing elevator opening '+k);
   const sides=stop.measured.map(u=>u.rail[0]*stop.normal[1]-u.rail[1]*stop.normal[0]);
   assert(sides.every(Number.isFinite));
   assert(Math.max(...sides)>=0&&Math.min(...sides)<=0);
   hw.push({doors:stop.measured});
   liftCount++;leaves+=stop.measured.length
  }
  if(!hw.length)continue;
  chapterSets.add(k);
  for(const h of hw)for(const token of h.doors){
   const packet=sourcePackets.axes[token.sample];
   assert(packet?.length,'missing chapter-local leaf '+k+' '+token.sample);
   if(!duplicate)fittings+=packet.length-1;
   let length=0;
   for(const [name,...m]of packet){
    assert(sizeByKey.has(name),'missing shape '+name+' in '+f);
    length+=sizeByKey.get(name);
    assert(m.length===12&&m.every(Number.isFinite))
   }
   for(const fraction of [0,.43,1]){
    const data=W.DoorGeometry.make([{native:{doors:[token]},fraction,x:0,y:0,z:0}]);
    const pose=W.DoorGeometry.pose(token,fraction);
    if(!pose){assert.equal(data.v.length,0);if(!duplicate)hidden++;continue}
    assert.equal(data.v.length,5*length,'source mesh fallback '+k);
    for(let j=0;j<data.v.length;j+=5){
     const x=data.v[j],y=data.v[j+1],z=data.v[j+2];
     assert(Number.isFinite(x+y+z)&&Math.abs(x-pose.x)<2000&&Math.abs(y-pose.y)<2000&&Math.abs(z-pose.z)<1500,'invalid transformed hinge');
     assert([300,301,302].includes(data.v[j+3]))
    }
    if(!duplicate)verified++
   }
   if(!duplicate)panels++
  }
 }
}
assert.equal(doors,1068);assert.equal(liftCount,14);assert.equal(leaves,50);
assert.equal(fittings,1205);assert.equal(panels,doors+leaves);
assert.equal(verified+hidden,panels*3);
const all=Object.assign(...fs.readdirSync(path.join(base,'assets/3d')).map(n=>{
 const w={WALK_FLOORS:{}};vm.runInNewContext(source('assets/3d/'+n),{window:w});
 const page=Object.values(w.WALK_FLOORS)[0];
 return Object.fromEntries(page.sections.map(t=>[t.key,t]))
}));
for(const [key,end]of [['73-1',-11400],['103',-795],['130-4',1353],['130-5',2516],['67-3',0]])assert.equal(all[key].nodes.at(-1)[2],end,key);
assert.equal(all['67-3'].nodes[0][2],800);
assert.equal(all['130-4'].nodes.at(-1)[2],all['130-5'].nodes[0][2]);
assert(source('figure-stage.js').includes('trimPlane')&&source('scene3d.js').includes('trimPlane'));
console.log({doorViews:chapterSets.size,panels,doors,liftCount,leaves,fittings,shapes:distinct.size,verified,hidden});
