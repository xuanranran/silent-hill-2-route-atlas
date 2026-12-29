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
assert(read('index.html').includes('inside.css?v=530')&&read('index.html').includes('details.js?v=611')&&read('details.js').includes('rooms.js?v=611'));
let floors=0,steps=0,lines=0,visits=0,enemyFloors=0;
const survey=new Set();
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
  for(const d of [f.foot,f.walls,f.furniture])assert(!d||/^(?:[MLZ ]|-?\d+(?:\.\d+)?)+$/.test(d),source);
  const check=([x,y])=>assert(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=f.w&&y>=0&&y<=f.h,source+' '+[x,y]);
  if(f.foes?.length){
   assert(!b.visitOnly&&f.foeHint,source);
   enemyFloors++;
   const anchors=new Set();
   for(const a of f.foes){
    const e=BOOK.encounters[a.id],q=BOOK.points.find(p=>p.enc===a.id);
    assert(e&&q&&e.map===b.mid&&q.map===b.mid&&q.category==='enemy'&&BOOK.field.icons[q.symbol],source);
    assert(!survey.has(a.id)&&!anchors.has(a.xy.join())&&a.basis,source);
    survey.add(a.id);anchors.add(a.xy.join());check(a.xy);
    if(b.mid.endsWith('OW'))assert(PLATES.slice(68,71).some(page=>page.foes.some(v=>v[0]===a.id)),source);
   }
  }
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
assert.equal(enemyFloors,18);assert.equal(survey.size,40);
const sorted=a=>Array.from(a).sort().join();
for(const [key,idx,count]of [['lakeside',0,4],['saveOW',0,3],['saul',0,1],['saul',1,1],['saul',2,0],['bar',0,0],['barOW',0,0],['burgOW',0,5],['laundry',0,4],['motel',0,0],['motel',2,1],['motelNight',0,0]]){
 const f=room.get(key).floors[idx];
 assert.equal(f.foes?.length||0,count,key)
}
for(const p of PLATES.filter(p=>p.foeSections&&p.ch==='07')){
 for(const group of p.foeSections)assert.equal(room.get(group.room).mid,p.mid)
}
for(const [place,k]of [['湖畔餐厅','lakeside'],['东侧车库','saveOW']]){
 const section=PLATES[68].foeSections.find(v=>v.title===place);
 assert.equal(sorted(section.ids),sorted(room.get(k).floors[0].foes.map(v=>v.id)),k)
}
// Room shortcuts must follow this visit, including the indoor portion of a return trip.
assert(read('index.html').includes('room-nav.js?v=560'));
ctx.dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
ctx.isRoute=()=>true;ctx.state={i:0,part:0};ctx.sheet=()=>PLATES[ctx.state.i];
const deck=vm.runInContext(read('room-nav.js')+'\nRoomNav',ctx);
let routeVisits=0,linkedSteps=0,handOffs=0;
const indexSites=new Set();
for(const m of [...expected,'night']){
 const seenOnMap=new Set();
 for(const q of deck.entries(m)){
  const b=q.b;
  assert(m==='night'?b.stages.includes(72):b.mid===m&&!b.visitOnly,b.name);
  const k=deck.key(q);assert(!seenOnMap.has(k));seenOnMap.add(k);indexSites.add(b.id);
  assert(b.floors[q.i].paper?.length===2)
 }
}
assert.equal(indexSites.size,ROOMS.length);
for(const [i,route]of PLATES.entries()){
 ctx.state.i=i;
 const chain=deck.route();
 if(!chain.length){assert(!expected.has(route.mid));continue}
 assert(chain.length>=2&&chain[0].start===0);
 for(const [j,v] of chain.entries()){
  routeVisits++;
  assert(v.b.mid===route.mid&&v.b.stages.includes(i+1),v.b.id);
  assert(!j||chain[j-1].start<v.start);
  const f=v.b.floors[v.i];assert(f);
  const plan=deck.plan(v,i+1);
  assert.equal(plan.steps.length,v.sequence.length);
  for(const [l,k]of v.sequence.entries()){
   assert(f.steps[k]&&plan.steps[l].xy===f.steps[k].xy);
   assert(plan.steps[l].name&&plan.steps[l].note)
  }
  for(const [k,t]of v.anchors.entries()){
   assert(route.path[t[0]]&&v.sequence.includes(t[1]),[i+1,v.label,t].join());
   assert(t[0]>=v.start&&t[0]<(chain[j+1]?.start??Infinity));
   if(k)assert(t[0]>v.anchors[k-1][0]);
  }
  for(const [,line]of plan.lines){
   assert(line.length>=2);
   for(const [x,y]of line)assert(Number.isFinite(x)&&Number.isFinite(y))
  }
 }
 if(deck.adjoining(1))handOffs++;
 for(const [j,t]of route.tags.entries()){
  const q=deck.link(j);
  if(!q){assert(!t.room);continue}
  const v=chain.find(x=>deck.key(x)===deck.key(q));
  assert(v&&v.sequence.includes(q.j),[i+1,t.label]);
  if(t.room)assert.deepEqual([q.b.id,q.i,q.j],Array.from(t.room));
  linkedSteps++
 }
}
const orderAt=i=>deck.visitsFor(i).map(q=>deck.key(q)).join();
assert.equal(orderAt(10),'saul/0,saul/1,saul/2,saul/3,bar/0');
assert.equal(orderAt(35),'motel/0,motel/1,motel/2');
assert.equal(orderAt(37),'heaven/1,moon/0,theater/0,theater/1,theater/2');
assert.equal(orderAt(70),'rvOW/0,burgOW/0,barOW/0,laundry/0');
assert.equal(orderAt(72),'parkNight/0,motelNight/0,bowl/0');
assert.equal(deck.visitsFor(9)[0].sequence.join(),'3,2,0');
assert.equal(deck.visitsFor(11)[1].i,1);
console.log(JSON.stringify({buildings:ROOMS.filter(b=>!b.local).length,places:ROOMS.length,floors,steps,lines,linkedRecords:refs.size,enemyFloors,roomEnemies:survey.size,visits,routeVisits,linkedSteps,handOffs}));
