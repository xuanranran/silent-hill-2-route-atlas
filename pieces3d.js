'use strict';
// Every reader streams the same display assets. Small pose diagrams
// are independent of the per-model geometry, clips and colour samplers.
window.LocalPieces=(()=>{
 const expected={
  lying:'lf lfOw lfLow lfOwLow lfDown lfOwDown',mannequin:'doll dollDown',nurse:'nurse nurse2 nurse3 nurseOw nurseOw2 nurseDown nurseOwDown nurseOw2Down',
  creeper:'creeper',spider:'wall',mandarin:'under over',frame:'bossFrame',flesh:'bossCage bossStanding',eddie:'bossCold',
  pyramid:'sword spearA spearB',mary:'boss1 boss2 boss3 boss4'
 };
 const subscribers=new Set();
 const poses=new Set(Object.values(expected).flatMap(v=>v.split(' ')));
 const plates=new Map(),drawings=new Map(),broken=new Set(),wanted=new Map();
 const readers=new Map();
 let revision=0,catalog=null;
 function refresh(){
  revision++;
  for(const notify of subscribers)notify()
 }
 const error='模型数据不完整，请重试。';
 function requireData(v){if(!v)throw Error(error)}
 function bytes(v,unit,limit){
  requireData(typeof v==='string'&&v.length>0&&v.length<=limit*1.4+4);
  const value=atob(v);
  requireData(value.length<=limit&&value.length%unit===0);
  const result=new Uint8Array(value.length);
  for(let i=0;i<value.length;i++)result[i]=value.charCodeAt(i);
  return result.buffer
 }
 function cue(t){
  requireData(t&&Number.isInteger(t.bones)&&t.bones>0&&t.bones<=40);
  const {frames,seconds,bones}=t;
  requireData(Number.isInteger(frames)&&frames>=4&&frames<=128&&Number.isFinite(seconds)&&seconds>.15&&seconds<60);
  const moves=new Int16Array(bytes(t.moves,2,128*40*24));
  requireData(moves.length===frames*bones*12);
  for(let i=0;i<moves.length;i++)requireData((i&3)===3?Math.abs(moves[i])<24576:Math.abs(moves[i])<10000);
  return {frames,seconds,bones,moves}
 }
 // Plates are generated orthographic colour images with a second, aligned
 // depth channel. Retain the calibrated pose origin when the camera turns.
 function unpack(img,meta){
  const canvas=document.createElement('canvas'),{n,lo,points:count,tiles}=meta;
  const width=canvas.width=img.naturalWidth,height=canvas.height=img.naturalHeight;
  // This canvas is only read back, never composited. Keep it on the CPU
  // so decoding one actor does not wait for all previous GPU submissions.
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,width,height).data;
  canvas.width=canvas.height=1;
  const points=new Float32Array(count*3),lighting=new Int8Array(count*3),rgb=new Uint8Array(count*3);
  const idle=cue(meta.idle),plane=width/3;
  const skin=new Uint8Array(count*3);
  let j=0;
  for(const [i,s,t,w,h,offset]of tiles){
   const u=(i+1)%3,v=(i+2)%3;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=((y+offset)*width+x)*4,b=a+plane*4;
    if(!pixels[b+2])continue;
    points[j+u]=lo[u]+x+s+.5;
    points[j+v]=lo[v]+y+t+.5;
    points[j+i]=lo[i]+pixels[b]*2+(pixels[b+1]>>5)/2;
    const sx=((pixels[b+1]&31)-15)/12,sy=(pixels[b+2]-16)/12;
    const scale=125/Math.sqrt(1+sx*sx+sy*sy);
    lighting[j+i]=Math.round(scale);
    lighting[j+u]=Math.round(sx*scale);
    lighting[j+v]=Math.round(sy*scale);
    {
     const mask=b+plane*4;
     skin[j]=pixels[mask];skin[j+1]=pixels[mask+1];skin[j+2]=pixels[mask+2]
    }
    rgb[j]=pixels[a];rgb[j+1]=pixels[a+1];rgb[j+2]=pixels[a+2];j+=3
   }
  }
  if(j!==count*3)throw Error('视图像素不完整');
  return {points,lighting,rgb,span:n,skin,idle,box:meta.box,spanOriginal:meta.span}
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
     if(big.length>4)plates.delete(big[0])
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
  if(broken.has(key)&&wanted.has(key))request(key+'-view');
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
  node.src='assets/portraits/'+key+'.js?v=590';node.async=true;
  document.head.append(node)
 }
 function need(rows){
  wanted.clear();
  for(const row of rows)if(row&&poses.has(row.variant)){
   wanted.set(row.variant,row);request(row.variant)
  }
 }
 function shape(row,large=false){
  const key=row.variant;
  if(!poses.has(key))return null;
  if(large)request(key+'-view');
  return (large&&plates.get(key+'-view'))||plates.get(key)||plates.get(key+'-view')
 }
 function label(row){
  if(shape(row))return '动态造型';
  return broken.has(row.variant)?'载入失败':'载入中…'
 }
 function retry(){
  broken.clear();
  for(const k of wanted.keys())request(k);
  refresh()
 }
 // Use a separate delivery path for large geometry. No local file picker
 // or prior browser session is required on the shared site.
 const validKey=k=>/^(?:[gmt][0-9]{1,3}|catalog)$/.test(k);
 function detail(key,b64){
  const job=readers.get(key);
  if(job)job.finish(b64)
 }
 function bundled(key){
  if(readers.has(key))return readers.get(key).promise;
  const job={};
  job.promise=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   const timer=setTimeout(()=>job.finish(null),25000);
   job.finish=v=>{
    if(readers.get(key)!==job)return;
    clearTimeout(timer);tag.remove();readers.delete(key);
    if(v){
     try{resolve(new Blob([bytes(v,1,12*1024*1024)]))}catch(e){reject(e)}
    }else reject(Error('缺少高清原模文件'))
   };
   readers.set(key,job);
   tag.async=true;tag.src='assets/rig/'+key+'.js?v=590';
   tag.onerror=()=>job.finish(null);tag.onload=()=>{if(readers.get(key)===job)job.finish(null)};
   document.head.append(tag)
  });
  return job.promise
 }
 async function inflate(blob){
  if(typeof DecompressionStream==='undefined')throw Error('此浏览器不支持原模解压');
  const reader=blob.stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const text=new TextDecoder(),parts=[];let total=0;
  try{
   for(;;){
    const {value,done}=await reader.read();if(done)break;
    total+=value.length;
    if(total>16*1024*1024){await reader.cancel();throw Error(error)}
    parts.push(text.decode(value,{stream:true}))
   }
  }finally{reader.releaseLock()}
  parts.push(text.decode());return JSON.parse(parts.join(''))
 }
 function verifyCatalog(d){
  requireData(d&&d.poses&&d.meshes&&Number.isInteger(d.textures)&&d.textures>0&&d.textures<=90);
  for(const k of poses){
   const t=d.poses[k];
   requireData(t&&/^m\d{1,3}$/.test(t.clip)&&/^g\d{1,3}$/.test(t.body)&&(!t.prop||/^g\d{1,3}$/.test(t.prop)));
   requireData(Number.isFinite(t.span)&&t.span>6&&t.span<900&&Array.isArray(t.box)&&t.box.length===2&&t.box.every(row=>row.length===3&&row.every(x=>Number.isFinite(x)&&Math.abs(x)<2000)));
   for(const ref of [t.body,t.prop].filter(Boolean)){
    const q=d.meshes[ref];requireData(q&&Array.isArray(q.samplers)&&q.samplers.length<=20&&q.samplers.every(i=>Number.isInteger(i)&&i>=0&&i<d.textures))
   }
  }
  return d
 }
 async function component(key){
  requireData(validKey(key));
  if(key==='catalog'&&catalog)return catalog;
  const blob=await bundled(key);
  if(key[0]==='t'){
   requireData(blob.size<2048000);
   const view=new DataView(await blob.slice(0,16).arrayBuffer());
   requireData(view.getUint32(0)===0x52494646&&view.getUint32(8)===0x57454250);
   const file=new Blob([blob],{type:'image/webp'});
   if(typeof createImageBitmap==='function')return createImageBitmap(file);
   const image=new Image(),url=URL.createObjectURL(file);
   try{image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
  }
  const data=await inflate(blob);
  if(key==='catalog')catalog=verifyCatalog(data);
  return data
 }
 return {plate,need,shape,label,retry,detail,component,bytes,
  get failed(){return [...wanted.keys()].some(k=>broken.has(k)||broken.has(k+'-view'))},
  get revision(){return revision},get loading(){return !!drawings.size},
  subscribe(fn){subscribers.add(fn);return ()=>subscribers.delete(fn)}
 }
})();
