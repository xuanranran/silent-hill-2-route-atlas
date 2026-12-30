'use strict';
// Run against the shipped reader, including its runtime return-lane builder.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),get=k=>fs.readFileSync(path.join(root,k),'utf8');
const box=vm.createContext({window:{WALK_FLOORS:{}}});
for(const file of ['data','routes','flow','rooms'])vm.runInContext(get(file+'.js'),box);
const script=get('walk.js');
vm.runInContext(script.match(/window\.RouteSpaces=[\s\S]*?\n\}\)\(\);/)[0],box);
box.RouteSpaces=box.window.RouteSpaces;
for(const file of ['app','south','building','pins3d','walk'])new vm.Script(get(file+'.js'));
const html=get('index.html');
assert(html.includes('id="walkOpen"')&&html.includes('id="walkBody"')&&html.includes('app.js?v=624'));
assert(!/<script [^>]*src="(walk|pins3d|assets\/3d)/.test(html));
assert(get('app.js').includes('assets/3d/'));assert(get('walk.css').includes('touch-action:none'));
const {BOOK,PLATES,ROOMS,WALK_FLOORS}=box.window;
vm.runInContext('const byStep=(i,p)=>p?window.PLATES[i].continuations[p-1]:window.PLATES[i];\n'+
 script.slice(script.indexOf(' const clamp=(x,lo,hi)'),script.indexOf(' let model=null')),box);
const ranges={
 woodside:[12,24],bluecreek:[25,33],hospital:[38,54],'hospital-ow':[55,68],history:[73,73],prison:[74,87],
 labyrinth:[88,102],lake:[103,103],hotel:[104,125],'hotel-ow':[126,129],final:[130,130]
};
const sections=new Map(),seenPins=new Set(),collect=['glimpse','photo','memo','drink','syringe','handgun','rifle','shotgun'];
const flats=new Set(),allowedLinks=['next','ladder','stair','door','lift','drop','scene'];
let sourceSteps=0,stops=0,parts=0,lines=0,levels=0,events=0;
for(const [name,[a,b]] of Object.entries(ranges)){
 const asset=get('assets/3d/'+name+'.js');
 assert(!/https?:|file:\/\/|[A-Z]:[\\/]|\b(?:ObjectPath|Outer|ClassPath)\b/i.test(asset));
 vm.runInContext(asset,box);const data=WALK_FLOORS[name];
 const wanted=PLATES.slice(a-1,b).flatMap((p,i)=>[p,...p.continuations||[]].map((v,j)=>[String(a+i)+(j?'-'+j:''),v]));
 assert.deepEqual([...data.sections].filter(v=>!v.tags).map(v=>v.key),Array.from(wanted,v=>v[0]));
 for(const [mid,f] of Object.entries(data.floors)){
  levels++;
  assert(f.base.length&&f.bounds.every(Number.isFinite)&&Number.isFinite(f.z)&&f.name);
  if(!mid.startsWith('Cube_'))flats.add(mid);
  for(const key of ['base','prop','wall','steps','bridge'])for(const poly of f[key])for(const ring of poly){
   assert(ring.length>=6&&ring.length%2===0&&ring.every(Number.isFinite));
  }
  for(const [i,x,y,h,label]of f.pins){
   const p=BOOK.points[i];
   assert(!seenPins.has(i)&&collect.includes(p.category)&&BOOK.field.icons[p.symbol],mid+' '+i);
   assert(p.cubeBranch?'Cube_'+p.cubeBranch===mid:p.item==='LhOW_CleanUpNote'?mid==='LakeviewHotel_OW_VF':p.map===mid);
   assert([x,y,h].every(Number.isFinite)&&label&&x>=f.bounds[0]-2&&x<=f.bounds[2]+2&&y>=f.bounds[1]-2&&y<=f.bounds[3]+2);
   seenPins.add(i)
  }
 }
 for(const [j,q]of data.sections.entries()){
  const v=box.compile(q),p=v.p;
  assert(!sections.has(q.key)&&p.name&&p.mid===q.mid&&data.floors[q.mid]);
  assert(q.nodes.every(n=>n.length===3&&n.every(Number.isFinite))&&q.clearance.length===q.nodes.length-1);
  assert(q.ix.length===p.path.length&&q.ix[0]===0&&q.ix.at(-1)===q.nodes.length-1);
  assert(q.ix.every((i,n)=>!n||i>q.ix[n-1]));
  assert(v.segs.length&&v.segs.every((e,n)=>e.a.every(Number.isFinite)&&e.b.every(Number.isFinite)&&e.len>0&&
   (!n||e.a.every((x,k)=>x===v.segs[n-1].b[k]))));
  assert(v.events.every((t,i)=>Number.isFinite(t.at)&&t.at>=0&&t.at<=v.total+.01&&(!i||t.at>v.events[i-1].at)));
  assert.equal(v.events.filter(t=>t.step!=null).length,p.tags.length);
  assert.equal(v.events.filter(t=>t.action).length,(p.stops||[]).length);
  if(!q.tags){parts++;sourceSteps+=p.tags.length;stops+=p.stops?.length||0}
  if(q.link)assert(allowedLinks.includes(q.link));
  if(['ladder','stair','lift','drop'].includes(q.link)){
   const next=data.sections[j+1],x=data.floors[q.mid],y=data.floors[next.mid];
   assert(x.block===y.block&&x.z!==y.z,q.key);
   assert(Math.hypot(...q.nodes.at(-1).slice(0,2).map((c,i)=>c-next.nodes[0][i]))<690)
  }
  sections.set(q.key,v);lines+=v.segs.length;events+=v.events.length
 }
}
for(const [i,p]of BOOK.points.entries())if(flats.has(p.map)&&collect.includes(p.category))assert(seenPins.has(i),p.id);
const southIDs=new Set(ROOMS.filter(b=>['saul','motel','theater'].includes(b.id)).flatMap(b=>b.floors.flatMap(f=>Object.keys(f.items))));
const local=BOOK.points.filter(p=>southIDs.has(p.id)&&collect.includes(p.category));
assert.equal(local.length,16);assert.equal(seenPins.size,547);
assert.deepEqual([parts,levels,sections.size,sourceSteps,stops,events],[160,65,164,1118,71,1175]);
// The C2/C1 doors and the east staircase start latched. Approach from
// the corridor to release both, without crossing either on the first visit.
const whisper=sections.get('30'),pharmacy=sections.get('47');
assert(whisper.p.gates[3].at[1]<210&&whisper.p.gates[4].at[1]>230);
assert(whisper.p.gates[4].at[0]<whisper.p.releases[0].at[0]);
assert.equal(pharmacy.p.gates[3].source,'开锁站位');
assert(pharmacy.p.gates[3].at[1]<pharmacy.p.releases[0].at[1]);
assert(pharmacy.p.gates.at(-1).action.includes('已拔栓'));
const ward=sections.get('42');
assert.equal(ward.p.releases.length,2);assert.equal(ward.unlocks.length,2);
for(const {at:[x,y],i,mark} of ward.p.releases){
 assert(ward.p.path[i][0]<x&&Math.hypot(ward.p.path[i][0]-x,ward.p.path[i][1]-y)<9);
 assert(ward.p.tags.some(t=>t.i===i)&&ward.p.path[i+1][2]==='^');
 const crosses=q=>q.path.slice(1).some((p,k)=>{
  const a=q.path[k],dx=p[0]-a[0];if(!dx)return false;
  const f=(x-a[0])/dx;return f>=0&&f<=1&&Math.abs(y-a[1]-(p[1]-a[1])*f)<14
 });
 assert(!crosses(ward.p),mark);assert(crosses(sections.get('45').p));assert(crosses(sections.get('46-1').p))
}
assert(ward.p.path.some(p=>Math.abs(p[0]-600)<1&&Math.abs(p[1]-239)<1));
assert(ward.p.path.some(p=>Math.abs(p[0]-432)<1&&Math.abs(p[1]-319)<1));
assert.equal(sections.get('53-r').mid,'Hospital_FW_RF');
for(const n of [93,94,95,96,97,98,99]){
 const left=sections.get(String(n)),right=sections.get(String(n+1));
 assert.equal(left.link,'ladder');
 assert(Math.hypot(...left.nodes.at(-1).slice(0,2).map((v,i)=>v-right.nodes[0][i]))<6,n)
}
for(const k of ['89','92','92-1','100','100-1','101','126','130-6'])assert.equal(sections.get(k).link,'scene');
for(const k of ['92-b1','100-b2','100-b3'])assert(sections.get(k).branch);
console.log({areas:Object.keys(ranges).length,levels,entries:sections.size,sourceSteps,stops,lines,events,placements:seenPins.size+local.length});

// The hidden bay opens only when the northern impact actually occurred.
{
 const {floors,sections}=WALK_FLOORS.hospital,f=floors.Hospital_FW_3F,a=f.ward;
 const {east,west,panels,path,impact:[x,north,south]}=a;
 const pins=new Map(f.pins.map(([i,x,y])=>[i,[x,y]]));
 assert.equal(east.length,6);assert.equal(west.length,6);
 assert.equal(new Set([...east,...west]).size,12);
 assert.deepEqual([...east].map(i=>BOOK.points[i].category).sort(),['drink','handgun','handgun','shotgun','shotgun','shotgun']);
 for(const j of east)assert(pins.get(j)[0]>x&&BOOK.points[j].supplyRule==='血肉之唇 · 二阶段');
 for(const j of west)assert(pins.get(j)[0]<x);
 assert.equal(panels.length,2);assert(panels[0][1]<north&&north<panels[0][5]&&south>panels[1][1]&&south<panels[1][5]);
 assert.equal(panels[0][5],panels[1][1]);
 assert.deepEqual([...path[0]],[...sections.find(v=>v.key==='54').nodes.at(-1)].slice(0,2));
 assert(path.some(([u,v])=>u===x&&v===north)&&path.at(-1)[0]>x);
 assert(get('index.html').includes('id="wardShortcut"'));
 console.log('I7 corridor side first, two breakable panels, six conditional pickups')
}
