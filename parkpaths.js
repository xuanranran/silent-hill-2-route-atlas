'use strict';
// Same world registration as the West South Vale sheet. Store the bounds
// in centimetres, project exactly once, and pan the paths with the paper.
const ParkPaths=(()=>{
 const zones={
  park:{name:'瑰水公园',src:'rosewater',bounds:[-34000,15480,-22200,28980],title:[-31920,18570,16],
   labels:[
    ['凉亭',-28170,16125],['湖边栈桥',-25470,17482],
    ['长椅',-31140,20210],['祈祷雕像',-31300,22115],['小桥',-28680,22051],
    ['东门',-22703,20292],['西侧台阶',-34275,23963],['地下通道',-24714,26777],
    ['侧门',-26326,24360],['纪念碑',-21770,22463]
   ]},
  moon:{name:'月光树林',src:'moonlight',bounds:[-47630,30490,-41125,34990],focus:[-45550,30490,-41125,34990],title:[-44810,33824,8.5],
   labels:[
    ['小喷泉',-42726,33203],['雕像广场',-42375,31071],
    ['南门',-43946,35250],['西门',-45204,30722]
   ]}
 };
 Object.assign(zones,{
  garage:{name:'千斤顶车库',bounds:[-30110,24900,-27780,27030]},
  jack:{name:'加油站后院',bounds:[-50780,24412,-47480,29328]},
  katz:{name:'旅馆后巷',bounds:[-45300,30980,-28780,47000]}
 });
 const areaBounds=(id,z)=>{
  if(id==='katz'&&isRoute()){
   if(state.i===34)return [-38850,31300,-29400,37650];
   if(state.i===35)return [-45380,35300,-35280,47250]
  }
  return z.focus||z.bounds
 };
 const point=(x,y)=>[mi.offset[0]+mi.scale[0]*x,mi.offset[1]+mi.scale[1]*y];
 let scene='',active='',previous=null,auto=false,tools=false,inspecting=false;
 const available=k=>scene&&zones[k]&&(['park','garage','jack'].includes(k)||scene!=='night');
 const docked=k=>available(k)&&(isRoute()&&sheet().side?k==='jack'||k==='garage':k!=='jack');
 const suffix=()=>active?'~'+active:'';
 function mount(){
  const key=mi?.id==='CityWest'&&!original?(MapIcons.visit(mi)?'night':isRoute()?'day':'all'):'';
  if(scene===key)return;
  scene=key;
  const holder=$('parkPaths');holder.replaceChildren();
  if(!scene)return;
  for(const [id,zone] of Object.entries(zones)){
   if(!available(id)||!zone.src)continue;
   const [l,t,r,b]=zone.bounds,[x,y]=point(l,t),[x1,y1]=point(r,b);
   el('image',{href:'assets/parks/'+zone.src+'.svg',x,y,width:x1-x,height:y1-y,
    'data-ground':id,preserveAspectRatio:'none','aria-label':zone.name+'步道'},holder)
  }
  // The east gate onto the pier is the daytime route. The shortcut from
  // the eastern terrace to the statue opens on the night visit.
  if(isRoute()||scene==='night'){
   const night=scene==='night';
   const [x,y]=night?point(-23780,20310):point(-26031,23481);
   const g=el('g',{transform:'translate('+x+' '+y+') rotate('+(night?0:90)+')',
     'data-park-gate':night?'east':'side'},holder);
   const w=night?4.55:3.1;
   el('path',{d:'M-'+w+' 0H'+w,stroke:'#5a4232','stroke-width':1.45,'stroke-linecap':'round'},g);
   el('path',{d:'M-'+w+' 0H'+w,stroke:'#dcba78','stroke-width':.6,'stroke-dasharray':'.8 .6'},g)
  }
 }
 // Move just the two printed names into the unused gardens. The original
 // view always uses the untouched labels and ink from the game.
 function title(l){
  if(!scene||l.hand)return l;
  const id=l.text.replace(/\s/g,'');
  for(const [k,z]of Object.entries(zones))if(z.title&&available(k)&&id===z.name){
   const [x,y,size]=z.title,[cx,cy]=point(x,y);
   return {...l,box:[cx-45,cy-38,90,76],size}
  }
  return l
 }
 function href(k){
  const current=location.hash.replace(/~(park|moon|katz|garage|jack)$/,'');
  if(!/^#(route-\d+(?:-garage)?|atlas-CityWest(?:-72)?)$/.test(current))return;
  const dest=current+(k?'~'+k:'');
  if(location.hash!==dest)try{history.replaceState(history.state,'',dest)}catch{}
 }
 function clear(){
  if(active)href('');
  previous=null;active='';auto=false;inspecting=false
 }
 function restore(){
  const view=previous;
  clear();
  if(!view)return;
  resetGesture();center=view.center;zoom=view.zoom;manualCamera=view.manual;draw()
 }
 function frame(){
  if(!active||!available(active))return;
  const z=zones[active],[w,h]=dims();
  const [l,t,r,b]=areaBounds(active,z);
  // In the all-period legend the gate note sits below the red wave.
  // Frame that note too, above the phone controls on a short screen.
  const legend=MapIcons.full()&&active==='moon';
  const [x,y]=point(l,t),[a,d]=point(r,legend?35250:b);
  const padding=w<520?12:23,foot=legend&&w<520?22:0;
  const desired=Math.max((a-x)/(w-2*padding-34),(d-y)/(h-padding-56-foot));
  zoom=Math.max(1,Math.min(South.zoomMax(),Math.max(2048/w,mi.height/h)/desired));
  center=[(a+x)/2+desired*(w<520?15:0),(d+y)/2+desired*(17+foot/2)];
  manualCamera=true;auto=true;draw()
 }
 function show(k){
  if(!available(k)||!isRoute()&&!MapIcons.full()||leg!==null||RoomNav.picking()||EncounterLayer.focused()||RouteStops.spotlight())return;
  stop();South.follow();resetGesture();
  if(active===k){restore();return}
  if(!previous)previous={center:center.slice(),zoom,manual:manualCamera};
  active=k;frame();href(active)
 }
 function keepStep(index){
  if(!inspecting)return true;
  // When looking into one garden, keep callouts in that garden. Adjacent
  // floors (notably the theater) still have their original routes and icons.
  const ref=state.i+1;
  if(active==='katz')return ref===35?index>=8:ref===36&&index>=2&&index<=6;
  if(active==='garage'||active==='jack')return !!sheet().side&&(active==='garage'?index>=7&&index<=10:index>=2&&index<=4);
  if(active==='moon')return ref===37&&index>=2&&index<=3;
  return ref===34?index>=3:ref===72&&index<=5
 }
 // Give the park's main walk and the fountain forecourt some space
 // before placing step captions. These are soft preferences on small screens.
 function stepBounds(j){
  if(!isRoute()||mi?.id!=='CityWest')return null;
  if(sheet().side){
   const b=j===2||j===3?zones.jack.bounds:j>=6&&j<=9?zones.garage.bounds:null;
   return b?[point(b[0],b[1]),point(b[2],b[3])]:null
  }
  if(state.i!==36||j!==2)return null;
  const [l,t,r,b]=zones.moon.focus;
  return [point(l,t),point(r,b)]
 }
 function caption(i,title,width){
  if(!inspecting)return title;
  if(sheet().side)return width>=550?title:({2:'加油站',3:'绕到车后',4:'取操纵杆',7:'顶卷帘门',8:'钻入',9:'照片 08',10:'内开小门'})[i]||title;
  if(active==='moon'&&state.i===36&&i===3)return '雕像广场';
  if(width>=550)return title;
  if(state.i===33)return ({3:'地下通道',4:'东门',5:'见玛丽亚',6:'出园'})[i]||title;
  if(state.i===36)return ({2:'开南门',3:'雕像广场'})[i]||title;
  if(state.i===71)return ({1:'隧道出口',2:'进公园',3:'安吉拉',4:'取钥匙',5:'西侧出园'})[i]||title;
  return title
 }
 function reserveGround(){
  if(!inspecting||!isRoute()||!['moon','park'].includes(active))return;
  const rects=active==='moon'?[[-44585,31045,-41400,34674]]:[
    [-33415,20400,-23608,23850],[-24200,19880,-23442,26250],[-30120,19100,-23419,20027]];
  for(const [l,t,r,b]of rects){
   const [x,y]=screen(point(l,t)),[a,d]=screen(point(r,b));
   obstacles.push([x,y,a-x,d-y,active==='park'?.32:.105,'ground'])
  }
 }
 function controls(){
  const visible=!!scene&&(isRoute()||MapIcons.full())&&leg===null&&!RoomNav.picking()&&!EncounterLayer.focused()&&!RouteStops.spotlight();
  tools=visible;inspecting=false;
  if(visible&&active){
   const target=zones[active], [l,t,r,b]=areaBounds(active,target);
   const [x,y]=point(l,t),[u,v]=point(r,b);
   inspecting=auto||((active==='park'?2.4:1.05)>scale&&overlap(extent,[x,y,u-x,v-y])>2600)
  }
  const group=$('parkTools');
  if(group.hidden===visible)group.hidden=!visible;
  if(!visible)return;
  const small=dims()[0]<590;
  for(const btn of group.children){
   const id=btn.dataset.park;
   const pressed=id===active,hidden=!docked(id);
   const name=id==='katz'&&isRoute()?(state.i===34?'旅馆东门':'追逐后巷'):zones[id].name;
   const title=small?({park:'公园',moon:'树林',garage:'车库',jack:'取杆处',katz:state.i===34&&isRoute()?'东门':'后巷'})[id]:name;
   if(btn.textContent!==title)btn.textContent=title;
   if(btn.hidden!==hidden)btn.hidden=hidden;
   if(btn.getAttribute('aria-pressed')===String(pressed)&&btn.dataset.name===name)continue;
   btn.dataset.name=name;
   btn.setAttribute('aria-pressed',String(pressed));
   btn.title=pressed?'回到放大前的视野':'在大图上放大'+name;
   btn.setAttribute('aria-label',pressed?zones[id].name+'，返回先前视野':btn.title)
  }
 }
 const reserve=(w,h)=>tools?[0,h-(w<520?46:54),Math.min(w-78,scene==='night'||isRoute()&&sheet().side?w<590?130:233:w<590?204:372),w<520?46:54]:null;
 function annotate(){
  if(!scene||RoomNav.picking()||EncounterLayer.focused()||RoomGuide.miniPlan()||!isRoute()&&!MapIcons.full())return;
  const [w,h]=dims(),ground=$('parkNotes'),small=w<520,fs=small?11:12;
  const blocked=[[w-62,0,62,105],[w-87,h-56,87,56],...labels,...obstacles.filter(r=>r[5]!=='ground')];
  const tool=reserve(w,h);if(tool)blocked.push(tool);
  if(leg!==null)blocked.push([0,h-56,w,56]);
  for(const [id,z]of Object.entries(zones)){
   if(!z.labels||!available(id)||scale>(id==='park'?1.4:.86)&&id!==active)continue;
   for(const [name,u,v]of z.labels){
    const overview=scene==='all'&&active===id;
    const south=overview&&name==='南门';
    const text=south?'南门 · 离开夜总会后可开':
     name==='侧门'&&overview?'侧门 · 夜间通行':
     name==='东门'&&overview?'东门 · 日间通行':
     name==='侧门'&&scene==='day'?'侧门日间关闭':
     name==='东门'&&scene==='night'?'东门夜间关闭':name;
    if(text==='祈祷雕像'&&$('storyPlan').querySelector('[data-trigger]'))continue;
    if(text==='雕像广场'&&inspecting&&state.i===36&&isRoute())continue;
    if(text==='东门'&&inspecting&&state.i===33&&isRoute()&&small)continue;
    const [x,cy]=screen(point(u,v)),height=fs+5;
    // The all-period atlas includes the original blockade across the gate.
    // Leave the ink intact and fit the opening condition just below it.
    const options=south?[[text,12],[text,4],[text,0]]:
      overview&&name==='侧门'?[[text,0],[text,14],[name,0]]:
      overview&&name==='东门'?[[text,0],[name,0]]:[[text,0]];
    for(const [msg,dy]of options){
     const y=cy+dy,width=msg.length*fs+8;
     const r=[x-width/2,y-height/2,width,height];
     if(r[0]<3||r[1]<4||r[0]+width>w-3||r[1]+height>h-4||
       blocked.some(o=>overlap(r,o,3))||points.some(([a,b])=>a>=r[0]-5&&a<=r[0]+width+5&&b>=r[1]-5&&b<=r[1]+height+5)||
       guideLines.some(([a,b])=>crossesBox(a,b,r)))continue;
     blocked.push(r);
     SvgFrame.text(el('text',{x,y:y+1,'data-park-note':id,'font-size':fs,'text-anchor':'middle',
       'dominant-baseline':'middle',fill:'#423528',stroke:'#eee5cc','stroke-width':3,
       'paint-order':'stroke','font-family':'Body,sans-serif','stroke-linejoin':'round'},ground),msg);
     break
    }
   }
  }
 }
 function bind(){
  for(const btn of $('parkTools').children){
   const id=btn.dataset.park;
   btn.textContent=zones[id].name;
   btn.onclick=()=>show(id)
  }
 }
 return {mount,title,bind,controls,reserve,reserveGround,annotate,show,clear,restore,suffix,keepStep,caption,stepBounds,
  inspecting:()=>inspecting,
  active:()=>active,site:()=>active==='park'&&scene==='night'?'parkNight':active==='katz'?'':active,manual:()=>{auto=false},resize:()=>{if(!active||!auto||!scene||RoomNav.picking())return false;frame();return true}}
})();
