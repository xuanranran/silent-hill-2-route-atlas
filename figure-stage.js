'use strict';
// One WebGL2 preview per open viewer. The skin palette and camera are
// updated independently; full geometry and albedo stay resident on the GPU.
window.FigureStage=(()=>{
 const vertex='#version 300 es\n'+[
  'precision highp float;',
  'layout(location=0)in vec3 point;',
  'layout(location=1)in vec3 normal;',
  'layout(location=2)in vec2 uv;',
  'layout(location=3)in vec4 joints;',
  'layout(location=4)in vec4 weights;',
  'layout(location=5)in vec4 jointsB;',
  'layout(location=6)in vec4 weightsB;',
  'layout(location=7)in vec3 tint;',
  'uniform sampler2D bones;',
  'uniform mat3 axes;',
  'uniform vec3 center;',
  'uniform vec3 ratio;',
  'uniform vec2 offset;',
  'uniform int count;',
  'uniform float diameter;',
  'uniform float zBand;',
  'out vec2 coord;out vec3 dye;out vec3 orientation;',
  'void main(){',
  'vec4 x=vec4(0),y=vec4(0),z=vec4(0);',
  'for(int i=0;i<8;i++){',
  ' if(i>=count)break;',
  ' int index=i<4?int(joints[i]):int(jointsB[i-4]);',
  ' float w=i<4?weights[i]:weightsB[i-4];',
  ' if(w>0.0){',
  ' x+=texelFetch(bones,ivec2(0,index),0)*w;',
  ' y+=texelFetch(bones,ivec2(1,index),0)*w;',
  ' z+=texelFetch(bones,ivec2(2,index),0)*w;',
  ' }',
  '}',
  'vec4 p=vec4(point,1.0);',
  'vec3 local=vec3(dot(x,p),dot(y,p),dot(z,p));',
  'vec3 n=vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));',
  'vec3 q=(axes*local-center)*ratio;',
  'gl_Position=vec4(q.xy+offset,q.z+zBand,1.0);',
  'gl_PointSize=diameter;',
  'orientation=axes*n;coord=uv;dye=tint;',
  '}'
 ].join('\n');
 const fragment='#version 300 es\n'+[
  'precision highp float;',
  'in vec2 coord;in vec3 dye;in vec3 orientation;',
  'uniform bool cloud;uniform sampler2D pigment;',
  'uniform float depthStep;',
  'out vec4 paint;',
  'void main(){',
  ' vec3 v=normalize(orientation+vec3(0,0,1e-6));',
  ' vec3 n=v.z<0.0?-v:v;',
  ' vec3 color;',
  ' float z=gl_FragCoord.z;',
  ' if(cloud){',
  '  vec2 p=(gl_PointCoord-0.5)*2.0;',
  '  float rr=dot(p,p);if(rr>1.0)discard;',
  '  z+=depthStep*(rr*0.94+dot(vec2(p.x,-p.y),n.xy)/max(n.z,0.56));',
  '  color=dye;',
  ' }else{color=texture(pigment,coord).rgb;}',
  ' gl_FragDepth=clamp(z,0.0,1.0);',
  ' float key=max(dot(n,normalize(vec3(-0.58,0.8,0.56))),0.0);',
  ' float soft=max(dot(n,normalize(vec3(0.76,0.12,0.63))),0.0);',
  ' float rim=pow(1.0-max(0.0,n.z),2.2);',
  ' float highlight=pow(max(0.0,dot(n,normalize(vec3(-0.35,0.6,1.0)))),18.0);',
  ' vec3 light=vec3(0.65,0.68,0.70)+key*vec3(0.75,0.70,0.65)+soft*vec3(0.19,0.2,0.22);',
  ' vec3 final=(color+vec3(.018,.016,.014))*light+vec3(.10,.14,.14)*rim+highlight*.05;',
  ' paint=vec4(final,1.0);',
  '}'
 ].join('\n');
 const requireValid=v=>{if(!v)throw Error('无法读取本机动态原模数据')};
 const bytes=(source,Type,count)=>{
  const d=new Type(LocalPieces.bytes(source,Type.BYTES_PER_ELEMENT,Type.BYTES_PER_ELEMENT*count));
  requireValid(d.length===count);return d
 };
 function loadGeometry(g,clip,prop){
  const {n,face,parts}=g;
  requireValid(Number.isInteger(n)&&n>2&&n<155000&&Number.isInteger(face)&&face>0&&face<250000&&Array.isArray(parts)&&parts.length<38);
  const pos=bytes(g.points,Int16Array,n*3),points=Float32Array.from(pos,v=>v/32);
  const normal=bytes(g.normal,Int8Array,n*3),uv=Float32Array.from(bytes(g.uv,Int16Array,n*2),v=>v/2048);
  const index=bytes(g.elem,g.wide?Uint32Array:Uint16Array,face*3);
  for(const j of index)requireValid(j<n);
  const joints=prop?null:bytes(g.joints,Uint8Array,8*n),weights=prop?null:bytes(g.weights,Uint8Array,8*n);
  if(joints){
   requireValid(g.bones<=clip.bones&&g.bones>0);
   for(let i=0;i<joints.length;i+=8){
    let sum=0;
    for(let j=0;j<8;j++){requireValid(joints[i+j]<g.bones);sum+=weights[i+j]}
    requireValid(sum===255)
   }
  }
  let total=0;
  for(const [id,k]of parts){
   requireValid(Number.isInteger(k)&&k>0&&Number.isInteger(id)&&id>=0&&id<90);total+=k
  }
  requireValid(total===face);
  return {points,normal,uv,index,joints,weights,n,parts,count:prop?1:8,prop,face}
 }
 function bindPlate(shape){
  const {points,lighting:normal,rgb:tint,idle,skin,box}=shape,n=points.length/3;
  const joints=new Uint8Array(n*2),weights=new Uint8Array(n*2);
  for(let i=0,j=0;i<n;i++,j+=3){
   joints[i*2]=skin[j];joints[i*2+1]=skin[j+1];
   weights[i*2]=255-skin[j+2];weights[i*2+1]=skin[j+2]
  }
  return {points,normal,tint,shape,idle,box:box.map(row=>row.map(x=>x*shape.span/shape.spanOriginal)),cloud:true,n,joints,weights,count:2}
 }
 async function model(row){
  const catalog=await LocalPieces.component('catalog'),t=catalog.poses[row.variant];
  requireValid(t);
  const [clip,body,held]=await Promise.all([t.clip,t.body,t.prop].map(k=>k?LocalPieces.component(k):null));
  requireValid(Number.isInteger(clip.frames)&&clip.frames>=4&&clip.frames<=400&&clip.seconds>=.15&&clip.seconds<=60);
  requireValid(Number.isInteger(clip.bones)&&clip.bones>0&&clip.bones<=240);
  const stride=clip.bones*12,samples=bytes(clip.palette,Int16Array,clip.frames*stride);
  const frames=new Float32Array(samples.length);
  for(let i=0;i<samples.length;i++)frames[i]=samples[i]/((i&3)===3?16:8192);
  const bodies=[loadGeometry(body,clip,false)];
  if(held)bodies.push(loadGeometry(held,clip,true));
  const ids=new Set(bodies.flatMap(m=>m.parts.map(a=>a[0]))),colors=new Map();
  try{
   for(const id of ids)requireValid(id<catalog.textures);
   const loaded=await Promise.allSettled([...ids].map(async id=>{
    const v=await LocalPieces.component('t'+id);colors.set(id,v);
    requireValid(v.width>0&&v.height>0&&v.width<=2048&&v.height<=2048)
   }));
   const failed=loaded.find(t=>t.status==='rejected');if(failed)throw failed.reason;
   return {bodies,colors,frames,stride,seconds:clip.seconds,bones:clip.bones,box:t.box,span:t.span,
    faces:bodies.reduce((n,v)=>n+v.face,0),length:clip.frames}
  }catch(e){for(const im of colors.values())im.close?.();throw e}
 }
 // WebKit has a page-level limit of active contexts. Reuse one canvas per
 // role even between dialogs. Release the GL objects and backing store on return.
 const idleCanvases=new Map(),roles=new WeakMap();
 function take(role,onLost){
  let canvas=idleCanvases.get(role);
  idleCanvases.delete(role);
  if(!canvas){
   canvas=document.createElement('canvas');
   const meta={role,onLost:null,lost:false};
   roles.set(canvas,meta);
   canvas.addEventListener('webglcontextlost',e=>{
    meta.lost=true;
    if(idleCanvases.get(role)===canvas)idleCanvases.delete(role);
    if(meta.onLost){e.preventDefault();meta.onLost()}
   })
  }
  const info=roles.get(canvas);
  info.onLost=onLost||null;
  canvas.dataset.role=role;canvas.hidden=false;
  return canvas
 }
 function give(canvas){
  const info=roles.get(canvas);if(!info)return;
  info.onLost=null;canvas.remove();canvas.width=canvas.height=1;
  if(!info.lost&&!idleCanvases.has(info.role))idleCanvases.set(info.role,canvas)
 }
 function context(canvas,map=false){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:!map,depth:true,powerPreference:map?'low-power':'high-performance',preserveDrawingBuffer:true});
  if(!gl)return null;
  const program=gl.createProgram();
  function mount(src,type){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  mount(vertex,gl.VERTEX_SHADER);mount(fragment,gl.FRAGMENT_SHADER);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.clearColor(0,0,0,0);
  const loc=name=>gl.getUniformLocation(program,name);
  const uni=Object.fromEntries(['bones','pigment','axes','center','ratio','offset','count','diameter','cloud','depthStep','zBand'].map(k=>[k,loc(k)]));
  gl.uniform1i(uni.bones,0);gl.uniform1i(uni.pigment,1);
  const maxSize=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
  const VAOs=[],buffers=[],textures=[],maps=new Map();
  let rig=null,source=null,cache=null;
  function clear(){
   for(const q of buffers)gl.deleteBuffer(q);buffers.length=0;
   for(const q of VAOs)gl.deleteVertexArray(q.name);VAOs.length=0;
   for(const q of textures)gl.deleteTexture(q);textures.length=0;
   maps.clear();source=null;rig=null;cache=null
  }
  function install(mesh,slot){
   const name=gl.createVertexArray();gl.bindVertexArray(name);VAOs.push({name,mesh});
   const buffer=(data,type=gl.ARRAY_BUFFER)=>{
    const id=gl.createBuffer();buffers.push(id);gl.bindBuffer(type,id);gl.bufferData(type,data,gl.STATIC_DRAW)
   };
   const input=(id,n,arr,format=gl.FLOAT,normalize=false,stride=0,offset=0)=>{
    if(arr)buffer(arr);
    gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,format,normalize,stride,offset)
   };
   input(0,3,mesh.points);input(1,3,mesh.normal,gl.BYTE,true);
   if(mesh.uv)input(2,2,mesh.uv);
   if(mesh.prop){
    gl.vertexAttrib4f(3,slot,0,0,0);gl.vertexAttrib4f(4,1,0,0,0)
   }else if(mesh.cloud){
    input(3,2,mesh.joints,gl.UNSIGNED_BYTE);input(4,2,mesh.weights,gl.UNSIGNED_BYTE,true);
    input(7,3,mesh.tint,gl.UNSIGNED_BYTE,true)
   }else{
    input(3,4,mesh.joints,gl.UNSIGNED_BYTE,false,8);input(5,4,null,gl.UNSIGNED_BYTE,false,8,4);
    input(4,4,mesh.weights,gl.UNSIGNED_BYTE,true,8);input(6,4,null,gl.UNSIGNED_BYTE,true,8,4)
   }
   if(mesh.index)buffer(mesh.index,gl.ELEMENT_ARRAY_BUFFER);
   gl.bindVertexArray(null)
  }
  function texture(unit){
   const v=gl.createTexture();textures.push(v);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,v);
   for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,unit?gl.LINEAR:gl.NEAREST);
   return v
  }
  function set(data){
   clear();source=data;
   const bones=data.cloud?data.idle.bones:data.bones;
   rig=texture(0);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,3,bones,0,gl.RGBA,gl.FLOAT,null);
   cache=new Float32Array(bones*12);
   if(data.cloud){
    texture(1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    install(data)
   }else{
    for(const [id,img]of data.colors){
     maps.set(id,texture(1));
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
     gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    }
    for(const geom of data.bodies)install(geom,bones-1)
   }
   gl.uniform1i(uni.cloud,data.cloud?1:0);
   requireValid(gl.getError()===gl.NO_ERROR)
  }
  function draw(row,clock,yaw,tilt,zoom,pan,mapped=false){
   if(!source||gl.isContextLost())return;
   const {cloud,frames,stride,length,seconds}=source;
   const W=canvas.width,H=canvas.height;
   const mat=EnemyMotion.basis(row,yaw,tilt,mapped?mapped.up:null);
   const {mid,k,radius}=mapped?{mid:[0,0,0],k:W/(source.span*3.4),radius:[0,0,source.span]}:EnemyMotion.framing(source.box,mat,W,H,zoom);
   const spanZ=Math.max(radius[2]*2.5,32);
   gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix3fv(uni.axes,false,[mat[0],mat[3],mat[6],mat[1],mat[4],mat[7],mat[2],mat[5],mat[8]]);
   gl.uniform3fv(uni.center,mid);gl.uniform3f(uni.ratio,2*k/W,2*k/H,-1/spanZ);
   gl.uniform2f(uni.offset,pan[0]*2,-pan[1]*2);
   gl.uniform1f(uni.diameter,Math.max(2,Math.min(maxSize,2.07*k)));
   gl.uniform1f(uni.depthStep,.5/spanZ);
   if(cloud)EnemyMotion.palette(source.idle,clock,source.shape.span,cache);
   else{
    const delta=clock/(seconds*1000)%1*length,j=Math.floor(delta),t=delta-j,A=j*stride,B=(j+1)%length*stride;
    for(let i=0;i<stride;i++)cache[i]=frames[A+i]+(frames[B+i]-frames[A+i])*t
   }
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rig);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,3,cache.length/12,gl.RGBA,gl.FLOAT,cache);
   gl.activeTexture(gl.TEXTURE1);
   for(const {name,mesh}of VAOs){
    gl.bindVertexArray(name);gl.uniform1i(uni.count,mesh.count);
    if(cloud)gl.drawArrays(gl.POINTS,0,mesh.n);
    else{
     const type=mesh.index.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
     let index=0;
     for(const [id,n]of mesh.parts){
      gl.bindTexture(gl.TEXTURE_2D,maps.get(id));
      gl.drawElements(gl.TRIANGLES,n*3,type,index*mesh.index.BYTES_PER_ELEMENT);
      index+=n*3
     }
    }
   }
   gl.bindVertexArray(null)
  }
  const actorSets=new WeakMap();
  function batch(items,yaw,tilt,W,H){
   if(gl.isContextLost())return false;
   if(!rig){
    rig=texture(0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,3,40,0,gl.RGBA,gl.FLOAT,null);
    cache=new Float32Array(480);
    texture(1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.uniform1i(uni.cloud,1);
    gl.uniform1i(uni.count,2)
   }
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform3f(uni.center,0,0,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rig);
   const lanes=Math.max(items.length,1);
   for(let i=0;i<items.length;i++){
    if(items[i].hd)continue;
    const {q,pos:[x,y],size}=items[i],data=LocalPieces.shape(q);
    if(!data)continue;
    let binding=actorSets.get(data);
    if(!binding){
     install(bindPlate(data));binding=VAOs.at(-1);actorSets.set(data,binding)
    }
    const mat=EnemyMotion.basis(q,yaw+q.yaw-Math.PI/2,tilt,yaw+q.normal);
    const k=size/data.span,dp=canvas.width/W;
    const depth=1/(lanes*3.3*data.span);
    gl.uniform1f(uni.zBand,1-(i+.5)*2/lanes);
    gl.uniformMatrix3fv(uni.axes,false,[mat[0],mat[3],mat[6],mat[1],mat[4],mat[7],mat[2],mat[5],mat[8]]);
    gl.uniform3f(uni.ratio,2*k/W,2*k/H,-depth);
    gl.uniform2f(uni.offset,2*x/W-1,1-2*y/H);
    gl.uniform1f(uni.diameter,Math.max(1.53,Math.min(maxSize,k*dp*2.22)));
    gl.uniform1f(uni.depthStep,.5*depth);
    EnemyMotion.palette(data.idle,q.clock||0,data.span,cache);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,3,data.idle.bones,gl.RGBA,gl.FLOAT,cache);
    gl.bindVertexArray(binding.name);gl.drawArrays(gl.POINTS,0,data.points.length/3)
   }
   gl.bindVertexArray(null);
   return true
  }
  function close(){
   if(gl.isContextLost())return;
   clear();gl.useProgram(null);gl.deleteProgram(program);
   if(!roles.has(canvas))gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return {close,draw,set,clear,batch}
 }
 // A short-lived lease lets the selected marker, its card and the viewer
 // share one download and one copy of the decoded material images.
 let current=null;
 function release(v){
  if(!v||v.dead)return;
  v.dead=true;
  if(current===v)current=null;
  clearTimeout(v.timer);
  v.task.then(d=>{for(const image of d.colors.values())image.close?.();d.colors.clear()},()=>{})
 }
 async function acquire(row){
  let v=current;
  if(!v||v.key!==row.variant){
   if(v&&!v.refs)release(v);
   v=current={key:row.variant,refs:0,dead:false,timer:0,task:model({...row})}
  }
  clearTimeout(v.timer);v.refs++;
  try{return {data:await v.task,release:()=>{
   if(--v.refs<=0){
    if(v!==current)release(v);
    else v.timer=setTimeout(()=>release(v),12000)
   }
  }}}catch(e){v.refs--;if(v===current)current=null;throw e}
 }
 return {context,model,acquire,bindPlate,take,give}
})();
