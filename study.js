'use strict';
// Field reader for the local, measured motion library. The atlas can still
// show its normal positions when this optional bank or GPU is unavailable.
window.BookStudy=(()=>{
 const data=window.FieldSurvey;
 const pending=new Map(),cached=new Map(),rigs=new Map(),points=new Map(),bad=new Map();
 const index=new Map(data.clips.map(r=>[r[0],r])),bound=new WeakMap();
 const verify=ok=>{if(!ok)throw Error('动作数据不完整')};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 let used=0;
 const quota=matchMedia('(pointer:coarse)').matches?12582912:28311552;
 function accept(k,b64){
  const ask=pending.get(k);
  if(!ask||ask.reading)return;
  ask.reading=true;
  (async()=>{
   verify(b64.length<22800000);
   const src=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
   const io=new Blob([src]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
   const arr=[];let n=0;
   try{
    for(;;){
     const v=await io.read();if(v.done)break;
     n+=v.value.length;
     if(n>16900000){await io.cancel();throw Error('采样缓存超出范围')}
     arr.push(v.value)
    }
   }finally{io.releaseLock()}
   const bytes=new Uint8Array(n);let p=0;
   for(const a of arr){bytes.set(a,p);p+=a.length}
   const len=new DataView(bytes.buffer).getUint32(0,true);
   verify(len%4===0&&len>0&&len+4<=n);
   const meta=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+len)));
   ask.end(null,{meta,bytes,off:4+len})
  })().catch(e=>ask.end(e))
 }
 function file(group,k){
  if(pending.has(k))return pending.get(k).promise;
  if(!data.local||!window.DecompressionStream||!window.WebGL2RenderingContext||(bad.get(k)||0)>Date.now())return Promise.reject(Error('动作数据暂不可用'));
  verify(/^[a-zA-Z][a-zA-Z0-9-]{0,44}$/.test(k));
  const tag=document.createElement('script');
  let job={tag},timer;
  job.promise=new Promise((yes,no)=>{
   job.end=(err,body)=>{
    if(pending.get(k)!==job)return;
    clearTimeout(timer);tag.remove();pending.delete(k);
    if(err){bad.set(k,Date.now()+24000);no(err)}else yes(body)
   }
  });
  pending.set(k,job);
  tag.async=true;tag.src='assets/study/'+group+'/'+k+'.js?v=624';
  const fail=()=>job.end(Error('动作采样未载入'));
  timer=setTimeout(fail,26000);
  tag.onerror=fail;tag.onload=()=>{if(!job.reading)fail()};document.head.append(tag);
  return job.promise
 }
 const memo=(map,k,work)=>{
  if(!map.has(k))map.set(k,work().catch(e=>{map.delete(k);throw e}));
  return map.get(k)
 };
 const rig=look=>memo(rigs,data.kind[look],async()=>{
  const fam=data.kind[look];verify(fam);
  const {meta}=await file('rig','b'+fam.replace('_',''));
  verify(meta.fam===fam&&meta.parents?.length<246&&meta.parents.every((v,i)=>v>=-1&&v<i));
  for(const v of Object.values(meta.looks)){
   verify(v.order.length===meta.parents.length&&v.bind.length===v.order.length*12);
   v.bind=Float32Array.from(v.bind);v.parents=meta.parents
  }
  return meta
 });
 const appearance=row=>row.look||row.variant?.replace(/(?:Down|Low)$/,'');
 const signature=row=>row.variant+'|'+appearance(row);
 function reader({bytes,off}){
  let i=off;
  const take=(A,n)=>{
   const end=i+n*A.BYTES_PER_ELEMENT;
   verify(Number.isInteger(n)&&n>=0&&end<=bytes.length);
   const value=(i%A.BYTES_PER_ELEMENT)?new A(bytes.slice(i,end).buffer):new A(bytes.buffer,i,n);
   i=end;return value
  };
  return {take,done:()=>verify(i===bytes.length)}
 }
 async function wave(row){
  const look=appearance(row);
  if(!['nurse','nurse2','nurse3'].includes(look))return null;
  return memo(points,'mask-'+look,async()=>{
   const q=await file('rig','w'+look);
   const r=reader(q),arr=r.take(Int8Array,q.meta.n*4);r.done();return arr
  })
 }
 function proxy(look){
  return memo(points,look,async()=>{
   const q=await file('shape','p'+look);
   const r=reader(q),n=q.meta.n;verify(n>100&&n<=12000);
   const value={cloud:true,study:true,points:r.take(Float32Array,n*3),normal:r.take(Int8Array,n*3),tint:r.take(Uint8Array,n*3),joints:r.take(Uint8Array,n*4),weights:r.take(Uint8Array,n*4),pulse:r.take(Int8Array,n*4),n,count:4};
   r.done();return value
  })
 }
 async function variant(row){
  const look=appearance(row);
  if(!data.extra[look])return null;
  const q=await file('body','v'+look),g=q.meta,r=reader(q),{n,parts,face}=g;
  verify(n<65536&&n>=3&&face>0&&face<100000);
  const mesh={n,parts,face,points:r.take(Float32Array,n*3),uv:r.take(Float32Array,n*2),normal:r.take(Int8Array,n*3),joints:r.take(Uint8Array,n*8),weights:r.take(Uint8Array,n*8),index:r.take(Uint16Array,face*3),count:8};
  const colors=new Map();
  for(const d of g.size){
   verify(d>0&&d<=1024);
   const rgb=r.take(Uint8Array,d*d*3),color=new Uint8ClampedArray(d*d*4);
   for(let i=0,j=0;i<rgb.length;i+=3,j+=4){color[j]=rgb[i];color[j+1]=rgb[i+1];color[j+2]=rgb[i+2];color[j+3]=255}
   colors.set(colors.size,new ImageData(color,d,d))
  }
  r.done();return {mesh,colors}
 }
 function decode(pkg,id){
  const key=index.get(id);verify(key);
  const q=pkg.meta,r=reader(pkg);
  verify(q.id===id&&q.frames===key[4]&&q.frames>0&&q.frames<=3000&&q.channel.length<=240&&q.seconds>0);
  const bones=q.channel.map(code=>{
   verify(code>=0&&code<=7);
   return [r.take(Float32Array,code&1?q.frames*3:3),r.take(Int16Array,code&2?q.frames*4:4),r.take(Float32Array,code&4?q.frames*3:3)]
  });
  r.done();return {meta:q,bones,bytes:pkg.bytes.byteLength,key}
 }
 const compiling=new Map();
 function move(id){
  if(cached.has(id)){
   const m=cached.get(id);cached.delete(id);cached.set(id,m);return Promise.resolve(m)
  }
  return memo(compiling,id,async()=>{
   try{
    const result=decode(await file('move','m'+id),id);
    while(used+result.bytes>quota&&cached.size){
     const old=cached.keys().next().value;used-=cached.get(old).bytes;cached.delete(old)
    }
    cached.set(id,result);used+=result.bytes;return result
   }finally{compiling.delete(id)}
  })
 }
 function multiply(out,i,A,a,B,b){
  for(let k=0;k<3;k++,i+=4,a+=4){
   const x=A[a],y=A[a+1],z=A[a+2];
   out[i]=x*B[b]+y*B[b+4]+z*B[b+8];
   out[i+1]=x*B[b+1]+y*B[b+5]+z*B[b+9];
   out[i+2]=x*B[b+2]+y*B[b+6]+z*B[b+10];
   out[i+3]=x*B[b+3]+y*B[b+7]+z*B[b+11]+A[a+3]
  }
 }
 function bone(m,b,i,t){
  const [p,r,s]=b,j=i+1;
  let a=r.length===4?0:i*4,c=r.length===4?0:j*4;
  const k=1-t;
  let x=r[a]*k+r[c]*t,y=r[a+1]*k+r[c+1]*t,z=r[a+2]*k+r[c+2]*t,w=r[a+3]*k+r[c+3]*t;
  const f=2/Math.max(1,x*x+y*y+z*z+w*w);
  const xx=x*x*f,yy=y*y*f,zz=z*z*f,xy=x*y*f,xz=x*z*f,yz=y*z*f,xw=x*w*f,yw=y*w*f,zw=z*w*f;
  a=s.length===3?0:i*3;c=s.length===3?0:j*3;
  const l=s[a]*k+s[c]*t,h=s[a+1]*k+s[c+1]*t,v=s[a+2]*k+s[c+2]*t;
  m[0]=(1-yy-zz)*l;m[1]=(xy-zw)*h;m[2]=(xz+yw)*v;
  m[4]=(xy+zw)*l;m[5]=(1-xx-zz)*h;m[6]=(yz-xw)*v;
  m[8]=(xz-yw)*l;m[9]=(yz+xw)*h;m[10]=(1-xx-yy)*v;
  a=p.length===3?0:i*3;c=p.length===3?0:j*3;
  m[3]=p[a]*k+p[c]*t;m[7]=p[a+1]*k+p[c+1]*t;m[11]=p[a+2]*k+p[c+2]*t
 }
 function compose(rig0,look,clip,forMap){
  const v=rig0.looks[look],count=v?.order.length,meta=clip.meta;
  verify(count===clip.bones.length&&clip.key[1]===rig0.fam);
  const len=meta.frames,seconds=meta.seconds;
  const box=meta.box[look]||Object.values(meta.box)[0];
  const ref=[0,0,0];
  const hang=forMap&&look==='under',orient=forMap&&data.transition.includes(meta.id);
  // Under the grid, the authored top rather than the feet makes contact.
  if(forMap){
   ref[2]=hang?box[1][2]:orient?0:box[0][2];
   if(look==='under'||look==='over'){ref[0]=(box[1][0]+box[0][0])*.5;ref[1]=(box[1][1]+box[0][1])*.5}
  }
  const tmp=new Float32Array(12),world=new Float32Array(count*12);
  const sample=(target,clock,repeat=true)=>{
   const frac=clock/(1000*seconds);
   const x=(len-1)*(repeat?frac-Math.floor(frac):clamp(frac,0,1)),i=clamp(Math.floor(x),0,Math.max(0,len-2)),t=x-i;
   for(let j=0;j<count;j++){
    const parent=v.parents[j];
    // The movement graph already rotates a climbing body's root to the
    // target wall. Preserve the joint motion without applying the turn twice.
    if(orient&&parent<0)bone(tmp,clip.bones[j],0,0);else bone(tmp,clip.bones[j],i,t);
    if(parent<0)world.set(tmp,j*12);
    else multiply(world,j*12,world,parent*12,tmp,0)
   }
   for(let j=0;j<count;j++)multiply(target,j*12,world,v.order[j]*12,v.bind,j*12);
   if(v.grip>=0&&target.length>=count*12+12){
    const base=count*12;target.set(world.subarray(v.grip*12,v.grip*12+12),base);
    if(look==='sword')for(let j=0;j<12;j++)if((j&3)!==3)target[base+j]*=.8
   }
   if(forMap)for(let j=0;j<v.bones;j++){
    const base=j*12;target[base+3]-=ref[0];target[base+7]-=ref[1];target[base+11]-=ref[2];
    if(hang)for(let k=0;k<4;k++){target[base+k]*=-1;target[base+8+k]*=-1}
   }
   return target
  };
  return {id:meta.id,seconds,length:len,bones:v.bones,box,span:v.span,look,sample}
 }
 const alias=look=>data.kind[look];
 async function sample(look,id,forMap=false){
  const [r,c]=await Promise.all([rig(look),move(id)]);
  return compose(r,look,c,forMap)
 }
 const standard=row=>data.rest[row.variant]??data.rest[data.extra[appearance(row)]||appearance(row)];
 const restKey=(row,look)=>['down','crawl'].includes(row.pose)?data.rest[row.variant]:(data.rest[look]??standard(row));
 function warm(row,code,notify){
  const look=appearance(row);
  if(!data.local||!data.onMap.includes(look))return;
  let state=bound.get(row);
  if(!state||state.look!==look){
   state={look,poses:new Map(),loading:new Set(),ready:null};
   bound.set(row,state)
  }
  if(code==null||state.poses.has(code)||state.loading.has(code)||state.failed)return;
  state.loading.add(code);
  Promise.all([proxy(look),sample(look,code,true)]).then(([mesh,draw])=>{
   if(state!==bound.get(row))return;
   state.shape=mesh;state.poses.set(code,draw);
   if(notify)notify()
  }).catch(()=>{state.failed=true}).finally(()=>state.loading.delete(code))
 }
 function current(row,id){
  const boundTo=bound.get(row);
  if(!boundTo||boundTo.look!==appearance(row))return null;
  const pose=boundTo.poses.get(id);if(!pose)return null;
  return {shape:boundTo.shape,pose}
 }
 return {index,signature,appearance,accept,wave,variant,alias,move,sample,standard,restKey,proxy,warm,current,reset:r=>bound.delete(r),rig}
})();
