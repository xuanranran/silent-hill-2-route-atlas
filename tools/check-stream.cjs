'use strict';
// The offline JS packets are canonical. Compare each decoded byte, including
// shade fields, vertex colours, triangle order, surfaces and the height flags.
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),z=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const source=read('scene3d.js'),codec=source.split('// BEGIN ATLAS DECODER')[1].split('// END ATLAS DECODER')[0];
const stream=source.slice(source.indexOf('function packetWorker(){'),source.indexOf('// A single decoding worker'));
const test=vm.runInThisContext('(()=>{'+codec+';return unpackAtlas})()');
const run=vm.runInThisContext('(self,fetch)=>{'+codec+';'+stream+';packetWorker()}');
const dir=n=>fs.readdirSync(path.join(root,'assets',n)).filter(f=>f.endsWith('.js')).map(f=>'assets/'+n+'/'+f);
// Validate the early routing hints against the independently loaded chapter
// tables. A stale hint must never trigger a speculative download to a bad ID.
const arrivalMarker='const arrivals=';
const hints=JSON.parse(source.split(arrivalMarker)[1].split(';\n')[0]);
const target=vm.runInThisContext('(()=>{const arrivals='+JSON.stringify(hints)+';'+source.slice(source.indexOf('const prediction='),source.indexOf('function saveBytes()'))+';return prediction})()');
const chapters=vm.createContext({window:{WALK_FLOORS:{}}});
for(const key of ['data','routes','flow','pilot3d'])vm.runInContext(read(key+'.js'),chapters);
const seen=new Set();
for(const file of dir('3d')){
 vm.runInContext(read(file),chapters);
 const model=chapters.window.AtlasPilot.decorate(chapters.window.WALK_FLOORS[path.basename(file,'.js')]);
 for(const route of model.sections){
  assert.equal(hints.routes[route.key],route.mid,route.key);
  assert(Object.hasOwn(hints.size,route.mid),route.mid);
  seen.add(route.key);
  if(!route.spaces)continue;
  for(const area of route.spaces){
   assert.equal(target(route.key,{node:area.start+(area.after?1:0)}),area.mid);
   assert(Object.hasOwn(hints.size,area.mid),area.mid);
  }
 }
}
assert.equal(seen.size,248);
assert.equal(seen.size,Object.keys(hints.routes).length);
assert.equal(Object.keys(hints.size).length,129);
assert.equal(target('10',{node:8,stack:true}),'town-saul-1');
assert.equal(target('37',{node:47}),'town-theater-0');
assert.equal(target('35',{world:true}),'Street_Jack');
assert.equal(target('107'),'LakeviewHotel_OW_2F');
assert.equal(target('not-a-route'),undefined);


let passed=0,total=0;
async function compare(file,breakAt){
 const js=read(file),id=path.basename(file,'.js');
 let packet;
 const slot={register(...args){packet=args}};
 vm.runInNewContext(js,{window:{SceneAtlas:slot}});
 const [key,meta,blob,format]=packet;
 assert.equal(key,id);assert.equal(format,1);
 const actual=Buffer.from(test(meta,z.inflateSync(Buffer.from(blob,'base64'),{maxOutputLength:64000000})));
 let reply;const self={postMessage(data){reply=data}};
 // Exercise the same boundary cases as HTTP and CRLF checkouts.
 const bytes=Buffer.from(js),widths=[2,7,23,27,breakAt,65521,9119,13,82331,262144];
 run(self,async u=>{
  assert.equal(u,file);
  let at=0,i=0;
  return new Response(new ReadableStream({pull(c){
   if(at===bytes.length){c.close();return}
   const end=Math.min(bytes.length,at+(widths[i++]||127369));
   c.enqueue(bytes.subarray(at,end));at=end
  }}))
 });
 await self.onmessage({data:{seq:1,id,url:file,priority:'high'}});
 assert(!reply.error,id+': '+reply.error);
 assert.deepEqual(Array.from(reply.meta),Array.from(meta));
 assert(Buffer.from(reply.data).equals(actual),id+' decoded differently');
 if(breakAt===1){
  const bad={postMessage(data){reply=data}};
  run(bad,async()=>new Response(bytes.subarray(0,-10)));
  await bad.onmessage({data:{seq:2,id,url:file}});
  assert(reply.error&&!reply.data,'accepted an incomplete packet');
 }
 total+=actual.length;passed++
}
(async()=>{
 const all=dir('scene').concat(dir('region')).sort();
 assert.equal(all.length,188);
 const files=process.argv.includes('--all')?all:all.filter(k=>/(BlueCreek_2F|LakeviewHotel_OW_2F|Street_Lookout|town-saul-1|Scene_LabBoss|Street_Neely__1)\.js$/.test(k));
 assert(files.length>=5);
 for(const [i,file] of files.entries())await compare(file,i+1);
 console.log('Exact worker and reference decode',passed,'packets,',total,'bytes')
})().catch(e=>{console.error(e);process.exitCode=1});
