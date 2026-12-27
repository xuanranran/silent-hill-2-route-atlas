'use strict';
// Floor-only packets. The paper view does not request these or own a GL context.
window.SceneAtlas=(()=>{
 const pending=new Map(),cache=new Map(),skins=new Map(),surfaceCache=new Map();
 // Only request new packets for the revisions that changed. Keep existing browser caches for other floors.
 const revised={"panels":["Hospital_OW_1F","Hospital_OW_3F","Hospital_OW_BF","Hospital_FW_1F","LakeviewHotel_FW_3F","LakeviewHotel_OW_1F","LakeviewHotel_OW_2F","LakeviewHotel_OW_3F","Scene_LabBoss","Woodside_3F","town-theater-0","town-theater-1"],"tiles":["Hospital_OW_1F","Hospital_OW_3F","Hospital_FW_1F","LakeviewHotel_FW_3F","LakeviewHotel_OW_1F","LakeviewHotel_OW_2F","LakeviewHotel_OW_3F","Woodside_3F","town-theater-0","town-theater-1"]};
 const version=(group,id)=>revised[group]?.includes(id)?'601':'600';
 const colors=[
  ['978268','c7ba98','706c52','4c382a','cab791'], // Wood Side
  ['8b7767','c2ad91','685045','47312b','c7aa88'],
  ['a29d8d','d8d0b4','6b9081','4c594c','c6c5ad'],
  ['7e6d61','b09a7f','784c3f','48302a','c39b79'],
  ['887e6b','ad9e7c','55584c','443931','c3b08b'],
  ['856d58','a69072','70533d','46372a','b9a184'],
  ['956f53','d2c398','704939','4d352d','ddc89d'],
  ['8a7361','c5b691','685743','493a36','c0ac8b'],
  ['94a099','c5cbc0','647475','454f4d','d1cbbc'],
  ['8c796b','baa98f','5e443d','382d2b','c6ab8c'],
  ['9d907c','cbbd9d','778579','473d2d','dacaa6'],
  ['855346','c3ac8e','703e34','422c27','bda78a']
 ].map(t=>new Float32Array(t.flatMap(v=>v.match(/../g).map(x=>parseInt(x,16)/255))));
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 point;
 layout(location=1) in vec2 kind;
 layout(location=2) in vec2 tex;
 layout(location=3) in vec2 binding;
 flat out int slot;
 out vec2 sourceUV;
 out vec3 mixColor;
 uniform vec4 orbit;
 uniform vec4 lens;
 uniform vec4 ground;
 uniform float heightFactor;
 uniform float wallStage;
 uniform int openGate;
 out float viewHeight;
 uniform float depth;
 out vec3 p;
 out vec2 uv;
 flat out int m;
 flat out float seed;
 void main(){
   vec3 q=point;
   slot=int(binding.x+.5);sourceUV=tex/352.;
   int packedBits=int(binding.y+.5);
   mixColor=vec3(float(packedBits>>11)/31.,float((packedBits>>5)&63)/63.,float(packedBits&31)/31.);
   m=int(kind.x+.5);seed=kind.y*.00392157;
   if(m>=30&&m<40)q.z*=heightFactor;
   else if(m!=14 && m!=13 && q.z>0. && seed>0.)q.z*=min(1.,.44+heightFactor*.64);
   viewHeight=q.z;
   p=vec3(q.xy,point.z);uv=(q.xy-ground.xy)/ground.zw;
   float x=dot(q.xy,orbit.xy),y=dot(q.xy,vec2(-orbit.y,orbit.x));
   float front=y*orbit.w+q.z*orbit.z;
   // Preserve deterministic coverage between coplanar floor tiles and the cutaway.
   float bias=m==40?.28+float(slot)*.004:0.;
   gl_Position=vec4(lens.xy+vec2(x,y*orbit.z-q.z*orbit.w)*lens.zw,-(depth+front+bias)/30000.,1.);
   if((m==42&&openGate==1)||(m==43&&openGate==2)||(wallStage>=2.&&m>=33&&m<=34)||(wallStage>=3.&&m>=35&&m<=36))gl_Position=vec4(-2.5,-2.5,-2.,1.);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in vec3 p;
 in vec2 uv;
 flat in int m;
 flat in float seed;
 uniform vec3 shades[5];
 uniform vec4 orbit;
 uniform sampler2D shadow;
 uniform sampler2D pathField;
 uniform vec4 ground;
 uniform bool automatic;
 in float viewHeight;
 uniform sampler2D colorsPage;
 uniform sampler2D normalPage;
 uniform highp sampler2D parameters;
 flat in int slot;
 in vec2 sourceUV;
 in vec3 mixColor;
 uniform float opacity;
 uniform float light;
 out vec4 color;
 vec3 sampleSurface(inout vec3 n,inout float metal,inout float roughness,out bool covered){
   vec3 ink=vec3(0.);vec3 detail=vec3(0.,0.,1.);
   vec2 dx=dFdx(sourceUV),dy=dFdy(sourceUV);
   covered=false;
   for(int i=0;i<4;i++){
    vec4 box=texelFetch(parameters,ivec2(i*4,slot),0);
    if(box.z<=.0)break;
    vec4 st=texelFetch(parameters,ivec2(i*4+1,slot),0);
    vec3 tint=texelFetch(parameters,ivec2(i*4+2,slot),0).rgb;
    vec2 pos=box.xy+fract(sourceUV*st.xy)*box.z;
    vec2 scale=box.z*st.xy;
    vec2 ddx=dx*scale,ddy=dy*scale;
    float safe=max(1.,max(length(ddx),length(ddy))*float(textureSize(colorsPage,0).x)*.15);
    vec4 raw=textureGrad(colorsPage,pos,ddx/safe,ddy/safe);
    vec3 albedo=raw.rgb;
    vec4 finish=texelFetch(parameters,ivec2(i*4+3,slot),0);
    int channel=int(box.w+.5)-2;
    float w=channel<0||i==0?1.:mixColor[clamp(channel,0,2)];
    ink=mix(ink,albedo*pow(tint,vec3(.45455)),w);
    float shell=st.w>.5?max(0.,(raw.a-.502)*2.):finish.r;
    metal=mix(metal,clamp(shell,.0,1.),w);
    float r=.75;
    vec3 perturb=vec3(0.,0.,1.);
    if(st.z>.5){
     vec3 packedSample=textureGrad(normalPage,pos,ddx/safe,ddy/safe).rgb;
     r=packedSample.b;
     vec2 t=packedSample.rg*2.-1.;
     perturb=vec3(t.x,-t.y,sqrt(max(.025,1.-dot(t,t))));
    }
    detail=mix(detail,perturb,w);
    roughness=mix(roughness,clamp(r*finish.g*finish.b+finish.a,.1,1.),w);covered=true;
   }
   if(covered){
    vec3 tx=dFdx(p),ty=dFdy(p);
    float sg=sign(dx.x*dy.y-dx.y*dy.x);
    vec3 tang=sg*(tx*dy.y-ty*dx.y),bitang=sg*(ty*dx.x-tx*dy.x);
    float gain=inversesqrt(max(1.e-9,max(dot(tang,tang),dot(bitang,bitang))));
    n=normalize(n*(.45+.55*detail.z)+.65*(tang*detail.x+bitang*detail.y)*gain);
    metal=clamp(metal,0.,1.);
   }
   return ink;
 }
 void main(){
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   vec3 eye=vec3(-orbit.y*orbit.w,orbit.x*orbit.w,orbit.z);
   if(dot(n,eye)<0.)n=-n;
   float oc=texture(shadow,uv).r;
   vec3 base=shades[0],plaster=shades[1],low=shades[2],beam=shades[3],cap=shades[4];
   vec3 ink=base;
   float metal=0.,roughness=.7,shadowK=1.;
   bool covered;
   vec3 realPaint=sampleSurface(n,metal,roughness,covered);
   if(m==40&&texture(shadow,uv).g<.54)discard;
   if(covered){
    // Expose the original base colour under atlas lighting. A small lift
    // keeps dark materials legible at overview size on a phone.
    ink=realPaint;
    if(m==0||m==40||m==28||m==22||m==18)shadowK=1.-oc*.79;
    else if(m==30||m==31)shadowK=.98-.12*oc-.23*exp(-p.z*.026);
    else shadowK=1.-.20*oc-.16*exp(-p.z*.029);
   }else if(m==21){
    // Water crossing is explicitly a heading diagram.
    ink=vec3(.265,.475,.48)+.023*sin(p.y*.017+p.x*.003);
   }else if(m==32){
    ink=cap*.88;
   }else if(m>=33&&m<=36){
    ink=m==34||m==36?vec3(.95,.69,.33):vec3(.67,.39,.19);
   }else if(m==13||m==15||m==37){
    ink=beam;
    if(m==13&&p.z> -9.)ink*=1.42;
    if(m==37)ink=vec3(.56,.365,.185);
   }else if(m==17||m==19){
    ink=m==17?vec3(1.,.73,.34):vec3(.89,.46,.27);
   }else{
    // Surfaces without a colour binding retain a plain section tone.
    // This includes structural cut faces and intentionally diagrammatic links.
    ink=mix(beam,base,m==24?.78:.47);
    if(m==30||m==31)ink=plaster*.78;
    if(m==40)discard;
    if(m==0||m==14||m==22||m==28)ink=base;
    if(m==3||m==9||m==16)ink=vec3(.45,.51,.47);
    if(m==7||m==5)ink=vec3(.76,.73,.65);
    shadowK=1.-oc*.39;
   }
   vec3 sun=normalize(vec3(-.6,-.32,.75));
   float hit=max(.0,dot(n,sun));
   float diffuse=.48+.27*max(0.,n.z)+.45*hit+.13*(.5+.5*n.y);
   ink*=vec3(1.,.988,.963)*diffuse*shadowK;
   ink+=vec3(.05,.085,.105)*(.6-.4*n.z);
   float gloss=pow(max(0.,dot(reflect(-sun,n),eye)),mix(60.,5.,roughness));
   ink+=((.07+.34*metal)*(1.-roughness*.77))*gloss;
   ink+=vec3(.75,.94,1.)*(.02+.09*metal)*pow(1.-max(0.,dot(n,eye)),3.);
   if(covered)ink=ink*1.04+.036;
   // Display the tinted albedo layers without the atlas lighting pass. Keep the
   // cut-edge tint, route, and automatic occlusion for orientation.
   if(light==0.0){
    if(covered)ink=realPaint;
   }else ink*=light;
   if(opacity<.99)ink=mix(vec3(.14,.19,.18),ink,.7);
   float alpha=opacity;
   if(automatic && viewHeight>34. && orbit.z>.1 && orbit.w>.025){
    vec2 slide=vec2(-orbit.y,orbit.x)*(viewHeight-33.)*orbit.w/vec2(orbit.z);
    float cut=texture(pathField,uv-slide/ground.zw).a;
    float cover=smoothstep(34.,78.,viewHeight);
    alpha*=1.-.86*cut*cover;
   }
   color=vec4(light==0.0&&covered?clamp(ink,0.,1.):clamp(ink,.014,.987),alpha);
 }`;
 const fail=()=>Error('场景暂不可用');
 function register(id,meta,v){
  if(!pending.has(id))return;
  pending.get(id).done([meta,v])
 }
 function file(id){
  if(cache.has(id)){
   const v=cache.get(id);cache.delete(id);cache.set(id,v);
   return Promise.resolve(v)
  }
  if(pending.has(id))return pending.get(id).promise;
  if(!/^[A-Za-z0-9_-]+$/.test(id))return Promise.reject(fail());
  const entry={};
  pending.set(id,entry);
  entry.promise=new Promise((resolve,reject)=>{
   const s=document.createElement('script'),timer=setTimeout(()=>entry.done(null),22000);
   let finished=false;
   entry.done=async packet=>{
    if(finished)return;finished=true;clearTimeout(timer);s.remove();
    try{
     if(!packet)throw fail();
     const [meta,base64]=packet;
     const [,x,y,,,w,h,,count,len]=meta;
     if(!meta.every(Number.isFinite)||w*h>900000||count>2100000||len>6500000||len%3||base64.length>8000000)throw fail();
     const bin=atob(base64),data=new Uint8Array(bin.length);
     for(let j=0;j<bin.length;j++)data[j]=bin.charCodeAt(j);
     const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'));
     const buffer=await new Response(stream).arrayBuffer(),Type=count<65536?Uint16Array:Uint32Array,offset=16*count+Type.BYTES_PER_ELEMENT*len;
     if(buffer.byteLength!==offset+2*w*h)throw fail();
     const v={id,meta,x,y,vertices:new Uint8Array(buffer,0,count*16),index:new Type(buffer,count*16,len),size:buffer.byteLength,shade:new Uint8Array(buffer,offset,2*w*h)};
     cache.set(id,v);
     let size=0;
     for(const [k,chunk]of [...cache].reverse()){size+=chunk.size;if(size>23000000&&k!==id)cache.delete(k)}
     resolve(v)
    }catch(e){reject(e)}finally{pending.delete(id)}
   };
   s.src='assets/scene/'+id+'.js?v='+version('panels',id);s.async=true;
   s.onerror=()=>entry.done(null);s.onload=()=>entry.done(null);document.head.append(s)
  });
  return entry.promise
 }

 function surface(id,record,base,normal){
  skins.get(id)?.finish([record,base,normal])
 }
 function decode(v){
  const value=atob(v),b=new Uint8Array(value.length);
  for(let i=0;i<b.length;i++)b[i]=value.charCodeAt(i);return b
 }
 async function atlasMap(id){
  if(surfaceCache.has(id))return surfaceCache.get(id);
  if(skins.has(id))return skins.get(id).task;
  const ticket={};skins.set(id,ticket);
  ticket.task=new Promise((yes,no)=>{
   const el=document.createElement('script'),timer=setTimeout(()=>ticket.finish(null),24000);
   let sent=false;
   ticket.finish=a=>{
    if(sent)return;sent=true;el.remove();clearTimeout(timer);skins.delete(id);
    if(!a){no(fail());return}
    try{
     const [row,t,n]=a,lut=new Float32Array(decode(row).buffer);
     if(!lut.length||lut.length%64||lut.length>64320||t.length>9000000||n.length>3000000)throw fail();
     const card={lut,map:t?new Blob([decode(t)],{type:'image/webp'}):null,normal:n?new Blob([decode(n)],{type:'image/webp'}):null};
     surfaceCache.set(id,card);
     if(surfaceCache.size>7)surfaceCache.delete(surfaceCache.keys().next().value);
     yes(card)
    }catch(e){no(e)}
   };
   el.src='assets/surface/'+id+'.js?v='+version('tiles',id);el.async=true;
   el.onload=el.onerror=()=>ticket.finish(null);document.head.append(el)
  });
  return ticket.task
 }
 async function surfaceData(data,small){
  const card=await atlasMap(data.id);
  async function image(blob,size){
   if(!blob)return null;
   const img=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
   if(img.width<=size)return img;
   try{return await createImageBitmap(img,{resizeWidth:size,resizeHeight:size,resizeQuality:'high'})}finally{img.close()}
  }
  const color=await image(card.map,small?512:2048);
  try{
   const normal=small?null:await image(card.normal,1024);
   return {...data,color,normal,small,lut:card.lut,dispose(){color?.close?.();normal?.close?.()}}
  }catch(e){color?.close?.();throw e}
 }
 function pipeline(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:false,depth:true,preserveDrawingBuffer:true});
  if(!gl)throw fail();
  const prog=gl.createProgram();
  for(const [type,src]of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(prog,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0,0,0,0);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  const loc=Object.fromEntries(['ground','lens','orbit','shades[0]','opacity','light','heightFactor','wallStage','depth','shadow','colorsPage','normalPage','parameters','openGate','automatic','pathField'].map(k=>[k,gl.getUniformLocation(prog,k)]));
  function texture(unit,w,h,data,repeat){
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,unit===1?gl.RG8:gl.R8,w,h,0,unit===1?gl.RG:gl.RED,gl.UNSIGNED_BYTE,data);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.generateMipmap(gl.TEXTURE_2D);return t
  }
gl.uniform1i(loc.shadow,1);gl.activeTexture(gl.TEXTURE1);
  gl.uniform1i(loc.pathField,5);
  gl.uniform1i(loc.colorsPage,2);gl.uniform1i(loc.normalPage,3);gl.uniform1i(loc.parameters,4);
  function material(unit,image,lut){
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,lut?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,lut?gl.NEAREST:gl.LINEAR);
   if(lut)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,16,lut.length/64,0,gl.RGBA,gl.FLOAT,lut);
   else{
    if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,255,255]));
    gl.generateMipmap(gl.TEXTURE_2D)
   }
   return t
  }
  const pathCanvas=document.createElement('canvas'),pathInk=pathCanvas.getContext('2d');
  const lineTexture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,lineTexture);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  let maskSet=null;
  function updateTrack(track,q){
   if(maskSet===track)return;
   const [,x,y,l,t,w,h,d]=q.meta;pathCanvas.width=w;pathCanvas.height=h;
   pathInk.setTransform(1/d,0,0,1/d,-(x+l)/d,-(y+t)/d);
   pathInk.lineJoin='round';pathInk.lineCap='round';
   pathInk.beginPath();
   for(const seg of track){
    if(Math.abs(seg.a[2])>37||Math.abs(seg.b[2])>37)continue;
    pathInk.moveTo(seg.a[0],seg.a[1]);pathInk.lineTo(seg.b[0],seg.b[1])
   }
   for(const [width,t]of [[124,.11],[99,.28],[80,.54],[64,1]]){
    pathInk.lineWidth=width;pathInk.strokeStyle='rgba(0,0,0,'+t+')';pathInk.stroke()
   }
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,lineTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pathCanvas);
   maskSet=track
  }
  let items=new Map();
  function bind(v){
   const [family,,,,,w,h]=v.meta;
   const name=gl.createVertexArray(),a=gl.createBuffer(),b=gl.createBuffer();
   gl.bindVertexArray(name);
   gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,v.vertices,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,16,0);
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,16,6);
   gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.SHORT,false,16,8);
   gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,2,gl.UNSIGNED_SHORT,false,16,12);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,v.index,gl.STATIC_DRAW);
   gl.bindVertexArray(null);
   const shadow=texture(1,w,h,v.shade,false);
   const textures=[shadow,material(2,v.color),material(3,v.normal),material(4,null,v.lut)];
   const type=v.index.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
   const remove=()=>{gl.deleteVertexArray(name);gl.deleteBuffer(a);gl.deleteBuffer(b);for(const image of textures)gl.deleteTexture(image)};
   if(gl.getError()!==gl.NO_ERROR){remove();throw fail()}
   return {name,shadow,textures,small:v.small,remove,meta:v.meta,type,family,n:v.index.length,x:v.x,y:v.y}
  }
  function install(list){
   for(const [id,x]of items)if(!list.some(v=>v.id===id&&v.small===x.small)){x.remove();items.delete(id)}
   for(const v of list)if(!items.has(v.id))items.set(v.id,bind(v))
  }
  function draw(list,opt){
   const {w,h,c,s,t,u,k,dpr,height,light=1,ward=0}=opt;
   const scale=Math.min(dpr,2,Math.sqrt(3800000/(w*h)));
   const width=Math.max(1,Math.round(w*scale)),hh=Math.max(1,Math.round(h*scale));
   if(canvas.width!==width||canvas.height!==hh){canvas.width=width;canvas.height=hh}
   gl.viewport(0,0,width,hh);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4f(loc.orbit,c,-s,t,u);
   gl.uniform1f(loc.heightFactor,height);gl.uniform1f(loc.light,light);gl.uniform1f(loc.wallStage,ward);
   for(const v of list){
    const q=items.get(v.id);if(!q)continue;
    const [x,y]=v.project([q.x,q.y,0]);
    const [,,,,,a,b,unit]=q.meta;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(loc.openGate,opt.gate||0);
    const cut=opt.auto&&v.track?.length;
    gl.uniform1i(loc.automatic,cut?1:0);
    if(cut){updateTrack(v.track,q);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
    else gl.disable(gl.BLEND);
    gl.uniform3fv(loc['shades[0]'],colors[q.family]);
    gl.uniform4f(loc.lens,2*x/w-1,1-2*y/h,2*k/w,-2*k/h);
    gl.uniform4f(loc.ground,q.meta[3],q.meta[4],a*unit,b*unit);
    gl.uniform1f(loc.depth,0);gl.uniform1f(loc.opacity,v.alpha??1);
    for(let i=0;i<q.textures.length;i++){gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,q.textures[i])}
    gl.bindVertexArray(q.name);
    gl.drawElements(gl.TRIANGLES,q.n,q.type,0);
   }
   gl.bindVertexArray(null)
  }
  function clear(){
   for(const q of items.values())q.remove();items.clear()
  }
  function close(){
   if(gl.isContextLost())return;
   clear();gl.useProgram(null);gl.deleteTexture(lineTexture);pathCanvas.width=1;pathCanvas.height=1;gl.deleteProgram(prog)
  }
  return {draw,install,clear,close}
 }
 const pref={mode:'scene',height:1,light:1},choices={scene:'场景',plan:'简图'};
 try{
  const saved=JSON.parse(localStorage.getItem('sh2-architecture-1'));
  if(saved&&Object.hasOwn(choices,saved.mode))pref.mode=saved.mode;
  if([0,.42,1,1.35].includes(saved?.height))pref.height=saved.height;
  if([0,.87,1,1.19].includes(saved?.light))pref.light=saved.light
 }catch{}
 function set(key,v){
  pref[key]=v;
  try{localStorage.setItem('sh2-architecture-1',JSON.stringify(pref))}catch{}
 }
 function mount(stage,refresh,notify){
  let canvas=null,gpu=null,closed=false,request=0,status='',key='',props=0,ready=false,problem='';
  const signal=state=>{status=state;stage.dataset.scene=state;notify?.(state,props,problem)};
  function release(){
   const old=canvas;canvas=null;
   gpu?.close();gpu=null;if(old)FigureStage.give(old)
  }
  function unavailable(err){
   if(closed)return;
   ready=false;release();problem=err;signal('failed');refresh()
  }
  function init(){
   if(gpu)return;
   canvas=FigureStage.take('architecture',()=>{
    if(closed)return;request++;gpu=null;unavailable('显卡绘制中断')
   });canvas.className='archCanvas';
   canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
   stage.firstElementChild.after(canvas);
   gpu=pipeline(canvas)
  }
  async function prepare(keys){
   const serial=++request;
   ready=false;problem='';props=0;
   if(canvas)canvas.hidden=true;
   if(pref.mode!=='scene'){gpu?.clear();signal('plan');return}
   signal('loading');
   try{
    if(typeof DecompressionStream==='undefined')throw fail();
    await new Promise(r=>requestAnimationFrame(r));
    if(serial!==request||closed)return;
    init();
    const list=[];
    try{
     const jobs=keys.map(async ({id,small})=>{
      const [data]=await Promise.all([file(id),atlasMap(id)]);
      if(!closed&&serial===request)list.push(await surfaceData(data,small))
     });
     const all=await Promise.allSettled(jobs);
     if(closed||serial!==request)return;
     if(all.some(t=>t.status==='rejected'))throw fail();
     init();gpu.install(list);props=list.reduce((k,v)=>k+v.meta[10],0)
    }finally{for(const item of list)item.dispose()}
    const main=list.find(t=>t.id===(keys.find(t=>!t.small)||keys[0]).id);
    stage.dataset.levelCount=String(list.length);
    stage.dataset.areaCount=String(list.filter(t=>t.meta[11]).length);
    stage.dataset.finish=main.meta[11]?'area':main.meta[12]===0?'diagram':'level';
    ready=true;signal('scene');refresh()
   }catch(e){
    if(closed||serial!==request)return;
    console.warn('场景读取',e.message);unavailable(gpu?'场景加载失败':'无法打开场景')
   }
  }
  function draw(list,opt){
   const signature=list.map(v=>v.id+(v.alpha<1?'~':'')).join('/')+'|'+pref.mode;
   if(key!==signature){key=signature;prepare(list.map(v=>({id:v.id,small:v.alpha<1})))}
   if(!gpu||!ready||closed)return false;
   try{
    const auto=pref.height===1;
    const k=pref.height===0?.035:auto?Math.max(.30,Math.min(1,opt.t*.66/Math.max(.08,opt.u))):pref.height;
    gpu.draw(list,{...opt,height:k,light:pref.light,auto});
    canvas.hidden=false;return true
   }catch(e){console.warn('场景绘制',e.message);unavailable('暂时切换到简图');return false}
  }
  return {draw,retry(){key='';refresh()},close(){closed=true;request++;release();delete stage.dataset.scene;delete stage.dataset.finish;delete stage.dataset.levelCount;delete stage.dataset.areaCount},get status(){return status}}
 }
 return {register,surface,mount,pref,set}
})();
