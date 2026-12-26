'use strict';
// Game-style relief plates are loaded per pose. A personal mesh collection
// can override them. Persistence is local to this browser and opt-in.
window.LocalPieces=(()=>{
 const expected={
  lying:'lf lfOw lfLow lfOwLow lfDown lfOwDown',mannequin:'doll dollDown',nurse:'nurse nurse2 nurse3 nurseOw nurseOw2 nurseDown nurseOwDown nurseOw2Down',
  creeper:'creeper',spider:'wall',mandarin:'under over',frame:'bossFrame',flesh:'bossCage bossStanding',eddie:'bossCold',
  pyramid:'sword spearA spearB',mary:'boss1 boss2 boss3 boss4'
 };
 const installed=document.documentElement.hasAttribute('data-local-figures');
 const cache=new Map(),encoded=new Map(),pending=new Map(),failed=new Set(),subscribers=new Set();
 const poses=new Set(Object.values(expected).flatMap(v=>v.split(' ')));
 const plates=new Map(),drawings=new Map(),broken=new Set(),wanted=new Map();
 let active=installed,custom=false,revision=0,imported=null,restoring=false,saved=false;
 const album=new Map(),leaves=new Map();
 const isPage=n=>Number.isInteger(n)&&(n===15||n===16||n>=20&&n<=32);
 function validPage(n,v){
  return isPage(n)&&typeof v==='string'&&v.length<2200000&&v.startsWith('/9j/')&&/^[A-Za-z0-9+\/=]+$/.test(v)
 }
 function leaf(n,v){
  requireData(validPage(n,v));if(!custom||!album.has(n))album.set(n,v)
 }
 function originalPage(n){
  if(!isPage(n))return Promise.reject(Error('页码无效'));
  if(album.has(n))return Promise.resolve(album.get(n));
  if(leaves.has(n))return leaves.get(n);
  if(!installed)return Promise.reject(Error('需要 5.8.3 本机模型包'));
  const promise=new Promise((resolve,reject)=>{
   const node=document.createElement('script');
   node.src='assets/local/art/leaf-'+n+'.js?v=583';
   node.onload=node.onerror=()=>{
    node.remove();leaves.delete(n);
    if(album.has(n))resolve(album.get(n));else reject(Error('原画未能载入，请检查本机模型包。'))
   };
   document.head.append(node)
  });
  leaves.set(n,promise);return promise
 }
 const storageKey='sh2-atlas-personal-figures-1';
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
  // Ignore old nurse meshes attached to the wrist.
  if(set.key==='nurse'&&set.grip!=='palm')return {items:new Map(),maps:[],side:set.size};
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
    let skin=null;
    if(set.key==='nurse'&&entry.idle){
     skin=new Uint8Array(bytes(mesh.skin,3,196605));
     requireData(skin.length===vertex.length/5*3);
     for(let t=0;t<skin.length;t+=3)requireData(skin[t]<24&&skin[t+1]<24)
    }
    lods.push({vertex,index,sections:mesh.sections,skin})
   }
   let idle=null;
   if(set.key==='nurse'&&entry.idle){
    const {frames,seconds}=entry.idle;
    const moves=new Int16Array(bytes(entry.idle.moves,2,73728));
    requireData(Number.isInteger(frames)&&frames>=3&&frames<=128&&Number.isFinite(seconds)&&seconds>1&&seconds<20&&moves.length===frames*288);
    for(const x of moves)requireData(Math.abs(x)<=8290);
    idle={frames,seconds,moves}
   }
   items.set(key,{span:entry.span,lods,idle})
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
  return {geom,points,uv,maps:set.maps,span:model.span,side:set.side,skin:model.lods[tier].skin,idle:model.idle}
 }
 function resolve(q,detail){
  const set=encoded.get(q.type);if(!active||!set?.items.has(q.variant))return null;
  const key=q.variant+'_'+Number(detail);
  if(!cache.has(key))cache.set(key,decode(set,q.variant,detail?1:0));
  if(cache.size>15)cache.delete(cache.keys().next().value);
  return cache.get(key)
 }

 // Plates are generated orthographic colour images with a second, aligned
 // depth channel. Retain the calibrated pose origin when the camera turns.
 function unpack(img,meta){
  const canvas=document.createElement('canvas'),{n,lo,points:count,tiles}=meta;
  const width=canvas.width=img.naturalWidth,height=canvas.height=img.naturalHeight;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,width,height).data;
  canvas.width=canvas.height=1;
  const points=new Float32Array(count*3),lighting=new Int8Array(count*3),rgb=new Uint8Array(count*3);
  const pivots=meta.pivots,plane=width/(pivots?3:2);
  const skin=pivots?new Uint8Array(count*3):null;
  let j=0;
  for(const [i,s,t,w,h,offset]of tiles){
   const u=(i+1)%3,v=(i+2)%3;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=((y+offset)*width+x)*4,b=a+plane*4;
    if(!pixels[b+2])continue;
    points[j+u]=lo[u]+x+s+.5;
    points[j+v]=lo[v]+y+t+.5;
    points[j+i]=lo[i]+pixels[b]+(pixels[b+1]>>5)/4;
    const sx=((pixels[b+1]&31)-15)/12,sy=(pixels[b+2]-16)/12;
    const scale=125/Math.sqrt(1+sx*sx+sy*sy);
    lighting[j+i]=Math.round(scale);
    lighting[j+u]=Math.round(sx*scale);
    lighting[j+v]=Math.round(sy*scale);
    if(skin){
     const mask=b+plane*4;
     skin[j]=pixels[mask];skin[j+1]=pixels[mask+1];skin[j+2]=pixels[mask+2]
    }
    rgb[j]=pixels[a];rgb[j+1]=pixels[a+1];rgb[j+2]=pixels[a+2];j+=3
   }
  }
  if(j!==count*3)throw Error('视图像素不完整');
  return {points,lighting,rgb,span:n,skin,pivots}
 }
 function plate(key,meta,png){
  const job=drawings.get(key);
  if(!job)return;
  const img=new Image();
  job.image=img;
  img.onload=()=>{
   if(drawings.get(key)!==job)return;
   try{
    const projection=unpack(img,meta);
    plates.set(key,projection);
    // Bound detailed images separately from the small map poses.
    if(key.endsWith('-view')){
     const big=Array.from(plates.keys()).filter(k=>k.endsWith('-view'));
     if(big.length>6)plates.delete(big[0])
    }
    broken.delete(key)
   }catch{broken.add(key)}
   finish(key,job)
  };
  img.onerror=()=>{broken.add(key);finish(key,job)};
  img.src='data:image/png;base64,'+png
 }
 function finish(key,job){
  if(drawings.get(key)!==job)return;
  clearTimeout(job.timer);job.node.remove();drawings.delete(key);
  if(broken.has(key)&&wanted.has(key)&&!ready(wanted.get(key)))request(key+'-view');
  refresh()
 }
 function request(key){
  if(plates.has(key)||drawings.has(key)||broken.has(key))return;
  const node=document.createElement('script'),job={node};
  const fail=()=>{if(drawings.get(key)===job){broken.add(key);finish(key,job)}};
  node.onload=()=>{if(!job.image)fail()};
  node.onerror=fail;
  job.timer=setTimeout(fail,24000);
  drawings.set(key,job);
  node.src='assets/portraits/'+key+'.js?v=583';node.async=true;
  document.head.append(node)
 }
 function ready(q){return !!(q&&active&&encoded.get(q.type)?.items.has(q.variant))}
 function accept(set){
  if(custom)return;
  encoded.set(set.key,validate(set));failed.delete(set.key);refresh()
 }
 function original(type){
  if(encoded.has(type)||pending.has(type)||failed.has(type))return;
  const tag=document.createElement('script');pending.set(type,tag);
  const done=()=>{
   if(pending.get(type)!==tag)return;
   clearTimeout(timer);tag.remove();pending.delete(type);
   if(!encoded.has(type))failed.add(type);
   // A partial installation must still show the corresponding game pose.
   for(const row of wanted.values())if(row.type===type&&!ready(row))want(row,row.detail);
   refresh()
  };
  // Do not replace a game pose with a drawing during a slow local read.
  setTimeout(()=>{
   if(pending.get(type)!==tag||encoded.has(type))return;
   for(const row of wanted.values())if(row.type===type)request(row.variant)
  },220);
  const timer=setTimeout(done,16000);
  tag.src='assets/local/'+type+'.js?v=583';tag.async=true;
  tag.onerror=tag.onload=done;
  document.head.append(tag)
 }
 function want(row,detail){
  if(!row||!poses.has(row.variant)||!Object.hasOwn(expected,row.type))return;
  const {type,variant}=row;
  if(active&&installed&&!custom)original(type);
  if(ready(row)||active&&pending.has(type))return;
  request(variant);
  if(detail||broken.has(variant))request(variant+'-view')
 }
 function need(rows){
  wanted.clear();
  for(const {type,variant}of rows)wanted.set(variant,{type,variant});
  for(const row of wanted.values())want(row,false)
 }
 function illustration(q,large){
  const id=q.variant;
  if(large&&!ready(q)){
   const record=wanted.get(id);
   if(record)record.detail=true;
   want(q,true)
  }
  return (large&&plates.get(id+'-view'))||plates.get(id)||plates.get(id+'-view')
 }
 function label(row){
  if(ready(row))return '游戏模型';
  if(plates.has(row.variant)||plates.has(row.variant+'-view'))return '游戏造型';
  return broken.has(row.variant)?'图像未载入':'载入中…'
 }
 function retry(){
  failed.clear();broken.clear();
  for(const row of wanted.values())want(row,row.detail);
  refresh()
 }
 function filter(source){
  requireData(source?.version==='SH2-atlas-1'&&source.sets);
  const loaded=new Map();
  for(const k of Object.keys(expected)){
   requireData(source.sets[k]?.key===k);
   loaded.set(k,validate(source.sets[k]))
  }
  const pages=new Map();
  for(const [n,v]of Object.entries(source.artbook||{})){
   requireData(validPage(+n,v));pages.set(+n,v)
  }
  return {loaded,pages}
 }
 function use({loaded,pages},text,retained){
  encoded.clear();failed.clear();
  for(const [k,v] of loaded)encoded.set(k,v);
  album.clear();for(const [k,v] of pages)album.set(k,v);
  imported=text;custom=true;active=true;saved=retained;restoring=false;
  retry()
 }
 function storage(action,body){
  // Read or store only the explicitly selected, validated data file.
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open(storageKey,1);
   open.onupgradeneeded=()=>open.result.createObjectStore('library');
   open.onerror=open.onblocked=()=>reject(Error('无法打开浏览器存储'));
   open.onsuccess=()=>{
    const db=open.result;
    try{
     const tx=db.transaction('library',action==='get'?'readonly':'readwrite');
     const store=tx.objectStore('library');
     const op=action==='put'?store.put(body,'selected'):action==='delete'?store.delete('selected'):store.get('selected');
     tx.oncomplete=()=>{db.close();resolve(op.result)};
     tx.onabort=()=>{db.close();reject(tx.error)}
    }catch(e){db.close();reject(e)}
   }
  })
 }
 let serial=0;
 async function load(file){
  requireData(file&&file.size>2048&&file.size<32*1024*1024);
  const body=await file.text(),bundle=filter(JSON.parse(body));serial++;
  if(saved)await forget();
  use(bundle,body,false)
 }
 async function remember(){
  if(!imported)return;
  const text=imported;
  await storage('put',text);
  try{localStorage.setItem(storageKey,'1')}
  catch(e){await storage('delete');throw e}
  saved=true;imported=null;refresh()
 }
 async function forget(){
  serial++;await storage('delete');
  try{localStorage.removeItem(storageKey)}catch{}
  saved=false;imported=null;custom=false;active=installed;encoded.clear();cache.clear();album.clear();
  retry()
 }
 async function restore(){
  try{if(localStorage.getItem(storageKey)!=='1')return}catch{return}
  const ticket=++serial;restoring=true;
  try{
   const text=await storage('get');
   if(ticket!==serial)return;
   requireData(typeof text==='string'&&text.length<32*1024*1024);
   use(filter(JSON.parse(text)),null,true)
  }catch{
   if(ticket===serial){try{localStorage.removeItem(storageKey)}catch{}}
  }finally{restoring=false;refresh()}
 }
 function toggle(v){
  active=!!v&&(installed||custom);retry()
 }
 restore();
 return {accept,plate,need,load,toggle,resolve,illustration,ready,label,retry,remember,forget,leaf,originalPage,
  hasArt:n=>installed||album.has(n),get legacy(){return custom&&!encoded.get('nurse')?.items.size},
  get active(){return active},get available(){return installed||custom},
  get canRemember(){return !!imported&&!saved&&typeof indexedDB!=='undefined'},
  get saved(){return saved},
  get failed(){return !!(active&&failed.size)||[...wanted.keys()].some(k=>broken.has(k)||broken.has(k+'-view'))},
  get revision(){return revision},get loading(){return restoring||!!drawings.size||active&&!!pending.size},
  subscribe(fn){subscribers.add(fn);return ()=>subscribers.delete(fn)}
 }
})();
