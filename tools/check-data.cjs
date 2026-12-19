/* Static publication checks. Run: node tools/check-data.cjs */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),context={window:{}};vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root,'data.js'),'utf8'),context);
const D=context.window.SH2_DATA,failures=[];
const assert=(ok,message)=>{if(!ok)failures.push(message)};
new vm.Script(fs.readFileSync(path.join(root,'app.js'),'utf8'));
new vm.Script(fs.readFileSync(path.join(root,'journey.js'),'utf8'));
assert(new Set(D.points.map(p=>p.id)).size===D.points.length,'point IDs must be unique');
const mapIds=new Set(D.maps.map(m=>m.id));
for(const m of D.maps){assert(fs.existsSync(path.join(root,m.image)),'missing map: '+m.image);assert(fs.existsSync(path.join(root,'data','nav-'+m.id+'.js')),'missing graph: '+m.id)}
for(const p of D.points){assert(mapIds.has(p.map),'unknown map for '+p.id);assert(p.xy.every(Number.isFinite),'invalid position '+p.id);if(p.icon)assert(fs.existsSync(path.join(root,p.icon)),'missing icon '+p.icon)}
const variants={};
for(const difficulty of['light','standard','hard'])for(const ng of[false,true]){
 const ps=D.points.filter(p=>p.difficulties.includes(difficulty)&&(!p.ngplus||ng)&&(!p.normalonly||!ng));
 const count=Object.fromEntries(['memo','photo','glimpse'].map(cat=>[cat,new Set(ps.filter(p=>p.category===cat&&p.number).map(p=>p.number)).size]));
 variants[difficulty+(ng?'_ngplus':'_normal')]=count;
 assert(count.memo===68&&count.photo===26&&count.glimpse===26,'collectible roster '+difficulty+'/'+ng);
}
let edges=0,nodes=0;
for(const m of D.maps){vm.runInContext(fs.readFileSync(path.join(root,'data','nav-'+m.id+'.js'),'utf8'),context);const g=context.window.SH2_GRAPHS[m.id];nodes+=g.nodes.length;edges+=g.edges.length;for(const e of g.edges)assert(e[0]>=0&&e[1]>=0&&e[0]<g.nodes.length&&e[1]<g.nodes.length,'invalid graph edge '+m.id)}
const byPoint=Object.fromEntries(D.points.map(p=>[p.id,p])),routeCoverage={};
for(const key of Object.keys(variants)){
 vm.runInContext(fs.readFileSync(path.join(root,'data','routes-'+key+'.js'),'utf8'),context);
 const pack=context.window.SH2_JOURNEYS[key],ps=Object.values(pack.chapters).flatMap(ch=>ch.checkpoints).map(cp=>byPoint[cp.point]);
 assert(ps.every(Boolean),'unknown route checkpoint '+key);
 for(const cat of['memo','photo','glimpse'])assert(new Set(ps.filter(p=>p?.category===cat).map(p=>p.number)).size===variants[key][cat],'route roster '+key+'/'+cat);
 const legs=Object.values(pack.chapters).flatMap(ch=>ch.legs);routeCoverage[key]={resolved:legs.filter(l=>l.status!=='unresolved').length,total:legs.length};
 assert(legs.every(l=>l.status!=='unresolved'||l.paths.length===0),'unresolved route must not invent a connecting line '+key);
}
for(const media of Object.values(D.media||{}))assert(fs.existsSync(path.join(root,media.image)),'missing collection image '+media.image);
for(const marker of Object.values(D.markers||{}))assert(fs.existsSync(path.join(root,marker)),'missing game marker '+marker);
const forbidden=/\.(sav|pak|ucas|utoc|usmap|umap|uasset|locres|pem|pfx|key|rar|zip|7z)$/i;
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name==='.git')continue;const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else assert(!forbidden.test(e.name),'private game/work file included: '+path.relative(root,p))}}walk(root);
console.log(JSON.stringify({passed:failures.length===0,maps:D.maps.length,points:D.points.length,nodes,edges,collectibles:variants,routeCoverage,failures},null,2));
if(failures.length)process.exitCode=1;
