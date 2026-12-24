'use strict';
// Keep the first-screen catalog and reachability hints in lockstep with
// the offline source files, without a browser, server or network dependency.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html'),head=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const full=vm.createContext({window:{}});
for(const name of ['data','routes','rooms','checks'])vm.runInContext(read(name+'.js'),full);
const {BOOK,PLATES,ROOMS}=full.window;
const fullChecks=vm.runInContext('fieldChecks',full);
const plain=v=>JSON.parse(JSON.stringify(v));
const loaded=html.match(/<script src="([^"]+)"/g).map(s=>s.split('"')[1].split('?')[0]);
assert(!loaded.includes('checks.js')&&!loaded.includes('rooms.js'));
assert(loaded.indexOf('details.js')>=0&&loaded.indexOf('details.js')<loaded.indexOf('room-nav.js'));
for(const f of loaded)new vm.Script(read(f));
const preview=new vm.Script(head);
function image(hash,storage={}){
 const made=[];
 const document={createElement:()=>({}),head:{append:t=>made.push(t)}};
 preview.runInNewContext({location:{hash,protocol:'https:'},localStorage:{getItem:()=>JSON.stringify(storage)},document});
 const images=made.filter(t=>t.as==='image');
 assert(images.length<=1);
 return images[0]?.href
}
const maps=new Map(BOOK.maps.map(m=>[m.id,m.image]));
let routes=0;
for(const [i,p]of PLATES.entries()){
 for(const [part,v]of [p,...(p.continuations||[])].entries()){
  const hash='#route-'+(i+1)+(part?'-'+part:'');
  assert.equal(image(hash+'-step-1'),maps.get(v.mid),hash);routes++
 }
 if(p.visit)assert.equal(image('#atlas-'+p.mid+'-'+(i+1)),maps.get(p.mid))
}
for(const {id,image:src}of BOOK.maps)assert.equal(image('#atlas-'+id),src);
assert.equal(image(''),maps.get(PLATES[0].mid));
assert.equal(image('',{mode:'route',i:69,part:0,edition:'5.0'}),maps.get(PLATES[69].mid));
assert.equal(image('#room-saul-3'),undefined);
assert.equal(image('#atlas-unknown-location'),undefined);
const css=read('style.css');
const rules=[...css.matchAll(/@font-face\{font-family:Body;src:url\(([^()]+)\);([^}]*)unicode-range:([^}]+)\}/g)];
assert.equal(rules.length,6);
const codes=[new Set(),new Set()];
for(const [,source,weight,ranges]of rules){
 const file=fs.readFileSync(path.resolve(root,source));assert.equal(file.toString('ascii',0,4),'wOF2');
 const group=codes[Number(weight.includes('bold'))];
 for(const range of ranges.split(',')){
  const [lo,hi=lo]=range.slice(2).split('-').map(v=>parseInt(v,16));
  for(let n=lo;n<=hi;n++){assert(!group.has(n),range);group.add(n)}
 }
}
assert.deepEqual(codes[0],codes[1]);assert(codes[0].size>1300);
async function check(){
 const requests=[];
 const ctx=vm.createContext({window:{},location:{protocol:'https:',hash:'#route-1'},document:{
  createElement:()=>({remove(){}}),head:{append:tag=>requests.push(tag)}
 }});
 const api=vm.runInContext(read('details.js')+'\nAtlasDetails',ctx);
 assert.equal(requests.length,0);
 const before=ctx.window.ROOMS,first=before[0].floors[0];
 const lite=plain(ROOMS);
 for(const b of lite)for(const f of b.floors){delete f.walls;delete f.furniture}
 assert.deepEqual(plain(before),lite);
 assert.deepEqual(plain(api.proof('129')),plain(fullChecks['129']));
 for(const k of Object.keys(fullChecks))assert(api.proof(k));
 const x=api.need('plans');assert.equal(api.need('plans'),x);assert.equal(requests.length,1);
 requests.shift().onerror();assert.equal(await x,false);assert(!api.ready('plans'));
 for(const [k,name] of [['plans','rooms.js'],['proof','checks.js']]){
  const job=api.need(k);assert.equal(requests.length,1);
  const tag=requests.shift();assert.equal(tag.src.split('?')[0],name);
  vm.runInContext(read(name),ctx);tag.onload();assert(await job);
  assert(api.ready(k));assert(await api.need(k));assert.equal(requests.length,0)
 }
 assert.strictEqual(before,ctx.window.ROOMS);
 assert.strictEqual(first,before[0].floors[0]);
 assert.deepEqual(plain(before),plain(ROOMS));
 for(const k of Object.keys(fullChecks))assert.deepEqual(plain(api.proof(k)),plain(fullChecks[k]));
 console.log('Boot catalog verified across '+routes+' routes, '+maps.size+' maps, '+ROOMS.length+' locations and '+Object.keys(fullChecks).length+' evidence views.')
}
check().catch(e=>{console.error(e);process.exitCode=1});
