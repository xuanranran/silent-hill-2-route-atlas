'use strict';
// Small, original tabletop figures in local XYZ. Front is +Y and the feet
// or climbing contact are registered to the origin of the encounter.
window.FieldFigures=(()=>{
 const pi=Math.PI,tau=pi*2;
 const rust=0x984132,red=0xb74532,wine=0x642b29,brown=0x623729,clay=0xd18764,
   hide=0xb96845,skin=0xd99b79,pale=0xf1cd9a,bone=0xffe6be,cream=0xede1c9,linen=0xdfc4a2,
   steel=0x617377,iron=0x393d40,tin=0x9ba6a0,deep=0x352624,coal=0x211d1d,bronze=0xc28747,
   amber=0xf3b950,slate=0x3f5059,cold=0xa9bfbb,tape=0xe9b87d;
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const unit=a=>{const v=Math.hypot(...a)||1;return a.map(x=>x/v)};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const traits={lying:177,mannequin:191,spider:174,creeper:110,nurse:183,mandarin:211,pyramid:241,frame:221,flesh:218,eddie:177,mary:222};
 const meshes=new Map(),cache=new Map();
 let pixels=0;
 function make(id,pose){
  const geom=[],pts=[];
  const v=p=>{pts.push(...p);return pts.length-3};
  const tri=(a,b,c,color)=>geom.push(a,b,c,color);
  const cap=(array,color)=>{for(let j=2;j<array.length;j++)tri(array[0],array[j-1],array[j],color)};
  function strip(a,b,color){
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    tri(a[i],b[i],b[j],color);tri(a[i],b[j],a[j],color)
   }
  }
  function ring(at,x,y,n=9,u=[1,0,0],w=[0,1,0],phase=0){
   const ids=[];
   for(let i=0;i<n;i++){const a=i*tau/n+phase;ids.push(v(add(add(at,u,x*Math.cos(a)),w,y*Math.sin(a))))}
   return ids
  }
  function lathe(rows,color,n=10){
   let last=null;
   for(const [z,x,y,rx,ry,tone,phase=0]of rows){
    const side=ring([x,y,z],rx,ry,n,undefined,undefined,phase);
    if(last)strip(last,side,tone||color);else cap(side,color);
    last=side
   }
   cap(last,color)
  }
  function ball([x,y,z],rx,ry,rz,c,n=8){
   lathe([[-.96,.26],[-.62,.8],[0,1],[.61,.8],[.96,.23]].map(([h,k])=>[z+h*rz,x,y,rx*k,ry*k]),c,n)
  }
  function rod(a,b,r,t,c,n=7){
   const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0])),w=cross(axis,u);
   const l=ring(a,r,r,n,u,w),h=ring(b,t,t,n,u,w);
   cap(l,c);strip(l,h,c);cap(h,c)
  }
  function rail(a,b,r,c){rod(a,b,r,r,c,5)}
  function block([x,y,z],w,d,h,c,ang=0){
   const co=Math.cos(ang),si=Math.sin(ang);
   const sides=height=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>v([x+i*w*.5*co-j*d*.5*si,y+i*w*.5*si+j*d*.5*co,height]));
   const q=sides(z-h*.5),p=sides(z+h*.5);
   cap(q,c);cap(p,c);strip(q,p,c)
  }
  function shoe([x,y,z],sign,r=1,c=deep){
   ball([x+sign*r,y+4*r,z],7*r,13*r,5.8*r,c);
   block([x+sign*r,y+5*r,z-4*r],13*r,22*r,3.2*r,coal,sign*.09)
  }
  function leg(a,k,f,col,strap=false,fat=1){
   rod(a,k,10.5*fat,7*fat,col);
   ball(k,7.5*fat,7.8*fat,7.1*fat,strap?rust:col);
   const calf=add(k,sub(f,k),.33);
   rod(k,calf,6.3*fat,8.8*fat,col);rod(calf,f,8.8*fat,4.7*fat,strap?brown:col);
   if(strap)rod(add(k,sub(f,k),.47),add(k,sub(f,k),.56),8.6*fat,8.1*fat,tape)
  }
  function dollLimb(a,k,f,s,c){
   leg(a,k,f,c,false);
   ball(f,5,5,5,wine);
   rod(f,[f[0]+s*5,f[1]+12,f[2]+Math.sign(f[2]-k[2])*3],5.7,4,skin,7);
   rod(add(a,sub(k,a),.08),add(a,sub(k,a),.2),10.5,10,wine,8)
  }
  function arm(a,e,p,cloth=skin,glove=brown,r=1){
   ball(a,8*r,9*r,9*r,cloth);rod(a,e,8.8*r,5.9*r,cloth);
   ball(e,6*r,6*r,6*r,rust,7);
   rod(e,p,6.2*r,4.5*r,skin);ball(p,5*r,5.5*r,7*r,glove)
  }
  function sentry(){
   for(const s of [-1,1]){
    leg([s*15,0,102],[s*19,3+s*5,56],[s*22,s*17,8],iron,true,1.27);
    shoe([s*22,s*17,7.5],s,1.23)
   }
   lathe([[34,0,-2,37,29],[41,0,-2,37,27,rust],[97,0,0,28,20],[105,0,0,29,20,brown],[110,0,0,27,20,deep],[141,0,4,39,24,hide],[158,0,4,33,20,rust],[164,0,6,11,10]],linen,12);
   for(const s of [-1,1])arm([s*34,4,147],[s*46,4,119],[s*45,s*8+12,85],rust,iron,1.45);
   // Angular crest and long guard blade for a heavy melee encounter.
   lathe([[152,1,4,29,26],[162,1,5,34,31,bronze],[185,0,0,28,26,rust],[207,0,-11,13,14,brown]],iron,6);
   for(const s of [-1,1]){
    rail([s*19,19,161],[0,-9,219],3.8,bronze);
    rail([s*25,18,162],[s*14,-4,203],2.8,deep)
   }
   rail([-17,26,170],[17,26,170],2.7,amber);
   block([0,22,70],29,6,63,clay);
   for(const s of [-1,1])rail([s*15,22,102],[s*21,21,38],2,rust);
   const p=[48,18,86],a=[56,24,69],b=[95,-40,4];
   rail([43,10,104],a,4.8,deep);rail([38,22,66],[69,22,70],4,bronze);
   const u=[83,-53,14],h=[43,1,66],f=v(a),g=v(h),i=v(b),j=v(u);
   tri(f,g,i,steel);tri(g,i,j,steel);rail(a,b,3,tin);rail(h,u,4,iron)
  }
  if(id==='creeper'){
   ball([0,-4,11],20,30,11,deep,10);
   for(let i=0;i<5;i++){
    const width=17-Math.max(0,i-2)*2.7,y=9-i*8;
    ball([0,y,17],width,8,8,i%2?brown:rust,8);
    rail([-width*.75,y,22],[width*.75,y,22],1.4,bronze)
   }
   ball([0,21,11],15,12,9,wine);
   for(const s of [-1,1]){
    for(let i=0;i<4;i++){
     const a=[s*12,13-i*9,14],b=[s*(28+3*Math.sin(i)),23-i*15,21],c=[s*(36+7*Math.sin(i)),35-i*23,0];
     rod(a,b,3.5,2.7,deep,5);rod(b,c,2.7,.85,brown,5)
    }
    rail([s*5,23,14],[s*22,43,12],1.1,deep);ball([s*7,29,15],2,3,2,amber,5)
   }
  }else if(id==='spider'){
   ball([0,0,25],16,27,14,brown);
   for(const s of [-1,1]){
    for(const t of [-1,1]){
     const a=[s*10,t*18,25],b=[s*(31+3*t),t*42,38+s*6],c=[s*(68+t*7),t*29,8];
     dollLimb(a,b,c,s,s===t?skin:linen);
     rod([c[0],c[1],8],[c[0]+s*5,c[1]-5,0],5.3,4,deep)
    }
   }
   lathe([[12,0,0,11,13],[26,0,0,18,17],[36,0,0,13,17],[39,0,0,8,13,rust]],wine,8);
   rail([-12,4,36],[12,4,36],3,bronze)
  }else if(id==='lying'&&(pose==='down'||pose==='crawl')){
   const up=pose==='crawl'?1:0;
   for(const s of [-1,1]){
    const a=[s*9,-10,14],b=[s*(19+7*s),-43,10+up*13],f=[s*17,-78+s*8,7];
    leg(a,b,f,skin,true);shoe(f,s,.86)
   }
   rod([0,-16,14],[0,33,19+up*23],16,22,rust,10);
   ball([0,30,23+up*21],23,23,15,hide);
   ball([3,56,14+up*22],12,18,11,tape);
   for(let j=0;j<3;j++)rail([-16,j*11,25+up*(10+j*6)],[15,j*11-8,31+up*(10+j*6)],3,j===1?deep:wine)
  }else if(id==='lying'){
   for(const s of [-1,1]){
    const a=[s*11,0,84],b=[s*13,7+s*7,46],p=[s*15,s*14,7];
    leg(a,b,p,hide,true);shoe(p,s,.93,wine)
   }
   lathe([[73,0,0,12,11],[88,0,-1,18,13,hide],[101,0,-3,13,11,brown],[122,-2,1,22,16,rust],[135,-3,5,24,19,clay],[144,-3,7,21,17,hide],[151,1,9,15,16],[167,2,15,10,14,tape],[170,3,15,6,9,clay]],rust,11);
   for(let i=0;i<4;i++){
    const z=107+10*i,w=i?19:12;
    rail([-w,10,z+8],[w,13,z-5],2.4,i%2?wine:skin)
   }
   rod([-2,20,111],[-6,25,149],4,5,deep);
   rail([0,20,113],[-3,27,147],2,red);
   for(const s of [-1,1])rod([s*17,7,136],[s*13,-6,103],8,5.3,rust)
  }else if(id==='mannequin'){
   for(const s of [-1,1]){
    dollLimb([s*10,0,82],[s*19,7+s*7,47],[s*22,s*10,7],s,linen);
    dollLimb([s*10,-1,99],[s*31+s*5,3-s*19,136-s*5],[s*21-9,16-s*20,170-s*6],s,skin);
    shoe([s*22,s*10,7],s,.94,wine)
   }
   lathe([[75,0,0,15,13],[84,0,0,20,14],[91,0,0,15,13,wine],[97,0,0,19,13,rust],[104,0,0,13,11]],hide,9);
   rail([-13,13,85],[14,12,99],3,deep)
  }else if(id==='nurse'){
   for(const s of [-1,1]){
    const p=[s*16,5-s*13,6];leg([s*10,0,89],[s*12,8-s*6,43],p,pale,true,.92);shoe(p,s,.96,iron)
   }
   lathe([[58,0,-2,29,25],[63,0,-2,28,24,rust],[80,0,-2,24,20],[93,0,-4,21,16,linen],[108,-3,-3,14,13],[111,-3,-2,15,13,brown],[128,-5,5,22,16],[137,-5,6,21,14],[142,-5,6,9,9,cold]],cream,11);
   arm([-22,6,132],[-32,9,106],[-37,23,78],linen,wine);
   arm([12,6,135],[29,4,112],[28,32,96],linen,brown);
   rod([1,8,129],[-10,18,154],9,8,hide);
   ball([-11,20,154],14,13,16,skin,10);
   for(const [z,rad,c]of [[148,13,linen],[154,15,deep],[159,14,tape]]){
    rod([-11,21,z-2.8],[-11,21,z+2.8],rad,rad,c,9)
   }
   block([-11,16,168],34,24,6,cream,-.27);block([-9,26,170],34,5,11,cream,-.27);
   block([-8,29,169],28,2,3,rust,-.27);
   rail([25,19,116],[46,59,54],3.7,iron);rail([46,59,54],[53,64,49],4.4,tin);
   block([4,19,126],8,3,9,rust);rail([-11,17,138],[1,20,112],1.7,steel)
  }else if(id==='mandarin'){
   ball([0,-6,48],31,27,41,wine,10);
   ball([1,14,42],17,20,28,hide,9);
   rod([0,24,49],[0,28,18],12,8,deep);
   for(const s of [-1,1]){
    const a=[s*21,-2,66],b=[s*52,-12,48],c=[s*73,12,9];
    rod(a,b,16,13,brown);rod(b,c,19,12,rust,9);
    const f=add(b,sub(c,b),.62);
    rod(add(b,sub(c,b),.31),f,18,16,bronze);
    ball(c,10,13,10,iron,8);
    rail(c,[s*82,25,1],3.8,deep);
    rod([s*13,-20,37],[s*17,-31,5],12,4,hide)
   }
   if(pose==='under'){
    for(let i=-2;i<=2;i++)rail([i*32,-24,0],[i*32,29,0],1.5,iron);
    for(let i=-1;i<=1;i++)rail([-79,i*19,0],[79,i*19,0],1.7,steel)
   }
  }else if(id==='pyramid')sentry();
  else if(id==='eddie'){
   for(const s of [-1,1]){
    const p=[s*17,s*10,7];leg([s*13,0,76],[s*18,8,42],p,slate,false,1.3);shoe(p,s,1.1)
   }
   lathe([[65,0,0,22,16],[78,0,0,28,22,steel],[101,0,3,32,25],[129,0,2,29,20],[136,0,1,19,15,slate]],rust,10);
   for(let j=0;j<3;j++)block([0,26,90+j*14],34,2,3.1,bronze);
   ball([0,6,149],15,16,17,clay);ball([0,5,160],17,17,10,slate);block([0,17,157],32,21,4,iron);
   for(const s of [-1,1])arm([s*25,4,122],[s*28,24,102],[8,45,122],slate,deep,1.29);
   block([8,56,130],7,32,9,iron);block([8,56,134],7,32,2.7,tin)
  }else if(id==='frame'){
   ball([0,1,61],53,31,42,brown,12);
   for(const s of [-1,1]){
    for(const t of [-1,1]){
     const a=[s*28,t*19,56],k=[s*55,34*t,43],f=[s*72,41*t,4];
     rod(a,k,13,10,hide);rod(k,f,11,6,clay);ball(f,10,12,5,wine)
    }
    rail([s*63,-15,130],[s*63,33,36],6,bronze);
    rail([-63,s*24+9,83-s*47],[63,s*24+9,83-s*47],6.5,deep)
   }
   for(let i=-2;i<=2;i++)rail([20*i,-16,126],[20*i,34,37],2.3,iron);
   ball([4,17,88],22,17,21,clay);ball([12,20,112],14,12,14,tape)
  }else if(id==='flesh'||id==='mary'){
   const down=pose==='fallen',a=down?14:43,h=down?68:169;
   lathe([[a,0,0,14,14],[a+15,0,0,32,24],[h*.76,0,0,20,19,wine],[h-11,0,0,30,17],[h,0,0,12,11,linen]],id==='flesh'?rust:brown);
   ball([0,12,h],14,14,18,linen);
   for(const z of [a,h-8]){
    for(const s of [-1,1]){
     rail([s*52,-34,z],[s*52,34,z],4,iron);
     rail([-52,s*34,z],[52,s*34,z],4,bronze)
    }
   }
   for(const s of [-1,1])for(const t of [-1,1]){
    rail([s*52,t*34,a],[s*52,t*34,h-8],3.4,steel);
    rail([s*20,t*35,a],[s*20,t*35,h-8],2.4,iron);
    const k=[s*78,t*57,h-25],b=[s*100,t*36,down?5:12];
    rod([s*24,0,h-24],k,9,5,hide);rod(k,b,5.8,1,deep)
   }
   if(id==='mary')for(let i=-1;i<=1;i++)rail([i*14,15,h-3],[i*16,7,h+22],3.3,wine)
  }
  if(pose==='down'&&id!=='lying'){
   let back=Infinity;
   for(let j=0;j<pts.length;j+=3)back=Math.min(back,pts[j+1]);
   for(let j=0;j<pts.length;j+=3){
    const y=pts[j+1],z=pts[j+2];
    pts[j+1]=82-z;pts[j+2]=y-back
   }
  }
  return {geom,points:new Float32Array(pts)}
 }

 // Rasterize only the volume occupied by a figure. The per-pixel depth test
 // keeps crossed limbs and cage bars correct from either side. Cached poses
 // are reused during playback, panning and the continuously scrolling arrows.
 function render(id,stance,yaw,up,pitch,tilt,size,detail=false,row){
  const tier=detail||size>=174;
  const use=window.LocalPieces?.ready(row);
  const state=id+'_'+stance;
  const ay=Math.round(yaw*120/pi),at=Math.round(tilt*120/pi),az=Math.round(up*120/pi);
  const hash=(use?row.variant+Number(tier):'mini')+state+'_'+ay+'_'+at+'_'+(stance==='wall'?az+'_'+pitch:0)+'_'+size+'_'+Number(detail);
  if(cache.has(hash))return cache.get(hash);
  if(!use&&!meshes.has(state))meshes.set(state,make(id,stance));
  const mesh=use?LocalPieces.resolve(row,tier):meshes.get(state),ratio=size/(mesh.span||traits[id]);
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
  const rim=clamp(Math.round(size/(detail?142:37)),1,4),pad=rim+2;
  l=Math.floor(l)-pad;t=Math.floor(t)-pad;
  const W=Math.ceil(r)-l+pad,H=Math.ceil(b)-t+pad;
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(W,H),data=img.data;
  const depth=new Float32Array(W*H);depth.fill(-Infinity);
  for(let i=0;i<triangles.length;i+=4){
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
   const brightness=uv?.88+light*.67+.13*(1-Math.abs(det)/len):.58+light*.59+.09*(1-Math.abs(det)/len);
   const side=mesh.side,tex=uv&&mesh.maps[c],tu=uv&&uv[u],tv=uv&&uv[u+1];
   const deltaU=uv&&uv[v]-tu,sideU=uv&&uv[w]-tu,deltaV=uv&&uv[v+1]-tv,sideV=uv&&uv[w+1]-tv;
   const rr=((c>>16)&255)*brightness,gg=((c>>8)&255)*brightness,bb=(c&255)*brightness;
   for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
    const s=(x+.5-ax),p=(y+.5-ay);
    const d=(s*ey-p*ex)/det;if(d<-.0001||d>1.0001)continue;
    const e=(p*dx-s*dy)/det;if(e<-.0001||d+e>1.0001)continue;
    const ix=y*W+x,z=az+dz*d+ez*e;
    if(z<depth[ix])continue;
    depth[ix]=z;const k=ix*4;
    if(tex){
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
     data[k+2]=(B*8.23+lift)*brightness
    }else{data[k]=rr;data[k+1]=gg;data[k+2]=bb}
    data[k+3]=255
   }
  }
  // Warm ink contours remain visible against both pale rooms and dark voids.
  const offsets=[];
  for(let y=-rim;y<=rim;y++)for(let x=-rim;x<=rim;x++)if(x*x+y*y<=rim*rim+1)offsets.push(y*W+x);
  const margin=size*(detail&&uv?.29:.143);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const i=y*W+x,j=i*4,v=depth[i];
   if(v===-Infinity){
    for(const k of offsets)if(depth[i+k]>-Infinity){
     data[j]=255;data[j+1]=241;data[j+2]=211;data[j+3]=detail?160:236;break
    }
   }else if(depth[i+1]<v-margin||depth[i-1]<v-margin||depth[i+W]<v-margin||depth[i-W]<v-margin){
    data[j]=data[j]*.38+52;data[j+1]=data[j+1]*.29+10;data[j+2]=data[j+2]*.29+8
   }
  }
  ctx.putImageData(img,0,0);
  const item={canvas,l,t,W,H,data};
  cache.set(hash,item);pixels+=W*H;
  while((pixels>7500000||cache.size>256)&&cache.size>1){
   const first=cache.keys().next().value,stale=cache.get(first);
   pixels-=stale.W*stale.H;cache.delete(first)
  }
  return item
 }
 // Project and draw at a fixed contact point. Size bounds keep the miniatures
 // visible at overview zoom without stretching or flattening their geometry.
 function stamp(ctx,row,at,angle,tilt,size,detail=false){
  const factor=detail?2:size<45?2.5:2;
  const r=Math.max(18,Math.round(size*factor));
  const image=render(row.type,row.pose,angle+row.yaw,row.normal+angle,row.pitch,tilt,r,detail,row);
  const k=size/r;
  const [x,y]=at;
  const rect=[x+image.l*k,y+image.t*k,image.W*k,image.H*k];
  ctx.drawImage(image.canvas,...rect);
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
 function preview(canvas,row,rotation=-.49,tilt=.3,small=false,zoom=1){
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
  const s=Math.round(Math.min(720,h*1.1)),a=rotation+pi/2;
  const obj=render(row.type,row.pose,a,a,row.pitch,tilt,s,!small,row);
  const k=Math.min((w-9)/obj.W,(h-10)/obj.H)*zoom;
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(obj.canvas,(w-obj.W*k)/2,(h-obj.H*k)/2,obj.W*k,obj.H*k)
 }
 return {stamp,preview,clear:()=>{cache.clear();pixels=0}}
})();
