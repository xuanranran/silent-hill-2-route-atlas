'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),ctx=vm.createContext({window:{}});
for(const f of ['data.js','routes.js'])vm.runInContext(read(f),ctx);
new vm.Script(read('app.js'));
vm.runInContext(read('flow.js'),ctx);
const flow=vm.runInContext('RouteFlow',ctx);
const {BOOK:D,PLATES:pages}=ctx.window,maps=new Map(D.maps.map(m=>[m.id,m]));
function asset(f){assert(f&&!f.includes('..')&&fs.statSync(path.join(root,f)).size>0,f)}
function valid(x,y,w=800,h=594){assert(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<=w&&y<=h,[x,y,w,h].join(' '))}
const totals={chapters:new Set(pages.map(q=>q.ch)).size,sheets:pages.length,schematics:0,labels:0,hand:0,arrows:0,returnSheets:0,keys:0};
assert.equal(totals.chapters,12);
assert.equal(D.maps.filter(m=>!m.schematic).length,41);
assert.doesNotMatch(read('app.js')+read('index.html'),/setStartMap|type=["']?checkbox|toggleDone|detailStart|exportProgress/);
for(const m of D.maps){
 asset(m.image);
 for(const l of m.labels){
  assert(l.box.every(Number.isFinite)&&l.size>0&&l.factor>0);
  if(l.face==='Mapfont_Fancy')assert.equal(l.factor,.5);
  if(l.hand)totals.hand++;totals.labels++;
 }
 for(const k of m.marks||[]){
  asset(k.src);assert(k.box.every(Number.isFinite)&&k.box[2]>0&&k.box[3]>0,k.name);
  if(k.group==='Arrow')totals.arrows++
 }
 for(const a of m.anchors||[]){
  const [x,y]=a.world,[c,s]=m.rotation;
  [c*x-s*y,s*x+c*y].forEach((v,i)=>assert(Math.abs(v*m.scale[i]+m.offset[i]-a.pixel[i])<.02,m.id))
 }
}
for(const image of Object.values(D.markers))asset(image);
for(const p of D.points){
 const m=maps.get(p.map);assert(m,p.map);
 if(p.icon)asset(p.icon);
 if(['photo','glimpse','memo'].includes(p.category)){
  valid(...p.xy,m.width,m.height);asset(p.media.image);
  if(p.category==='photo')assert(p.media.atlas&&p.media.width===p.media.height*2);
 }
}
for(const k of Object.values(D.categoryImages))asset(k);
for(const difficulty of ['light','standard','hard'])for(const ng of [false,true]){
 for(const [category,total]of Object.entries({memo:68,photo:26,glimpse:26})){
  const rows=D.points.filter(q=>q.category===category&&q.difficulties.includes(difficulty)&&(ng||!q.ngplus)&&(!ng||!q.normalonly));
  assert.equal(new Set(rows.map(q=>q.number)).size,total);
  for(let n=1;n<=total;n++)assert(rows.some(p=>p.number===n),category+' '+n);
  if(category==='memo')assert(rows.some(p=>p.number===59&&p.chapter===(ng?'04':'11')))
 }
}
// Distinguish named, scripted transitions from ordinary blocked street segments.
const roadCounts={RoadToCity:5,CityEast:17,CityWest:24,CityEastOW:24,CityWestOW:26};
const passages={
  MartinEnc_BlockedPath:[5,'钻卷帘门'],TunnelRP_Blockade_1:[34,'穿地下通道'],
  FogStorm_Blockade_1:[36,'断路前触发剧情'],HN_Blockade:[36,'玛丽亚开门'],
  LOTL_Blockade:[37,'开树林大门'],NeelyNorth_BlockedPath:[71,'穿过围挡门']
};
const roadChecks=new Map();
totals.roadWaves=0;totals.roadControls=0;totals.outdoorSheets=0;
for(const m of D.maps){
 const marks=(m.marks||[]).filter(q=>q.roadIDs);
 assert.equal(marks.length,roadCounts[m.id]||0,m.id);
 const keys=new Set(),centers=new Set();
 for(const mark of marks){
  const [x,y,w,h]=mark.box;
  assert(mark.group==='Blocked'&&/Map_Marker_Blocked_(01_A_TB|02_A)\.webp$/.test(mark.src));
  assert.equal(w,h);assert([50,60,70].includes(w));
  const tr=/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)/.exec(mark.transform);
  const center=tr?[+tr[1],+tr[2]]:[x+w/2,y+h/2];
  valid(...center,m.width,m.height);
  for(const id of mark.roadIDs){assert(!keys.has(id),id);keys.add(id)}
  assert(!centers.has(center.join()),mark.name);centers.add(center.join());
  if(mark.passage)assert(passages[mark.name]&&mark.passage.detail);
  const angle=(+tr?.[3]||0)*Math.PI/180;
  // Endpoints of the visible vertical brush, measured at 50% opacity on 256 px source textures.
  const [top,bottom]=mark.src.endsWith('02_A.webp')?[26,230]:[30,234];
  const point=y=>[(center[0]-Math.sin(angle)*(y/256-.5)*h)/2.56,(center[1]+Math.cos(angle)*(y/256-.5)*h)/2.56];
  roadChecks.set(mark,[point(top),point(bottom)]);
 }
 totals.roadWaves+=marks.length;totals.roadControls+=keys.size;
}
assert.equal(totals.roadControls,98);
const side=([x,y],[a,b],[c,d])=>(a-x)*(d-y)-(b-y)*(c-x);
const crosses=([a,b],[u,v])=>side(a,b,u)*side(a,b,v)<0&&side(u,v,a)*side(u,v,b)<0;
const interactions=new Set();
for(const [i,p]of pages.entries()){
 if(!roadCounts[p.mid])continue;
 totals.outdoorSheets++;
 for(const q of maps.get(p.mid).marks.filter(q=>q.roadIDs)){
  const bar=roadChecks.get(q);
  const hit=p.path.slice(1).some((b,j)=>crosses(bar,[p.path[j],b]));
  const open=q.passage?.ch===p.ch&&(!q.passage.sheet||q.passage.sheet===p.name);
  if(hit){
   const [num,label]=passages[q.name]||[];
   assert(open&&num===i+1&&p.tags.some(t=>t.label===label),'blocked path '+(i+1)+' '+q.name);
   interactions.add(q.name);
  }
 }
}
assert.equal(interactions.size,6);
assert.equal(totals.outdoorSheets,19);
const gateSequence=(n,expected)=>assert.equal(pages[n-1].gates.map(g=>g.kind).join(''),expected);
gateSequence(5,'门钻缝');
gateSequence(6,'门门门门缝翻门');
assert(pages[4].path.some(([x,y])=>Math.abs(x-430)<1&&y<290),'Lindsey north past Katz');
assert(!pages[4].path.some(([x,y])=>x<401&&y>=325),'cannot enter Katz from Lindsey');
assert(pages[10].gates.some(g=>Math.hypot(g.at[0]-387.3,g.at[1]-348.1)<.1),'fog storm alley');
assert(pages[34].path.some(([x,y])=>x<565&&y>200&&y<210),'motel front entrance');
assert(pages[70].gates.some(g=>Math.hypot(g.at[0]-289.5,g.at[1]-241)<.2),'night scaffold door');


const reception=pages.find(p=>p.name==='绕过接待台 → 开门取钥匙');
const exit=pages[pages.indexOf(reception)+1];
assert(reception.tip.includes('{reception}'));
assert(pages.every(p=>!/[{}]/.test(p.risk)),'unresolved substitution in encounter notes');
// Coordinates projected from the door link, lobby counter opening and cabinet approach.
const via=[[452,444.3],[378,459],[374,476],[371.43,492.11],[364.7,492.11],[357.96,492.11],[307.9,506.7]];
for (const [sheet,order] of [[reception,via],[exit,via.slice().reverse()]]){
 assert.equal(sheet.mid,'Hospital_FW_1F');let prev=-1;
 for (const [x,y]of order){
  prev=sheet.path.findIndex(([u,v],i)=>i>prev&&Math.hypot(u-x,v-y)<.25);
  assert(prev>=0,'reception threshold missing '+sheet.name);
 }
}
const ordered=(steps,labels)=>{let i=-1;for(const text of labels){i=steps.findIndex((s,k)=>k>i&&s.includes(text));assert(i>=0,text)}};
for(const [i,p]of pages.entries()){
 if(p.mid==='schema')totals.schematics++;else assert(maps.has(p.mid));
 if(i)assert(+p.ch>=+pages[i-1].ch&&+p.ch<=+pages[i-1].ch+1);
 assert(p.tags.length>=2&&p.tip&&p.risk&&p.path.length>1);
 assert(!/回响|回想|照片|备忘录/.test(p.name),p.name);
 let length=0;
 p.path.forEach(([x,y,dir],j)=>{valid(x,y);assert(['-','^','~'].includes(dir));if(j)length+=Math.hypot(x-p.path[j-1][0],y-p.path[j-1][1])});
 assert(length>5,p.name);
 if(p.path.some(t=>t[2]==='^'))totals.returnSheets++;
 p.tags.forEach(t=>assert(t.i<p.path.length&&t.label));
 for(const [,id]of p.tip.matchAll(/\{(\w+)\}/g)){const q=D.puzzles.find(a=>a.id===id);assert(q&&q.chapter===p.ch&&Object.values(q.answers).length===3,id);totals.keys++}
}
assert(totals.hand>=85&&totals.arrows>=60&&totals.returnSheets>20);
const tags=pages.flatMap(p=>p.tags.map(t=>t.label));
ordered(tags,['车内取地图','进墓园','取钥匙','回围栏','用钥匙开门','修点唱机','林边公寓','投进滑道','女人硬币','蛇硬币']);
ordered(tags,['衣柜内钻缝','下Ⅱ梯','上Ⅰ梯','下Ⅲ梯','拿小钥匙','再上Ⅰ梯','开手铐转阀','下Ⅳ梯','上Ⅴ梯','电箱取钳','剪铁丝','下Ⅶ梯']);
ordered(tags,['寄存装备','录像带和钥匙','锅炉房拿钥匙','厨房再装阀门','取回全部装备','取走廊钥匙','播放录像带','双三角头','最终战']);
for(const [ch,mid,x,y]of [['05','Hospital_FW_BF',589,359],['05','Hospital_FW_2F',608,353],['06','Hospital_OW_BF',306,256],['12','LakeviewHotel_FW_2F',381,247],['12','LakeviewHotel_FW_BF',381,289],['10','Labyrinth_FearPathUp',402,271]]){
 assert(pages.some(p=>p.mid===mid&&p.ch===ch&&p.path.some(v=>Math.hypot(v[0]-x,v[1]-y)<3)),mid+' '+x+' '+y)
}
// Test clipped shared sections, cross-sheet continuity and U-turns at
// overview scale as well as when zoomed into a corridor.
for(const zoom of [.45,1.5,4]){
 const project=([x,y])=>[x*zoom,y*zoom];
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let last=null;
 for(const [i,p]of pages.entries()){
  const {route,active}=flow.track(pages,i,project,8.6,maps.get(p.mid)?.marks);
  assert(active.length>0 && active[0].start===0,p.name);
  if(roadCounts[p.mid])for(const q of maps.get(p.mid).marks.filter(k=>k.roadIDs)){
   if(q.passage?.ch===p.ch&&(!q.passage.sheet||q.passage.sheet===p.name))continue;
   const bar=roadChecks.get(q).map(project);
   assert(!active.some(t=>crosses(bar,[t.a,t.b])),'animated path crosses '+q.name+' on '+(i+1)+' at '+zoom);
  }
  for(const [j,t] of route.entries()){
   assert(Number.isFinite(t.len)&&t.len>0&&Number.isFinite(t.angle),p.name);
   if(j)assert(dist(t.a,route[j-1].b)<1e-4,'interrupted track '+p.name);
   if(t.len<=12)continue;
   for(const s of route.slice(0,j)){
    if(s.len<=12)continue;
    const x=(s.b[0]-s.a[0])/s.len,y=(s.b[1]-s.a[1])/s.len;
    const projectAlong=q=>(q[0]-s.a[0])*x+(q[1]-s.a[1])*y;
    const away=q=>Math.abs((q[0]-s.a[0])*y-(q[1]-s.a[1])*x);
    const u=projectAlong(t.a),v=projectAlong(t.b);
    const shared=Math.min(Math.max(u,v),s.len)-Math.max(0,Math.min(u,v));
    assert(shared<=10||Math.max(away(t.a),away(t.b))>=4.8,'overprinted lanes '+p.name);
   }
  }
  if(i&&p.mid===pages[i-1].mid&&dist(p.path[0],pages[i-1].path.at(-1))<.01){
   assert(dist(last,active[0].a)<.1,'cross-sheet discontinuity '+p.name);
  }
  last=active.at(-1).b;
 }
}
// A traversal can use the same coordinates twice. Check ordered distances,
 // including return trips, instead of deduplicating by position.
totals.gates=0;
for (const sheet of pages) {
 if(sheet.mid==='schema')continue;
 assert(Array.isArray(sheet.gates)&&typeof sheet.approx==='boolean');
 let previous=-1;
 for(const g of sheet.gates){
  valid(...g.at);assert(g.distance>=previous&&g.distance>=0&&g.distance<=1,sheet.name);
  assert(!g.key.toLowerCase().includes('daonly'));
  const nearest=Math.min(...sheet.path.slice(1).map(([x,y],i)=>{
   const [ax,ay]=sheet.path[i],u=x-ax,v=y-ay;
   const amount=Math.min(1,Math.max(0,((g.at[0]-ax)*u+(g.at[1]-ay)*v)/(u*u+v*v||1)));
   return Math.hypot(ax+amount*u-g.at[0],ay+amount*v-g.at[1]);
  }));
  assert(nearest<.025,'gate outside route '+sheet.name);
  previous=g.distance;totals.gates++;
 }
}
assert(pages.filter(s=>s.mid==='Hospital_FW_2F').every(s=>s.gates.every(g=>g.key!=='院长办公室钥匙')));
assert(pages.filter(s=>s.mid==='Hospital_OW_2F').some(s=>s.gates.some(g=>g.key==='院长办公室钥匙')));
assert(pages.some(s=>s.mid==='Hospital_FW_2F'&&s.gates.some(g=>g.key==='L1房间钥匙')));
assert(pages.some(s=>s.mid==='LakeviewHotel_OW_3F'&&s.gates.some(g=>g.key==='3楼走廊钥匙')));
assert(pages.some(s=>s.mid==='Toluca_Prison_OW_2F'&&s.gates.some(g=>g.key==='小刀钥匙')));
assert(pages.some(s=>s.mid==='Labyrinth_FearPathUp'&&s.gates.some(g=>g.kind==='缝')&&s.gates.some(g=>g.kind==='梯')));
console.log(JSON.stringify(totals));
