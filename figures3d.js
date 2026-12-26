'use strict';
// The viewer accepts only the illustrated game pose or the matching
// full personal mesh. Both use the same yaw and registered origin.
window.FieldFigures=(()=>{
 const pi=Math.PI;
 const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const unit=a=>{const v=Math.hypot(...a)||1;return a.map(x=>x/v)};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const cache=new Map();
 let pixels=0;
 // Project each view's depth pixels into a shared camera. The depth test
 // makes the nearest overlapping surface visible through every camera turn.
 function shadePlate(mesh,pts,ratio,axes,img,depth,l,t,detail){
  const {lighting,rgb}=mesh,{width:W,height:H,data}=img;
  const [right,fore,up]=axes;
  const r=clamp(ratio*1.02,.9,6.5),r2=r*r;
  const shadeX=.44,shadeY=.65,shadeZ=.62;
  const blend=detail&&ratio>1.35,band=r*.76;
  const weight=blend?new Float32Array(W*H):null;
  const gx=right[0],gy=right[1],gz=right[2],ux=up[0],uy=up[1],uz=up[2];
  const zx=fore[0],zy=fore[1],zz=fore[2];
  for(let j=0;j<pts.length;j+=3){
   const x=pts[j]-l-.5,y=pts[j+1]-t-.5,d=pts[j+2];
   const X=lighting[j]/125,Y=lighting[j+1]/125,Z=lighting[j+2]/125;
   const a=X*gx+Y*gy+Z*gz,b=X*ux+Y*uy+Z*uz,c=X*zx+Y*zy+Z*zz;
   const f=c<0?-1:1;
   const light=Math.max(0,(shadeZ*c-shadeX*a-shadeY*b)*f);
   const luminance=.78+.67*light+.16*(1-Math.abs(c));
   const lift=detail?6:10;
   const red=(rgb[j]+lift+1)*luminance,green=(rgb[j+1]+lift)*luminance,blue=(rgb[j+2]+lift)*luminance;
   const x1=Math.max(0,Math.ceil(x-r)),x2=Math.min(W-1,Math.floor(x+r));
   const y1=Math.max(0,Math.ceil(y-r)),y2=Math.min(H-1,Math.floor(y+r));
   const slope=-f/Math.max(.58,Math.abs(c)),dx=a*slope,dy=b*slope;
   for(let yy=y1;yy<=y2;yy++){
    const v=yy-y,sq=v*v;
    for(let xx=x1;xx<=x2;xx++){
     const u=xx-x,rr=sq+u*u;
     if(rr>r2)continue;
     const index=yy*W+xx,z=d+u*dx+v*dy-rr*.88/r;
     const old=depth[index],k=index*4;
     if(blend){
      if(z<old-band)continue;
      // Blend neighbouring pixels on the same surface, without averaging
      // a foreground limb together with the wall or another limb behind.
      const gain=1-rr/r2,added=.014+gain*gain;
      let keep=weight[index];
      if(z>old){
       const amount=Math.max(0,1-(z-old)/band);
       keep*=amount*amount;depth[index]=z
      }
      const now=added*Math.max(.005,1+Math.min(0,z-old)/band);
      weight[index]=keep+now;
      const mix=now/(keep+now);
      data[k]+=(red-data[k])*mix;data[k+1]+=(green-data[k+1])*mix;data[k+2]+=(blue-data[k+2])*mix;
      data[k+3]=255
     }else if(z>old){
      depth[index]=z;
      data[k]=red;data[k+1]=green;data[k+2]=blue;data[k+3]=255
     }
    }
   }
  }
 }
 // A subtle separation from the paper only on the map. In the inspector
 // retain the real surface colours right up to the edge of the silhouette.
 function edge(data,depth,w,h,detail,size){
  if(detail)return;
  const range=size<80?1:2;
  for(let y=range;y<h-range;y++)for(let x=range;x<w-range;x++){
   const i=y*w+x;if(depth[i]!==-Infinity)continue;
   let dist=9;
   for(let v=-range;v<=range;v++)for(let u=-range;u<=range;u++){
    if(depth[i+v*w+u]!==-Infinity)dist=Math.min(dist,v*v+u*u)
   }
   if(dist>range*range+1)continue;
   const j=i*4;data[j]=255;data[j+1]=241;data[j+2]=211;data[j+3]=dist===1?190:dist===2?122:80
  }
 }
 // Rasterize only the volume occupied by a figure. The per-pixel depth test
 // keeps crossed limbs and cage bars correct from either side. Cached poses
 // are reused during playback, panning and the continuously scrolling arrows.
 function render(id,stance,yaw,up,pitch,tilt,size,detail=false,row,coarse=false){
  const tier=!coarse&&(detail||size>=174);
  const source=LocalPieces.shape(row,detail&&!coarse);
  if(!source)return null;
  const moving=row.clock!=null&&source.skin,frame=moving?Math.round(row.clock% (source.idle.seconds*1000)*.024):0;
  const short=moving&&!detail;
  const hash=[row.variant,stance,source.span,Math.round(yaw*120/pi),Math.round(tilt*120/pi),
   stance==='wall'?Math.round(up*120/pi):0,pitch,size,Number(detail),short?frame+1:0].join('_');
  if((!moving||short)&&cache.has(hash))return cache.get(hash);
  const mesh=moving?EnemyMotion.deform(source,row.clock):source;
  const ratio=size/mesh.span;
  const uv=mesh.uv;
  const ty=Math.sin(tilt),tz=Math.cos(tilt);
  const below=stance==='under'||stance==='ceiling';
  let f=[Math.cos(yaw),Math.sin(yaw),0],n=[0,0,below?-1:1];
  if(stance==='wall'){
   n=[Math.cos(up),Math.sin(up),0];
   if(Math.abs(pitch)>45)f=[0,0,Math.sign(pitch)];
   else{const d=n[0]*f[0]+n[1]*f[1];f=Math.abs(d)>.98?[n[1],-n[0],0]:unit(add(f,n,-d))}
   if(Math.hypot(...f)<.3)f=[n[1],-n[0],0]
  }
  const a=cross(f,n);
  const coords=mesh.points,triangles=mesh.geom,pts=new Float32Array(coords.length);
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(let i=0;i<coords.length;i+=3){
   const u=coords[i],v=coords[i+1],w=coords[i+2];
   const x=(u*a[0]+v*f[0]+w*n[0])*ratio,fore=(u*a[1]+v*f[1]+w*n[1])*ratio,h=(u*a[2]+v*f[2]+w*n[2])*ratio;
   const y=fore*ty-h*tz;
   pts[i]=x;pts[i+1]=y;pts[i+2]=fore*tz+h*ty;
   if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
  }
  const pad=mesh.rgb?Math.ceil(ratio*1.1)+4:5;
  l=Math.floor(l)-pad;t=Math.floor(t)-pad;
  const W=Math.ceil(r)-l+pad,H=Math.ceil(b)-t+pad;
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(W,H),data=img.data;
  const depth=new Float32Array(W*H);depth.fill(-Infinity);
  if(mesh.rgb){
   const axis=[a,f,n];
   shadePlate(mesh,pts,ratio,[axis.map(q=>q[0]),axis.map(q=>q[1]*tz+q[2]*ty),axis.map(q=>q[1]*ty-q[2]*tz)],img,depth,l,t,detail)
  }else for(let i=0;i<triangles.length;i+=4){
   const u=triangles[i],v=triangles[i+1],w=triangles[i+2],c=triangles[i+3];
   const ax=pts[u]-l,ay=pts[u+1]-t,az=pts[u+2];
   const dx=pts[v]-l-ax,dy=pts[v+1]-t-ay,dz=pts[v+2]-az;
   const ex=pts[w]-l-ax,ey=pts[w+1]-t-ay,ez=pts[w+2]-az;
   const det=dx*ey-ex*dy;
   if(Math.abs(det)<.04)continue;
   const minX=Math.floor(ax+Math.min(dx,ex,0)),maxX=Math.ceil(ax+Math.max(dx,ex,0));
   const minY=Math.floor(ay+Math.min(dy,ey,0)),maxY=Math.ceil(ay+Math.max(dy,ey,0));
   const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez;
   const len=Math.sqrt(nx*nx+ny*ny+det*det);
   const light=Math.max(0,(-.44*nx-.65*ny+.62*det)*Math.sign(det)/len);
   const brightness=.78+light*.67+.16*(1-Math.abs(det)/len);
   const side=mesh.side,tex=mesh.maps[c],tu=uv[u],tv=uv[u+1];
   const deltaU=uv[v]-tu,sideU=uv[w]-tu,deltaV=uv[v+1]-tv,sideV=uv[w+1]-tv;
   for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
    const offset=x+.5-ax,p=y+.5-ay;
    const d=(offset*ey-p*ex)/det;if(d<-.0001||d>1.0001)continue;
    const e=(p*dx-offset*dy)/det;if(e<-.0001||d+e>1.0001)continue;
    const ix=y*W+x,z=az+dz*d+ez*e;
    if(z<depth[ix])continue;
    depth[ix]=z;const k=ix*4;
    const sx=tu+d*deltaU+e*sideU+side*10-.5,sy=tv+d*deltaV+e*sideV+side*10-.5;
    const i=Math.floor(sx),j=Math.floor(sy),s=i%side,t=j%side;
    const word=tex[t*side+s];
    let R=word>>11,G=word>>5&63,B=word&31;
    if(detail){
     // Bilinear sampling is reserved for the close view.
     const dx=sx-i,dy=sy-j,a=(s+1)%side,b=((t+1)%side)*side;
     const wa=tex[t*side+a],wb=tex[b+s],wc=tex[b+a];
     const p=(1-dx)*(1-dy),q=dx*(1-dy),r=(1-dx)*dy,h=dx*dy;
     R=p*R+q*(wa>>11)+r*(wb>>11)+h*(wc>>11);
     G=p*G+q*(wa>>5&63)+r*(wb>>5&63)+h*(wc>>5&63);
     B=p*B+q*(wa&31)+r*(wb&31)+h*(wc&31)
    }
    const lift=detail?5:9;
    data[k]=(R*8.23+lift+2)*brightness;
    data[k+1]=(G*4.05+lift)*brightness;
    data[k+2]=(B*8.23+lift)*brightness;
    data[k+3]=255
   }
  }
  edge(data,depth,W,H,detail,size);
  ctx.putImageData(img,0,0);
  const item={canvas,l,t,W,H,data};
  if(moving&&!short)return item;
  cache.set(hash,item);pixels+=W*H;
  while((pixels>7500000||cache.size>350)&&cache.size>1){
   const first=cache.keys().next().value,stale=cache.get(first);
   pixels-=stale.W*stale.H;cache.delete(first)
  }
  return item
 }
 // Project and draw at a fixed contact point. Size bounds keep the miniatures
 // visible at overview zoom without stretching or flattening their geometry.
 function stamp(ctx,row,at,angle,tilt,size,detail=false){
  if(ctx===null){
   const mesh=LocalPieces.shape(row);
   if(!mesh){
    const rect=[at[0]-6,at[1]-6,12,12];rect.hit=()=>true;return rect
   }
   const axes=EnemyMotion.basis(row,angle+row.yaw-pi/2,tilt,angle+row.normal);
   const {mid,radius}=EnemyMotion.framing(mesh.box,axes,100,100);
   const k=size/mesh.spanOriginal;
   const box=[at[0]+(mid[0]-radius[0])*k-2,at[1]-(mid[1]+radius[1])*k-2,radius[0]*k*2+4,radius[1]*k*2+4];
   // Only rasterize a precise hit mask on demand. Orbiting a floor uses
   // a single GPU draw pass and no full-frame readback.
   box.hit=(x,y,d)=>stamp(false,row,at,angle,tilt,size,detail).hit(x,y,d);
   return box
  }
  const factor=detail?2:size<45?1.78:1.52;
  const r=Math.max(18,Math.round(size*factor));
  const image=render(row.type,row.pose,angle+row.yaw,row.normal+angle,row.pitch,tilt,r,detail,row,true);
  if(!image){
   const [x,y]=at;
   if(!ctx){const r=[x-5,y-5,10,10];r.hit=()=>true;return r}
   ctx.save();ctx.beginPath();ctx.arc(x,y,3.4,0,2*pi);
   ctx.fillStyle='#94412a';ctx.strokeStyle='#f1deb9';ctx.lineWidth=1;ctx.fill();ctx.stroke();ctx.restore();
   const pending=[x-6,y-6,12,12];pending.hit=()=>true;return pending
  }
  const k=size/r;
  const [x,y]=at;
  const rect=[x+image.l*k,y+image.t*k,image.W*k,image.H*k];
  if(ctx)ctx.drawImage(image.canvas,...rect);
  // On a close inspection empty space around the model should still
  // belong to the map, even inside its projected bounding box.
  rect.hit=(x,y,d)=>{
   const left=Math.max(0,Math.floor((x-d-rect[0])/k)),right=Math.min(image.W-1,Math.ceil((x+d-rect[0])/k));
   const top=Math.max(0,Math.floor((y-d-rect[1])/k)),bottom=Math.min(image.H-1,Math.ceil((y+d-rect[1])/k));
   for(let j=top;j<=bottom;j+=2)for(let i=left;i<=right;i+=2)if(image.data[(j*image.W+i)*4+3]>104)return true;
   return false
  };
  return rect
 }
 // Prefer a three-quarter view that exposes the weapon or grip, without
 // changing the position or direction of an encounter on the route.
 const angles={
  lf:[-.73,.22],lfOw:[-.48,.20],lfLow:[.68,.57],lfOwLow:[.68,.57],
  lfDown:[-.91,.93],lfOwDown:[-.91,.93],doll:[-.2,.24],dollDown:[-.89,.87],
  nurse:[.38,.19],nurse2:[.38,.19],nurse3:[.38,.19],nurseOw:[-1.15,.21],nurseOw2:[-1.15,.21],
  nurseDown:[-.97,.85],nurseOwDown:[-.97,.85],nurseOw2Down:[-.97,.85],
  wall:[-.64,1.02],creeper:[-.78,.57],over:[-.55,.26],under:[-.80,.22],
  sword:[-.95,.24],spearA:[-1.19,.24],spearB:[-.91,.24],bossFrame:[.6,.27],
  bossCage:[-.87,.2],bossStanding:[-.65,.24],bossCold:[-.52,.24],
  boss1:[-.65,.23],boss2:[.50,.24],boss3:[-.44,.33],boss4:[-.66,.6]
 };
 const view=row=>angles[row.variant]||[-.63,.27];
 function preview(canvas,row,rotation=view(row)[0],tilt=view(row)[1],small=false,zoom=1,studio=false,pan=[0,0]){
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
  const drawRow=small?{...row,clock:null}:row;
  const cap=small?84:studio?700:236;
  const s=Math.round(Math.min(cap,h*1.15)),a=rotation+pi/2;
  const obj=render(row.type,row.pose,a,a,row.pitch,tilt,s,!small,drawRow,!studio);
  ctx.clearRect(0,0,w,h);
  canvas.dataset.art=obj?'plate':'pending';
  canvas.dataset.pose=row.variant;
  if(!obj){
   ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#d0dfd6';
   ctx.font=small?'bold 22px sans-serif':'16px Body,sans-serif';
   ctx.fillText(small?'…':LocalPieces.label(row),w/2,h/2);ctx.restore();return
  }
  if(!small){
   const mesh=LocalPieces.shape(row,studio);
   const basis=EnemyMotion.basis(row,rotation,tilt);
   const unit=mesh.spanOriginal/s;
   const {mid,k}=EnemyMotion.framing(mesh.box,basis,w,h,zoom);
   ctx.drawImage(obj.canvas,w/2+pan[0]+(obj.l*unit-mid[0])*k,h/2+pan[1]+(obj.t*unit+mid[1])*k,obj.W*k*unit,obj.H*k*unit)
  }else{
   const k=Math.min((w-7)/obj.W,(h-7)/obj.H)*zoom;
   ctx.drawImage(obj.canvas,(w-obj.W*k)/2,(h-obj.H*k)/2,obj.W*k,obj.H*k)
  }
 }
 return {stamp,preview,view,clear:()=>{cache.clear();pixels=0}}
})();
