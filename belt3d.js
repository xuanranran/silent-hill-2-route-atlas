'use strict';
// Direction is always the order of travel along the projected centre line.
// Only this transparent plane is repainted when the reader is stationary.
window.RouteBelt=(()=>{
 const pref='sh2-book-3d-belt',reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let explicit=null;
 try{const v=localStorage.getItem(pref);if(v!=null)explicit=v==='on'}catch{}
 const on=()=>explicit??!reduce.matches;
 function create(stage,button,speed){
  const surface=document.createElement('canvas');
  surface.className='flow3d';surface.setAttribute('aria-hidden','true');stage.append(surface);
  const ink=surface.getContext('2d'),shape=new Path2D('M-3.4 -3.4 L1.1 0 L-3.4 3.4 L-.5 3.4 L4.4 0 L-.5 -3.4 Z');
  let W=0,H=0,dpr=1,frame=0,previous=0,offset=0,tracks=[],reserved=[],alive=true;
  function tick(now){
   frame=0;
   if(!alive||document.hidden||!on()||!tracks.length)return;
   if(previous&&now-previous<14){frame=requestAnimationFrame(tick);return}
   if(previous)offset+=Math.min(now-previous,68)*.029*Math.min(2,Math.sqrt(+speed.value||1));
   previous=now;
   draw();ensure()
  }
  function ensure(){
   if(!frame&&alive&&tracks.length&&on()&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  function refresh(){
   if(frame)cancelAnimationFrame(frame);previous=frame=0;
   const state=on();
   button.setAttribute('aria-pressed',String(state));button.title=state?'暂停流动箭头，保留方向':'让箭头沿路线流动';
   button.setAttribute('aria-label',state?'关闭动态传送带':'开启动态传送带');
   draw();ensure()
  }
  function draw(){
   if(!alive||!W||!H)return;
   ink.setTransform(dpr,0,0,dpr,0,0);ink.clearRect(0,0,W,H);
   const placed=[];
   for(const {edges,span,gap,visible}of tracks){
    const phase=(offset+gap*.5)%gap;
    for(const e of visible){
     const lo=Math.ceil((e.start-phase)/gap),end=e.start+e.len;
     for(let s=phase+lo*gap;s<end;s+=gap){
      if(s<2||span-s<2)continue;
      const t=(s-e.start)/e.len;
      const x=e.a[0]+(e.b[0]-e.a[0])*t,y=e.a[1]+(e.b[1]-e.a[1])*t;
      if(x<0||x>W||y<0||y>H)continue;
      const r=e.r;
      let alpha=Math.min(1,(span-s)/9,s/9);
      for(const [a,b,w,h] of reserved){
       const dx=Math.max(a-x,x-a-w),dy=Math.max(b-y,y-b-h);
       if(dx>7||dy>7)continue;
       alpha=Math.min(alpha,(Math.max(dx,dy)-1.6)/5);if(alpha<=0)break
      }
      if(alpha<=0)continue;
      for(const [a,b]of placed){
       const d=(a-x)**2+(b-y)**2;
       if(d<250)alpha=Math.min(alpha,(Math.sqrt(d)-10)/5)
      }
      if(alpha<=0)continue;
      // Short rounded bends use the same local tangent as the flat reader.
      const angle=e.len>10&&s>e.start+3&&s<end-3?e.angle:RouteFlow.pose(edges,s).angle;
      const a=angle*Math.PI/180,c=Math.cos(a)*r*dpr,b=Math.sin(a)*r*dpr;
      ink.setTransform(c,b,-b,c,x*dpr,y*dpr);
      ink.globalAlpha=alpha;ink.fillStyle=e.tone;ink.fill(shape);
      if(r<.88){ink.lineJoin='round';ink.lineWidth=.6;ink.strokeStyle=e.tone;ink.stroke(shape)}
      placed.push([x,y])
     }
    }
   }
   ink.globalAlpha=1;ink.setTransform(1,0,0,1,0,0)
  }
  function update(w,h,scale,runs,blocks){
   W=w;H=h;dpr=Math.min(scale,2,Math.sqrt(4200000/Math.max(1,w*h)));
   const sw=Math.round(W*dpr),sh=Math.round(H*dpr);
   if(surface.width!==sw||surface.height!==sh){surface.width=sw;surface.height=sh}
   tracks=[];reserved=blocks;
   for(const run of runs){
    let trace=null,prev=null;
    for(const [a,b,size,kind]of run){
     const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
     if(len<.0001)continue;
     if(!trace||Math.hypot(a[0]-prev[0],a[1]-prev[1])>1.5){
      trace={edges:[],span:0,gap:kind==='cross'?29:W<600||H<380?32:39,visible:[]};tracks.push(trace)
     }
     const edge={a,b,len,start:trace.span,r:Math.min(1.3,Math.max(.63,size/5.1)),angle:Math.atan2(dy,dx)*180/Math.PI,
      tone:kind==='cross'?'#57390e':kind==='back'?'#092b52':'#0a352e'};
     trace.edges.push(edge);trace.span+=len;prev=b;
     if(Math.max(a[0],b[0])>0&&Math.max(a[1],b[1])>0&&Math.min(a[0],b[0])<W&&Math.min(a[1],b[1])<H)trace.visible.push(edge)
    }
   }
   tracks=tracks.filter(v=>v.visible.length);
   draw();ensure()
  }
  button.onclick=()=>{
   explicit=!on();try{localStorage.setItem(pref,explicit?'on':'off')}catch{}
   refresh()
  };
  function close(){
   alive=false;cancelAnimationFrame(frame);frame=0;button.onclick=null;
   reduce.removeEventListener('change',refresh);document.removeEventListener('visibilitychange',refresh);
   surface.width=surface.height=1;surface.remove();tracks=[];reserved=[]
  }
  reduce.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);refresh();
  return {update,close}
 }
 return {create}
})();
