'use strict';
// Check route registration in game coordinates (cm), not screen pixels.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html'),ctx=vm.createContext({window:{}});
for(const n of ['data','routes','rooms'])vm.runInContext(read(n+'.js'),ctx);
const {BOOK,PLATES,ROOMS}=ctx.window,mid='CityWest',paper=BOOK.maps.find(q=>q.id===mid);
const [day,moon,night]=[34,37,72].map(n=>PLATES[n-1]);
assert([day,moon,night].every(p=>p.mid===mid));
assert.deepEqual(Array.from(paper.rotation),[1,0]);
assert(html.includes('parkpaths.js?v=550')&&html.indexOf('parkpaths.js?')<html.indexOf('app.js?'));
assert(html.indexOf('id="art"')<html.indexOf('id="parkPaths"')&&html.indexOf('id="parkPaths"')<html.indexOf('id="print"'));
assert(/<g id="parkPaths" pointer-events="none">/.test(html));
assert(/<g id="parkNotes" pointer-events="none">/.test(html));
const west=vm.runInContext(read('parkpaths.js')+'\nParkPaths',ctx);
assert.equal(typeof west.mount,'function');
const absolute=p=>[0,1].map(i=>(p[i]-paper.offset[i])/paper.scale[i]);
const world=q=>absolute([q[0]*2.56,q[1]*2.56]);
const pt=(s,j)=>world(s.path[j]);
const inside=([x,y],[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b;
const near=(a,b,tol=.1)=>assert(Math.hypot(a[0]-b[0],a[1]-b[1])<=tol,a+' vs '+b);
const gate=(s,j,x,y,tol=2)=>near(world(s.gates[j].at),[x,y],tol);
const defs=[
 ['rosewater',[-34000,15480,-22200,28980],['pathways','perimeter','columns','benches','underpass','deck','footbridge','steps','pavilion','trunks','monuments','kiosk','doors']],
 ['moonlight',[-47630,30490,-41125,34990],['pathways','perimeter','columns','benches','approach','garden-beds','wall-spring','west-spur-gate','trunks','doors']]
];
let bytes=0;
for(const [base,bounds,tags]of defs){
 const source=read('assets/parks/'+base+'.svg');
 const [x,y,w,h]=source.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
 assert.deepEqual([x,y,x+w,y+h],bounds);
 assert(!/<script|<foreignObject|(?:xlink:)?href=|NaN|Infinity|undefined/i.test(source));
 for(const name of tags)assert(source.includes('id="'+name+'"'),name);
 const rect=bounds.join(',');
 assert(read('parkpaths.js').includes('bounds:['+rect+']'));
 bytes+=Buffer.byteLength(source)
}
const span=(q,a,b)=>Array.from(q.path.slice(a,b+1),world);
const distance=([x,y],[a,b],[c,d])=>{
 const dx=c-a,dy=d-b,t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(a+t*dx-x,b+t*dy-y)
};
const touches=(line,point)=>Math.min(...line.slice(1).map((b,j)=>distance(point,line[j],b)));
const park=span(day,8,36),garden=span(moon,14,30),returning=span(night,2,28);
assert(park.every(p=>inside(p,defs[0][1]))&&garden.every(p=>inside(p,defs[1][1]))&&returning.every(p=>inside(p,defs[0][1])));
gate(day,0,-23840,26302,4);gate(day,1,-23779,20310);gate(day,2,-29414,20326);
gate(night,2,-26031,23531,3);
assert(touches(park,[-26031,23531])>1800);
assert(touches(returning,[-23779,20310])>2500);
assert(touches(park,[-26928,16968])<10);
assert(touches(park,[-32863,24548])<10&&touches(returning,[-32863,24548])<10);
assert(touches(returning,[-30284,23476])<3&&touches(returning,[-31062,23093])<3);
near(pt(moon,14),[-43949,34874]);near(pt(moon,19),[-42942,32444]);near(pt(moon,21),[-41992.2,31920.7]);
const north=touches(garden,[-42432,31821]),south=touches(garden,[-42734,34055]);
assert(north>355&&south>350,'main path crosses a fountain');
assert(touches(garden,[-45106,31191])<50&&touches(garden,[-46150,31036])>200);
// An overview can compress distinct paths to a few pixels. Split only
// the repeated walk along the pier and keep the plaza and west stairs centred.
const flow=vm.runInContext(read('flow.js')+'\nRouteFlow',ctx);
const sheets=PLATES.flatMap(s=>[s,...(s.continuations||[])]);
for(const s of [day,moon,night]){
 const {start,end}=s.garden;
 for(const z of [.15,.20,.26,.32,.5,1,2,4,12,48]){
  const {active}=flow.track(sheets,sheets.indexOf(s),([x,y])=>[x*z,y*z],8.6,paper.marks);
  const lanes=active.filter(t=>t.source>start&&t.source<=end&&t.pair);
  assert.deepEqual(Array.from(new Set(lanes.map(t=>t.source))),s===day?[24,25]:[]);
 }
}
const join=ROOMS.filter(b=>['park','moon','parkNight'].includes(b.id));
assert.equal(join.length,3);
let links=0;
for(const b of join){
 const code=b.id==='moon'?1:0;
 for(const f of b.floors){
  const floorPoint=q=>absolute([0,1].map(k=>q[k]*paper.scale[k]+f.paper[k]));
  for(const [,points]of f.lines)for(const q of points)assert(inside(floorPoint(q),defs[code][1]),b.id);
  for(const [id,mark]of Object.entries(f.items)){
   const p=BOOK.points.find(t=>t.id===id);assert(p&&p.map===mid);
   assert(inside(absolute(p.xy),defs[code][1]),id);
   near(floorPoint(mark.xy),absolute(p.xy),2);links++
  }
 }
}
console.log(JSON.stringify({parks:2,parkSources:bytes,rooms:join.length,itemLinks:links,main:[park.length,garden.length,returning.length],fountains:[Math.round(north),Math.round(south)]}));
