'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),text=n=>fs.readFileSync(path.join(root,n),'utf8'),env=vm.createContext({window:{WALK_FLOORS:{}}});
for(const k of ['data','routes','flow','pilot3d','wayfinder'])vm.runInContext(text(k+'.js'),env);
const {BOOK,PLATES,AtlasPilot,WALK_FLOORS}=env.window;
const raw=JSON.stringify([BOOK,PLATES]);
env.AtlasPilot=AtlasPilot;
const script=text('walk.js');
for(const name of ['RouteSpaces','ThroughBuilding','DoorGeometry']){
 const start=script.indexOf('window.'+name+'='),end=script.indexOf('\n})();',start);
 assert(start>=0&&end>start);
 vm.runInContext(script.slice(start,end+6),env);env[name]=env.window[name]
}
vm.runInContext('const byStep=(i,j)=>j?window.PLATES[i].continuations[j-1]:window.PLATES[i];'+script.slice(script.indexOf(' const clamp=(x,lo,hi)'),script.indexOf(' let model=null')),env);
const readModel=env.compile;
const ids=new Set(),route=new Map(),points=new Set(),marks=new Set(),stamps=new Set(),extras=AtlasPilot.additions;
const names=new Map(BOOK.points.map((p,i)=>[p.enc,i]));
let events=0,phases=0,foes=0,alternates=0,roomCount=0,ward=0;
for(const f of fs.readdirSync(path.join(root,'assets/3d'))){
 vm.runInContext(text('assets/3d/'+f),env);
 const guide=AtlasPilot.decorate(WALK_FLOORS[f.slice(0,-3)]);
 assert.equal(guide,AtlasPilot.decorate(WALK_FLOORS[f.slice(0,-3)]));
 for(const [id,floor]of Object.entries(guide.floors)){
  ids.add(id);const localSeen=new Set();
  for(const [p] of floor.pins)points.add(p);
  for(const [uid,slot,x,y,h,,,,,,,pose] of floor.actors){
   assert(!localSeen.has(uid+'/'+slot));localSeen.add(uid+'/'+slot);if(!floor.street&&!floor.local&&!floor.structure)assert(!stamps.has(uid+'/'+slot));stamps.add(uid+'/'+slot);
   const record=extras[uid]||BOOK.encounters[uid];assert(record&&!record.inactive);
   assert([x,y,h].every(Number.isFinite));assert([x,y].every((v,i)=>v>floor.bounds[i]-600&&v<floor.bounds[i+2]+600));
   assert(fs.existsSync(path.join(root,'assets/portraits/'+pose+'.js')));
   if(slot)alternates++;else marks.add(uid)
  }
 }
 for(const stage of guide.sections){
  assert(!route.has(stage.key),stage.key+' duplicate');route.set(stage.key,stage);
  const q=readModel(stage),p=q.p;assert.equal(stage.ix.length,p.path.length);
  assert(stage.nodes.length===stage.clearance.length+1&&stage.ix.at(-1)===stage.nodes.length-1);
  assert(stage.ix.every((t,j)=>!j||t>stage.ix[j-1]));
  assert(q.total>0&&q.events.every((v,i)=>Number.isFinite(v.at)&&(!i||v.at>q.events[i-1].at)),stage.key+' events did not advance');
  assert.equal(new Set(p.foes.map(t=>t[0])).size,p.foes.length);
  const scope=stage.spaces?.map(s=>s.mid)||[stage.mid];
  for(const [uid,slot]of p.foes)assert(scope.some(mid=>guide.floors[mid].actors.some(q=>q[0]===uid&&q[1]===slot)),stage.key+' '+uid+'/'+slot);
  events+=q.events.length;phases+=p.foeSections?.length||0;foes+=p.foes.length;
  if(stage.yard){assert.equal(p.foes.length,13);ward++}
  if(stage.key==='64'){
   assert(p.foeSections[2].ids.length===1&&p.tags[6].note.includes('货架'));
   assert(stage.nodes.some(([x,y])=>y>2040&&x<0))
  }
  if(stage.key==='67-3')assert.deepEqual(Array.from(p.foeSections,k=>k.ids.length),[0,1]);
  if(stage.key==='67-4')assert.equal(p.foes.length,0);
  if(stage.key==='87'||stage.key==='87-1')assert.equal(p.foes.length,0)
 }
}
assert.equal(raw,JSON.stringify([BOOK,PLATES]));
// Overlapping street and detail views may refer to the same underlying actor.
assert.deepEqual([ids.size,route.size,events,phases,foes,ward],[129,248,1601,91,603,2]);
for(const p of PLATES.flatMap((q,i)=>[String(i+1),...(q.continuations||[]).map((s,j)=>(i+1)+'-'+(j+1))]))assert(route.has(p),p);
for(const [site,n]of [['saul',3],['motel',2],['theater',2]])for(let i=0;i<n;i++)assert(ids.has('town-'+site+'-'+i));
assert.equal(ids.size,129);
assert.deepEqual([...Object.keys(env.window.Wayfinder.plans)].sort(),[...ids].sort());
const branches=[...route.values()].filter(q=>!!q.back);
assert.equal(branches.length,63);
for(const branch of branches){
 const source=route.get(branch.back);assert(source&&source.street&&source.sites.some(row=>row[0]===branch.key));
 assert(branch.branch===10&&branch.local||branch.branch===20&&branch.key.endsWith('-garage'));
}
const west=route.get('69'),east=route.get('71');
assert.deepEqual([...west.nodes[17]].slice(0,2),[-43453,43649]);
assert.deepEqual([...west.nodes[29]].slice(0,2),[-40988,49922]);
assert.deepEqual([...east.nodes[13]].slice(0,2),[-14894.1,29510.44]);
for(const stage of [west,east])assert(stage.nodes.every(q=>Number.isFinite(q[2]))&&stage.nodes.some(q=>Math.abs(q[2])>.1));
assert.equal(east.stops[0].i,east.tags[3].i);
assert.equal(PLATES[71].foes.length,0);assert.equal(route.get('72-garage').foes.length,0);
assert.deepEqual(Array.from(route.get('10').up,q=>q[2]),['索尔街公寓 2F','索尔街公寓 3F']);
const quantities={levels:ids.size,sections:route.size,stops:events,phases,pins:points.size,actors:marks.size,locations:stamps.size};
let points3d=0,triangles=0,structures=0,references=0,bearings=0,streets=0,sites=0,bytes=0;
const files=fs.readdirSync(path.join(root,'assets/scene'));
assert.equal(files.length,ids.size);assert(!fs.existsSync(path.join(root,'assets/surface')));
// Exercise the exact decode routines shipped with the browser version.
const runtime=text('scene3d.js');
const codec=runtime.split('// BEGIN ATLAS DECODER')[1].split('// END ATLAS DECODER')[0];
const unpack=vm.runInThisContext('(()=>{'+codec+';return {unpackAtlas,unpackTerrain}})()');
const coverage=new Map(),extra=new Set(),allStreetMaterials=new Set();
const regions=fs.readdirSync(path.join(root,'assets/region')).sort();
const packetIDs=[...ids];
for(const world of ['day','night']){
 const deck={window:{}};
 vm.runInNewContext(text('assets/world/'+world+'.js'),deck);
 const meta=deck.window.Valleys[world];
 for(const [parent,segments] of Object.entries(meta.tiles)){
  assert(ids.has(parent));
  for(const [i,[id,...bounds]]of segments.entries()){
   assert.equal(id,parent+'__'+(i+1));assert(!extra.has(id));
   assert(bounds.length===6&&bounds.every(Number.isFinite));
   const list=meta.partsBounds[id]||[bounds];
   for(const r of list)assert(r.length===6&&r.every(Number.isFinite));
   extra.add(id);packetIDs.push(id);coverage.set(id,{bounds,list})
  }
 }
}
assert.deepEqual([...extra].sort().map(k=>k+'.js').sort(),regions);
for(const id of packetIDs){
 let packet;
 const data=text('assets/'+(extra.has(id)?'region':'scene')+'/'+id+'.js');
 assert(!/file:\/\/|SHProto|PersistentLevel|http:|data:image/.test(data));
 vm.runInNewContext(data,{window:{SceneAtlas:{register:(...a)=>packet=a}}});
 assert.equal(packet[0],id);assert.equal(packet[3],1);
 const meta=packet[1],bytes0=z.inflateSync(Buffer.from(packet[2],'base64'),{maxOutputLength:64000000});
 const b=Buffer.from(unpack.unpackAtlas(meta,bytes0));
 assert(data.length<14500000,'single view payload too large '+id);
 assert(b.length<64000000,'single decoded view too large '+id);
 if(extra.has(id)){
  const {bounds,list}=coverage.get(id);
  assert.equal((meta.length-17)/10,list.length);
  for(let j=17,n=0;j<meta.length;j+=10,n++){
   const [x,y,z,r,d,h]=meta.slice(j+2,j+8);
   assert(bounds[0]<=x&&bounds[1]<=y&&bounds[2]>=r&&bounds[3]>=d&&bounds[4]<=z&&bounds[5]>=h,id);
   assert.deepEqual(Array.from(list[n]),[x,y,r,d,z,h],id)
  }
 }

 const [family,x,y,l,t,w,h,d,n,p,count,schema,bearing,city,site,stride]=meta;
 assert(meta.every(Number.isFinite)&&family>=0&&family<12&&w>0&&h>0&&w*h<900000&&d>0&&n>0&&p>0&&p%3===0&&stride===8,id+' geometry');
 const width=n<65536?2:4;
 const start=n*stride+p*width;
 assert.equal(b.length,start+(meta[16]?2:6)*w*h,id+' surface fields');
 if(!meta[16]){
  for(let index=start+2*w*h+2;index<b.length;index+=4)assert(b[index]>0&&b[index]<=19,id+' unknown floor');
 }
 const kinds=new Set();let measured=0,role=-1;
 for(let j=0;j<p;j++){
  const v=b.readUIntLE(n*stride+j*width,width);assert(v<n);
  const kind=b[v*stride+6];
  if(kind>=128){
    const group=kind<192?0:kind<224?1:kind<240?2:3;
    if(j%3===0)role=group;else assert.equal(role,group,id+' inconsistent surface flags');
    if(group>=2)assert.equal(id,'LakeviewHotel_OW_2F','unexpected puzzle mesh');
    measured++;
  }else{
    assert(kind<92||kind===127||meta[16]===1&&kind<=126,id+' unregistered material '+kind);
    if(j%3===0)role=-1;else assert.equal(role,-1,id+' mixed formats');
  }
  kinds.add(kind);
 }
 if(!meta[16])assert(measured>0,id+' missing measured components');
 if(id.startsWith('Street_')||meta.length>17){
   assert.equal(meta[16],id.startsWith('Street_')?1:0);assert.equal((meta.length-17)%10,0);
   let pos=0;
   for(let k=17;k<meta.length;k+=10){
    const [start,count,x0,y0,z0,x1,y1,z1,partial,pass]=meta.slice(k,k+10);
    assert(start===pos&&count>0&&count%3===0&&x0<=x1&&y0<=y1&&z0<=z1&&(partial===0||(['LakeviewHotel_OW_1F','LakeviewHotel_OW_EF','LakeviewHotel_OW_GF','LakeviewHotel_OW_BF','LakeviewHotel_OW_VF','Scene_Catwalk','Scene_UpperLanding','Toluca_Prison_OW_1F_Main','Toluca_Prison_OW_1F_Serpent','Toluca_Prison_OW_1F_Boar'].includes(id)&&[-3,-5,-6,-7].includes(partial))||id==='BlueCreek_2F'&&[1,2,4,8,16,32,64,128,256].includes(partial))&&[0,1,2].includes(pass));pos+=count
   }
   assert.equal(pos,p);
   if(id==='BlueCreek_2F')assert.deepEqual(Array.from(new Set(Array.from(meta).filter((q,i)=>i>=25&&(i-25)%10===0))).sort((a,b)=>a-b),[0,1,2,4,8,16,32,64,128,256]);
  }
 if(id.startsWith('Street_'))for(const k of kinds)allStreetMaterials.add(k);
 if(id==='Scene_ColdStore')assert(kinds.has(72));
 if(id==='Scene_Final')assert(kinds.has(63));
 if(id==='Labyrinth_MainArea')assert(kinds.has(71));
 if(id==='Scene_Crossing')assert.equal(bearing,1);
 if(id.startsWith('Street_'))assert.equal(city,1);
 points3d+=n;triangles+=p/3;structures+=count;references+=schema;bearings+=bearing;streets+=extra.has(id)?0:city;bytes+=data.replace(/\r\n/g,'\n').length;
 if(id.startsWith('Place_'))sites++
}
for(const k of [1,2,11,16,20,44,45,46,47,48,64,65,66,69,70,73,74,75,79,92,93,94,99,100,102,103,104,105,106,107,114,116,124,125,127])assert(allStreetMaterials.has(k),'missing street kind '+k);
assert.deepEqual([streets,sites,references,bearings],[14,42,9,1]);
// A per-world continuous surface, independent of packet position and the
// old day/night base colour. Keep all three numeric fields bounded in cm.
let totalPlacement=0,waterCells=0;
for(const day of ['day','night']){
 const source=text('assets/world/'+day+'.js'),env={window:{}};
 assert(!/file:\/\/|SHProto|PersistentLevel|https?:\/\/|data:image|\.uasset/.test(source));
 vm.runInNewContext(source,env);
 const desc=env.window.Valleys[day];
 const {header,count}=desc.layer;
 assert(!desc.plants&&!desc.packed);
 vm.runInNewContext(text('assets/world/'+day+'-terrain.js'),env);
 const data=desc.packed;
 const [x,y,step,nx,ny]=header;
 assert(header.length===5&&header.every(Number.isFinite)&&step>0);
 assert(nx>=1&&ny>=1&&nx*ny<=8400000&&nx<=4096&&ny<=4096);
 assert(data.length<=9000000);
 const unpacked=unpack.unpackTerrain([nx*ny,count],z.inflateSync(Buffer.from(data,'base64'),{maxOutputLength:nx*ny*4+40*count}));
 const mask=new Uint8Array(unpacked,0,nx*ny*4),trunks=new Int32Array(unpacked,nx*ny*4);
 desc.plants=Array.from({length:count},(_,i)=>Array.from(trunks.subarray(i*10,i*10+10)));
 assert.equal(mask.length,nx*ny*4);
 assert(desc.patches.every(([key,x,y,r,b,z,h])=>ids.has(key)&&x<r&&y<b&&z<h));
 assert.equal(new Set(desc.patches.map(p=>p[0])).size,day==='day'?12:2);
 assert(desc.plants.every(q=>q.length===10&&q.every(Number.isFinite)&&q[3]>0&&q[4]>0&&q[5]>=1&&q[5]<=5));
 assert.equal(desc.plants.length,new Set(desc.plants.map(q=>q.slice(0,3).join(','))).size);
 totalPlacement+=desc.plants.length;
 for(let i=3;i<mask.length;i+=4)if(mask[i]>168)waterCells++
}
assert(totalPlacement>3900&&waterCells>12000);
assert.equal(triangles,59891438);
assert.equal(structures,235154);
assert.equal(totalPlacement,25101);
assert.equal(bytes,250304277);
assert.equal(points3d,43277390);
assert(bytes<280000000);
assert.throws(()=>unpack.unpackAtlas([0,0,0,0,0,1,1,1,3,3,0,0,0,0,0,8],new Uint8Array(32).fill(1)));
assert.throws(()=>unpack.unpackTerrain([12,1],new Uint8Array(11)));

const shader=text('scene3d.js');
assert(shader.includes('drawArraysInstanced')&&shader.includes('DEPTH_COMPONENT24')&&shader.includes('SceneAtlas')&&shader.includes('DecompressionStream'));


const index=text('index.html'),app=text('app.js');
assert(app.includes('wayfinder.js')&&app.includes('scene3d.js')&&!text('scene3d.js').includes('assets/surface/'));
assert(!/<script src="(?:scene3d|pilot3d|walk|assets\/scene|wayfinder)/.test(index));
assert(text('pilot3d.js').includes('立体场景')&&!text('pilot3d.js').includes('原生材质'));
console.log({...quantities,regions:extra.size,points3d,triangles,structures,bytes,streets,sites,references,bearings});
