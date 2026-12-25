'use strict';
// Pointer positions and viewport offsets use CSS pixels. Map coordinates are
// computed from the starting camera so pan and pinch can happen together.
const MapGestures=(()=>{
 function attach(surface,read,write,settle){
  const contacts=new Map();
  let base=null,frame=0,moved=false,ignoreClickUntil=0;
  const point=(x,y)=>({x,y});
  function sample(){
   const [a,b]=contacts.values();
   if(!b)return {x:a.x,y:a.y,span:0};
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(b.x-a.x,b.y-a.y)}
  }
  function rebase(){
   if(!contacts.size){base=null;return}
   const {center,scale,zoom,maxZoom=18}=read(),r=surface.getBoundingClientRect(),p=sample();
   const cx=r.left+r.width/2,cy=r.top+r.height/2;
   base={...p,cx,cy,zoom,scale,maxZoom,
    mapX:center[0]+(p.x-cx)*scale,mapY:center[1]+(p.y-cy)*scale}
  }
  function render(){
   frame=0;
   if(!base||!moved)return;
   const p=sample();
   if(contacts.size>1&&base.span<2){rebase();return}
   const ratio=base.span?p.span/base.span:1;
   const z=Math.max(1,Math.min(base.maxZoom,base.zoom*ratio)),s=base.scale*base.zoom/z;
   write(z,[base.mapX-(p.x-base.cx)*s,base.mapY-(p.y-base.cy)*s]);
   // Start reversing immediately, even after pinching beyond either stop.
   if(base.span&&(z===1||z===base.maxZoom))rebase()
  }
  function flush(){
   if(frame){cancelAnimationFrame(frame);render()}
  }
  function capture(id){
   try{surface.setPointerCapture(id)}catch{} // A lifted pointer may have just lost capture.
  }
  function start(id,x,y,tappable){
   if(contacts.has(id)||!read().center)return;
   flush();
   if(!contacts.size){moved=false;ignoreClickUntil=0}
   contacts.set(id,point(x,y));
   if(contacts.size>=2){
    moved=true;
    for(const key of contacts.keys())capture(key)
   }else if(!tappable)capture(id);
   rebase()
  }
  function update(id,x,y){
   const old=contacts.get(id);
   if(!old||!base||(old.x===x&&old.y===y))return;
   contacts.set(id,point(x,y));
   if(!moved){
    // Preserve a tap on a route label, collectible image or save square.
    if(Math.hypot(x-base.x,y-base.y)<5)return;
    moved=true;capture(id)
   }
   if(!frame)frame=requestAnimationFrame(render)
  }
  function end(id){
   if(!contacts.has(id))return;
   flush();
   contacts.delete(id);
   if(!contacts.size)settle?.();
   if(moved)ignoreClickUntil=performance.now()+550;
   // The remaining finger starts at the current camera, without a jump.
   rebase()
  }
  function reset(){
   if(frame)cancelAnimationFrame(frame);
   if(moved&&contacts.size)ignoreClickUntil=performance.now()+550;
   frame=0;base=null;moved=false;
   const held=[...contacts.keys()];contacts.clear();
   for(const id of held){
    try{if(surface.hasPointerCapture(id))surface.releasePointerCapture(id)}catch{}
   }
  }
  surface.addEventListener('click',e=>{
   if(e.detail!==0&&(performance.now()<ignoreClickUntil||moved&&contacts.size)){
    e.preventDefault();e.stopImmediatePropagation()
   }
  },true);
  if(window.PointerEvent){
   surface.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType!=='touch')return;
    start(e.pointerId,e.clientX,e.clientY,!!e.target.closest('.click'))
   });
   // Listening at the window also covers a finger moving off a label
   // before capture, or a device without working SVG pointer capture.
   window.addEventListener('pointermove',e=>update(e.pointerId,e.clientX,e.clientY),{capture:true,passive:true});
   for(const name of ['pointerup','pointercancel']){
    window.addEventListener(name,e=>end(e.pointerId),true)
   }
   surface.addEventListener('lostpointercapture',e=>{
    if(e.target===surface)end(e.pointerId)
   })
  }else{
   // Touch-only WebViews. Do not process these a second time on Pointer Events browsers.
   surface.addEventListener('touchstart',e=>{
    for(const t of Array.from(e.changedTouches))start(t.identifier,t.clientX,t.clientY,true)
   },{passive:true});
   window.addEventListener('touchmove',e=>{
    for(const t of Array.from(e.changedTouches))update(t.identifier,t.clientX,t.clientY)
   },{passive:true,capture:true});
   for(const name of ['touchend','touchcancel']){
    window.addEventListener(name,e=>{for(const t of Array.from(e.changedTouches))end(t.identifier)},true)
   }
  }
  // Only handle gestures that originated on this map. The rest of the page
  // keeps native scroll and browser zoom, including the controls and dialogs.
  surface.addEventListener('touchmove',e=>{
   if(e.cancelable&&contacts.size&&(moved||e.touches.length>1))e.preventDefault()
  },{passive:false});
  for(const name of ['gesturestart','gesturechange']){
   surface.addEventListener(name,e=>{if(e.cancelable)e.preventDefault()},{passive:false})
  }
  window.addEventListener('blur',reset);
  window.addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  return reset
 }
 return {attach}
})();

