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
   const {center,scale,zoom}=read(),r=surface.getBoundingClientRect(),p=sample();
   const cx=r.left+r.width/2,cy=r.top+r.height/2;
   base={...p,cx,cy,zoom,scale,
    mapX:center[0]+(p.x-cx)*scale,mapY:center[1]+(p.y-cy)*scale}
  }
  function render(){
   frame=0;
   if(!base||!moved)return;
   const p=sample();
   if(contacts.size>1&&base.span<2){rebase();return}
   const ratio=base.span?p.span/base.span:1;
   const z=Math.max(1,Math.min(18,base.zoom*ratio)),s=base.scale*base.zoom/z;
   write(z,[base.mapX-(p.x-base.cx)*s,base.mapY-(p.y-base.cy)*s]);
   // Start reversing immediately, even after pinching beyond either stop.
   if(base.span&&(z===1||z===18))rebase()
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
   if(!contacts.size)settle();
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
