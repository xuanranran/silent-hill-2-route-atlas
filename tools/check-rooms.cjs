'use strict';
// Room maps supplement the street guide. Never create new collectable numbers.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({window:{}});
function read(f){return fs.readFileSync(path.join(root,f),'utf8')}
for(const f of ['data.js','routes.js','rooms.js'])vm.runInContext(read(f),ctx);
new vm.Script(read('inside.js'));
const {BOOK,PLATES,ROOMS}=ctx.window;
const lookup=new Map(BOOK.points.map(q=>[q.id,q])),room=new Map(ROOMS.map(r=>[r.id,r])),refs=new Set();
const expected=new Set(['CityEast','CityEastOW','CityWest','CityWestOW']);
assert.equal(room.size,ROOMS.length);
assert(read('index.html').includes('inside.css?v=50')&&read('index.html').includes('rooms.js?v=50'));
let floors=0,steps=0,lines=0,visits=0;
for(const b of ROOMS){
 assert(/^[A-Za-z0-9]+$/.test(b.id)&&expected.has(b.mid)&&b.floors.length>0);
 assert(b.stages.every(n=>PLATES[n-1].mid===b.mid),b.name);
 for(const [n,first,last,i] of b.links){
  assert(b.stages.includes(n)&&b.floors[i]&&first>=0&&first<=last,b.id);
 }
 for(const f of b.floors){
  const source=b.id+' '+f.name;
  floors++;
  assert(f.foot&&f.name&&f.steps.length&&f.note&&f.w>0&&f.h>0,source);
  for(const d of [f.foot,f.walls,f.furniture])assert(!d||/^[MLZ \d-]+$/.test(d),source);
  const check=([x,y])=>assert(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=f.w&&y>=0&&y<=f.h,source+' '+[x,y]);
  for(const q of f.labels)check(q);
  for(const p of f.ports)check(p);
  for(const [flag,line]of f.lines){
   assert([0,1].includes(flag)&&line.length>1);
   line.forEach(check);lines+=line.length-1;
  }
  for(const s of f.steps){
   check(s.xy);steps++;assert(s.name&&s.note,source);
   assert(f.lines.some(([,route])=>route.some(v=>v[0]===s.xy[0]&&v[1]===s.xy[1])),source)
  }
  for(const [id,t]of Object.entries(f.items)){
   const q=lookup.get(id);assert(q&&q.map===b.mid&&q.category!=='enemy',source+' '+id);
   assert(q.category==='save'||BOOK.field.icons[q.symbol],id);
   check(t.xy);refs.add(id);assert(t.note);
   if(b.visitOnly)assert(PLATES[71].visit.points.includes(id),id);
  }
  for(const v of f.extra)check(v.xy);
  assert(!JSON.stringify(f).includes('undefined'),source);
  for(const m of JSON.stringify(f).matchAll(/\{(\w+)\}/g))assert(BOOK.puzzles.some(q=>q.id===m[1]),m[1]);
 }
 if(b.stages.includes(72))visits++
}
const totals={};
for(const p of BOOK.points)if(expected.has(p.map)&&['quest','memo','photo','glimpse','save'].includes(p.category)){
 assert(refs.has(p.id),'missing local map for '+p.id)
}
for(const level of ['light','standard','hard'])for(const ng of [false,true]){
 const ps=[...refs].map(id=>lookup.get(id)).filter(p=>p.difficulties.includes(level)&&(!p.ngplus||ng)&&(!p.normalonly||!ng));
 for(const cat of ['memo','quest','photo','glimpse']){
  const filtered=ps.filter(p=>p.category===cat);
  totals[cat]=filtered.length;
  if(cat!=='quest')assert.equal(new Set(filtered.map(p=>p.number)).size,filtered.length,'duplicate '+cat);
  assert.equal(filtered.length,({memo:ng?24:23,quest:ng?15:11,photo:8,glimpse:7})[cat],cat)
 }
}
for(const [i,p]of PLATES.entries())for(const t of p.tags)if(t.room){
 const [k,f,j]=t.room,b=room.get(k);
 assert(b&&b.mid===p.mid&&b.stages.includes(i+1)&&b.floors[f]?.steps[j],p.name+' '+t.label)
}
assert.equal(room.get('saul').floors.length,4);
const saul=room.get('saul').floors;
const get=(f,t)=>f.steps.findIndex(s=>s.name.includes(t));
assert(get(saul[1],'租户')>=0&&get(saul[1],'租户')<get(saul[1],'开 5 室'));
assert(Object.keys(saul[0].items).some(id=>id.endsWith('SaulApsB2Key')));
assert(Object.keys(saul[1].items).some(id=>id.endsWith('TenantsNote')));
assert(Object.keys(saul[2].items).some(id=>id.endsWith('JukeboxButton')));
assert.equal(saul[2].steps[1].kind,'one');
assert.match(saul[2].alert,/9 室.*坍塌/);
const p=PLATES[9],list=p.tags.map(t=>t.label).join(' ');
assert(/7 室.+5 室.+墙缝.+消防梯.+9 室.+「2」号按钮.+长梯/.test(list));
assert(p.gates.some(g=>g.kind==='翻'&&g.action.includes('9 室')));
for(const [r,k] of [['burger','burgOW'],['bar','barOW']]){
 assert.notEqual(room.get(r).floors[0].walls,room.get(k).floors[0].walls)
}
assert(visits===3);
console.log(JSON.stringify({buildings:ROOMS.filter(b=>!b.local).length,places:ROOMS.length,floors,steps,lines,linkedRecords:refs.size,visits}));