// Coalesce high-frequency wheel events before touching the SVG. Pointer moves
// already arrive on the animation clock from attach(). Layout uses the real
// camera on each frame so the same labels stay in place after release.
const ViewMotion=(()=>{
 function bind(surface,read,paint,wheelStep){
  let wheelFrame=0,draft=null,rect=null,lastWheel=-Infinity;
  function clear(){
   cancelAnimationFrame(wheelFrame);
   wheelFrame=0;draft=null;rect=null
  }
  function flush(){
   if(!draft)return;
   const {zoom,center}=draft;
   cancelAnimationFrame(wheelFrame);wheelFrame=0;draft=null;
   paint(zoom,center)
  }
  surface.addEventListener(window.PointerEvent?'pointerdown':'touchstart',flush,{capture:true,passive:true});
  const reset=MapGestures.attach(surface,read,paint);
  surface.addEventListener('wheel',e=>{
   e.preventDefault();
   if(!e.deltaY)return;
   const view=draft||read();
   if(!view?.center)return;
   const z=Math.min(read().maxZoom||18,Math.max(1,view.zoom*wheelStep(e.deltaY)));
   if(z===view.zoom)return;
   if(!draft)reset();
   if(!rect||e.timeStamp-lastWheel>140)rect=surface.getBoundingClientRect();
   lastWheel=e.timeStamp;
   const scale=view.scale*view.zoom/z,change=view.scale-scale;
   draft={zoom:z,scale,center:[view.center[0]+(e.clientX-rect.left-rect.width/2)*change,
      view.center[1]+(e.clientY-rect.top-rect.height/2)*change]};
   if(!wheelFrame)wheelFrame=requestAnimationFrame(flush)
  },{passive:false});
  window.addEventListener('blur',clear);
  window.addEventListener('pagehide',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  return {clear,reset(){clear();reset()}}
 }
 return {bind}
})();

// Patch the mounted SVG in drawing order. During navigation a matching node
// keeps its decoded image, hit target and children; only differing attributes
// are written. A regular sheet change starts with an empty drawing as before.
const SvgFrame=(()=>{
 let frame=null;
 function render(fn){
  if(frame)return fn();
  const current=frame=new Map();
  try{return fn()}
  finally{
   frame=null;
   for(const [g,cursor]of current){
    for(const old of cursor.unused)if(old.parentNode===g)old.remove();
    // Drop departing markers before ordering the survivors. A single pin
    // leaving the viewport must not detach every following sibling.
    let next=g.firstElementChild;
    for(const n of cursor.order){
     if(n===next)next=next.nextElementSibling;
     else g.insertBefore(n,next)
    }
   }
  }
 }
 function reset(g){
  if(!frame){g.replaceChildren();return}
  const unused=new Set(g.children);
  frame.set(g,{unused,next:g.firstElementChild,lookup:null,order:[]})
 }
 function make(type,attrs,group){
  const ctx=frame&&frame.get(group);
  let node;
  if(ctx){
   const k=type+'|'+(attrs.class||'')+'|'+(attrs['data-point']??attrs['data-id']??attrs['data-icon']??attrs['data-local-step']??attrs['data-local-id']??attrs['data-room-foe']??attrs['data-step-tip']??attrs['data-tip']??attrs['data-room-card']??attrs['data-save']??attrs['data-site']??attrs['data-crossing']??attrs['data-track']??'');
   if(ctx.next?._shape===k&&ctx.unused.has(ctx.next))node=ctx.next;
   else{
    if(!ctx.lookup){
     ctx.lookup=new Map();
     for(const t of ctx.unused){
      if(!ctx.lookup.has(t._shape))ctx.lookup.set(t._shape,[]);
      ctx.lookup.get(t._shape).push(t)
     }
    }
    const match=ctx.lookup.get(k);
    while(match?.length&&!ctx.unused.has(match[0]))match.shift();
    node=match?.shift()
   }
   if(!node){
    node=document.createElementNS(NS,type);
    node._shape=k;group.appendChild(node)
   }else{
    ctx.unused.delete(node);
    ctx.next=node.nextElementSibling;
    if(node._props)for(const key of node._props)if(!(key in attrs))node.removeAttribute(key)
   }
   ctx.order.push(node);
   if((type==='g'&&attrs.class!=='belt')||type==='defs'||type==='clipPath'||type==='mask'||type==='radialGradient'||type==='image'&&node.childElementCount)reset(node);
   node._props=Object.keys(attrs);
   for(const name of node._props){
    const value=String(attrs[name]);
    if(node.getAttribute(name)!==value)node.setAttribute(name,value)
   }
  }else{
   node=document.createElementNS(NS,type);
   for(const k in attrs)node.setAttribute(k,attrs[k]);
   if(group)group.appendChild(node)
  }
  return node
 }
 function text(node,val){
  const str=String(val);if(node.textContent!==str)node.textContent=str;
  return node
 }
 return {render,reset,make,text}
})();
