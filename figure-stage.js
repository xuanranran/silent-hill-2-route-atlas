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
  'layout(location=8)in vec4 pulse;',
  'uniform float timeWave;',
  'uniform sampler2D bones;',
  'uniform mat3 axes;',
  'uniform vec3 center;',
  'uniform vec3 ratio;',
  'uniform vec2 offset;',
  'uniform int count;',
  'uniform float diameter;',
  'uniform float zBand;',
  'uniform vec2 locationZ;',
  'out float roomZ;',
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
  // The animated flesh layer has a sampled per-vertex mask. No hat, hair,
  // weapon or other outfit is moved by this local displacement.
  'float beat=0.51+0.36*sin(timeWave*3.14159265+pulse.w)+0.13*sin(timeWave*6.2831853-1.4*pulse.w);',
  'vec4 p=vec4(point+pulse.xyz*(1.5*beat),1.0);',
  'vec3 local=vec3(dot(x,p),dot(y,p),dot(z,p));',
  'vec3 n=vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));',
  'vec3 projected=axes*local-center;',
  'vec3 q=projected*ratio;',
  'roomZ=locationZ.x+projected.z*locationZ.y;',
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
  'in float roomZ;',
  'uniform highp sampler2D sceneZ;',
  'uniform bool useRoom;',
  'out vec4 paint;',
  'void main(){',
  ' vec3 v=normalize(orientation+vec3(0,0,1e-6));',
  ' vec3 n=v.z<0.0?-v:v;',
  ' vec3 color;',
  ' float z=gl_FragCoord.z;',
  ' if(useRoom){',
  '  float surface=(0.5-texelFetch(sceneZ,ivec2(gl_FragCoord.xy),0).r)*68000.0;',
  '  if(surface>roomZ+3.2)discard;',
  ' }',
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
 const requireValid=v=>{if(!v)throw Error('无法读取动态模型数据')};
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
   if(window.FieldSurvey?.local){
    const mask=await BookStudy.wave(row).catch(()=>null);
    if(mask?.length===bodies[0].n*4)bodies[0].pulse=mask;
    if(FieldSurvey.extra[BookStudy.appearance(row)]){
     const more=await BookStudy.variant(row).catch(()=>null);
     if(more){
      const bind=await BookStudy.sample(BookStudy.appearance(row),BookStudy.standard(row),false);
      for(const img of colors.values())img.close?.();
      return {bodies:[more.mesh],colors:more.colors,frames:null,stride:bind.bones*12,seconds:bind.seconds,
       bones:bind.bones,box:bind.box,span:bind.span,faces:more.mesh.face,length:bind.length,custom:bind}
     }
    }
   }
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
 function linkFigure(canvas,map){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:!map||!matchMedia('(pointer: coarse)').matches,depth:true,powerPreference:map?'low-power':'high-performance',preserveDrawingBuffer:true});
  if(!gl)return null;
  const program=gl.createProgram();
  function mount(src,type){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  mount(vertex,gl.VERTEX_SHADER);mount(fragment,gl.FRAGMENT_SHADER);
  gl.linkProgram(program);
  return {gl,program}
 }
 // Do not block the map while linking a second, independent WebGL context.
 async function background(canvas,valid){
  const slot=linkFigure(canvas,true);
  if(!slot)return null;
  const {gl,program}=slot,ext=gl.getExtension('KHR_parallel_shader_compile');
  try{
   if(ext){
    while(valid()&&!gl.isContextLost()&&!gl.getProgramParameter(program,ext.COMPLETION_STATUS_KHR))
     await new Promise(done=>requestAnimationFrame(done))
   }
   if(!valid()||gl.isContextLost()){gl.deleteProgram(program);return null}
   return context(canvas,true,slot)
  }catch(error){gl.deleteProgram(program);throw error}
 }
 function context(canvas,map=false,slot=linkFigure(canvas,map)){
  if(!slot)return null;
  const {gl,program}=slot;
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.clearColor(0,0,0,0);
  const loc=name=>gl.getUniformLocation(program,name);
  const uni=Object.fromEntries(['bones','pigment','axes','center','ratio','offset','count','diameter','cloud','depthStep','zBand','timeWave','sceneZ','locationZ','useRoom'].map(k=>[k,loc(k)]));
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
   if(mesh.pulse)input(8,4,mesh.pulse,gl.BYTE,true);
   if(mesh.prop){
    gl.vertexAttrib4f(3,slot,0,0,0);gl.vertexAttrib4f(4,1,0,0,0)
   }else if(mesh.cloud){
    input(3,mesh.count,mesh.joints,gl.UNSIGNED_BYTE);input(4,mesh.count,mesh.weights,gl.UNSIGNED_BYTE,true);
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
  function draw(row,clock,yaw,tilt,zoom,pan,mapped=false,anim=null){
   if(!source||gl.isContextLost())return;
   const {cloud,frames,stride,length,seconds}=source;
   const W=canvas.width,H=canvas.height;
   const mat=mapped?.axes||EnemyMotion.basis(row,yaw,tilt,mapped?mapped.up:null);
   const action=!cloud&&(anim||source.custom);
   gl.uniform1f(uni.timeWave,((row.waveTime??clock)*.001)%200);
   const {mid,k,radius}=mapped?{mid:[0,0,0],k:W/((action?.span||source.span)*3.4),radius:[0,0,source.span]}:EnemyMotion.framing(action?.box||source.box,mat,W,H,zoom);
   const spanZ=Math.max(radius[2]*2.5,32);
   gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix3fv(uni.axes,false,[mat[0],mat[3],mat[6],mat[1],mat[4],mat[7],mat[2],mat[5],mat[8]]);
   gl.uniform3fv(uni.center,mid);gl.uniform3f(uni.ratio,2*k/W,2*k/H,-1/spanZ);
   gl.uniform2f(uni.offset,pan[0]*2,-pan[1]*2);
   gl.uniform1f(uni.diameter,Math.max(2,Math.min(maxSize,2.07*k)));
   gl.uniform1f(uni.depthStep,.5/spanZ);
   if(action){
    if(action.bones>cache.length/12+1)return;
    action.sample(cache,clock,!!mapped||!!source.custom&&!anim)
   }else if(cloud)EnemyMotion.palette(source.idle,clock,source.shape.span,cache);
   else{
    const delta=clock/(seconds*1000)%1*length,j=Math.floor(delta),t=delta-j,A=j*stride,B=(j+1)%length*stride;
    for(let i=0;i<stride;i++)cache[i]=frames[A+i]+(frames[B+i]-frames[A+i])*t
   }
   if(!mapped&&!cloud&&row.headFocus){
    const head=FieldSurvey.heads[BookStudy.appearance(row)];
    if(head){
     const [j,x,y,z]=head;
     const raw=[0,1,2].map(i=>{const k=12*j+4*i;return cache[k]*x+cache[k+1]*y+cache[k+2]*z+cache[k+3]});
     const ctr=[0,1,2].map(i=>mat[3*i]*raw[0]+mat[3*i+1]*raw[1]+mat[3*i+2]*raw[2]);
     const fit=Math.min(W,H)/46*zoom;
     gl.uniform3fv(uni.center,ctr);gl.uniform3f(uni.ratio,2*fit/W,2*fit/H,-1/spanZ)
    }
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
  // Map-size meshes share the actor WebGL context and the same pose as the
  // lightweight overview. Vertex buffers survive animation and camera changes.
// The scene and the animated bodies have separate WebGL contexts. Cache a
  // camera-dependent depth pass of the actual opaque room triangles here.
  // It is redrawn on a floor, camera, wall-cut or door change, not on footfalls.
  let roomMask=null,maskFailed=false;
  function depthLayer(){
   const worldProgram=gl.createProgram();
   const link=(kind,src)=>{
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    gl.attachShader(worldProgram,shader);gl.deleteShader(shader)
   };
   link(gl.VERTEX_SHADER,"#version 300 es\nprecision highp float;\nprecision highp int;\nlayout(location=0) in vec3 point;\nlayout(location=1) in vec2 kind;\nuniform vec4 orbit,lens;\nuniform float wallStage,heightFactor,depthShift;\nuniform int openGate,upper,alley;\nconst bool world=false;uniform bool fineAxis;\nout highp float trimPlane;\nvoid main(){\n vec3 q=point;\n int m=int(kind.x+.5);\n float seed=kind.y/255.;\n bool hiddenPart=(m==74&&alley==1)||(m==75&&alley!=1);\n\n   trimPlane=-1.;\n   if(m>=300){\n    if(!world&&heightFactor<.99){\n     if(m==302)trimPlane=q.z-heightFactor*320.+.8;\n     else q.z=min(q.z,heightFactor*320.-.75);\n    }\n\n    m=(m==301?201:m==302?202:200);seed=0.;\n   }else if(m>=128){\n    int code=m-128;\n    if(!world)q*=fineAxis?.125:.5;\n   \n    if(!world&&code>=64&&code<96&&heightFactor<.99)trimPlane=q.z-heightFactor*320.+.85;\n    if(code>=96)hiddenPart=hiddenPart||(code<112?openGate==2:openGate!=2);\n\n    seed=0.;m=(code>=64&&code<96)?203:200;\n   }\n   if(!world&&m==28&&kind.y>=1.&&kind.y<=15.){\n    if(openGate==2)hiddenPart=true;\n    int part=int(kind.y+.5);\n    m=part>=7?49:part==5?16:11;\n    if(part>=7)seed=float(45+((part*59)%112))/255.;\n    else seed=float(part==1?48:part==2?68:part==3?52:part==4?74:part==5?153:72)/255.;\n   }\n   if(!world&&m==68&&kind.y>=10.){\n    int detail=int(kind.y+.5);\n    if(detail>=30){\n     if(detail!=38&&heightFactor<.99&&q.z>8.)q.z=min(q.z,320.*heightFactor);\n     if((detail==38||detail==42||detail==43)&&heightFactor<.99)hiddenPart=true;\n     m=detail==32?11:detail==41?49:detail==39||detail==43?73:detail==35?16:detail==37?41:16;\n     seed=float(detail==30?194:detail==31?203:detail==32?70:detail==33?195:detail==34?199:detail==35?154:detail==36?197:detail==37?25:detail==38?196:detail==41?83:detail==42?200:156)/255.;\n    }\n    if(detail<30){\n     if(heightFactor<.99)q.z*=.47+.49*heightFactor;\n     m=detail==10||detail==11?11:detail==14||detail==15?41:detail==20?49:16;\n     seed=float(detail==10?72:detail==11?69:detail==12?155:detail==13?74:detail==14?28:detail==15?25:detail==16?200:detail==17?198:detail==18?195:detail==20?100:detail==22?37:detail==23?35:70)/255.;\n    }\n   }\n   if(!world&&m==68&&kind.y>0.5&&kind.y<10.){\n    float layer=kind.y;\n    float above=layer<1.5?0.:layer<2.5?2.:layer<3.5?1.:layer<4.5?3.:layer<5.5?5.:6.;\n    if(heightFactor<.99&&q.z>2.5)q.z=min(q.z,heightFactor*320.+above);\n   }\n   if(!world&&m==29&&(heightFactor<.99||orbit.z>.955))hiddenPart=true;\n   if(m>=80&&m<92){\n    int level=(m-80)/6+1,part=(m-80)%6;\n    hiddenPart=hiddenPart||upper!=level;\n    m=part==0?13:part==1?62:part==2?30:part==3?32:part==4?9:17;\n   }else if(world){\n    // Joined shop walls use street-relative height. Keep the vertex's\n    // support height through both colour and shadow passes. The 5 trim\n    // categories are multiplexed only on measured rooms inside city tiles.\n    if(m==72){m=29;hiddenPart=heightFactor<.99||orbit.z>.955;}\n    if(kind.y>=1.&&kind.y<=206.&&((m>=25&&m<=32)||(m>=37&&m<=39)||m==50||m==51||m==57)){\n     float surface=(kind.y-128.)*5.;\n     if(heightFactor<.99)q.z=min(q.z,surface+heightFactor*320.);\n     if(m>=25&&m<=29){seed=float(m-25+208)/255.;m=32;}\n     else if(m==32||(m>=37&&m<=39))seed=0.;\n    }\n   }else if(m>=25&&m<=27){\n    if(heightFactor<.99)q.z=min(q.z,heightFactor*320.);\n   }else if(((m>=29&&m<40)||m==50||m==51)&&q.z>0.){\n    if(heightFactor<.99)q.z=min(q.z,heightFactor*320.);\n   }\n   // Measured furniture, appliances and supplies keep their own height\n   // regardless of dye, wall cut or camera pitch. Only vegetation is\n   // lowered at the dedicated cut, never a fixture sharing its colour.\n   else if((m==52||m==53)&&q.z>0.&&seed>0.&&heightFactor<.30)q.z*=min(1.,.16+heightFactor*2.8);\n\n float x=dot(q.xy,orbit.xy),y=dot(q.xy,vec2(-orbit.y,orbit.x));\n float front=y*orbit.w+q.z*orbit.z;\n gl_Position=vec4(lens.xy+vec2(x,y*orbit.z-q.z*orbit.w)*lens.zw,-(front+depthShift+(m==203?.46:0.))/34000.,1.);\n if(hiddenPart||(m==42&&openGate==1)||(m==43&&openGate==2)||(wallStage>=2.&&m>=33&&m<=34)||(wallStage>=3.&&m>=35&&m<=36))gl_Position=vec4(-2.5,-2.5,-2.,1.);\n }");
   link(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;\nin highp float trimPlane;\nvoid main(){if(trimPlane>0.)discard;}');
   gl.linkProgram(worldProgram);requireValid(gl.getProgramParameter(worldProgram,gl.LINK_STATUS));
   const loc=Object.fromEntries(['fineAxis','lens','orbit','heightFactor','wallStage','openGate','upper','alley','depthShift'].map(k=>[k,gl.getUniformLocation(worldProgram,k)]));
   const tex=gl.createTexture(),target=gl.createFramebuffer();
   gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);
   for(const v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.NEAREST);
   for(const v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE);
   const grid=gl.createVertexArray(),doors=gl.createVertexArray();
   const vertices=gl.createBuffer(),indices=gl.createBuffer(),leaves=gl.createBuffer();
   gl.bindVertexArray(grid);gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,8,0);
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,8,6);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bindVertexArray(doors);
   gl.bindBuffer(gl.ARRAY_BUFFER,leaves);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
   gl.bindVertexArray(null);
   const snapshot={w:0,h:0,surface:null,gate:null,key:'',stamp:null};
   function paint(frame){
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);
    const {geometry,hardware,w,h,lens,leafLens,c,s,t,u,k,ward,gate,upper,alley,height,clockRoom}=frame;
    const key=[w,h,...lens,c,s,t,u,k,height,ward,gate,upper,alley,clockRoom].join('/');
    if(snapshot.key===key&&snapshot.surface===geometry&&snapshot.gate===hardware)return;
    gl.useProgram(worldProgram);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    if(snapshot.w!==canvas.width||snapshot.h!==canvas.height){
     gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,canvas.width,canvas.height,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
     gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
     requireValid(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE);
     snapshot.w=canvas.width;snapshot.h=canvas.height
    }
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(loc.orbit,c,-s,t,u);gl.uniform1f(loc.heightFactor,height);
    gl.uniform1i(loc.openGate,gate||0);gl.uniform1f(loc.wallStage,ward||0);
    gl.uniform1i(loc.upper,upper||0);gl.uniform1i(loc.alley,alley||0);
    gl.uniform1f(loc.depthShift,0);gl.uniform4fv(loc.lens,lens);
    gl.bindVertexArray(grid);
    gl.uniform1i(loc.fineAxis,Number(!!geometry.ranges));if(snapshot.surface!==geometry){
     gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,geometry.v,gl.STATIC_DRAW);
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geometry.i,gl.STATIC_DRAW)
    }
    const groups=geometry.ranges,width=geometry.i.BYTES_PER_ELEMENT,fmt=width===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
    if(frame.visible){
     const spans=frame.visible;
     for(let i=0;i<spans.length;i+=2)gl.drawElements(gl.TRIANGLES,spans[i+1],fmt,spans[i]*width)
    }else if(groups?.length>17){
     for(let j=17;j+9<groups.length;j+=10){
      if(groups[j+8]&&!(groups[j+8]&(clockRoom||1)))continue;
      gl.drawElements(gl.TRIANGLES,groups[j+1],fmt,groups[j]*width)
     }
    }else gl.drawElements(gl.TRIANGLES,geometry.i.length,fmt,0);
    if(hardware?.length){
     gl.bindVertexArray(doors);
     if(hardware!==snapshot.gate){
      gl.bindBuffer(gl.ARRAY_BUFFER,leaves);
      const hw=frame.doors;
      if(hw?.prior&&snapshot.stamp===hw.prior){
       for(const [from,count]of hw.changes)if(count)gl.bufferSubData(gl.ARRAY_BUFFER,from*4,hardware,from,count)
      }else gl.bufferData(gl.ARRAY_BUFFER,hardware,gl.DYNAMIC_DRAW);
      snapshot.stamp=hw?.stamp;

     }
     gl.uniform1f(loc.depthShift,-(geometry.x*s+geometry.y*c)*u);
     gl.uniform4fv(loc.lens,leafLens);gl.drawArrays(gl.TRIANGLES,0,hardware.length/5)
    }
    snapshot.surface=geometry;snapshot.gate=hardware;snapshot.key=key;
    canvas.dataset.depthPasses=String((+canvas.dataset.depthPasses||0)+1)
   }
   function close(){
    for(const b of [vertices,indices,leaves])gl.deleteBuffer(b);
    gl.deleteVertexArray(grid);gl.deleteVertexArray(doors);
    gl.deleteFramebuffer(target);gl.deleteTexture(tex);gl.deleteProgram(worldProgram)
   }
   return {paint,close}
  }
  function floorLayer(items){
   const stage=canvas.parentNode;
   const shell=stage?.querySelector('.archCanvas:not([hidden])'),frame=shell?.floorView;
   const wanted=frame?.geometry&&!maskFailed&&items.some(o=>!o.gone&&!o.other&&!o.hd&&o.movement?.activeArea);
   if(!wanted){
    if(!frame&&roomMask){roomMask.close();roomMask=null}
    canvas.dataset.depth='off';return null
   }
   try{
    if(!roomMask)roomMask=depthLayer();
    roomMask.paint(frame);canvas.dataset.depth='ready';return frame
   }catch(e){
    maskFailed=true;roomMask?.close();roomMask=null;
    canvas.dataset.depth='unavailable';console.warn('室内遮挡不可用',e.message);return null
   }finally{
    gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rig)
   }
  }
  const walkers=new Map(),busy=new Map(),badUntil=new Map();
  const touch=matchMedia('(pointer:coarse)').matches;
  const maxActors=touch?3:6,loads=touch?1:2,allowance=(touch?34:79)*1024*1024;
  let closed=false,loadedSize=0,meshClock=0;
  const releaseMesh=pack=>{
   for(const {name}of pack.parts)gl.deleteVertexArray(name);
   for(const item of pack.buffers)gl.deleteBuffer(item);
   for(const item of pack.textures)gl.deleteTexture(item);
   loadedSize-=pack.size;walkers.delete(pack.id)
  };
  function installWalk(id,rigged){
   const t=textures.length,b=buffers.length,v=VAOs.length;
   const colors=new Map(),pack={id,last:meshClock,size:0,bones:rigged.bones,colors};
   let ok=false;
   try{
    for(const [key,img]of rigged.colors){
     const surface=texture(1);colors.set(key,surface);
     pack.size+=Math.ceil(img.width*img.height*5.34);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
     gl.generateMipmap(gl.TEXTURE_2D);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    }
    for(const mesh of rigged.bodies){
     install(mesh,rigged.bones-1);
     for(const value of Object.values(mesh))if(ArrayBuffer.isView(value))pack.size+=value.byteLength
    }
    ok=gl.getError()===gl.NO_ERROR
   }finally{
    // The general plate renderer only owns the remaining buffers. No copy of
    // the decoded mesh or bitmap is needed after these uploads.
    pack.textures=textures.splice(t);pack.buffers=buffers.splice(b);
    pack.parts=VAOs.splice(v).map(({name,mesh})=>({name,count:mesh.count,prop:mesh.prop,
     wide:mesh.index.BYTES_PER_ELEMENT===4,pieces:mesh.parts}));
    loadedSize+=pack.size;
    if(!ok||pack.size>allowance){releaseMesh(pack);badUntil.set(id,performance.now()+60000)}
    else{
     while(walkers.size&&(walkers.size>=maxActors||loadedSize>allowance)){
      const victim=[...walkers.values()].sort((a,b)=>a.last-b.last)[0];
      releaseMesh(victim)
     }
     walkers.set(id,pack)
    }
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rig);
   }
  }
  const closeImages=data=>{for(const image of data.colors.values())image.close?.();data.colors.clear()};
  function planBodies(items){
   meshClock++;
   const request=[],present=new Map();
   for(const item of items){
    if(item.gone||item.other||item.hd||!item.movement?.activeArea||!item.movement?.bits)continue;
    const look=BookStudy.appearance(item.q);
    if(!['nurse','lying','mannequin','spider','mandarin','creeper'].includes(item.q.type))continue;
    if(item.size<(touch?32:25)&&!walkers.has(look))continue;
    if(!present.has(look)||present.get(look).size<item.size)present.set(look,item)
   }
   const priority=[...present.entries()].sort((a,b)=>b[1].size-a[1].size||a[0].localeCompare(b[0])).slice(0,maxActors);
   for(const [id,item]of priority){
    const found=walkers.get(id);
    if(found)found.last=meshClock;
    else if(!busy.has(id)&&performance.now()>(badUntil.get(id)||0))request.push([id,item.q])
   }
   for(const [id,row] of request){
    if(busy.size>=loads)break;
    const state={};busy.set(id,state);
    model({...row}).then(data=>{
     try{
      if(closed||gl.isContextLost()||busy.get(id)!==state)return;
      if([...walkers.values()].filter(o=>o.last>=meshClock-2).reduce((a,b)=>a+b.size,0)>allowance*.86){
       badUntil.set(id,performance.now()+3800);return
      }
      installWalk(id,data)
     }finally{closeImages(data)}
    }).catch(()=>badUntil.set(id,performance.now()+28000)).finally(()=>busy.delete(id))
   }
   return new Set(priority.map(([id])=>id))
  }
  function drawBody(pack,boneCount){
   gl.activeTexture(gl.TEXTURE1);gl.uniform1i(uni.cloud,0);
   for(const part of pack.parts){
    gl.bindVertexArray(part.name);gl.uniform1i(uni.count,part.count);
    if(part.prop){
     gl.vertexAttrib4f(3,boneCount-1,0,0,0);gl.vertexAttrib4f(4,1,0,0,0)
    }
    const type=part.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
    let start=0;
    for(const [id,n]of part.pieces){
     gl.bindTexture(gl.TEXTURE_2D,pack.colors.get(id));
     gl.drawElements(gl.TRIANGLES,n*3,type,start*(part.wide?4:2));start+=n*3
    }
   }
   gl.uniform1i(uni.cloud,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rig)
  }
  function clearWalk(){
   closed=true;busy.clear();
   for(const resource of walkers.values())releaseMesh(resource)
  }
  const actorSets=new WeakMap();
  function batch(items,yaw,tilt,W,H){
   if(gl.isContextLost())return false;
   if(!rig){
    rig=texture(0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,3,248,0,gl.RGBA,gl.FLOAT,null);
    cache=new Float32Array(248*12);
    texture(1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.uniform1i(uni.cloud,1);
    gl.uniform1i(uni.count,2)
   }
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform3f(uni.center,0,0,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rig);
   const occlusion=floorLayer(items);
   gl.uniform1i(uni.sceneZ,occlusion?2:0);
   const wanted=planBodies(items);let readyMeshes=0;
   const lanes=Math.max(items.length,1);
   for(let i=0;i<items.length;i++){
    if(items[i].hd||items[i].gone)continue;
    const {q,pos:[x,y],size,movement}=items[i],custom=movement?.bits;
    const data=custom?custom.shape:LocalPieces.shape(q);
    if(movement?.gone)continue;
    if(!data)continue;
    let binding=actorSets.get(data);
    if(!binding){
     install(custom?data:bindPlate(data));binding=VAOs.at(-1);actorSets.set(data,binding)
    }
    const mat=movement?.axes||EnemyMotion.basis(q,yaw+q.yaw-Math.PI/2,tilt,yaw+q.normal);
    gl.uniform1f(uni.timeWave,((q.waveTime??q.clock??0)*.001)%200);
    gl.uniform1i(uni.count,custom?data.count:2);
    const span=custom?custom.pose.span:data.span,k=size/span,dp=canvas.width/W;
    const depth=1/(lanes*3.3*span);
    const masked=!!occlusion&&!!movement?.activeArea;
    gl.uniform1i(uni.useRoom,masked?1:0);
    if(masked){
     const {geometry,c,s,t,u}=occlusion,a=movement.at;
     gl.uniform2f(uni.locationZ,((a[0]-geometry.x)*s+(a[1]-geometry.y)*c)*u+a[2]*t,k/occlusion.k)
    }
    gl.uniform1f(uni.zBand,1-(i+.5)*2/lanes);
    gl.uniformMatrix3fv(uni.axes,false,[mat[0],mat[3],mat[6],mat[1],mat[4],mat[7],mat[2],mat[5],mat[8]]);
    gl.uniform3f(uni.ratio,2*k/W,2*k/H,-depth);
    gl.uniform2f(uni.offset,2*x/W-1,1-2*y/H);
    gl.uniform1f(uni.diameter,Math.max(1.53,Math.min(maxSize,k*dp*2.22)));
    gl.uniform1f(uni.depthStep,.5*depth);
    if(custom)custom.pose.sample(cache,movement.ms,true);
    else EnemyMotion.palette(data.idle,q.clock||0,data.span,cache);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,3,custom?custom.pose.bones:data.idle.bones,gl.RGBA,gl.FLOAT,cache);
    const appearance=custom&&movement.activeArea&&BookStudy.appearance(q);
    const skin=appearance&&wanted.has(appearance)&&walkers.get(appearance);
    if(skin&&Math.abs(skin.bones-custom.pose.bones)<=1){
     drawBody(skin,custom.pose.bones);readyMeshes++
    }else{
     gl.bindVertexArray(binding.name);gl.drawArrays(gl.POINTS,0,data.points.length/3)
    }
   }
   gl.bindVertexArray(null);
   if(canvas.dataset.meshes!==String(readyMeshes))canvas.dataset.meshes=String(readyMeshes);
   return true
  }
  function close(){
   if(gl.isContextLost())return;
   roomMask?.close();roomMask=null;clearWalk();clear();gl.useProgram(null);gl.deleteProgram(program);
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
  if(!v||v.key!==BookStudy.signature(row)){
   if(v&&!v.refs)release(v);
   v=current={key:BookStudy.signature(row),refs:0,dead:false,timer:0,task:model({...row})}
  }
  clearTimeout(v.timer);v.refs++;
  try{return {data:await v.task,release:()=>{
   if(--v.refs<=0){
    if(v!==current)release(v);
    else v.timer=setTimeout(()=>release(v),12000)
   }
  }}}catch(e){v.refs--;if(v===current)current=null;throw e}
 }
 function owner(canvas,onLost){
  const meta=roles.get(canvas);
  if(!meta||meta.lost)return false;
  meta.onLost=onLost;return true
 }
 return {context,background,model,acquire,bindPlate,take,give,owner}
})();
