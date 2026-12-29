'use strict';
// Interior views have their own camera. Returning restores the same route,
// selected collectible, visit, playback position and street map scale.
const RoomGuide=(()=>{
 const cube=window.BOOK.cubeRooms;
 const rooms=cube?[...window.ROOMS,cube]:window.ROOMS;
 const byId=new Map(rooms.map(b=>[b.id,b]));
 const roomsByPoint=new Map();
 for(const b of rooms)for(const [i,f]of b.floors.entries())for(const id of Object.keys(f.items))if(!roomsByPoint.has(id))roomsByPoint.set(id,{b,i});
 const cityPoints=new Map(window.BOOK.points.map(p=>[p.id,p]));
 const atlasMemory=new Map();
 const names={Labyrinth_MainArea:'迷宫 · 旋转魔方',CityEast:'南谷东部 · 表世界',CityWest:'南谷西部 · 表世界',CityEastOW:'南谷东部 · 里世界',CityWestOW:'南谷西部 · 里世界'};
 const groups={loot:['drink','syringe','handgun','shotgun','rifle'],collect:['memo','photo','glimpse'],quest:['quest']};
 const colors={quest:'#20512a',save:'#8e1218',glimpse:'#60358a',memo:'#805013',photo:'#ac148e'};
 const flags={trail:true,loot:true,collect:true,quest:false};
 let enemyOverride=null;
 const explain=s=>String(s||'').replace(/\{(\w+)\}/g,(_,id)=>answer(id));
 const activeGroup=k=>Object.keys(groups).find(g=>groups[g].includes(k))||'fixed';
 const opened=()=>!!$('inside').open;
 let base='',stacked=false,b=null,fi=0,item=null,step=-1,catalog=[],hit=[],initial='',activeVisit=null;
 let motion;
 let W=1,H=1,z=1,center=[0,0],initialScale=1,scale=1,release,frame=0;
 let journey=[],stopIndex=-1,complete=false,planView=null;
 const rawFloor=()=>b.floors[fi];
 const floor=()=>planView||rawFloor();
 const visit=()=>journey[stopIndex];
 const rawIndex=()=>visit()&&!complete?visit().sequence[step]:step;
 const linked=()=>visit()&&!complete;
 const point=([x,y])=>[W/2+(x-center[0])/scale,H/2+(y-center[1])/scale];
 const stage=()=>state.i+1;
 function eligible(s){
  if(!s)return false;
  if(activeVisit)return s.stages.includes(72)||South.garage(s.id)&&(activeVisit.garageOnly||isRoute()&&sheet().side);
  return !s.visitOnly
 }
 function here(){
  const p=roomsByPoint.get(selected?.id);
  if(!isRoute()&&!MapIcons.full())return p?.b.mid===mi?.id?{...p,point:selected.id}:null;
  const manual=South.selection();
  if(manual&&!RoomNav.picking()&&eligible(manual.b))return manual;
  const matches=rooms.filter(q=>q.mid===mi?.id&&eligible(q));
  const garden=ParkPaths.site();
  if(garden&&!RoomNav.picking()&&matches.includes(byId.get(garden)))return {b:byId.get(garden),i:0};
  if(!matches.length)return null;
  if(MapIcons.full()){
   const saved=atlasMemory.get(activeVisit?'night':mi.id);
   if(saved&&matches.includes(saved.b))return saved
  }
  if(mi?.id===cube?.mid){
   if(MapIcons.full())return {b:cube,i:0};
   if(!isRoute()||!state.part||!cube.stages.includes(stage()))return null;
   return {b:cube,i:stage()===92?0:1}
  }
  if(isRoute())return RoomNav.current();
  const site=RoomNav.sorted(activeVisit?'night':mi.id)[0]||matches[0];
  return {b:site,i:0}
 }
 let loadingPlans=false;
 function plans(){
  const full=opened()&&b&&b!==cube,local=miniPlan();
  const waits=[$('rmWait'),$('planWait')];
  waits[0].hidden=!full||AtlasDetails.ready('plans');
  waits[1].hidden=!local||AtlasDetails.ready('plans');
  if(loadingPlans||waits.every(n=>n.hidden))return;
  loadingPlans=true;
  for(const el of waits)el.textContent='正在载入室内图…';
  AtlasDetails.need('plans').then(ok=>{
   loadingPlans=false;
   if(!ok){
    for(const el of waits){
     el.innerHTML='室内图细节未载入。 <button>重试</button>';
     el.querySelector('button').onclick=plans
    }
    return
   }
   for(const el of waits)el.hidden=true;
   // The player may have switched rooms or closed the dialog in transit.
   // Paint only the active floor, keeping its current zoom and selection.
   if(opened()&&b&&b!==cube){
    if(linked())planView=RoomNav.plan(visit());
    paintGround();paint(true)
   }
   if(miniPlan()){layoutState=null;projectFrame(true)}
  })
 }
 function sync(){
  activeVisit=MapIcons.visit(mi);
  plans();
  const v=original?null:here(),btn=$('insideOpen');
  btn.hidden=!v;
  RoomNav.sync(v)
 }
 function hash(){
  if(!b||!opened())return;
  const h='#room-'+b.id+(activeVisit?'~night':'')+'-'+(fi+1)+(item?.id?'-pin-'+encodeURIComponent(item.id):step>=0?'-step-'+(rawIndex()+1):'');
  const address=h+(linked()?'~r'+stage():'');
  if(address!==location.hash)try{history.replaceState(history.state,'',address)}catch{}
 }
 function enter(v){
  if(!v)return;
  const origin=location.hash;
  RoomNav.cancel();
  const saved={origin,i:state.i,part:state.part,leg,fraction,zoom,center:center.slice(),manual:manualCamera};
  // A real map selection adds one history entry. Changing rooms, steps and
  // floor tabs replaces only that entry, so Back leaves the whole visit.
  const push=/^#(?:route-|atlas-)/.test(origin)&&(isRoute()||MapIcons.full());
  if(push)try{history.pushState({roomBack:saved},'')}catch{}
  show(v,true,push&&history.state?.roomBack?.origin===origin)
 }
 function closeRoom(){
  const pop=stacked&&history.state?.roomBack?.origin===base&&history.length>1;
  // Close immediately, including on WebKit where back() is asynchronous.
  // Both history entries now have the same URL, so no hashchange replays the route.
  leave();
  if(pop)history.back()
 }
 function returning(){
  if(!opened()||location.hash!==base)return false;
  leave(false);return true
 }
 function leave(restore=true){
  if(!opened())return;
  if(MapIcons.full()&&b?.mid===mi.id){
   atlasMemory.set(activeVisit?'night':mi.id,{b,i:fi,j:item?undefined:rawIndex()})
  }
  release();cancelAnimationFrame(frame);frame=0;
  $('inside').close();$('rmHover').hidden=true;
  if(restore)try{history.replaceState(null,'',base||location.pathname+location.search)}catch{}
  stacked=false;
  b=null;item=null;hit=[];journey=[];stopIndex=-1;planView=null;complete=false;
  if(MapIcons.full())sync()
 }
 function follow(h){
  const suffix=/~r(\d+)$/.exec(h),saved=history.state?.roomBack;
  if(suffix)h=h.slice(0,-suffix[0].length);
  const a=/^#room-([a-zA-Z0-9]+)(?:~night)?-(\d+)(?:-(step|pin)-(.+))?$/.exec(h);
  if(!a||!byId.has(a[1]))return false;
  const q=byId.get(a[1]),index=+a[2]-1;
  if(!Number.isInteger(index)||!q.floors[index])return false;
  let pin='';
  if(a[3]==='pin')try{pin=decodeURIComponent(a[4])}catch{}
  const routeNo=suffix?Number(suffix[1]):null;
  const belongs=!!routeNo&&RoomNav.visitsFor(routeNo).some(t=>t.b===q&&t.i===index);
  const byDay=q.stages.find(n=>n!==72&&RoomNav.visitsFor(n).some(t=>t.b===q&&t.i===index));
  const atNight=q.stages.includes(72)&&(h.includes('~night-')||q.visitOnly);
  const stageNo=belongs?routeNo:atNight?72:byDay||q.stages[0];
  const v={b:q,i:index,point:pin,j:a[3]==='step'?Number(a[4])-1:null};
  stop();
  if(saved?.origin?.startsWith('#atlas-')&&MapIcons.hasMap(saved.origin.slice(7).replace(/~(park|moon|garage|katz|jack)$/,''))){
   MapIcons.setMap(saved.origin.slice(7).replace(/~(park|moon|garage|katz|jack)$/,''))
  }else if(saved?.origin?.startsWith('#route-')&&plates[saved.i]){
   go(saved.i,saved.part,false,/-garage(?:-|~|$)/.test(saved.origin));
   const stop=/\-stop\-(\d+)$/.exec(saved.origin);
   if(stop)RouteStops.jump(state.i,state.part,Number(stop[1])-1);
   else if(Number.isInteger(saved.leg))zoomLeg(saved.leg);
   else if(Number.isFinite(saved.fraction)){fraction=saved.fraction;RouteStops.seek();position();setPlay()}
  }else if(South.garage(q.id)&&h.includes('~night-'))go(71,0,true,true);
  else if(q===cube)go((index?100:92)-1,1);
  else go(stageNo-1);
  const garden=/~(park|moon|garage|katz|jack)$/.exec(saved?.origin||'');
  if(garden)ParkPaths.show(garden[1]);
  if(saved?.manual&&Number.isFinite(saved.zoom)&&Array.isArray(saved.center)&&saved.center.length===2&&saved.center.every(Number.isFinite)){
   manualCamera=true;zoom=saved.zoom;center=saved.center.slice();draw()
  }
  show(v,belongs,!!saved?.origin);
  return true
 }
 function show(v,guided=false,pushed=false){
  if(!v)return;
  RoomNav.cancel();resetGesture();stop();
  if($('dialog').open)$('dialog').close();
  base=location.hash;stacked=pushed;
  activeVisit=MapIcons.visit(mi);
  if(!eligible(v.b)&&v.b.stages.includes(72)){activeVisit=plates[71].visit}
  initial=v.point||'';
  journey=guided&&v.b!==cube?RoomNav.route():[];complete=false;
  if(journey.length&&!journey.some(t=>t.b===v.b&&t.i===v.i))journey=[];
  if(v.b===cube)journey=[];
  const opt=q=>'<option value="'+esc(q.id)+'">'+(q.local?'· ':'')+esc(q.name)+'</option>';
  const group=(name,arr)=>arr.length?'<optgroup label="'+esc(name)+'">'+arr.map(opt).join('')+'</optgroup>':'';
  const local=activeVisit?'night':v.b.mid;
  const preferred=isRoute()?Array.from(new Set(RoomNav.route().map(t=>t.b))).filter(eligible):[];
  const regions=activeVisit?[local]:[local,...Object.keys(names).filter(k=>k!==local&&k!==cube?.mid)];
  const options=regions.map(k=>{
   const pool=RoomNav.sorted(k).filter(q=>eligible(q)&&!preferred.includes(q));
   return group(k===local&&preferred.length?'本图其他地点':activeVisit?activeVisit.title:names[k],pool)
  });
  $('roomSite').innerHTML=v.b===cube?opt(v.b):group('本段经过顺序',preferred)+options.join('');
  enemyOverride=null;flags.trail=true;flags.collect=true;flags.loot=true;flags.quest=!!initial&&cityPoints.get(initial)?.category==='quest';
  if(!opened())$('inside').showModal();
  selectSite(v.b,v.i,v.j)
 }
 function selectSite(site,index=0,j=null){
  b=site;fi=index;
  $('roomSite').value=b.id;
  $('insideTitle').textContent=b.name;
  $('inside').classList.toggle('cubeRooms',b===cube);
  $('roomSite').hidden=b===cube;
  const whole=Building.supports(b.id);
  $('roomBuilding').hidden=!whole&&!FloorTour.siteKey(b.id,fi);
  $('roomBuilding').textContent=whole?'整栋 3D':'局部 3D';
  $('roomBuilding').onclick=()=>whole?FloorTour.tower(b.id,{i:fi,j:Math.max(0,rawIndex())}):FloorTour.site(b.id,fi,Math.max(0,rawIndex()));
  $('insideDistrict').textContent=(activeVisit?activeVisit.title:names[b.mid])+'　/　'+(b.local?'局部图':'室内图');
  $('roomTabs').innerHTML=b.floors.map((q,k)=>'<button data-floor="'+k+'">'+esc(q.name)+'</button>').join('');
  gotoFloor(index,j,initial);initial=''
 }
 function entriesFor(f){
  const pinned=MapIcons.selectedTasks()&&isRoute()&&!state.hiddenIcons.includes('quest');
  const picked=pinned?sheet().questIDs||[]:[];
  const output=[];
  for(const [id,a]of Object.entries(f.items)){
   const p=cityPoints.get(id);
   if(!allowed(p)||MapIcons.onlyZero(p)&&!state.allCandidates)continue;
   if(activeVisit&&!activeVisit.points.includes(id))continue;
   if(!activeVisit&&p.category==='save'&&plates[71].visit.points.includes(id))continue;
   const k=p.symbol||p.category;
   const focus=id===initial||id===item?.id;
   if(output.some(v=>v.name===p.name&&v.k===k&&dist(a.xy,v.xy)<4))continue;
   const g=activeGroup(k);
   output.push({id,xy:a.xy,name:p.name,note:a.note,k,num:p.number,ng:p.ngplus,g,focus,
     locked:!flags.quest&&g==='quest'&&!picked.includes(id),
     disabled:g!=='quest'&&state.hiddenIcons.includes(k)&&!focus})
  }
  for(const [j,v] of f.extra.entries()){
   if(v.kind==='ng'&&!state.ng||activeVisit&&v.kind!=='night')continue;
   const k=v.kind==='save'?'save':v.kind==='read'?'memo':'quest';
   output.push({...v,id:'local'+j,k,g:activeGroup(k),ng:v.kind==='ng',locked:k==='quest'&&!flags.quest&&!(pinned&&b.stages.includes(stage()))})
  }
  return output
 }
 function gotoFloor(i,j=null,id=''){
  fi=Math.min(b.floors.length-1,Math.max(0,i));
  stopIndex=journey.findIndex(t=>t.b===b&&t.i===fi);
  planView=linked()?RoomNav.plan(visit()):null;
  const f=floor();
  if(linked()&&Number.isInteger(j)){
   const scoped=visit().sequence.indexOf(j);
   if(scoped>=0)j=scoped;else j=0
  }
  renderJourney();
  for(const [k,t]of [...$('roomTabs').children].entries())t.setAttribute('aria-pressed',String(fi===k));
  const elsewhere=b===cube&&isRoute()&&stage()!==(i===0?92:100);
  $('roomOverview').innerHTML=(elsewhere?'<div class="rmWarn">预览 · '+(i===0?'这条支路仅在腐烂区后接通':'走完荒芜区后才开放')+'</div>':f.alert?'<div class="rmWarn">'+esc(f.alert)+'</div>':'')+
   '<div>'+esc(explain(f.note))+'</div><div class="rmLegend">'+(f.lines.length?'<span><i></i>去程</span><span><i class="wayBack"></i>折返</span>':'')+
   (f.lines.some(q=>q[0])?'<span><i class="detour"></i>支路</span>':'')+(f.ports.length?'<span><i class="opening"></i>通行口</span>':'')+'</div>';
  step=-1;item=null;catalog=entriesFor(f);
  item=id?catalog.find(p=>p.id===id)||null:null;
  if(item){item.disabled=false;item.locked=false;flags[item.g]=true}
  if(!item&&f.steps.length)step=Number.isInteger(j)&&j>=0&&j<f.steps.length?j:0;
  $('roomPanel').scrollTop=0;
  $('inside').querySelector('.rmLayout').scrollTop=0;
  plans();paintGround();listing();fitRoom();announce();
  if(item)locate(item.xy,1.82);
  if(Number.isInteger(j)||item)expose()
 }
 function enabled(p){
  if(p.g==='quest')return flags.quest||!p.locked;
  return p.g==='fixed'||flags[p.g]&&!p.disabled
 }
 function toggle(g){
  const arr=catalog.filter(t=>t.g===g);
  if(g==='trail')flags.trail=!flags.trail;
  else{
   const active=arr.some(enabled);flags[g]=!active;
   for(const v of arr){v.disabled=active;v.locked=active}
   if(item&&!enabled(item))item=null
  }
  // If every newly requested marker lies outside a manual zoom, show the
  // full floor. Otherwise preserve the reader's current close-up.
  const added=arr.filter(enabled);
  const within=p=>{const [x,y]=point(p.xy);return x>=10&&x<=W-10&&y>=10&&y<=H-10};
  listing();
  if(g!=='trail'&&added.length&&!added.some(within))fitRoom();else paint();
  announce()
 }
 // A room belongs to one visit and floor. Neither street label offsets nor
 // the elevation of a neighbouring floor are used for an enemy here.
 function roomEnemies(f){
  if(activeVisit||enemyOverride===false)return [];
  return EncounterChoices.select((f.foes||[]).filter(q=>{
   const p=MapIcons.enc(q.id);
   return p&&allowed(p)&&(enemyOverride===true||state.riskLayer!=='off'&&!state.hiddenIcons.includes(p.symbol))
  }))
 }
 function enemyListing(f){
  const btn=$('roomEnemies'),note=$('roomThreatNote'),shown=roomEnemies(f);
  btn.hidden=!!activeVisit||!f.foes?.length;
  btn.setAttribute('aria-pressed',String(!!shown.length));
  btn.textContent='敌人'+(shown.length?' '+shown.length:'');
  const groups=new Map();
  for(const t of shown){
   const k=MapIcons.enc(t.id).symbol;
   groups.set(k,(groups.get(k)||0)+1)
  }
  note.hidden=!shown.length;
  note.innerHTML=shown.length?'<div>'+[...groups].map(([k,n])=>'<span><img src="'+esc(D.field.icons[k].src)+'" alt="">'+esc(D.field.icons[k].title)+(n>1?' × '+n:'')+'</span>').join('')+'</div><p>'+esc(f.foeHint)+'</p>'+EncounterChoices.panel(shown):'';
  note.querySelectorAll('[data-encounter-choice]').forEach(btn=>btn.onclick=()=>{
   if(EncounterChoices.set(btn.dataset.encounterChoice)){enemyListing(f);paint()}
  })
 }
 function enemyPositions(entries,project,factor){
  const marks=entries.map(t=>{
   const p=MapIcons.enc(t.id),[x,y]=project(t.xy),[w,h]=MapIcons.iconSize(p.symbol,factor);
   return {t,p,x,y,w,h,factor}
  });
  // Close pairs shrink in place. Zooming in separates them without ever
  // relocating the centre or adding leader lines.
  return marks.map((v,i)=>{
   let ratio=1;
   for(const [j,q]of marks.entries()){
    if(j===i)continue;
    const fit=Math.max(2*Math.abs(v.x-q.x)/(v.w+q.w+1),2*Math.abs(v.y-q.y)/(v.h+q.h+1));
    ratio=Math.min(ratio,Math.max(.42,fit))
   }
   return {...v,w:v.w*ratio,h:v.h*ratio,factor:v.factor*ratio}
  })
 }
 function paintEnemies(f,small,busy,visible){
  const factor=Math.min(1.4,(small?.85:1.05)*Math.sqrt(z));
  for(const {p,t,x,y,w,h} of enemyPositions(roomEnemies(f),point,factor)){
   if(!visible(x,y))continue;
   busy.push([x-w/2,y-h/2,w,h]);
   el('image',{x:x-w/2,y:y-h/2,width:w,height:h,href:D.field.icons[p.symbol].src,
    'data-room-foe':t.id,'data-basis':t.basis,'pointer-events':'none'},$('rmEnemies'));
   hit.push({x,y,r:Math.max(w,h)/2+2,q:{name:p.name,note:t.basis+' · '+(EncounterChoices.note(t.id)||EncounterLayer.note(t.id)||f.foeHint)}})
  }
 }
 function listing(){
  const f=floor();enemyListing(f);
  for(const k of ['trail','loot','collect','quest']){
   const btn=$('room'+k[0].toUpperCase()+k.slice(1)),rows=catalog.filter(v=>v.g===k);
   btn.hidden=k==='trail'?!f.steps.length:!rows.length;
   btn.setAttribute('aria-pressed',String(k==='trail'?flags.trail:rows.some(enabled)))
  }
  $('roomStops').innerHTML=(f.steps.length?'<h3 class="rmLabel">楼层路线</h3>':'')+f.steps.map((s,j)=>
   '<button class="rmStop'+(s.kind==='one'?' risk':'')+'" data-rstep="'+j+'"><b>'+pad(j+1)+'</b><span>'+esc(s.name)+'</span>'+(s.kind==='one'?'<small>单向</small>':s.side?'<small>支路</small>':'')+'</button>').join('');
  const shown=catalog.filter(enabled);
  const items=shown.map(p=>{
   const icon=p.k==='save'?D.markers.save:D.field.icons[p.k]?.src;
   const label=p.k==='save'?'存档点':p.kind==='read'?'可读物':D.field.icons[p.k].title;
   return '<button class="rmItem" data-rpin="'+catalog.indexOf(p)+'"><i><img src="'+esc(icon)+'" alt=""></i><span>'+esc(p.name)+'</span><small>'+esc(p.ng?'新游戏＋':label+(p.num?' '+pad(p.num):''))+'</small></button>'
  }).join('');
  const hidden=catalog.some(p=>p.g==='quest'&&!enabled(p));
  $('roomItems').innerHTML=(shown.length||hidden?'<h3 class="rmLabel">本层物品</h3>':'')+items+(hidden?'<p>点「任务」查看本层任务道具。</p>':'')
 }
 function announce(){
  const f=floor(),s=f.steps[step],q=item||s;
  $('roomNow').textContent=item?item.name+(item.num?'　'+pad(item.num):''):s?pad(step+1)+' / '+pad(f.steps.length)+'　'+s.name:f.name;
  $('roomDetail').textContent=explain(q?.note||f.note);
  $('roomRead').classList.toggle('warn',s?.kind==='one'&&!item);
  $('roomPrev').disabled=(linked()?stopIndex===0:fi===0)&&step<=0&&!item;
  $('roomNext').disabled=(linked()?stopIndex===journey.length-1:fi===b.floors.length-1)&&step>=f.steps.length-1&&!item;
  const trigger=$('roomToStep'),raw=rawIndex();
  const tag=!item&&linked()?RoomNav.mainStep(visit(),raw):null;
  trigger.hidden=tag==null;
  if(tag!=null){
   trigger.textContent='定位到主线 '+pad(tag+1)+' · '+sheet().tags[tag].label+'  ↗';
   trigger.onclick=()=>{leave();zoomLeg(tag)}
  }
  for(const v of $('roomPanel').querySelectorAll('button')){
   const current=item?+v.dataset.rpin===catalog.indexOf(item):+v.dataset.rstep===step;
   v.classList.toggle('selected',current);
   if(current)v.setAttribute('aria-current','step');else v.removeAttribute('aria-current')
  }
  hash()
 }
 function expose(){
  const panel=$('roomPanel'),sel=panel.querySelector('button.selected');
  const layout=$('inside').querySelector('.rmLayout');
  if(layout.scrollHeight>layout.clientHeight+2)layout.scrollTop=0;
  else if(sel){
   const rect=sel.getBoundingClientRect(),b=panel.getBoundingClientRect();
   if(rect.top<b.top||rect.bottom>b.bottom)panel.scrollTop+=rect.top-b.top-44
  }
 }
 function browseList(){
  if(b===cube)return [];
  return RoomNav.entries(activeVisit?'night':b.mid)
 }
 function browseIndex(list){
  const exact=list.findIndex(t=>t.b===b&&fi===t.i);
  return exact>=0?exact:list.findIndex(t=>t.b===b)
 }
 function renderJourney(){
  const bar=$('roomJourney'),isVisit=!!visit(),list=isVisit?journey:browseList();
  const index=isVisit?stopIndex:browseIndex(list);
  bar.hidden=list.length<2||index<0;
  if(bar.hidden)return;
  $('siteCount').textContent=(isVisit?'本段 ':'本图 ')+(index+1)+' / '+list.length;
  for(const [id,direction]of [['sitePrev',-1],['siteNext',1]]){
   const node=$(id),v=list[index+direction],verb=direction===1?'下一处':'上一处';
   const more=!v&&isVisit?RoomNav.adjoining(direction):null;
   const next=more?(direction===1?'下一段':'上一段'):verb;
   node.disabled=!v&&!more;
   node.querySelector('b').textContent=v?.label||next;
   node.title=more?next+' · '+plates[more.n-1].name:v?verb+' · '+v.b.name+' · '+v.b.floors[v.i].name:verb;
   node.setAttribute('aria-label',node.title)
  }
  const different=isVisit&&RoomNav.plan(visit())!==rawFloor();
  const btn=$('siteMode');
  btn.hidden=!isVisit||!different&&!complete;
  btn.textContent=complete?'本段步骤':'整层步骤';
  btn.setAttribute('aria-pressed',String(complete))
 }
 function travelTo(i,last=false){
  const v=journey[i];if(!v)return;
  complete=false;
  selectSite(v.b,v.i,last?v.sequence.at(-1):undefined)
 }
 function changeSite(by){
  if(!visit()){
   const list=browseList(),v=list[browseIndex(list)+by];
   if(v){complete=false;selectSite(v.b,v.i)}
   return
  }
  if(journey[stopIndex+by]){travelTo(stopIndex+by);return}
  const more=RoomNav.adjoining(by);if(!more)return;
  const v=more.stop;
  leave();go(more.n-1);
  const raw=by<0?v.sequence.at(-1):v.sequence[0];
  show({b:v.b,i:v.i,j:raw},true)
 }
 function choose(j){
  if(linked()&&(j<0||j>=floor().steps.length)){
   travelTo(stopIndex+(j<0?-1:1),j<0);return
  }
  const f=floor();
  if(j<0){if(fi>0)gotoFloor(fi-1,b.floors[fi-1].steps.length-1);return}
  if(j>=f.steps.length){if(fi<b.floors.length-1)gotoFloor(fi+1);return}
  step=j;item=null;if(!flags.trail){flags.trail=true;listing()}
  locate(f.steps[j].xy,1.52);announce();expose()
 }
 function pick(p){
  item=p;
  locate(p.xy,2.05);announce();expose()
 }
 function advance(by){
  if(item){
   const s=floor().steps;
   const j=s.reduce((best,t,k)=>dist(t.xy,item.xy)<dist(s[best].xy,item.xy)?k:best,0);
   item=null;choose(j);return
  }
  choose(step+by)
 }


 function paintGround(f=floor(),g=$('rmGround'),mini=false){
  SvgFrame.reset(g);
  const path=(d,attrs={})=>el('path',{d,'stroke-linejoin':'round','fill-rule':'evenodd',...attrs},g);
  path(f.foot,{fill:'#f6f0da',stroke:'#897c60','stroke-width':5});
  if(f.furniture){
   path(f.furniture,{fill:'#cebc99',stroke:'#89775c','stroke-width':2.5});
   if(!mini)path(f.furniture,{fill:'url(#rmHatch)'})
  }
  for(const [x,y,r,t,axis]of f.stair){
   el('rect',{x,y,width:r-x,height:t-y,fill:'#d6caa9',stroke:'#79684f','stroke-width':3},g);
   for(let i=1;i<12;i++){
    const x1=x+(r-x)*i/12,y1=y+(t-y)*i/12;
    path(axis==='x'?'M'+x1+' '+y+'V'+t:'M'+x+' '+y1+'H'+r,{stroke:'#887964','stroke-width':3.2})
   }
  }
  if(f.walls)path(f.walls,{'data-walls':'',fill:'#4f4639',stroke:'#3e372b','stroke-width':3});
  for(const [x,y,a,title,d]of f.ports){
   const portal=el('g',{transform:'translate('+x+' '+y+') rotate('+a+')'},g);
   SvgFrame.text(el('title',{},portal),title);
   el('rect',{x:-d/2,y:-9,width:d,height:18,rx:4,fill:title==='单向窗'?'#e78747':'#f3bf61',stroke:'#76522c','stroke-width':4},portal);
   if(/窗|洞|缝/.test(title))el('path',{d:'M'+(-d/2)+' -19h'+d+'M'+(-d/2)+' 19h'+d,stroke:'#7d592f','stroke-width':4},portal)
  }
 }
 function fitRoom(){
  if(!b)return;
  const f=floor();release();z=1;center=[f.w/2,f.h/2];paint()
 }
 function move(z1,cp,live=false){
  if(!opened()||!b)return;
  const f=floor();z=Math.min(18,Math.max(1,z1));scale=initialScale/z;
  center=cp.map((n,k)=>{
   const v=k===0?f.w:f.h,view=(k===0?W:H)*scale;
   const edge=Math.min(v/2,.31*view);
   return z===1?v/2:Math.min(v-edge,Math.max(edge,n))
  });paint(live)
 }
 function locate(xy,desired){move(Math.min(5,Math.max(z,desired)),xy)}
 function drawTrack(track,side){
  const g=$('rmTrack'),pts=track.map(point),size=W<520?4.6:5.9;
  // Split coincident portions so the trip out of a room has its own arrows.
  const legs=RouteFlow.layout(pts,pts.map(()=>'-'),Math.min(size+1,45/scale),[]);
  const runs=[];
  for(const e of legs){
   const back=e.mode==='^',paired=e.pair&&e.gap>size*.75;
   let last=runs.at(-1);
   if(!last||last.back!==back||last.paired!==paired){
    last={back,paired,edges:[],d:'M'+e.a.join(' ')};runs.push(last)
   }
   last.d+='L'+e.b.join(' ');last.edges.push(e)
  }
  for(const edge of [true,false])for(const r of runs){
   const red=state.color==='red'&&!side&&!r.back,blue=side||r.back;
   const color=edge?(red?'#f5eedb':blue?'#153950':'#123f37'):(red?'#99201b':blue?'#9acfff':'#79f2d2');
   const width=(r.paired?size*.8:size)+(edge?1.3:-1.6);
   el('path',{d:r.d,stroke:color,'stroke-width':width,'stroke-dasharray':side?'8 6':'none',fill:'none','stroke-linejoin':'round','stroke-linecap':'round'},g);
  }
  if(side)return;
  const gap=W<550?37:49;
  let next=gap*.62;
  for(const e of legs){
   for(;next<e.len;next+=gap){
    const x=e.a[0]+(e.b[0]-e.a[0])*next/e.len,y=e.a[1]+(e.b[1]-e.a[1])*next/e.len;
    if(x<0||y<0||x>W||y>H)continue;
    el('path',{d:'M-3.5 -3.7 2 0-3.5 3.7h3L5 0 -0.5 -3.7Z',transform:'translate('+x+' '+y+') rotate('+e.angle+') scale('+(e.pair?.73:.89)+')',fill:e.mode==='^'?'#123451':state.color==='red'?'#fff3da':'#123d33'},g)
   }
   next-=e.len
  }
 }
 function paint(live=false){
  if(!b||!opened())return;
  if(live!==true)motion.clear();
  SvgFrame.render(()=>renderPlan(live===true))
 }
 function renderPlan(live){
  const surface=$('roomSheet'),f=floor();
  if(!live){W=surface.clientWidth;H=surface.clientHeight}
  if(!W||!H)return;
  initialScale=Math.max(f.w/(W-21),f.h/(H-22));scale=initialScale/z;
  $('rmGround').setAttribute('transform','translate('+point([0,0]).join(' ')+') scale('+(1/scale)+')');
  for(const k of ['rmNotes','rmTrack','rmIcons','rmEnemies','rmPins']){if(!live)$(k).replaceChildren();SvgFrame.reset($(k))}
  $('rmHover').hidden=true;hit=[];
  const unit=[20,50,100,200,300,500,1000,2000].filter(k=>k/scale<Math.min(92,W*.19)).at(-1)||20;
  $('rmScale').textContent=unit<100?unit+' cm':unit/100+' m';$('rmScale').style.width=unit/scale+'px';
  $('roomOut').disabled=z<=1;$('roomIn').disabled=z>=18;
  const small=W<520,rad=small?10:12,outdoors=!!b.local;
  const busy=[[0,0,46,57],[W-51,0,51,126],[0,H-31,118,31]];
  const visible=(x,y,p=0)=>x>=-p&&x<=W+p&&y>=-p&&y<=H+p;
  const clashes=(rect,gap=3)=>busy.some(q=>overlap(q,rect,gap)>0);
  const box=(x,y,r)=>[x-r,y-r,r*2,r*2];
  // Keep the actual ground point fixed even when marks share a desk.
  function arrange(x,y,r,offset=false,indoorItem=false){
   if(!offset&&!clashes(box(x,y,r)))return [x,y];
   for(let k=1;k<=7;k++)for(let j=0;j<12;j++){
    const angle=j*Math.PI/6,t=(r+5)*(1+k*.78),a=x+t*Math.cos(angle),b=y+t*Math.sin(angle);
    if(!visible(a,b,-r-4)||clashes(box(a,b,r)))continue;
    if(indoorItem&&!outdoors&&k<4){
     const building=$('rmGround').firstChild;
     const local=(x1,y1)=>new DOMPoint(center[0]+(x1-W/2)*scale,center[1]+(y1-H/2)*scale);
     if(building?.isPointInFill&&building.isPointInFill(local(x,y))&&!building.isPointInFill(local(a,b)))continue;
     const walls=$('rmGround').querySelector('[data-walls]');
     if(walls?.isPointInFill){
      const length=Math.hypot(a-x,b-y),n=Math.max(2,Math.ceil(length/1.7));
      let crossed=false;
      for(let j=1;j<=n;j++)if(walls.isPointInFill(local(x+(a-x)*j/n,y+(b-y)*j/n))){crossed=true;break}
      if(crossed)continue
     }
    }
    return [a,b]
   }
   return [x,y]
  }
  function leader(x,y,a,b,color,g){
   if(Math.hypot(x-a,y-b)<1.5)return;
   for(const [stroke,width]of [['#fff9e5',3],[color,1.35]])el('line',{x1:x,y1:y,x2:a,y2:b,stroke,'stroke-width':width,'pointer-events':'none'},g);
   el('circle',{cx:x,cy:y,r:3.3,fill:color,stroke:'#fdf5dc','stroke-width':1.2},g)
  }
  if(flags.trail)for(const [mode,route]of f.lines)drawTrack(route,mode);
  paintEnemies(f,small,busy,visible);
  const stepPoints=[];
  if(flags.trail)for(const [j,t]of f.steps.entries()){
   const [x,y]=point(t.xy);
   if(!visible(x,y,1))continue;
   const [a,b1]=arrange(x,y,rad);
   busy.push(box(a,b1,rad));stepPoints.push({x,y,a,b:b1,t,j});
  }
  const marks=[];
  for(const q of catalog.filter(enabled)){
   const [x,y]=point(q.xy);if(!visible(x,y,1))continue;
   const r=(q===item?15:small?10:12);
   // Two stages can award different objects at the same machine. Share
   // the symbol while keeping both entries independently selectable.
   const colocated=marks.find(v=>v.q.k===q.k&&Math.hypot(v.x-x,v.y-y)<1.5);
   if(colocated){
    const other=colocated.q;
    if(q===item)colocated.q=q;
    colocated.also=q===item?other:q;
    continue
   }
   const [a,b1]=arrange(x,y,r,false,true);
   busy.push(box(a,b1,r));marks.push({x,y,a,b:b1,q,r})
  }
  const iconG=$('rmIcons'),pinG=$('rmPins');
  for(const p of marks)leader(p.x,p.y,p.a,p.b,colors[p.q.k]||'#103c63',iconG);
  for(const p of stepPoints)leader(p.x,p.y,p.a,p.b,p.t.kind==='one'?'#89450c':'#155647',iconG);
  for(const {a,b:b1,q,r,x,y,also}of marks){
   const href=q.k==='save'?D.markers.save:D.field.icons[q.k].src;
   const g=el('g',{transform:'translate('+a+' '+b1+')','data-local-id':q.id},iconG);
   if(item===q)el('circle',{r:r+4,fill:'#fff8d5',stroke:colors[q.k]||'#103c63','stroke-width':2},g);
   el('image',{href,x:-r,y:-r,width:2*r,height:2*r,style:'filter:drop-shadow(0 0 1px #fffdf3) drop-shadow(0 0 1px #fffdf3)'},g);
   hit.push({x:a,y:b1,r:r+3,q,also})
  }
  for(const {a,b:b1,t,j}of stepPoints){
   const selected=j===step&&!item,c=t.kind==='one'?['#65310f','#ffdf93']:t.side?['#203f65','#c9e2ff']:['#0d4137','#a3f5dc'];
   const g=el('g',{transform:'translate('+a+' '+b1+')',class:'click','data-local-step':j},pinG);
   if(selected)el('circle',{r:rad+3.4,fill:c[0],stroke:'#fff8d7','stroke-width':2},g);
   el('circle',{r:rad,fill:selected?c[1]:c[0],stroke:selected?c[0]:c[1],'stroke-width':1.7},g);
   SvgFrame.text(el('text',{'font-size':small?11:13,'font-weight':700,'text-anchor':'middle',y:.8,'dominant-baseline':'middle',fill:selected?c[0]:c[1]},g),j+1);
   SvgFrame.text(el('title',{},g),(j+1)+' '+t.name);
   clickable(g,(j+1)+' '+t.name,()=>choose(j))
  }
  // Give room names and special doorway labels a small choice of positions.
  const cost=([x,y,w,h])=>{let n=0;for(const [m,ps] of f.lines){
   if(!flags.trail)break;
   for(let i=1;i<ps.length;i++)if(crossesBox(point(ps[i-1]),point(ps[i]),[x,y,w,h]))n++
  }return n};
  function label(x,y,title,portal=false){
   const size=portal?(small?10:11):(small?12:Math.min(21,Math.round(15+2*Math.log2(z))));
   const width=title.length*size+6,height=size+6;
   const tries=portal?[[0,-19],[0,20],[width/2+12,0],[-width/2-12,0]]:[[0,0],[0,-height*.8],[0,height*.8],[width*.38,0],[-width*.38,0],[0,-height*1.4],[0,height*1.4]];
   let chosen,score=Infinity;
   for(const [dx,dy]of tries){
    const r=[x+dx-width/2,y+dy-height/2,width,height];
    if(r[0]<2||r[1]<2||r[0]+width>W-2||r[1]+height>H-2||clashes(r,1))continue;
    const n=cost(r)*110+Math.hypot(dx,dy);
    if(n<score){chosen=r;score=n}
   }
   if(!chosen||score>105)return;
   busy.push(chosen);
   const [x1,y1]=chosen;
   SvgFrame.text(el('text',{x:x1+width/2,y:y1+height/2+1,'font-size':size,'font-weight':portal?700:600,'text-anchor':'middle','dominant-baseline':'middle','paint-order':'stroke',stroke:'#f7efd9','stroke-linejoin':'round','stroke-width':portal?3:4,fill:portal?'#81410b':'#493d2f'},$('rmNotes')),title)
  }
  for(const v of f.labels){const [x,y]=point(v);if(visible(x,y))label(x,y,v[2])}
  for(const v of f.ports){
   const [x,y]=point(v);
   if(visible(x,y)&&((v[3]!=='门'&&z>=1.2)||!flags.trail&&v[3]!=='门'||v[3]==='单向窗'))label(x,y,v[3],true)
  }
 }


 // Use the floor associated with this step, even when several floors have
 // the same XY position. The full plotted arc still controls play and seek.
 function miniPlan(){
  const t=isRoute()&&!original&&leg!==null&&sheet().tags[leg];
  if(!t?.room)return null;
  const [k,i]=t.room,site=byId.get(k),f=site.floors[i];
  const range=sheet().interiors?.find(([id,floor,a,e])=>id===k&&floor===i&&a<=t.i&&e>=t.i);
  if(!range||site.local||!f.paper)return null;
  // A threshold can lead straight to the next outdoor event. Keep the
  // street approach visible until the selected group is inside this plan.
  const zone=EncounterLayer.section();
  if(zone?.ids.length&&!f.foes?.some(a=>zone.ids.includes(a.id)))return null;
  const toNative=q=>q.slice(0,2).map((v,k)=>f.paper[k]+v*mi.scale[k]);
  return {from:range[2],to:range[3],site,f,toNative}
 }
 function inset(view,project,small){
  const {f,site,from,to,toNative}=view;
  const g=$('roomPlate'),w=mi.scale[0],h=mi.scale[1];
  const [x,y]=f.paper;
  const outer=el('g',{transform:'translate('+x+' '+y+') scale('+w+' '+h+')','data-plan':site.id,'data-floor':f.name},g);
  const label=site.name+'　·　'+f.name,sz=small?11:14;
  measure.font='600 '+sz+'px Body,sans-serif';
  const wid=measure.measureText(label).width+24;
  const chip=el('g',{'pointer-events':'none',transform:'translate('+(small?8:16)+' '+(small?8:16)+')','data-inset-label':''},$('symbols'));
  el('rect',{width:wid,height:sz+16,rx:5,fill:'#1d3833'},chip);
  SvgFrame.text(el('text',{x:wid/2,y:sz/2+8,'font-size':sz,'font-weight':600,'text-anchor':'middle','dominant-baseline':'central',fill:'#edebd8'},chip),label);
  obstacles.push([4,4,wid+20,sz+27,11]);

  paintGround(f,el('g',{},outer),true);
  const path=sheet().path.slice(from,to+1);
  // Project one native centimetre with the street camera. The dialog
  // keeps an independent pinch scale and may have been closed at any zoom.
  const pxPerUnit=dist(project([1,0]),project([0,0]))/units;
  const nodes=path.map(project),ptSize=Math.min(6.4,43*w*pxPerUnit);
  const track=RouteFlow.layout(nodes,nodes.map(()=>'-'),Math.max(.6,ptSize),[]);
  const areaLabels=[[0,0,wid+24,sz+29]];
  const visible=new Set(MapIcons.visible(mi).filter(p=>p.enc).map(p=>p.enc));
  view.enemies=enemyPositions((f.foes||[]).filter(t=>visible.has(t.id)),q=>screen(toNative(q)),small?.85:1);
  for(const {x,y,w,h}of view.enemies)areaLabels.push([x-w/2,y-h/2,w,h]);
  for(const v of f.labels){
   const [cx,cy]=screen(toNative(v));
   const size=small?10:13,wt=size*v[2].length+5;
   if(cx<wt/2||cx>dims()[0]-wt/2||cy<12||cy>dims()[1]-12)continue;
   const r=[cx-wt/2,cy-size/2-2,wt,size+4];
   if(areaLabels.some(q=>overlap(q,r,2))||track.some(e=>crossesBox(e.a,e.b,r)))continue;
   areaLabels.push(r);obstacles.push(r);
   SvgFrame.text(el('text',{x:cx,y:cy,'font-size':size,fill:'#4e3e2a',stroke:'#f7eed9','stroke-width':3,'paint-order':'stroke','font-weight':600,'dominant-baseline':'middle','text-anchor':'middle'},$('symbols')),v[2])
  }
  return track
 }
 function bind(){
  const surface=$('roomSheet');
  motion=ViewMotion.bind(surface,()=>({center:opened()?center:null,zoom:z,scale}),
   (zoom,cp)=>move(zoom,cp,true),d=>Math.exp(-Math.sign(d)*.22));
  release=motion.reset;
  const hover=$('rmHover');
  surface.addEventListener('pointermove',e=>{
   if(e.buttons||e.pointerType==='touch'){hover.hidden=true;return}
   const r=surface.getBoundingClientRect(),x=e.clientX-r.x,y=e.clientY-r.y;
   const h=hit.find(t=>Math.hypot(x-t.x,y-t.y)<=t.r);
   hover.hidden=!h;
   if(h){
    hover.textContent=h.q.name+(h.also?' / '+h.also.name:'')+'　'+explain(h.q.note);
    hover.style.left=Math.max(5,Math.min(x+16,W-hover.offsetWidth-6))+'px';
    hover.style.top=Math.max(5,Math.min(y+14,H-hover.offsetHeight-6))+'px'
   }
  });
  surface.onpointerleave=()=>hover.hidden=true;
  RoomNav.bind();
  const warm=()=>{if(!AtlasDetails.ready('plans')&&mi?.id.startsWith('City'))AtlasDetails.need('plans')};
  for(const id of ['insideOpen','roomTrack','pickRooms'])for(const evt of ['pointerenter','focusin'])$(id).addEventListener(evt,warm);
  $('map').addEventListener('pointerover',e=>{
   if(e.target.closest('[data-site],[data-open-room],[data-room-card]'))warm()
  },{passive:true});
  $('insideOpen').onclick=()=>enter(here());
  $('sitePrev').onclick=()=>changeSite(-1);
  $('siteNext').onclick=()=>changeSite(1);
  $('siteMode').onclick=()=>{
   const originalStep=rawIndex();
   complete=!complete;
   gotoFloor(fi,originalStep,item?.id)
  };
  $('insideClose').onclick=closeRoom;
  $('inside').oncancel=e=>{e.preventDefault();closeRoom()};
  $('inside').onclick=e=>{if(e.target===$('inside'))closeRoom()};
  $('roomSite').onchange=e=>{
   flags.quest=false;complete=false;
   const target=byId.get(e.target.value);
   const n=journey.findIndex(t=>t.b===target);
   if(n>=0)travelTo(n);else selectSite(target)
  };
  $('roomTabs').onclick=e=>{const t=e.target.closest('button');if(t){complete=false;gotoFloor(Number(t.dataset.floor))}};
  $('roomPrev').onclick=()=>advance(-1);$('roomNext').onclick=()=>advance(1);
  $('roomIn').onclick=()=>move(z*1.4,center);$('roomOut').onclick=()=>move(z/1.4,center);
  $('roomFit').onclick=fitRoom;
  $('roomEnemies').onclick=()=>{
   const f=floor();enemyOverride=!roomEnemies(f).length;enemyListing(f);paint()
  };
  $('roomStops').onclick=e=>{const t=e.target.closest('button');if(t)choose(+t.dataset.rstep)};
  $('roomItems').onclick=e=>{const t=e.target.closest('button');if(t)pick(catalog[+t.dataset.rpin])};
  for(const g of ['trail','loot','collect','quest'])$('room'+g[0].toUpperCase()+g.slice(1)).onclick=()=>toggle(g);
  $('inside').onkeydown=e=>{
   if(!opened()||e.target.closest('select')||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}
  };
  new ResizeObserver(()=>{if(!b||!opened())return;release();cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}).observe(surface)
 }
 function focusActor(roomId,part,id){
  if(!opened()||activeVisit||b?.id!==roomId)return;
  if(fi!==part)gotoFloor(part);
  const f=floor(),actor=f.foes?.find(q=>q.id===id);
  if(!actor)return;
  EncounterChoices.set(id);enemyOverride=true;enemyListing(f);locate(actor.xy,2.4)
 }
 return {sync,show,enter,bind,opened,leave,follow,returning,here,miniPlan,inset,focusActor}
})();
