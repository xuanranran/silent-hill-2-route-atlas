'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),ctx=vm.createContext({window:{}});
const evaluate=f=>vm.runInContext(read(f),ctx);
new vm.Script(read('app.js'));evaluate('data.js');
const D=ctx.window.ATLAS,P=new Map(D.points.map(p=>[p.id,p])),maps=new Map(D.maps.map(m=>[m.id,m]));
assert.equal(P.size,D.points.length);assert.equal(D.chapters.length,12);
assert.doesNotMatch(read('index.html')+read('app.js'),/setStartMap|setStart\(|type=["']?checkbox|toggleDone|detailStart|exportProgress/);
function asset(f){assert(!f.includes('..') && fs.existsSync(path.join(root,f)),f)}
function xy(id,q){const m=maps.get(id);assert(m&&q.every(Number.isFinite)&&q[0]>=0&&q[0]<=m.width&&q[1]>=0&&q[1]<=m.height,id+' '+q)}
for(const m of D.maps){
 asset(m.image);
 for(const l of m.labels){assert(l.box.every(Number.isFinite)&&l.size>0);if(l.face==='Mapfont_Fancy')assert.equal(l.factor,.5)}
 for(const a of m.anchors||[]){const [x,y]=a.world,[c,s]=m.rotation;[c*x-s*y,s*x+c*y].forEach((z,i)=>assert(Math.abs(z*m.scale[i]+m.offset[i]-a.pixel[i])<.02,m.id))}
}
for(const p of P.values()){if(p.icon)asset(p.icon);if(['memo','glimpse','photo'].includes(p.category)){asset(p.media.image);xy(p.map,p.xy)}}
for(const f of Object.values(D.markers))asset(f);
const summary={};
for(const difficulty of ['light','standard','hard'])for(const ng of [false,true]){
 const id=difficulty+(ng?'_ngplus':'_normal');evaluate('data/routes-'+id+'.js');const route=ctx.window.TOURS[id];
 const cps=Object.values(route).flatMap(c=>c.checkpoints),ps=cps.map(q=>P.get(q.point));
 for(const [cat,n]of Object.entries(D.meta.collectibles)){
  const nums=ps.filter(p=>p.category===cat).map(p=>p.number).sort((a,b)=>a-b);
  assert.deepEqual(nums,Array.from({length:n},(_,i)=>i+1),id+' '+cat);
 }
 for(const p of ps)assert(p.difficulties.includes(difficulty)&&(ng||!p.ngplus)&&(!ng||!p.normalonly),p.id);
 const counts={walk:0,guide:0,event:0,near:0,returns:0,paper:0};
 for(const [cid,c]of Object.entries(route)){
  assert.equal(c.legs.length,c.checkpoints.length-1);
  c.checkpoints.forEach(q=>xy(q.map,q.xy));
  for(const [i,l]of c.legs.entries()){
   const a=c.checkpoints[i],b=c.checkpoints[i+1],s=cid+' '+a.title+' → '+b.title;
   counts[l.status]++;if(l.source==='paper')counts.paper++;
   if(l.status!=='walk'){assert(!l.paths.length,s);if(l.status==='guide')assert(b.instruction,s);if(l.status==='event')assert(l.action,s);continue}
   if(l.paths.some(t=>t.back))counts.returns++;
   const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
   assert(l.paths.length&&a.map===l.paths[0].map&&b.map===l.paths.at(-1).map,s);
   assert(dist(a.xy,l.paths[0].points[0])<.3&&dist(b.xy,l.paths.at(-1).points.at(-1))<.3,s);
   for(const [j,t]of l.paths.entries()){
    t.points.forEach(p=>xy(t.map,p));if(!j)continue;const old=l.paths[j-1];
    if(old.map===t.map)assert(dist(old.points.at(-1),t.points[0])<.3,s);
    else assert(old.action||t.action,s)
   }
  }
 }
 function seq(ch,keys){const tokens=route[ch].checkpoints.map(x=>x.token);let i=-1;for(const k of keys){i=tokens.indexOf(k,i+1);assert(i>=0,id+' '+ch+' '+k)}}
 seq('01',['0','1','2','3','road','6','road','gate','7','town','juke','41','apt']);
 seq('02',['20','13','22','23']);seq('03',['clock','4','clock','7','clock','18','clock','20','21']);
 seq('10',['wardrobe','u2','d2','d1','u1','u3','d3','4','d1','u1','cuffs','u4','d4','d5','u5','5','u5','d5','d6','u6','6','u6','d6','wires','cube','7','cube','saveanger','8','savelake']);
 seq('11',['piano','7','9','11','elev','60','elev','62','63']);seq('12',['9','last','end']);
 for(const [name,sign]of [['从南口向北下至 B1',-1],['从北口向南上至 2F',1]]){
  const part=route['11'].legs.flatMap(l=>l.paths).find(t=>t.action===name);
  assert(part&&part.map==='LakeviewHotel_OW_1F'&&Math.sign(part.points.at(-1)[1]-part.points[0][1])===sign,name);
 }
 const shop=route['01'].legs[route['01'].checkpoints.findIndex(c=>c.token==='6')];assert(shop.paths.length>0&&shop.paths.every(t=>t.back),'shop return');
 assert.equal(route['10'].legs.some(l=>l.paths.some(t=>t.action==='侧身穿过衣柜墙缝')),true);
 summary[id]=counts;
}
console.log(JSON.stringify(summary,null,2));
