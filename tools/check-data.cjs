'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),ctx=vm.createContext({window:{}});
for(const f of ['data.js','routes.js'])vm.runInContext(read(f),ctx);
new vm.Script(read('app.js'));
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
console.log(JSON.stringify(totals));
