'use strict';
// Optional, local-only static geometry. Imported files are treated as inert
// numeric data. The atlas does not transmit the selected file or store it.
window.LocalPieces=(()=>{
 const expected={
  lying:'lf lfOw lfLow lfOwLow lfDown lfOwDown',mannequin:'doll dollDown',nurse:'nurse nurseOw nurseDown nurseOwDown',
  creeper:'creeper',spider:'wall',mandarin:'under over',frame:'bossFrame',flesh:'bossCage bossStanding',eddie:'bossCold',
  pyramid:'sword spearA spearB',mary:'boss1 boss2 boss3 boss4'
 };
 const installed=document.documentElement.hasAttribute('data-local-figures');
 const cache=new Map(),encoded=new Map(),pending=new Map(),failed=new Set(),subscribers=new Set();
 let active=installed,custom=false,revision=0;
 function refresh(){
  revision++;cache.clear();window.FieldFigures?.clear();
  for(const notify of subscribers)notify()
 }
 const error='模型包格式不匹配，请使用图册配套的 .sh2models 文件。';
 function requireData(valid){if(!valid)throw Error(error)}
 function bytes(v,unit,limit){
  requireData(typeof v==='string'&&v.length&&v.length<=limit*1.4);
  const value=atob(v);
  requireData(value.length<=limit&&value.length%unit===0);
  const result=new Uint8Array(value.length);
  for(let i=0;i<value.length;i++)result[i]=value.charCodeAt(i);
  return result.buffer
 }
 function validate(set){
  requireData(set&&set.version===1&&Object.hasOwn(expected,set.key)&&[192,256].includes(set.size)&&Array.isArray(set.textures)&&set.textures.length<=24);
  const n=set.size**2;
  const maps=set.textures.map(t=>{const data=new Uint16Array(bytes(t,2,n*2));requireData(data.length===n);return data});
  const items=new Map();
  for(const key of expected[set.key].split(' ')){
   const entry=set.models?.[key];
   if(!entry&&key==='bossStanding')continue; // 5.8.0 packs contain only the hanging pose.
   requireData(entry&&Number.isFinite(entry.span)&&entry.span>10&&entry.span<800&&entry.lods?.length===2);
   const lods=[];
   for(const mesh of entry.lods){
    const vertex=new Int16Array(bytes(mesh.v,10,655350)),index=new Uint16Array(bytes(mesh.f,6,450000));
    requireData(mesh.sections?.length<=40&&index.length/3===mesh.sections.reduce((a,t)=>a+t[1],0));
    for(const x of index)requireData(x<vertex.length/5);
    for(let j=0;j<vertex.length;j+=5)for(let k=0;k<3;k++)requireData(Math.abs(vertex[j+k]/32)<=Math.max(entry.span*2.8,100));
    for(const [id,count]of mesh.sections)requireData(Number.isInteger(id)&&!!maps[id]&&Number.isInteger(count)&&count>0);
    lods.push({vertex,index,sections:mesh.sections})
   }
   items.set(key,{span:entry.span,lods})
  }
  return {items,maps,side:set.size}
 }
 function decode(set,key,tier){
  const model=set.items.get(key),{vertex:v,index:f,sections}=model.lods[tier];
  const geom=new Int32Array(f.length*4/3),points=new Float32Array(v.length*3/5),uv=new Float32Array(points.length);
  for(let i=0,j=0;i<v.length;i+=5,j+=3){
   points[j]=v[i]/32;points[j+1]=v[i+1]/32;points[j+2]=v[i+2]/32;
   uv[j]=v[i+3]*set.side/4096;uv[j+1]=v[i+4]*set.side/4096
  }
  let z=0,w=0;
  for(const [id,count]of sections)for(let j=0;j<count;j++){
   geom[z++]=f[w++]*3;geom[z++]=f[w++]*3;geom[z++]=f[w++]*3;geom[z++]=id
  }
  return {geom,points,uv,maps:set.maps,span:model.span,side:set.side}
 }
 function accept(set){
  if(custom)return;
  encoded.set(set.key,validate(set));failed.delete(set.key);refresh()
 }
 function need(types){
  if(!active||!installed||custom)return;
  for(const type of new Set(types)){
   if(!Object.hasOwn(expected,type)||encoded.has(type)||pending.has(type)||failed.has(type))continue;
   const tag=document.createElement('script');pending.set(type,tag);
   tag.src='assets/local/'+type+'.js?v=581';tag.async=true;
   tag.onerror=tag.onload=()=>{
    tag.remove();pending.delete(type);
    if(!encoded.has(type))failed.add(type);
    refresh()
   };
   document.head.append(tag)
  }
 }
 function resolve(q,detail){
  const set=encoded.get(q.type);if(!active||!set?.items.has(q.variant))return null;
  const key=q.variant+'_'+Number(detail);
  if(!cache.has(key))cache.set(key,decode(set,q.variant,detail?1:0));
  if(cache.size>15)cache.delete(cache.keys().next().value);
  return cache.get(key)
 }
 async function load(file){
  requireData(file&&file.size>2048&&file.size<32*1024*1024);
  const source=JSON.parse(await file.text());
  requireData(source?.version==='SH2-atlas-1'&&source.sets);
  const loaded=new Map();
  for(const k of Object.keys(expected)){
   requireData(source.sets[k]?.key===k);
   loaded.set(k,validate(source.sets[k]))
  }
  custom=true;active=true;encoded.clear();failed.clear();
  for(const [k,v] of loaded)encoded.set(k,v);
  refresh()
 }
 function toggle(v){
  active=!!v&&(installed||custom);failed.clear();refresh()
 }
 return {accept,need,load,toggle,resolve,get active(){return active},get available(){return installed||custom},get failed(){return failed.size>0},
  get revision(){return revision},get loading(){return active&&!!pending.size},
  subscribe(fn){subscribers.add(fn);return ()=>subscribers.delete(fn)},
  ready:q=>active&&encoded.get(q.type)?.items.has(q.variant)}
})();
