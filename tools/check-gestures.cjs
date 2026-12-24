'use strict';
// Offline regression checks. Illustrate the invariants without a browser or any test dependency.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path'),vm=require('node:vm');
const source=name=>readFileSync(path.join(__dirname,'..',name),'utf8');
const html=source('index.html');
assert(/<script src="gestures\.js[^"]*"><\/script>.*<script src="app\.js/s.test(html));
assert(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b/.test(html));
assert(/#map\{[^}]*touch-action:none/.test(source('style.css')));
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
function bus(){
 const events={};
 return {addEventListener(name,fn){(events[name]??=[]).push(fn)},
  send(name,e){for(const fn of events[name]||[])fn(e)}}
}
function run(pointer){
 let generation=0,settled=0,state={zoom:2,scale:2,center:[512,520]};
 const window={...bus(),PointerEvent:pointer},document=bus(),pending=new Map();
 const surface={...bus(),getBoundingClientRect:()=>({left:20,top:70,width:600,height:400}),setPointerCapture(){},hasPointerCapture(){return false}};
 const api=vm.runInNewContext(source('gestures.js')+'\nMapGestures',{window,document,performance,
  requestAnimationFrame(fn){pending.set(++generation,fn);return generation},
  cancelAnimationFrame(id){pending.delete(id)}});
 const stop=api.attach(surface,()=>state,(z,c)=>{state={zoom:z,scale:4/z,center:c}},()=>settled++);
 const flush=()=>{for(const [i,f] of pending){pending.delete(i);f()}};
 const fire=(mode,id,x,y)=>{
  const e={clientX:x,clientY:y,pointerType:'touch',pointerId:id,button:0,target:{closest:()=>true}};
  const host=mode==='down'?surface:window;
  if(pointer)host.send('pointer'+mode,e);
  else host.send('touch'+({down:'start',move:'move',cancel:'cancel',up:'end'}[mode]),{changedTouches:[{identifier:id,clientX:x,clientY:y}]})
 };
 // An off-centre pinch whose midpoint also moves.
 fire('down',1,180,210);fire('down',2,280,210);
 fire('move',1,144,225);fire('move',2,344,225);
 assert.equal(pending.size,1);flush();near(state.zoom,4);
 near(state.center[0]+(244-320)*state.scale,512+(230-320)*2);
 near(state.center[1]+(225-270)*state.scale,520+(210-270)*2);
 const a=state.center;
 fire('up',2,344,225);fire('move',1,166,216);fire('up',1,166,216);
 near(state.zoom,4);near(state.center[0],a[0]-22);near(state.center[1],a[1]+9);assert(settled);
 let clicks=0;
 const click=(detail=1)=>surface.send('click',{detail,preventDefault(){clicks++},stopImmediatePropagation(){}});
 click();click(0);assert.equal(clicks,1);
 fire('down',7,205,211);fire('move',7,207,209);fire('up',7,207,209);click();
 assert.equal(clicks,1);
 fire('down',1,210,220);fire('down',2,220,220);fire('move',2,430,220);flush();near(state.zoom,18);
 fire('move',2,213,220);flush();near(state.zoom,1);
 fire('cancel',1);fire('cancel',2);
 fire('down',11,240,250);fire('move',11,140,200);
 window.send('blur');flush();assert.equal(state.zoom,1);
 fire('down',3,300,231);fire('down',4,300,231);fire('move',4,360,231);flush();
 fire('move',4,480,231);flush();near(state.zoom,3);
 stop();assert.equal(pending.size,0);
}
run(true);run(false);
console.log('Pinch, pan, handoff, tap, bounds and cancellation passed.');


// A burst of wheel events updates the camera exactly once at frame time.
// Finishing a drag must not redraw or relocate any labels at rest.
{
 const pending=new Map(),window={...bus(),PointerEvent:true},document=bus();
 let seq=0,painted=0;
 const surface={...bus(),getBoundingClientRect:()=>({left:20,top:70,width:600,height:400}),setPointerCapture(){},hasPointerCapture(){return false}};
 const motion=vm.runInNewContext(source('gestures.js')+'\nViewMotion',{window,document,performance,
  requestAnimationFrame(fn){pending.set(++seq,fn);return seq},cancelAnimationFrame(id){pending.delete(id)}});
 let state={zoom:2,scale:2,center:[512,520]};
 const bound=motion.bind(surface,()=>state,(zoom,center)=>{painted++;state={zoom,scale:4/zoom,center}},()=>1.15);
 const send=()=>surface.send('wheel',{timeStamp:10,clientX:380,clientY:220,deltaY:-40,preventDefault(){}});
 const flush=()=>{for(const [id,fn]of pending){pending.delete(id);fn()}};
 for(let j=0;j<5;j++)send();
 assert.equal(painted,0);assert.equal(pending.size,1);
 flush();near(state.zoom,2*1.15**5);near(state.center[0]+60*state.scale,632);near(state.center[1]-50*state.scale,420);
 assert.equal(painted,1);
 send();bound.reset();flush();assert.equal(painted,1);
 const e={pointerId:1,pointerType:'touch',button:0,clientX:340,clientY:220,target:{closest:()=>false}};
 surface.send('pointerdown',e);window.send('pointermove',{...e,clientX:382});
 flush();assert.equal(painted,2);
 window.send('pointerup',e);flush();assert.equal(painted,2);assert.equal(pending.size,0);
 console.log('OK wheel accumulation, camera reset and stable pointer release')
}
