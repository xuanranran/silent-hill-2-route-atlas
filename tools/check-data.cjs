'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),ctx=vm.createContext({window:{}});
for(const f of ['data.js','routes.js'])vm.runInContext(read(f),ctx);
new vm.Script(read('app.js'));new vm.Script(read('threats.js'));new vm.Script(read('stops.js'));new vm.Script(read('field.js'));new vm.Script(read('map-icons.js'));
vm.runInContext(read('checks.js'),ctx);
const cards=vm.runInContext('fieldChecks',ctx);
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
  assert.equal(rows.length,total);
  assert(rows.every(p=>p.symbol===category&&D.field.icons[p.symbol]?.src),category+' layer '+difficulty);
  assert.equal(new Set(rows.map(q=>q.number)).size,total);
  for(let n=1;n<=total;n++)assert(rows.some(p=>p.number===n),category+' '+n);
  if(category==='memo')assert(rows.some(p=>p.number===59&&p.chapter===(ng?'04':'11')))
 }
}
// Distinguish named, scripted transitions from ordinary blocked street segments.
const roadCounts={RoadToCity:5,CityEast:17,CityWest:24,CityEastOW:24,CityWestOW:26};
const passages={
  MartinEnc_BlockedPath:[5,'钻卷帘门'],TunnelRP_Blockade_1:[34,'穿地下通道'],
  FogStorm_Blockade_1:[36,'断路前触发剧情'],FS_Blockade:[36,'挪围栏木板'],'CityWest/HN_Blockade':[36,'玛丽亚开门'],
  'CityWestOW/HN_Blockade':[69,'砸墙穿缝'],Backyard_blockade_1:[69,'开围挡铁门'],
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
  if(mark.passage)assert((passages[m.id+'/'+mark.name]||passages[mark.name])&&mark.passage.detail);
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
   const [num,label]=passages[p.mid+'/'+q.name]||passages[q.name]||[];
   assert(open&&num===i+1&&p.tags.some(t=>t.label===label),'blocked path '+(i+1)+' '+q.name);
   interactions.add(p.mid+'/'+q.name);
  }
 }
}
assert.equal(interactions.size,8);
assert.equal(totals.outdoorSheets,19);
const gateSequence=(n,expected)=>assert.equal(pages[n-1].gates.map(g=>g.kind).join(''),expected);
gateSequence(5,'门钻缝');
gateSequence(6,'门门门门缝翻门');
assert(pages[4].path.some(([x,y])=>Math.abs(x-430)<1&&y<290),'Lindsey north past Katz');
assert(!pages[4].path.some(([x,y])=>x<401&&y>=325),'cannot enter Katz from Lindsey');
assert(pages[10].gates.some(g=>Math.hypot(g.at[0]-387.3,g.at[1]-348.1)<.1),'fog storm alley');
assert(pages[34].path.some(([x,y])=>x<565&&y>200&&y<210),'motel front entrance');
assert(pages[70].gates.some(g=>Math.hypot(g.at[0]-285.94,g.at[1]-239.84)<.2),'night scaffold door');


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
const playlist=pages.flatMap(p=>[p,...(p.continuations||[])]);
const tags=playlist.flatMap(p=>p.tags.map(t=>t.label));
ordered(tags,['车内取地图','进墓园','取钥匙','回围栏','钥匙开红门','修点唱机','林边公寓','投进滑道','女人硬币','蛇硬币']);
ordered(tags,['衣柜内钻缝','下Ⅱ梯','上Ⅰ梯','下Ⅲ梯','拿小钥匙','再上Ⅰ梯','开手铐转阀','下Ⅳ梯','上Ⅴ梯','电箱取钳','剪铁丝','下Ⅶ梯']);
ordered(tags,['寄存装备','录像带和钥匙','工作台取泵阀','装泵阀关蒸汽','开锅炉房门','取酒吧钥匙','取回泵阀','开酒吧厨房门','再装泵阀','取回全部装备','取走廊钥匙','播放录像带','双三角头','最终战']);
for(const [ch,mid,x,y]of [['05','Hospital_FW_BF',589,359],['05','Hospital_FW_2F',608,353],['06','Hospital_OW_BF',306,256],['12','LakeviewHotel_FW_2F',381,247],['12','LakeviewHotel_FW_BF',381,289],['10','Labyrinth_FearPathUp',401.56,276.56]]){
 assert(pages.some(p=>p.mid===mid&&p.ch===ch&&p.path.some(v=>Math.hypot(v[0]-x,v[1]-y)<3)),mid+' '+x+' '+y)
}
// Test clipped shared sections, cross-sheet continuity and U-turns at
// overview scale as well as when zoomed into a corridor.
for(const zoom of [.45,1.5,4]){
 const project=([x,y])=>[x*zoom,y*zoom];
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let last=null;
 for(const [i,p]of playlist.entries()){
  const {route,active}=flow.track(playlist,i,project,8.6,maps.get(p.mid)?.marks);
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
    // A floor switch replaces the previous corridor before the next one is painted.
    if(s.len<=12||s.level!==t.level)continue;
    const x=(s.b[0]-s.a[0])/s.len,y=(s.b[1]-s.a[1])/s.len;
    const projectAlong=q=>(q[0]-s.a[0])*x+(q[1]-s.a[1])*y;
    const away=q=>Math.abs((q[0]-s.a[0])*y-(q[1]-s.a[1])*x);
    const u=projectAlong(t.a),v=projectAlong(t.b);
    const shared=Math.min(Math.max(u,v),s.len)-Math.max(0,Math.min(u,v));
    const clearance=t.pair&&s.pair?Math.min(4.8,.9*t.gap,.9*s.gap):4.8;
    assert(shared<=10||Math.max(away(t.a),away(t.b))>=clearance,'overprinted lanes '+p.name);
   }
  }
  if(i&&p.mid===playlist[i-1].mid&&dist(p.path[0],playlist[i-1].path.at(-1))<.01){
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
// Protect the approach on BOTH sides of a threshold. Merely intersecting a
// room's label (or a still locked door) is insufficient to pass this check.
assert.equal(D.meta.version,'5.0');
for(const key of 'BCA')asset('assets/markers/DecalLabPathsSigns_01_'+key+'_TBA.webp');
totals.guardedPoints=0;
function stage(id){
 const [n,k]=String(id).split('-').map(Number);
 return k?pages[n-1].continuations[k-1]:pages[n-1]
}
function trace(n,samples,tolerance=1.2){
 const p=stage(n);let at=-1;
 for(const [x,y]of samples){
  at=p.path.findIndex(([a,b],k)=>k>at&&Math.hypot(x-a,y-b)<=tolerance);
  assert(at>=0,'missing approach '+n+' at '+[x,y]);totals.guardedPoints++
 }
}
function avoid(n,bars){
 const line=stage(n).path;
 for(const bar of bars){
  const [x,y,z,w]=bar;
  assert(!line.some((a,k)=>k&&crosses([[x,y],[z,w]],[line[k-1],a])),'wall '+n+' '+bar.join())
 }
}
function interact(n,kind,x,y,description){
 const m=stage(n).gates.find(g=>g.kind===kind&&Math.hypot(g.at[0]-x,g.at[1]-y)<1.3);
 assert(m,'unmatched crossing '+n+': '+kind+' '+[x,y]);
 if(description)assert((m.action||'').includes(description)||m.key.includes(description),'wrong action '+n+' '+description)
}
gateSequence(3,'门翻门门门');
trace(3,[[315,221],[337.7,227.2],[333.6,230.1],[324.1,233.5],[321.9,228.1],[315,221],[303.1,214.1]]);
interact(3,'翻',333.6,230.1,'右');interact(3,'门',321.9,228.1,'拔栓');interact(3,'门',303.1,214.1,'汽车配件钥匙');
assert.equal(pages[2].gates.filter(g=>g.kind==='翻').length,1);
for(const n of [12,15,16,23])avoid(n,[[395,416,395,447]]);
trace(15,[[354,439],[382,439],[382,463],[464,463],[464,416],[545,286],[549,204],[691,204],[691,370],[678,346],[464,416],[464,463]]);
interact(15,'门',464.3,415.95,'滑道庭院');interact(15,'翻',545.4,286.33);interact(15,'门',677,346,'东廊');
trace(22,[[300,206],[342.3,207],[342.3,197.4],[342.3,191],[342.3,207],[340,241]]);
interact(22,'门',342.3,197.4,'浴室');
trace(25,[[603,191],[569,115],[569,105],[545,105],[545,126.5],[466,126.5],[466,105],[339,105],[339,128],[253,128],[206,205],[265,377],[400,448],[379,392]]);
avoid(25,[[387,115,387,205],[496,139,496,199]]);
for(const n of [27,28])avoid(n,[[294,91,294,116]]);
interact(28,'钻',225.6,198);interact(28,'门',239,116,'306');
for(const n of [46,51]){trace(n,[[238,162],[136,162],[136,273],[154,273],[136,273],[136,162],[238,162]]);avoid(n,[[185,177,185,241]])}
trace(54,[[295.5,250],[341.5,250],[341.5,136],[487,136],[487,223],[430,259],[430,271]]);
avoid(54,[[470,158,470,222]]);
trace(61,[[471,378],[471,351.5],[498,351.5],[498,287],[528,287],[528,263],[466,268],[575,221],[560,194],[560,155]]);
trace(26,[[360,355],[317,339.5],[299,339.5],[299,289],[328,289],[328,275],[306,230]]);
gateSequence(62,'门口翻缝钻门门梯');
trace(62,[[427.4,364.6],[427.4,238.8],[449.6,238.8],[449.6,220.7],[449.6,191.8],[360.5,191.8],[337,262],[385,279],[360,289],[360,319.5],[360,341],[406,341],[427,341],[427,364.6],[400.5,399.6],[427.7,484]]);
avoid(62,[[470,153,470,222],[371,319,400,319]]);
interact(62,'口',449.6,220.7,'左侧');interact(62,'翻',360.5,191.8,'I1');interact(62,'缝',337.1,262.1,'发电机房');
interact(62,'钻',360.2,319.5,'卫生间');interact(62,'门',406.25,341,'里面');
for(const n of [75,78])trace(n,[[435,270],[435,191],[536,191],[547,169],[628,194],[536,191],[435,191],[435,270]]);
trace(76,[[530,111],[530,268],[548,268],[548,352.7],[517,391],[463,391],[463,211.5],[418,211.5],[366,211.5],[366,263],[323,263],[323,249],[330,199],[330,133]]);
interact(76,'门',516.8,391.4,'拔栓');interact(76,'门',418,211.5,'通电前');interact(76,'门',323,249,'南门');
trace('76-1',[[330,133],[414.8,144.5],[454,151],[454,161],[493,161],[493,190],[463,206],[463,385],[449,385],[430,385]]);
avoid('76-1',[[418,201,418,226]]);
trace(77,[[414,383],[380,385],[365,286.7],[298,286.7],[286.7,249.6],[202,212.2],[215,199],[216.4,100.8]]);
interact(77,'破',414,383);interact(77,'缝',286.7,249.6,'E10');
trace(79,[[450,198],[463,198],[489,228],[463,198],[450,117],[351.5,117],[258,117],[258,175],[326,175]]);
trace(80,[[326,175],[243,169.5],[232,225.5],[411,225.5],[411,242.6],[408.6,266.4],[421.6,277.3],[449.2,288]]);
interact(80,'门',243,169.5,'拔栓');interact(80,'门',411,242.6,'小刀');
interact('80-1','翻',640,367);interact('80-2','翻',640,367);interact('80-2','门',383.6,266.4,'从淋浴房内');
trace(82,[[527.3,314.8],[527.3,280.5],[446,226],[420,302],[409,302],[390,302],[390,235],[265,235],[265,313],[278,313]]);
trace('82-1',[[278,313],[265,358.5],[183,358.5],[183,220],[209,209],[236,183],[228,145],[228,103],[236.7,89.8],[236.7,68.4]]);
trace(83,[[236.7,68.4],[236.7,89.8],[228,103],[228,145],[236,183],[209,209],[209,220],[183,220],[183,358.5],[278,360]]);
trace('83-1',[[105,65],[150,65],[150,130],[174,154],[174,241],[85,241],[85,198]]);
trace(84,[[252,274],[282,274],[282,260],[305.5,260],[305.5,246],[314,225],[305.5,246],[298,274.5],[282,260],[282,274],[252,274]]);
trace('84-1',[[85,198],[85,241],[174,241],[174,196],[191,196],[229,225],[391,225],[391,122]]);
trace(86,[[620,413],[561,413],[561,363],[561,338],[303,338],[303,202],[571,215],[536,238],[536,274],[527,274]]);
interact(86,'缝',561,363,'变形');interact(86,'钻',571,215);
trace('86-1',[[522,263],[447,263],[447,338],[341,360.5],[341,379],[341,360.5],[303,338],[303,241],[278,241],[236,236.4],[236,221],[246,202]]);
interact('86-1','破',236,220,'F10');
trace(87,[[277,189],[536,191],[547,169],[628,194],[628,175],[650,175],[691,192]]);
trace(113,[[384,110],[355.3,125.6],[337,128.7],[312,129.5],[304,134.4],[297.46,151.6],[297.46,170.9],[297.46,151.6],[312,129.5],[355.3,125.6],[384,110]]);
interact(113,'门',355.3,125.6,'剪断');
trace(115,[[567,128],[567,138],[531,138],[531,153],[516,165],[516,189.5],[593,189.5],[616,203.5],[616,239],[622,248],[633,263],[629,273],[622,248],[616,239],[593,189.5],[516,189.5],[516,165],[531,153],[567,128]]);
avoid(115,[[537,154,592,154],[522,174,599,174],[522,180,606,180],[623,194,623,239]]);
assert.equal(pages[114].gates.length,2);
assert(pages[114].path.every((pt,i,r)=>Math.hypot(...r[r.length-1-i].slice(0,2).map((v,k)=>v-pt[k]))<.01),'garden retrace');
for(let j=0;j<7;j++){
 const p=pages[97].path.at(-1-j),q=pages[99].path[j];
 assert(Math.hypot(p[0]-q[0],p[1]-q[1])<.01,'octagon reverse mismatch')
}

trace(66,[[528,301],[528,317],[552,317],[552,337]]);
avoid(66,[[540,301,572,301]]);
trace(68,[[601,421],[601,466],[601,502],[437,502],[437,457],[312,457],[312,472],[288,512],[364,499],[380,499],[380,457],[437,457],[437,515],[437,555]]);
avoid(68,[[403,471,403,514],[322,514,424,514]]);
interact(68,'门',312,472,'北门');interact(68,'门',364,499,'接待');interact(68,'门',437,555,'医院入口钥匙');
gateSequence(69,'门破门翻门门门');
trace(69,[[309,380],[309,403],[360,403],[386,403],[386,394],[404,394],[417.15,395.18],[420.82,399.32],[423.97,409.22],[424.17,419.21],[423.07,421.48],[421,458],[421,481],[457,500],[470.81,504.16],[488.28,508.25],[516,481],[602,481],[602,537],[629,537]]);
avoid(69,[[391,400,391,412],[476,468,476,490]]);
// Use the actual east window of the laundry and the north restaurant
// window. Both differ from the old sketch on the street map.
interact(70,'翻',351.22795,350.87419,'右窗');
interact(70,'翻',312.17579,454.0068,'北窗');
trace(90,[[415.5,224.6],[397,388],[364,440],[367.5,460],[383,503],[398,503],[448,496]]);
trace(91,[[402,496],[402,469],[427,460],[435,440],[547,418],[547,425.5],[580,425.5],[580,447],[580,425.5],[616,425.5],[616,388],[577.7,367],[577.7,306],[628.5,306],[628.5,343.8],[668.5,343.8],[668.5,306],[697,307],[732,307],[732,335],[706.5,335],[732,335],[734,290],[716,245],[704,274],[687,256]]);
avoid(91,[[406,479,433,479],[703,323,726,323],[640,295,640,335],[660,295,660,335],[642,334,659,334]]);
trace(92,[[556,150],[701,150],[556,150],[529,149],[540,166],[460,186]]);
trace(93,[[525,539],[525,506],[345,506],[345,423],[345,308],[359,241],[378,277],[401,277],[431,277],[431,334],[442,334],[476,320]]);
trace(94,[[438,451],[438,380],[264,380],[264,426],[243,426],[243,505],[335,505],[335,464],[295,464]]);
trace(95,[[321,309],[289,320],[289,363],[119,363],[119,312],[182,312]]);
avoid(95,[[252,295,252,340],[199,296,199,319]]);
interact(96,'门',255,333,'拔栓');interact(97,'手铐',253,309,'小钥匙');interact(97,'翻',354,134,'踩车');
trace(98,[[402,320],[402,259],[559,259],[559,408],[472.5,440],[472.5,518],[548,541],[548,491],[548,452],[522,452],[507,473]]);
trace(100,[[507,473],[522,452],[548,452],[548,491],[548,541],[614,517],[614,437],[559,408],[559,259],[405,259],[405,245],[405,191]]);
interact(98,'破',522,452,'砸');interact(100,'缝',522,452,'原墙缝');interact(100,'缝',405,245,'钢丝钳');
for(const n of [98,100])avoid(n,[[490,460,490,482],[500,485,537,485]]);
const ladderPairs=['ⅡⅠ','ⅠⅢ','ⅢⅠ','ⅠⅣ','ⅣⅤ','ⅤⅤ','ⅤⅦ'];
for(const [j,want]of ladderPairs.entries()){
 const a=pages[93+j],b=pages[92+j],here=a.gates.filter(q=>q.ladder);
 assert.equal(here.map(g=>g.ladder).join(''),want);
 assert.equal(b.gates.at(-1).ladder,here[0].ladder,'ladder mismatch '+(94+j));
 assert(b.mid!==a.mid&&b.gates.at(-1).action.includes(b.mid.endsWith('Up')?'下':'上'));
}
trace(101,[[140,108],[163,108],[163,117],[179,117],[179,137],[343,227],[343,272],[537,272],[537,283],[515,283],[537,283],[559,283],[753,283]]);
assert(!pages[100].tags.some(t=>t.label.includes('跳洞')));
trace(102,[[606,91],[405.7,91],[405.7,108],[405.7,124],[436,124],[528,124],[528,304],[528,223],[528,349],[384,349],[323,349],[256,439],[153,489]]);
avoid(102,[[416,100,605,100]]);
interact(102,'门',405.7,108,'剧情');
trace(110,[[251,234],[328,234],[328,317],[375,317],[375,284],[375,317],[328,317]]);
trace(117,[[236,318],[208,316],[174,316],[169,279],[174,262],[208,262],[224,234],[534,234],[534,309],[561,309],[573,328],[591,362],[561,309],[534,234],[332,234],[332,312]]);
interact(117,'缝',169,279,'之前');
for(const n of [117,123])avoid(n,[[347,273,364,273],[347,301,364,301]]);
trace(111,[[248,352],[264,363],[298,363],[315.23,379.3],[321,379],[315.23,379.3],[298,363],[264,352],[234,352],[174,316],[169,279],[208,262]]);
interact(111,'口',315.23,379.3,'东侧');
avoid(111,[[270,372,270,398],[275,378,298,378]]);
trace(129,[[154,80],[154,48],[279,48],[279,87],[369,87],[369,20],[369,11],[404,11]]);
avoid(129,[[298,31,298,75],[359,20,359,75]]);
trace(104,[[390,251],[390,228],[450,228],[477,228],[477,277],[477,228],[390,228]]);
avoid(104,[[400,285,484,285]]);
trace(106,[[609,462],[597,450],[571,450],[571,460],[597,450],[609,462]]);
trace(114,[[701,443],[691,460],[691,491],[706,491],[706,511]]);
for(const n of [107,117]){
 trace(n,[[534,234],[561,309],[573,328],n===107?[585,374]:[581,367],[561,309],[534,234]]);
 avoid(n,[[559,282,559,300]]);
}
trace(107,[[502,161],[465,202],[407,181],[407,212],[387,212]]);
trace(118,[[240,284],[194.9,279.3],[149.5,248],[135,280],[127.7,281],[101,289.6],[75,303],[94,315]]);
interact(118,'翻',195,279.3,'东窗');interact(118,'翻',127.5,281,'西窗');
trace('118-1',[[94,315],[70,354],[70,384],[128,389],[141,388.7],[141,398],[168.4,398],[226.5,409]]);
interact('118-1','翻',70,384,'餐厅');
trace('118-2',[[226.5,409],[168.4,398],[141,398],[141,388.7],[128,389],[70,384],[70,354],[75,315]]);
interact('118-2','翻',70,384,'翻窗');interact('118-2','钻',70,354,'低洞');
for(const stageID of ['118-1','118-2'])avoid(stageID,[[194.6,327,234.7,327],[128.4,393.5,135.5,393.5]]);
const kitchen=stage('118-1').path.slice(1).map(p=>p.slice(0,2)),retrace=stage('118-2').path.map(p=>p.slice(0,2)).reverse();
assert.equal(JSON.stringify(kitchen),JSON.stringify(retrace),'return through cafe and freezer');
trace('118-3',[[75,315],[75,303],[91,289.6],[101,289.6],[113,280],[127.7,281],[149.5,280]]);
interact('118-3','翻',127.7,281,'西窗');interact('118-3','门',101,289.6,'巡逻');
trace('118-4',[[149.5,280],[159,244],[159,240],[159,222],[113,222],[113,143],[101,143],[181.6,107.8],[194,90]]);
trace(119,[[194,90],[181.6,107.8],[101,143],[113,143],[113,222],[161.6,238.5],[170,250],[161.6,238.5],[208,203]]);
trace(120,[[221.5,214],[236.5,214],[236.5,289.5],[274.6,289.5],[274.6,301.2],[274.6,321.5],[287.3,329.7],[274.6,321.5]]);
interact(120,'缝',274.6,301.2,'维修室');interact('120-1','缝',274.6,301.2,'原缝');
trace('120-1',[[274.6,321.5],[274.6,301.2],[274.6,289.5],[315,289.5],[315,212.5],[342.2,212.5],[354.3,145]]);
for(const n of [120,'120-1'])avoid(n,[[255,339,340,339],[270,237,270,271]]);
trace('120-2',[[354,145],[369.7,127.7],[359,116.8],[359,74.5],[333.8,74.5],[333.8,70.25],[333.8,74.5],[359,74.5],[359,116.8],[369.7,127.7],[395,127.7],[429,153]]);
trace(126,[[429,221],[475,187],[516,201],[543,210],[623,234]]);
// Count all registered spawners independently of the along-route subset.
// These are game instances and links, not number of simultaneous enemies.
const registry=new Set(),seen=new Set(),foes=D.points.filter(p=>p.category==='enemy');
const areas={};
for(const p of foes){
 const e=D.encounters[p.enc],m=maps.get(p.map);
 assert(e&&e.name===p.name&&e.map===p.map&&!registry.has(p.enc));registry.add(p.enc);
 assert(Math.hypot(p.xy[0]-e.at[0]*2.56,p.xy[1]-e.at[1]*2.56)<.01);
 for(const [x,y]of [e.at,...e.pts])valid(x,y,m.width/2.56,m.height/2.56);
 for(const [k,list]of Object.entries(e.areas))for(const a of list){
  assert(['spawn','chase','trip','work'].includes(k)&&['box','round','bound'].includes(a.kind));
  assert(a.points.length===(a.kind==='round'?32:4)&&a.points.flat().every(Number.isFinite));
  assert(typeof a.instance==='boolean');areas[k]=(areas[k]||0)+1
 }
}
assert.equal(registry.size,Object.keys(D.encounters).length);
totals.steps=0;totals.foeLinks=0;totals.encounterSheets=0;
for(const [i,p]of pages.entries()){

 if(p.foes.length)totals.encounterSheets++;
 if(i<5||p.mid==='schema')assert(!p.foes.length);
 for(const [j,t]of p.tags.entries())assert(!j||p.tags[j-1].i<t.i);
 totals.steps+=p.tags.length;
 for(const [label]of p.storyFoes||[])assert(p.tags.some(t=>t.label===label));
 let prev=-1;const unique=new Set();
 for(const [id,anchor,f,linked]of p.foes){
  const e=D.encounters[id];
  assert(!unique.has(id)&&registry.has(id)&&e.map===p.mid);
  assert(f>=0&&f>=prev&&f<=1);
  const indexes=[anchor,...linked];
  assert.equal(indexes.length,new Set(indexes).size);
  assert(indexes.every(x=>Number.isInteger(x)&&x>=0&&x<=e.pts.length));
  seen.add(id);unique.add(id);prev=f;totals.foeLinks++
 }
}
assert(pages[92].foes.some(([id,n])=>!n&&D.encounters[id].name==='人偶'&&Math.hypot(D.encounters[id].at[0]-437,D.encounters[id].at[1]-386)<1));
Object.assign(totals,{foes:registry.size,along:seen.size,areas});
assert.equal(totals.foes,562);
totals.visible=Object.values(D.encounters).filter(e=>!e.inactive).length;assert.equal(totals.visible,496);
assert.equal(foes.filter(p=>p.name==='爬虫'&&p.map==='Scene_MaryB').length,8);
assert.equal(totals.sheets,130);


// Stable chapter IDs. A continuation plays in sequence before advancing to
// the next numbered sheet, and is addressable on its own.
const links=pages.flatMap((p,i)=>(p.continuations||[]).map(q=>[i+1,q]));
assert.equal(links.length,49);
assert.equal(links.map(([i])=>i).join(','),'46,46,67,67,67,67,73,73,73,76,80,80,82,83,84,86,87,87,87,88,88,88,88,88,92,100,103,103,103,103,115,115,118,118,118,118,120,120,124,130,130,130,130,130,130,130,130,130,130');
totals.continuations=links.length;totals.schematics=playlist.filter(p=>p.mid==='schema').length;
totals.frames=playlist.length;
for(const [key,p] of links){
 assert.equal(p.after,key);assert.equal(p.ch,pages[key-1].ch);
 assert(p.tags.length>1&&p.tip&&p.risk&&(maps.has(p.mid)||key===67&&p.mid==='schema'));
 assert(p.tags.every((t,i)=>t.label&&t.i<p.path.length&&(!i||t.i>p.tags[i-1].i)));
 for(const q of p.path)valid(q[0],q[1]);
 for(const g of p.gates){
  assert(g.distance>=0&&g.distance<=1);
  const seg=p.path.slice(1).map((v,k)=>[p.path[k],v]);
  assert(seg.some(([a,b])=>Math.abs(Math.hypot(a[0]-g.at[0],a[1]-g.at[1])+Math.hypot(b[0]-g.at[0],b[1]-g.at[1])-Math.hypot(a[0]-b[0],a[1]-b[1]))<.01))
 }
 for(const [id,idx,f]of p.foes){
  assert.equal(D.encounters[id].map,p.mid);assert(idx<=D.encounters[id].pts.length&&f>=0&&f<=1);seen.add(id)
 }
 totals.gates+=p.gates.length;totals.steps+=p.tags.length;totals.foeLinks+=p.foes.length;
 if(p.foes.length)totals.encounterSheets++
}
assert.equal(pages[114].continuations[0].mid,'LakeviewHotel_OW_1F');
assert.equal(pages[114].continuations[1].mid,'LakeviewHotel_OW_2F');
assert(pages[114].continuations[0].tags.at(-1).label.includes('向南上二楼'));
totals.along=seen.size;
const visits=[],waits=[];
for(const [i,p]of playlist.entries()){
 const prev=playlist[i-1];
 if(p.sceneBreak)assert(['88-4','88-5','130-7'].includes(p.after+'-'+p.piece)&&/电视|对话/.test(p.sceneBreak));
 if(prev&&prev.mid===p.mid&&p!==pages[53]&&!p.sceneBreak)assert(Math.hypot(...p.path[0].slice(0,2).map((x,j)=>x-prev.path.at(-1)[j]))<.01,'same-map handoff '+p.name);
 const arc=[0];for(let j=1;j<p.path.length;j++)arc.push(arc.at(-1)+Math.hypot(p.path[j][0]-p.path[j-1][0],p.path[j][1]-p.path[j-1][1]));
 let last=-1;
 for(const q of p.stops||[]){
  assert(q.i>last&&q.i<p.path.length&&q.place);last=q.i;
  assert(Math.abs(q.distance-arc[q.i]/arc.at(-1))<.00001);
  valid(...q.at);
  if(q.type==='save'){
   assert.equal(q.order,visits.length+1);
   assert(Math.hypot(...q.at.map((v,j)=>v-p.path[q.i][j]))<23,p.name);
   if(q.symbol)assert((p.mid==='schema'?D.maps.flatMap(m=>m.marks||[]):maps.get(p.mid).marks).some(m=>m.name===q.symbol&&m.group==='Save'&&!m.inactiveSave));
   visits.push(q.place)
  }else{
   assert(q.type==='wait'&&q.note&&p.ch==='11');waits.push(q.place)
  }
 }
}
avoid('120-2',[[341.9,65,345.9,65],[344,62.9,344,66.7]]);
assert.equal(visits.length,D.saveSummary.visits);assert.equal(visits.length,76);
assert.equal(new Set(visits).size,44);assert.equal(waits.length,9);
assert.equal(visits.filter(s=>s==='监狱庭院').length,5);
assert.equal(visits.at(-1),'终战前九格');
assert.equal(visits.filter(s=>s==='迷宫中心').length,4);
assert(stage(102).stops[0].i<stage(102).tags.find(t=>t.label.includes('拿巨剑')).i);
totals.visits=visits.length;totals.saves=new Set(visits).size;totals.lookouts=waits.length;
assert.equal(playlist.length,179);
assert.equal(playlist.filter(p=>p.sceneBreak).length,3);
assert.equal(totals.schematics,0);
assert.equal(totals.hand,89);
const handRows=D.maps.flatMap(m=>m.labels.filter(t=>t.hand));
assert.equal(handRows.filter(l=>l.groupSize).length,75);
const car=maps.get('CityEast').labels.find(l=>l.text==='绿蓝色车');
assert.equal(car.widget,'Note_WoodSideKey');assert.equal(car.groupSize[0],500);
assert.equal(car.box[0]+car.groupSize[0]/2,1422);
assert(Math.abs(car.groupSize[1]-90.03017)<.001);
const prisonFloor=maps.get('Toluca_Prison_OW_2F').labels.find(l=>l.text==='托卢卡监狱2楼');
for(const i of [0,1])assert(Math.abs(prisonFloor.box[i]+prisonFloor.pivot[i]*prisonFloor.box[i+2]-[1286.839,1306.333][i])<.01);
asset('assets/fonts/AtlasMapHandSymbols.woff2');
assert.equal(handRows.filter(t=>t.text==='∜').length,2);
assert(D.maps.flatMap(m=>m.marks||[]).filter(t=>t.objective).length>=300);
assert.equal(D.maps.flatMap(m=>m.marks||[]).filter(t=>t.hiddenSlot&&t.objective).length,17);
assert.equal(D.maps.flatMap(m=>m.labels).filter(t=>t.hand&&t.pivot).length,23);
assert.deepEqual([...maps.get('CityEast').marks.find(m=>m.name==='RosewaterPark_Objective').box],[152,24,256,256]);
assert.equal(pages[66].continuations[0].stops[0].order,31);
assert(pages[66].continuations.at(-1).tags.at(-1).label.includes('电梯'));
assert.equal(D.maps.filter(m=>m.reconstruction).length,25);
assert.equal(playlist.filter(p=>maps.get(p.mid)?.reconstruction).length,33);
for(const n of [7,8,10,70])assert(pages[n-1].gates.some(g=>Math.hypot(g.at[0]-296.14,g.at[1]-418.21)<.01),'diagonal doorway at Neely’s Bar #'+n);
for(const p of playlist)for(const key of p.questIDs||[]){
 const t=D.points.find(q=>q.id===key);assert(t?.category==='quest'&&t.map===p.mid,'quest stage '+key);
}
assert.equal(playlist.filter(p=>p.questIDs).length,80);
assert(!pages[110].questIDs);
assert.equal(pages[103].questIDs.length,1);
assert(!D.points.some(p=>p.fieldCode!=null));
const legend=D.field.icons;
for(const v of Object.values(legend)){asset(v.src);assert(v.w>0&&v.h>0&&v.src.endsWith('.svg'))}
const supplies=D.points.filter(p=>['handgun','shotgun','rifle','drink','syringe'].includes(p.category));
assert.equal(supplies.length,600);
assert.equal(new Set(supplies.map(p=>p.id.split(':')[0])).size,596);
for(const p of [...supplies,...foes,...D.points.filter(p=>p.category==='quest'||p.category==='photo')]){
 const m=maps.get(p.map);assert(legend[p.symbol]);valid(...p.xy,m.width,m.height)
}
assert.equal(supplies.filter(p=>p.supplyRule).length,63);
assert.equal(supplies.filter(p=>p.category==='shotgun'&&p.supplyRule==='抽象爸爸').length,5);
for(const [level,n]of [['light',16],['standard',10],['hard',0]])assert.equal(D.field.difficulty['抽象爸爸'].values[level][0].shotgun,n);
assert(playlist.filter(p=>p.mid==='Scene_LabBoss').every(p=>p.ch==='10'));
assert.equal(playlist.filter(p=>p.mid==='Scene_LabBoss').length,5);
const series=i=>[pages[i-1],...pages[i-1].continuations].flatMap(p=>p.tags.map(t=>t.label));
ordered(series(73),['接待台存档','穿过破口','下长楼梯','开井室门','确认跳井','落入井底','敲破空心墙','穿出墙缝','开门下水','上台阶','进入虫房','拿螺旋文字钥匙','输密码出门','开地栅下跳']);
ordered(series(88),['红方块存档','开报纸门','战斗开始','追安吉拉','砸第一台电视','侧身穿左缝','开右边的门','砸第二台电视','砸第三台电视','穿过风扇通道','结束战斗']);
ordered(series(103),['墓穴落点','推开血门','推第二扇门','冷库战开始','起雾后听脚步','警惕移动肉架','推开冷库滑门','木线轴存档','码头尽头上船','抵达对岸']);
ordered(series(130),['九格存档室','双三角头','猩红蛋','锈色蛋','西门装一枚蛋','东门装另一枚','独白开始','尽头门前','西侧补给','东侧补给','北面拐角','爬直梯','触发最终战','战斗起点','坠落后起点','换场落点','最后一击']);
totals.geometryCards=Object.keys(cards).length;
assert.equal(totals.geometryCards,20);
for(const [k,c] of Object.entries(cards)){
 assert(stage(k).name && c.labels.length>=2 && c.now.length>=2 && c.solids.focus.length,c.title);
 for(const [x,y]of [...c.labels,...c.now,...c.old,...Object.values(c.solids).flat(2)])assert(Number.isFinite(x)&&Number.isFinite(y),k)
}
const keyBarrier=[[344,62.9],[344,66.7]], keyCard=cards['120-2'];
const crossesBarrier=(path,wall)=>path.slice(1).some((b,i)=>crosses(wall,[path[i],b]));
assert(crossesBarrier(keyCard.old,keyBarrier)&&!crossesBarrier(keyCard.now,keyBarrier));
trace('120-2',[[370,127.7],[359,116.8],[359,74.5],[333.8,74.5],[333.8,70.25],[333.8,74.5],[359,74.5],[359,116.8],[370,127.7],[394.9,127.7],[408.52,137.566],[429.3,152.7]]);
assert(!stage(111).gates.some(g=>Math.hypot(g.at[0]-264,g.at[1]-372)<4),'217 bathroom detour');
assert(stage(117).gates.some(g=>g.kind==='缝'&&g.action.includes('之前')));
for(const n of [13,17,24])avoid(n,[[372,405,372,428]]);
trace(13,[[365,400],[382,400],[382,465],[268,491],[291,491],[291,516]]);
trace(47,[[437,264],[360,264],[360,233],[351,233]]);
trace(52,[[434,469],[377,459],[377,483],[473,492],[489.6,492]]);
trace(65,[[496,341],[531,341],[531,258]]);
// The pickup lives on the log pile. The optional leg uses a separate
// interaction position on the path side instead of stepping into the wood.
const ranch=pages[1],ngRanch={...ranch,...ranch.newGamePlus};
const saw=D.points.find(p=>p.item==='Chainsaw'),logMap=maps.get('RoadToCity');
assert.equal(D.points.filter(p=>p.symbol==='chainsaw').length,1);
assert(saw?.symbol==='chainsaw'&&saw.map===ranch.mid&&saw.ngplus&&saw.category==='weapon');
assert(!ranch.tags.some(t=>t.item||t.label.includes('电锯')));
assert.equal(pages.filter(p=>p.newGamePlus).length,1);
assert.equal(ngRanch.tags.length,ranch.tags.length+1);
assert.equal(ngRanch.tags[5].item,'Chainsaw');
assert.equal(ngRanch.tags[5].label,'原木堆取电锯');
const approach=ngRanch.path[ngRanch.tags[5].i],sawActor=[33748.567,25874.6097];
for(const [i,n] of sawActor.entries())assert(Math.abs(saw.xy[i]-(logMap.offset[i]+n*logMap.scale[i]))<.002);
const nearLog=approach.slice(0,2).map((v,i)=>(v*2.56-logMap.offset[i])/logMap.scale[i]);
assert(nearLog[1]>25886+40&&Math.hypot(nearLog[0]-sawActor[0],nearLog[1]-sawActor[1])<90);
assert.equal(ranch.path[0].join(),ngRanch.path[0].join());
assert.equal(ranch.path.at(-1).join(),ngRanch.path.at(-1).join());
assert.equal(D.points.find(p=>p.symbol==='glimpse'&&p.number===7).map,'BlueCreek_1F');
assert.equal(D.points.find(p=>p.symbol==='glimpse'&&p.number===8).map,'BlueCreek_2F');
assert(D.points.find(p=>p.symbol==='memo'&&p.number===61).roomReward);
for(const [i,t]of ngRanch.tags.entries())assert(t.i<ngRanch.path.length&&(!i||t.i>ngRanch.tags[i-1].i));
for(const gap of [7.3,8.6])for(let pct=32;pct<=600;pct++){
 const {route,active}=flow.track([pages[0],ngRanch,pages[2]],1,([x,y])=>[x*pct/100,y*pct/100],gap,logMap.marks);
 assert(active.length>0&&route.length>0);
 for(const [j,t]of route.entries()){
  assert(Number.isFinite(t.len)&&t.len>0);
  if(j)assert(Math.hypot(t.a[0]-route[j-1].b[0],t.a[1]-route[j-1].b[1])<.001);
  for(const marker of logMap.marks.filter(q=>q.roadIDs))assert(!crosses(roadChecks.get(marker).map(([x,y])=>[x*pct/100,y*pct/100]),[t.a,t.b]),marker.name)
 }
}
totals.newGamePlusSteps=totals.steps+1;totals.chainsawVariants=1138;
// Western South Vale is one sheet with two visits. The return after the
// hospital must not inherit any daytime or fog-storm encounters.
// Otherworld South Vale retains its independent preference.
const valePages=pages.slice(68,71),sectorIDs=new Set();
assert.equal(pages.filter(t=>t.foeSections&&!t.foeMode).length,3);
const phaseSheets=playlist.filter(t=>t.foeSections);
totals.phased=phaseSheets.length;
totals.phaseCount=phaseSheets.reduce((sum,p)=>sum+p.foeSections.length,0);
for(const p of phaseSheets){
 assert.equal(p.foeSections[0].at,0);
 assert.equal(p.foeSections[0].start,0);
 const marked=p.foeSections.flatMap(v=>v.ids);
 assert.equal(marked.join(),p.foes.map(v=>v[0]).join());
 assert.equal(marked.length,new Set(marked).size);
 for(const [i,z]of p.foeSections.entries()){
  assert(z.hint&&z.title&&z.start<p.path.length);
  const next=p.foeSections[i+1];
  if(next)assert(z.at<next.at&&z.start<next.start);
  for(const id of z.ids){
   const mark=p.foes.find(q=>q[0]===id);
   assert(mark[2]>=z.at-.00001&&mark[2]<=(next?.at??1)+.00001,p.name+' '+z.title);
  }
 }
}
assert.equal(stage(27).foes.length,1);
assert.equal(stage(28).foeSections.map(a=>a.ids.length).join(),'8,5');
assert.equal(stage(28).foeSections[1].start,stage(28).tags.find(t=>t.label==='拆下阀门').i);
assert(stage(28).foes.every(a=>!stage(27).foes.some(b=>b[0]===a[0])));
assert.equal(stage(28).foeSections[1].ids.filter(k=>D.encounters[k].name==='人偶').length,2);
assert.equal(stage(28).foeSections[1].ids.filter(k=>D.encounters[k].crawl).length,1);
assert.equal(stage(22).foes.filter(([id])=>D.encounters[id].rising).length,5);
assert.equal(stage(38).foes.length+stage(39).foes.length,0);
assert(stage(43).foes.some(([u])=>D.encounters[u].name==='蜘蛛人偶'));
assert.equal(stage(87).foes.length,0);
assert(stage(87).storyFoes.length);
assert(!stage(98).foes.some(([u])=>D.encounters[u].name==='曼达林'));
assert.equal(stage(98).foes.filter(([u])=>D.encounters[u].name==='三角头').length,1);
assert.equal(stage(101).foeSections.map(a=>a.ids.length).join(),'4,4,3,1');
assert.equal(stage('80-1').foes.filter(([u])=>D.encounters[u].name==='护士').length,1);
assert.equal(stage('80-1').foes.filter(([u])=>D.encounters[u].startDown).length,0);
const onFigurine=new Set(['d79ae','ded22','d38ff','96420']);
assert(!stage(108).foes.some(([u])=>onFigurine.has(u.slice(0,5))));
assert.equal(stage(109).foes.filter(([u])=>onFigurine.has(u.slice(0,5))).length,4);
const branchLoot=supplies.filter(p=>p.cubeBranch);
assert.equal(branchLoot.length,5);
const foundBranch=new Set();
assert.equal(D.cubeRooms.floors.length,3);
for(const [j,f]of D.cubeRooms.floors.entries()){
 assert(f.w&&f.h&&f.foot&&f.walls&&f.furniture&&f.lines.length);
 for(const [id,v]of Object.entries(f.items)){
  assert(!foundBranch.has(id)&&branchLoot.find(p=>p.id===id)?.cubeBranch===j+1);
  valid(...v.xy,f.w,f.h);foundBranch.add(id)
 }
}
assert.equal(foundBranch.size,5);
assert.equal(D.points.filter(p=>p.cubePhoto&&p.number===21).length,1);
assert.equal(supplies.filter(p=>p.cemetery).length,2);
const pastIDs=new Map();
for(const [i,p]of pages.entries())for(const [j,s]of [p,...p.continuations||[]].entries()){
 for(const [id]of s.foes){
  const previous=s.previousFoes?.[id];
  assert.equal(previous,pastIDs.get(id));
  pastIDs.set(id,(i+1)+(j?'-'+j:''))
 }
}
assert.equal(valePages.map(t=>t.foes.length).join(),'21,22,2');
assert.equal(valePages.map(t=>t.foeSections.length).join(),'10,12,4');
for(const [n,s]of valePages.entries()){
 assert.equal(s.ch,'07');
 assert.equal(s.mid,n?'CityEastOW':'CityWestOW');
 assert.equal(s.foeSections[0].at,0);
 assert.deepEqual(Array.from(s.foeSections.flatMap(v=>v.ids)),Array.from(s.foes,k=>k[0]));
 let prev=-1;
 const arc=s.path.reduce((a,q,j)=>[...a,j?a[j-1]+Math.hypot(q[0]-s.path[j-1][0],q[1]-s.path[j-1][1]):0],[]);
 for(const [i,z]of s.foeSections.entries()){
  assert(z.title&&z.hint&&z.start>prev&&z.start<s.path.length);
  assert(Math.abs(arc[z.start]/arc.at(-1)-z.at)<1e-6);
  prev=z.start;
  for(const id of z.ids){
   const record=s.foes.find(v=>v[0]===id);
   assert(!sectorIDs.has(id)&&D.encounters[id].map===s.mid);
   sectorIDs.add(id);
   assert(record[2]>=z.at-.00001&&record[2]<=(s.foeSections[i+1]?.at??1)+.00001)
  }
 }
}
assert.equal(sectorIDs.size,45);
const sectionNames=(n,title)=>Array.from(pages[n-1].foeSections.find(z=>z.title===title).ids,u=>D.encounters[u].name).sort().join();
assert.equal(sectionNames(69,'湖畔餐厅'),['爬虫','人偶','卧躯','护士'].sort().join());
assert.equal(sectionNames(69,'存档室'),'');
assert.equal(sectionNames(69,'隧道外街道'),'');
assert.equal(sectionNames(69,'铁网隧道'),'曼达林');
assert.equal(sectionNames(70,'尼利酒吧'),'');
assert.equal(sectionNames(70,'洗衣店前室'),'护士');
assert.equal(sectionNames(71,'北侧隧道'),'曼达林,曼达林');
assert(!Array.from(sectorIDs).some(u=>u.startsWith('0c843')||u.startsWith('cbbe0')));
for(const [map,k]of [['CityEastOW',57],['CityWestOW',52]])assert.equal(foes.filter(t=>t.map===map).length,k);
const revisit=pages[71],section=revisit.visit;
assert.equal(revisit.ch,'08');
// The second visit starts with an automatic Angela scene. Only afterwards
// does the player search the ground for the Historical Society key.
const sceneTag=revisit.tags[2],groundTag=revisit.tags[3];
assert.equal(revisit.tags.length,7);
assert.equal(sceneTag.scene,'C046');assert.equal(groundTag.interaction,'GC015');
assert.equal(sceneTag.kind,'自动触发');assert.equal(groundTag.kind,'手动调查');
ordered(revisit.tags.map(t=>t.label),['进公园','安吉拉','调查地面取钥匙','出园','西行','资料馆正门']);
assert(/铁门.*安吉拉.*过场结束后.*雕像前.*盒子.*历史资料馆钥匙/.test(revisit.tip));
assert(sceneTag.focusFrom<sceneTag.i&&sceneTag.i<groundTag.i&&groundTag.i<revisit.stops[0].i);
const atNight=(j,x,y)=>Math.hypot(revisit.path[j][0]-x,revisit.path[j][1]-y)<.015;
assert(atNight(sceneTag.focusFrom,669.2,123.7));
assert(atNight(sceneTag.i,609.29548,122.90685));
assert(atNight(groundTag.i,598.34119,117.48879));
const plan=revisit.scenePlan;
for(const k of ['walk','wall','plinth','bench','hedge'])assert(plan[k].every(ring=>ring.length>=3&&ring.flat().every(Number.isFinite)));
const inScene=i=>[0,1].every(axis=>revisit.path[i][axis]>=plan.trigger[0][axis]&&revisit.path[i][axis]<=plan.trigger[1][axis]);
assert(inScene(sceneTag.i)&&!inScene(groundTag.i)&&!inScene(sceneTag.i-1));
assert(Math.abs(plan.statue[0]-revisit.path[groundTag.i][0])<.3&&plan.statue[1]<revisit.path[groundTag.i][1]);
assert.equal(revisit.mid,'CityWest');
assert(section?.quiet&&!revisit.foes.length&&!revisit.storyFoes?.length);
assert(revisit.risk.includes('没有敌人')&&!/人偶|爬虫|卧躯/.test(revisit.risk));
assert.equal(new Set(section.points).size,section.points.length);
const nightPoints=section.points.map(id=>D.points.find(t=>t.id===id));
assert(nightPoints.every(p=>p&&p.map==='CityWest'&&!p.enc&&p.category!=='enemy'));
assert.equal(revisit.stops.map(t=>t.symbol).join(),section.saves.join());
assert.equal(section.saves.join(),'Motel_Save,Bowling_Save');
assert.equal(revisit.stops.map(t=>t.order).join(),'37,38');
assert(nightPoints.some(p=>p.item==='WcOW_HistoricalSocietyKey'&&revisit.questIDs.includes(p.id)));
const parkKey=nightPoints.find(p=>p.item==='WcOW_HistoricalSocietyKey');
const toKey=t=>Math.hypot(...parkKey.xy.map((v,i)=>v/2.56-revisit.path[t.i][i]));
assert(toKey(sceneTag)>10&&toKey(groundTag)<2);
assert(nightPoints.some(p=>p.category==='glimpse'&&p.number===10));
assert(nightPoints.every(p=>p.xy[0]/2.56>180&&p.xy[1]/2.56<232));
for(const difficulty of ['light','standard','hard'])for(const ng of [true,false]){
 const visible=nightPoints.filter(p=>p.difficulties.includes(difficulty)&&(ng||!p.ngplus)&&(!ng||!p.normalonly));
 for(const [key,n]of Object.entries({enemy:0,quest:1,save:2,glimpse:1,memo:ng?1:0,drink:3,handgun:6,syringe:3}))assert.equal(visible.filter(t=>t.category===key).length,n,'night '+key);
 if(ng)assert(visible.some(t=>t.item==='End_Bliss_Bowling_Note'));
}
assert(pages[34].foes.length&&pages[35].foes.length);
assert(pages[70].foes.some(q=>D.encounters[q[0]].name==='曼达林'));
assert(pages[72].continuations.find(p=>p.mid==='Scene_HistoryPit').foes.some(q=>D.encounters[q[0]].name==='卧躯'));
totals.nightSupplies=nightPoints.filter(p=>['drink','syringe','handgun','shotgun','rifle'].includes(p.category)).length;
console.log(JSON.stringify(totals));
