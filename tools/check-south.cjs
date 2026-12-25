'use strict';
// Geometry used by the four street sheets. Run without the game or a web server.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const ctx=vm.createContext({window:{}});
for(const k of ['data','routes','rooms','flow','south'])vm.runInContext(read(k+'.js'),ctx);
new vm.Script(read('building.js'));
const {BOOK,PLATES,ROOMS}=ctx.window,flow=vm.runInContext('RouteFlow',ctx);
const html=read('index.html'),s=read('south.js');
const object=name=>JSON.parse(s.match(new RegExp('const '+name+'=(.*);\\r?\\n'))[1]);
const tiles=object('tiles'),rims=object('contours'),warped=object('warped');
assert(html.includes('south.js?v=580')&&!html.includes('<script src="building.js'));
assert(html.includes('<g id="streetRooms" pointer-events="none">'));
assert(s.includes('building.js?v=580'));
for(const k of ['roomView','building','modelSeek','modelPlay','buildingSolid','buildingWay','buildingOpen','garageTrip'])assert(html.includes('id="'+k+'"'));
const names=Object.keys(tiles),numbers=s=>s.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g).map(Number);
const same=(v,w,m=.0001)=>assert(v.length===w.length&&v.every((x,i)=>Math.abs(x-w[i])<m),v+' / '+w);
assert.equal(names.length,16);assert.equal(Object.keys(rims).length,29);
for(const [k,[x,y,w,h,d]]of Object.entries(rims)){
 assert(Number.isFinite(x+y+w+h)&&w>0&&h>0&&/^M[\dLMZ .-]+Z$/.test(d),k);
}
const has=new Set(),maps=new Map(BOOK.maps.map(v=>[v.id,v])),pts=new Map(BOOK.points.map(p=>[p.id,p]));
for(const [key,v]of Object.entries(tiles)){
 const svg=read('assets/south/'+key+'.svg');
 assert(!/script|foreignObject|href=|NaN|Infinity|undefined/.test(svg));
 assert(v.length===4&&v.every(Number.isFinite));
 const box=numbers(svg.match(/viewBox="([^"]+)"/)[1]);
 if(['passage','lot','forecourt'].includes(key)){
  const m=maps.get('CityWest');
  same(box.map((x,i)=>x*m.scale[i%2]+(i<2?m.offset[i]:0)),v);
  continue
 }
 same(box,v);
 for(const [_,id,index,params]of svg.matchAll(/<g id="(\w+)-(\d+)" transform="([^"]+)"/g)){
  const b=ROOMS.find(t=>t.id===id),f=warped[id]||b.floors[+index],m=maps.get(b.mid);
  same(numbers(params),[...f.paper,...m.scale]);
  assert(!b.local&&['CityWest','CityEast','CityWestOW','CityEastOW'].includes(b.mid));
  has.add(id+'-'+index)
 }
}
assert.equal(has.size,34);
const indoors=ROOMS.filter(v=>!v.local);
assert.equal(indoors.length,24);
let links=0,doors=0,levels=0;
for(const b of indoors)for(const [j,f]of b.floors.entries()){
 assert(has.has(b.id+'-'+j)||b.id==='motel'&&j===2);
 levels++;doors+=f.ports.length;
 for(const [id,t]of Object.entries(f.items)){
  const p=pts.get(id),m=maps.get(b.mid);assert(p&&p.map===b.mid);
  if(!warped[b.id])same(t.xy.map((x,i)=>x*m.scale[i]+f.paper[i]),p.xy,.04);
  links++
 }
}
assert.equal(levels,35);assert.equal(links,102);assert.equal(doors,115);
for(const name of ['saveOW','lakeside']){
 const item=ROOMS.find(t=>t.id===name).floors[0];
 assert(warped[name]&&warped[name].ports.length===item.ports.length);
 const p=PLATES[68],offset=name==='saveOW'?12:29;
 const m=maps.get(p.mid);
 const [x,y]=warped[name].ports[0];
 same([x*m.scale[0]+warped[name].paper[0],y*m.scale[1]+warped[name].paper[1]],p.path[offset].slice(0,2).map(n=>n*2.56),.01)
}
for(const s of PLATES.filter(p=>p.mid.startsWith('City'))){
 assert.equal(s.laneBounds.length,s.path.length-1);
 assert(s.laneBounds.every(v=>Number.isFinite(v)&&v>0));
 if(s.storeys)assert.equal(s.storeys.length,s.path.length-1)
}
const [park,motel,chase,show,night]=[34,35,36,37,72].map(n=>PLATES[n-1]);
const trip=park.garageRoute,revisit=night.garageRoute;
assert.equal(trip.tags.length,11);assert.equal(trip.gates.length,4);
assert.equal(trip.side,'garage');assert.deepEqual(trip.path,revisit.path);
assert.equal(revisit.foes.length,0);assert(revisit.visit.quiet);
assert(revisit.visit.points.some(id=>pts.get(id)?.category==='photo'&&pts.get(id).number===8));
assert(pts.get(trip.questIDs[0]).item==='WcFW_GarageJack');
assert.equal(chase.transfer.edge,2);assert.equal(chase.tags[1].scene,'C052');
assert.equal(chase.tags[4].interaction,'GC012');
assert.equal(chase.foeSections.map(t=>t.ids.length).join(),'7,4,3,0');
assert.equal(chase.foeSections.at(-1).start,36);
const west=maps.get('CityWest');
const preload=new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
for(const [hash,id]of [['#building-saul-step-18','CityEast'],['#building-motel','CityWest'],['#building-theater','CityWest'],['#route-72-garage-step-4','CityWest'],['#atlas-CityWest~garage','CityWest']]){
 const tags=[];
 preload.runInNewContext({location:{hash,protocol:'https:'},localStorage:{getItem:()=>null},document:{createElement:()=>({}),head:{append:t=>tags.push(t)}}});
 assert.equal(tags.find(t=>t.as==='image')?.href,maps.get(id).image,hash)
}
assert.equal(west.marks.find(t=>t.name==='FS_Blockade').passage.sheet,chase.name);
const point=(p,i)=>p.path[i].slice(0,2).map((v,j)=>(v*2.56-west.offset[j])/west.scale[j]);
same(point(motel,40),[-31981,32125],.1);
same(point(chase,2),[-36568.879,38350.55],.1);
same(point(chase,34),[-42470,45737],1);
same(point(chase,36),[-42684.607,45803.921],.1);
same(point(chase,47),[-45156,46476],1);
same(point(trip,trip.places.crawl),[-29370,25588],.1);
same(point(trip,trip.places.door),[-28985,25593],.1);
for(const p of [trip,revisit]){
 same(p.path[0].slice(0,2),p.path.at(-1).slice(0,2));
 for(const k of [.2,1,6,19,44,90]){
  const {active}=flow.track([p],0,([x,y])=>[x*k,y*k],8.6,west.marks);
  assert(active.length&&active.every((t,i)=>Number.isFinite(t.start+t.len)&&t.len>0&&(!i||Math.hypot(t.a[0]-active[i-1].b[0],t.a[1]-active[i-1].b[1])<.001)))
 }
}
console.log(JSON.stringify({levels,links,doors,unique:has.size,sites:indoors.length,tiles:names.length,rims:Object.keys(rims).length,branch:trip.tags.length,models:3}));
