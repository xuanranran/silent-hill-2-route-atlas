'use strict';
// Placement records only. Personal model files are not required by this test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const sandbox=vm.createContext({window:{WALK_FLOORS:{}}});
for(const f of ['data','routes','rooms'])vm.runInContext(read(f+'.js'),sandbox);
const {BOOK,PLATES,WALK_FLOORS,ROOMS}=sandbox.window;
for(const f of ['figures3d','pieces3d','enemy3d','belt3d','building','walk','app'])new vm.Script(read(f+'.js'));
const index=read('index.html');
assert(index.includes('app.js?v=582')&&index.includes('south.js?v=580')&&index.includes('id="modelBelt"'));
assert(!index.includes('src="figures3d')&&!index.includes('src="walk.js'));
const rooms=JSON.parse(read('enemy3d.js').match(/const town=(.*);/)[1]);
const seen=new Set(),spawns=new Set(),kinds=new Set(),coverage=new Set(),variants=new Set();
const symbols=new Map(BOOK.points.filter(q=>q.enc).map(q=>[q.enc,q.symbol]));
let count=0,links=0,phases=0,panels=0,rows=0;
function check(row,mid){
 const [uid,j,x,y,h,yaw,pose,name,normal,pitch,outer,variant]=row;
 const e=BOOK.encounters[uid];
 assert(e&&mid===e.map&&symbols.has(uid),mid+' registration');
 assert(Number.isInteger(j)&&j>=0&&j<=e.pts.length);
 assert([x,y,h,yaw,normal,pitch].every(Number.isFinite)&&Math.abs(yaw)<=180&&Math.abs(normal)<=180&&Math.abs(pitch)<=91);
 assert(/^(floor|under|wall|down|crawl|ceiling|high|bars|fallen)$/.test(pose));
 assert([0,1].includes(outer)&&name&&/^[A-Za-z0-9]+$/.test(variant));
 if(e.under)assert.equal(pose,'under');
 assert(!seen.has(uid+'-'+j));seen.add(uid+'-'+j);kinds.add(symbols.get(uid));
 if(!j)spawns.add(uid);variants.add(variant)
}
const files=fs.readdirSync(path.join(dir,'assets','3d')).filter(q=>q.endsWith('.js'));
for(const f of files)vm.runInContext(read('assets/3d/'+f),sandbox);
for(const g of Object.values(WALK_FLOORS)){
 for(const [mid,f]of Object.entries(g.floors)){
  coverage.add(mid);for(const row of f.actors){check(row,mid);rows++}
 }
 for(const q of g.sections){
  const [key,s]=q.key.split('-');
  const p=q.tags?q:s?PLATES[+key-1].continuations[+s-1]:PLATES[+key-1];
  const actors=g.floors[q.mid].actors;
  const ids=new Set();
  for(const [uid,j] of p.foes){
   assert(!ids.has(uid)&&actors.some(v=>v[0]===uid&&v[1]===j),q.key+' '+uid);
   ids.add(uid);links++
  }
  if(p.foeSections){
   panels++;
   for(const part of p.foeSections){
    assert(q.ix[part.start]>=0&&part.ids.every(id=>ids.has(id)));
    phases++
   }
  }
  count++
 }
}
assert.equal(rows,432);assert.equal(spawns.size,364);
for(const [id,row] of Object.entries(rooms)){
 const level=ROOMS.filter(b=>['motel','theater','saul'].includes(b.id)).find(b=>b.floors.some(f=>f.foes?.some(q=>q.id===id)));
 assert(level&&row[0]===id);check(row,level.mid)
}
for(const [id,e]of Object.entries(BOOK.encounters))if(coverage.has(e.map))assert(spawns.has(id),id);
assert.equal(files.length,11);assert.equal(count,164);assert.equal(kinds.size,11);
assert.equal(seen.size,435);assert.equal(spawns.size,367);
assert.deepEqual(Array.from(PLATES[27].foeSections,v=>v.ids.length),[8,5]);
assert(PLATES[97].foes.every(([uid])=>symbols.get(uid)!=='mandarin'));
assert(PLATES[99].foes.some(([uid])=>symbols.get(uid)==='mandarin'));
assert(WALK_FLOORS.hospital.sections.find(q=>q.key==='53-r').foes.length===1);
console.log({cutaways:count,initial:spawns.size,points:seen.size,links,kinds:kinds.size,variants:variants.size,panels,phases});

// Cover all mapped poses, I7's post-impact stance and the spare late pose.
{
 const reader=read('figures3d.js'),art=read('pieces3d.js');
 assert(!reader.includes('function make(')&&!reader.includes('lathe('));
 assert(!read('enemy3d.js').includes('轻量模型'));
 const catalogue=Object.values(vm.runInNewContext('('+art.match(/const expected=(\{[\s\S]*?\});/)[1]+')')).flatMap(t=>t.split(' '));
 assert.equal(new Set(catalogue).size,27);
 assert([...variants,'bossStanding'].every(q=>catalogue.includes(q)));
 const folder='assets/portraits/';
 assert.equal(fs.readdirSync(path.join(dir,folder)).filter(f=>f.endsWith('.js')).length,54);
 for(const key of catalogue)for(const postfix of ['','-view']){
  const id=key+postfix;
  const source=read(folder+id+'.js');
  const m=source.match(/^'use strict';\s*window\.LocalPieces\.plate\((.*)\);\s*$/);
  assert(m,id);
  const [pose,info,text]=JSON.parse('['+m[1]+']');
  assert.equal(pose,id);
  assert.deepEqual(Object.keys(info).sort(),['lo','n','points','tiles']);
  const buf=Buffer.from(text,'base64');
  assert.equal(buf.readUInt32BE(0),0x89504e47);
  assert.equal(buf.subarray(12,16).toString(),'IHDR');
  const w=buf.readUInt32BE(16),h=buf.readUInt32BE(20);
  assert(w>0&&w<=520&&h>0&&h<10000);
  assert(info.points>50&&info.points<=250000&&info.n>50&&info.n<=245);
  assert(info.tiles.every(([a,x,y,width,height,at])=>a>=0&&a<=2&&width*2<=w&&x>=0&&y>=0&&at+height<=h))
 }
 console.log('Game appearance · 27 poses · 54 colour/depth plates')
}
