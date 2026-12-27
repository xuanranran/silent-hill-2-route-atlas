'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),text=n=>fs.readFileSync(path.join(root,n),'utf8'),env=vm.createContext({window:{WALK_FLOORS:{}}});
for(const k of ['data','routes','flow','pilot3d'])vm.runInContext(text(k+'.js'),env);
const {BOOK,PLATES,AtlasPilot,WALK_FLOORS}=env.window;
const raw=JSON.stringify([BOOK,PLATES]);
env.AtlasPilot=AtlasPilot;
const script=text('walk.js');
vm.runInContext('const byStep=(i,j)=>j?window.PLATES[i].continuations[j-1]:window.PLATES[i];'+script.slice(script.indexOf(' const clamp='),script.indexOf(' let model=null')),env);
const readModel=env.compile;
const ids=new Set(),route=new Map(),points=new Set(),marks=new Set(),stamps=new Set(),extras=AtlasPilot.additions;
const names=new Map(BOOK.points.map((p,i)=>[p.enc,i]));
let events=0,phases=0,foes=0,alternates=0,roomCount=0,ward=0;
for(const f of fs.readdirSync(path.join(root,'assets/3d'))){
 vm.runInContext(text('assets/3d/'+f),env);
 const guide=AtlasPilot.decorate(WALK_FLOORS[f.slice(0,-3)]);
 assert.equal(guide,AtlasPilot.decorate(WALK_FLOORS[f.slice(0,-3)]));
 for(const [id,floor]of Object.entries(guide.floors)){
  ids.add(id);
  for(const [p] of floor.pins)points.add(p);
  for(const [uid,slot,x,y,h,,,,,,,pose] of floor.actors){
   assert(!stamps.has(uid+'/'+slot));stamps.add(uid+'/'+slot);
   const record=extras[uid]||BOOK.encounters[uid];assert(record&&!record.inactive);
   assert([x,y,h].every(Number.isFinite));assert([x,y].every((v,i)=>v>floor.bounds[i]-600&&v<floor.bounds[i+2]+600));
   assert(fs.existsSync(path.join(root,'assets/portraits/'+pose+'.js')));
   if(slot)alternates++;else marks.add(uid)
  }
 }
 for(const stage of guide.sections){
  assert(!route.has(stage.key));route.set(stage.key,stage);
  const q=readModel(stage),p=q.p;assert.equal(stage.ix.length,p.path.length);
  assert(stage.nodes.length===stage.clearance.length+1&&stage.ix.at(-1)===stage.nodes.length-1);
  assert(stage.ix.every((t,j)=>!j||t>stage.ix[j-1]));
  assert(q.total>0&&q.events.every((v,i)=>Number.isFinite(v.at)&&(!i||v.at>q.events[i-1].at)));
  assert.equal(new Set(p.foes.map(t=>t[0])).size,p.foes.length);
  for(const [uid,slot]of p.foes)assert(guide.floors[stage.mid].actors.some(q=>q[0]===uid&&q[1]===slot));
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
assert.deepEqual([ids.size,route.size,events,points.size,marks.size,alternates,phases,foes,ward],[66,166,1187,549,347,68,55,434,2]);
for(const [site,n]of [['saul',3],['motel',2],['theater',2]])for(let i=0;i<n;i++)ids.add('town-'+site+'-'+i);
let points3d=0,triangles=0,placed=0,reference=0,water=0,shaded=0;
for(const dir of ['scene','surface'])assert.equal(fs.readdirSync(path.join(root,'assets/'+dir)).length,73);
function bytes(s){const b=Buffer.from(s,'base64');assert.equal(b.toString('base64'),s);return b}
for(const id of ids){
 const data={};
 const sandbox={window:{SceneAtlas:{register:(...a)=>data.mesh=a,surface:(...a)=>data.surface=a}}};
 for(const kind of ['scene','surface'])vm.runInNewContext(text('assets/'+kind+'/'+id+'.js'),sandbox);
 assert.equal(data.mesh[0],id);assert.equal(data.surface[0],id);
 const [family,x,y,l,t,w,h,u,p,n,c,estimated,slots]=data.mesh[1];
 assert(data.mesh[1].every(Number.isFinite)&&family>=0&&family<12&&p>0&&n>=3&&n%3===0);
 const binary=z.inflateSync(bytes(data.mesh[2])),indices=p<65536?2:4;
 assert.equal(binary.length,p*16+n*indices+w*h*2);
 const lut=bytes(data.surface[1]);assert.equal(lut.length,(slots+1)*16*4*Float32Array.BYTES_PER_ELEMENT);
 for(let i=0;i<p;i++)assert(binary.readUInt16LE(i*16+12)<=slots);
 for(let i=0;i<n;i++)assert(binary.readUIntLE(p*16+i*indices,indices)<p);
 for(const image of data.surface.slice(2))if(image){
  const b=bytes(image);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP')
 }
 if(estimated)reference++;else if(slots)placed++;else water++;
 if(id!=='Scene_Crossing')assert(data.surface[2].length>100,id);
 for(let q=0;q<lut.length;q+=4)assert(Number.isFinite(lut.readFloatLE(q)));
 for(let q=0;q<lut.length;q+=64){
  const x=lut.readFloatLE(q),y=lut.readFloatLE(q+4),width=lut.readFloatLE(q+8);
  if(!width)continue;
  assert(x>=0&&y>=0&&width>0&&x+width<=1.000001&&y+width<=1.000001,id+' texture bounds');
  assert(lut.readFloatLE(q+12)>=1&&lut.readFloatLE(q+12)<=4);
  assert(lut.readFloatLE(q+16)>0&&lut.readFloatLE(q+20)>0);
  if(lut.readFloatLE(q+24))assert(data.surface[3].length>100,id+' normal map')
 }
 points3d+=p;triangles+=n/3;roomCount+=c;shaded+=Number(!!data.surface[2])
}
assert.deepEqual([ids.size,placed,reference,water,shaded],[73,63,9,1,72]);
const html=text('index.html');assert(!/<script src="(scene3d|pilot3d|walk|assets\/scene|assets\/surface)/.test(html));
assert(text('app.js').includes("'pilot3d.js'")&&text('app.js').includes("'scene3d.js'"));
assert.equal(triangles,3534390);assert.equal(roomCount,9117);
const revisions=JSON.parse(text('scene3d.js').match(/const revised=(\{.*\});/)[1]);
for(const names of Object.values(revisions))assert(names.every(k=>ids.has(k))&&names.length===new Set(names).size);
assert.equal(revisions.panels.length,12);assert.equal(revisions.tiles.length,10);
assert(revisions.tiles.every(k=>revisions.panels.includes(k)));
assert(text('pilot3d.js').includes("[0,'原色']")&&text('scene3d.js').includes('if(covered)ink=realPaint;'));
console.log({floors:ids.size,placed,reference,water,shaded,points3d,triangles,props:roomCount,sections:route.size,events,phases,encounterAnchors:stamps.size});
