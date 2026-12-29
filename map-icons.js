'use strict';
// One source encounter can have several mutually disabling trigger actors.
// Filter AFTER visit, availability and slot selection. An alternate from an
// inactive visit must never displace a route-specific location.
window.EncounterChoices=(()=>{
 const groups=[{"name":"大杰咖啡馆","options":[{"uid":"95c19d120c8fad80de16","via":"从店内靠近","room":"后厨"},{"uid":"2b674bc359a667de8981","via":"从街侧靠近","room":"东侧过道"}]}];
 const lookup=new Map(),preferred=new Map();
 for(const g of groups){
  for(const p of g.options)lookup.set(p.uid,{g,p});
  preferred.set(g,g.options[0].uid)
 }
 const key=row=>row.uid||row.enc||row.id;
 let revision=0;
 function set(uid){
  const group=lookup.get(uid)?.g;
  if(!group||preferred.get(group)===uid)return false;
  preferred.set(group,uid);revision++;return true
 }
 function select(items){
  const choices=new Map();
  for(const item of items){
   const uid=key(item),g=lookup.get(uid)?.g;
   if(g&&(!choices.has(g)||uid===preferred.get(g)))choices.set(g,uid)
  }
  return choices.size?items.filter(t=>{const uid=key(t),r=lookup.get(uid);return !r||choices.get(r.g)===uid}):items
 }
 function note(uid){
  const r=lookup.get(uid);
  return r?r.p.via+'时，卧躯可在'+r.p.room+'出现。另一处触发器会失效。':''
 }
 function panel(visible){
  return groups.map(g=>{
   const pick=visible.find(q=>lookup.get(key(q))?.g===g);
   if(!pick)return '';
   const opts=g.options.map(q=>'<button type="button" data-encounter-choice="'+q.uid+'" aria-pressed="'+(key(pick)===q.uid)+'">'+q.via+'</button>').join('');
   return '<div class="encounterChoice" role="group" aria-label="'+g.name+'的触发条件"><b>'+g.name+' · 二选一</b><div>'+opts+'</div><span>先触发的一侧生效，图上只计一处。</span></div>'
  }).join('')
 }
 return {select,set,note,panel,other:uid=>lookup.get(uid)?.g.options.find(q=>q.uid!==uid),get revision(){return revision}}
})();

'use strict';
// The atlas, route layer and legend all use the same vector files, data keys
// and registered anchors. The three collectible catalogues stay independent.
const MapIcons=(()=>{
 const rules=()=>D.field.difficulty,defs=()=>D.field.icons;
 const supply=['drink','syringe','handgun','shotgun','rifle'];
 // Shared by map layout, pointer hit testing and individual encounter views.
 const baseEnemyScale=.44,enemyZoom=1.30;
 const monsters=['lying','mannequin','spider','nurse','mandarin','creeper','pyramid','flesh','frame','eddie','mary'];
 const collectibles=['memo','photo','glimpse'];
 const codes=['quest','chainsaw',...collectibles,...supply,...monsters];
 const full=()=>state.mode==='atlas';
 // A streamed revisit may share the paper with an earlier chapter.
 // Restrict the source before applying layer toggles, counts or presets.
 const visits=new Map(window.PLATES.flatMap((p,i)=>p.visit?[[p.mid+'-'+(i+1),{...p.visit,mid:p.mid,ch:p.ch,i}]]:[]));
 const visit=m=>{
  if(!m)return null;
  const v=full()?visits.get(state.mapVisit):isRoute()?sheet().visit:null;
  if(v&&m.id==='CityWest'&&(ParkPaths.active()==='garage'||South.get()?.id==='garage')&&!v.garageOnly)return {...v,points:window.PLATES[71].garageRoute.visit.points,garageOnly:true};
  return v&&m.id===(full()?v.mid:sheet().mid)?v:null
 };
 function onSheet(p,s=sheet()){return !s.visit||s.visit.points.includes(p.id)}
 function showInk(m,q){
  const v=visit(m);
  if(!v||q.roadIDs)return true;
  if(q.group==='Save')return v.saves.includes(q.name);
  if(q.objective)return v.clues.includes(q.name);
  return v.passages.includes(q.name)
 }
 const hidden=k=>state.hiddenIcons?.includes(k);
 const section=code=>monsters.includes(code)?'enemy':code;
 const record=(k,src=defs()[k])=>'<img alt="" draggable="false" width="'+src.w+'" height="'+src.h+'" src="'+esc(src.src)+'">';
 const onlyZero=p=>p.supplyRule&&rules()[p.supplyRule].explicit&&rules()[p.supplyRule].values[state.combat]?.[0]?.[p.category]===0;
 const available=p=>allowed(p)&&p.symbol&&(!onlyZero(p)||state.allCandidates);
 const byMap=new Map(),byEncounter=new Map();
 let picked=null;
 const selectedTasks=()=>isRoute()&&picked===sheet();
 const belongs=(p,s=sheet())=>p.category!=='quest'||s.questIDs?.includes(p.id);
 function chooseRoute(explicit){picked=explicit?sheet():null;catalogId=''}
 function tasks(s=sheet()){
  const a=(byMap.get(s.mid)||[]).filter(p=>p.category==='quest'&&allowed(p)&&belongs(p,s)&&onSheet(p,s));
  return a.filter((p,i)=>a.findIndex(q=>p.name===q.name&&dist(p.xy,q.xy)<1.4)===i)
 }
 const along=()=>isRoute()&&EncounterLayer.scope()!=='floor';
 const floorFoes=mid=>EncounterChoices.select((byMap.get(mid)||[]).filter(p=>p.enc&&available(p))).map(p=>[p.enc,0,null,[]]);
 function batch(m){
  // A story step binds to a specific spawn or activity point. Do not draw both
  // positions or carry an earlier chapter's spawn pool into a later visit.
  const scope=visit(m);
  // Rotating-cube side rooms have independent floors. The stage transforms
  // and furniture are shown in the room viewer, never on the hub paper.
  const map=(byMap.get(m.id)||[]).filter(p=>{
   if(p.cubeBranch)return false;
   if(!full()&&p.cubePhoto&&!(state.i===99&&state.part===1))return false;
   if(!full()&&p.cemetery&&state.i!==101)return false;
   return !scope||scope.points.includes(p.id)
  });
  const limited=along();
  const list=map.filter(p=>p.category!=='quest'&&(!limited||!p.enc));
  if(limited&&!scope?.quiet&&m.id===sheet().mid){
   for(const [id,k] of EncounterLayer.near()){
    const p=byEncounter.get(id),at=k?D.encounters[id].pts[k-1]:null;
    if(!p||p.map!==m.id||!onSheet(p))continue;
    list.push(at?{...p,place:k,xy:at.slice(0,2).map(n=>n*units),note:at[2]?'沿途埋伏位置':'沿途活动位置'}:p)
   }
  }
  return selectedTasks()&&m.id===sheet().mid?list.concat(tasks()):list
 }
 let series=[],catalogId='',active='';const atlasUrl=()=>location.protocol==='file:'?'#atlas-':'#atlas-';
 function source(m,force=false){
  if(!m)return [];
  const cacheKey=[EncounterChoices.revision,m.id,full()?state.mapVisit:'route',selectedTasks(),South.catalog(),ParkPaths.active(),sheet()?.side,EncounterLayer.scope(),EncounterLayer.section()?.start,state.combat,state.difficulty,state.ng,state.allCandidates,state.i,state.part].join('|');
  if(!force&&cacheKey===catalogId)return series;
  const all=batch(m);
  series=EncounterChoices.select(all.filter(available));
  catalogId=cacheKey;
  return series
 }
 function iconSize(k,factor=1,magnification=enemyZoom){
  const def=defs()[k],size=section(k)==='enemy'?factor*baseEnemyScale*magnification:factor;
  return [def.w*size,def.h*size]
 }
 function mark(g,k,x,y,f,p,opt={}){
  const [w,h]=iconSize(k,f);
  const group=el('g',{'data-icon':k,'data-point':p?.id||opt.enc||'','data-anchor':(opt.anchor||[x,y]).join(','),transform:'translate('+x+' '+y+')',class:'field-icon'+(section(k)==='enemy'?' risk-mark':''),'aria-hidden':'true','pointer-events':'none'},g);
  if(p?.id&&group.dataset.point!==p.id)group.dataset.point=p.id;
  if(p?.enc||opt.enc){
   const id=p?.enc||opt.enc,place=String(opt.index||p?.place||0);
   if(group.dataset.risk!==id)group.dataset.risk=id;
   if(group.dataset.place!==place)group.dataset.place=place
  }
  el('image',{x:-w/2,y:-h/2,width:w,height:h,href:defs()[k].src},group);
  if(p)hitList.push({x,y,w,h,p})
  if(p?.supplyRule){
   group.dataset.rule=p.supplyRule;
   if(onlyZero(p))group.setAttribute('opacity','.44');
   const e=Math.max(2.8,3.7*f);
   el('path',{d:'M'+(w/2-e)+' '+(-h/2-e)+'l'+e+' '+e+' -'+e+' '+e+' -'+e+' -'+e+' Z',fill:'#d79b32',stroke:'#5a3a13','stroke-width':.8},group);
  }
  return group
 }
 function visible(m){
  return source(m).filter(p=>South.allowsPoint(p)&&!hidden(p.symbol)&&(!p.enc||state.riskLayer!=='off'))
 }
 function factor(fullSheet=false){
  const [w]=dims(),tiny=w<530;
  const native=units/scale/2.05;
  const nominal=Math.max(tiny?.47:.59,Math.min(1,native));
  return fullSheet?nominal:Math.min(tiny?.68:1,Math.max(tiny?.53:.67,nominal))
 }
 // Cache glyph footprints once per base print. Project them through the same
 // camera on every zoom and pan, even when a room name has been rotated.
 let wordBoxes=null;
 function resetPrint(){wordBoxes=null}
 function reserved(w,h){
  if(!wordBoxes){
   wordBoxes=[];
   function imprint(node,left,top,right,bottom){
    const a=node.transform.baseVal.consolidate()?.matrix;
    const p=[left,right].flatMap(x=>[top,bottom].map(y=>a?new DOMPoint(x,y).matrixTransform(a):{x,y}));
    const xs=p.map(t=>t.x),ys=p.map(t=>t.y);
    wordBoxes.push([Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)])
   }
   for(const t of document.querySelectorAll('#print text,#ink text')){
    measure.font=t.getAttribute('font-size')+'px '+t.getAttribute('font-family');
    for(const q of t.children){
     const e=measure.measureText(q.textContent);
     const x=+q.getAttribute('x')-({start:0,middle:.5,end:1}[t.getAttribute('text-anchor')]||0)*e.width,y=+q.getAttribute('y');
     imprint(t,x-e.actualBoundingBoxLeft,y-e.actualBoundingBoxAscent,x+e.actualBoundingBoxRight,y+e.actualBoundingBoxDescent)
    }
   }
   for(const mark of $('ink').querySelectorAll('image')){
    const type=mark.dataset.ink;
    if(mark.hasAttribute('data-alternate'))continue;
    if(mark.dataset.blockade){
     wordBoxes.push(Blockades.footprint(mark));continue
    }
    if(!['Save','Opened','OneWay','Path','Ladder','Blocked','Locked'].includes(type))continue;
    const x=+mark.getAttribute('x'),y=+mark.getAttribute('y'),u=+mark.getAttribute('width'),v=+mark.getAttribute('height');
    if(Math.max(u,v)>140)continue;
    imprint(mark,x+.18*u,y+.18*v,x+.82*u,y+.82*v)
   }
  }
  const a=[];
  for(const [l,t,r,b]of wordBoxes){
   const [x,y]=screen([l,t]),[x2,y2]=screen([r,b]);
   if(x2>0&&x<w&&y2>0&&y<h)a.push([x,y,x2-x,y2-y])
  }
  return a
 }
 function drawMain(indoor){
  const g=$('fieldPins');
  if(!mi||original||(!full()&&!isRoute())||EncounterLayer.focused())return;
  const [w,h]=dims(),slots=[],small=w<530;

  // Room symbols keep their exact local centre. Reserve them first and
  // route movable supplies around them as usual.
  for(const {p,t,x,y,w:dx,h:dy}of indoor?.enemies||[]){
   if(x<0||x>w||y<0||y>h)continue;
   slots.push([x-dx/2,y-dy/2,dx,dy]);obstacles.push([x-dx/2,y-dy/2,dx,dy,12])
  }
  const reservedEnemies=slots.length;
  const candidates=visible(mi).filter(p=>!indoor||indoor.f.items[p.id]).map(p=>({p,pt:screen(indoor?indoor.toNative(indoor.f.items[p.id].xy):p.xy)})).filter(({pt:[x,y]})=>x>=0&&x<=w&&y>=0&&y<=h);
  // Nearby markers keep their world origin. Only the printed glyph moves,
  // with a fine leader when a second symbol occupies the same screen pixels.
  const priority={chainsaw:9,quest:6,photo:5,glimpse:5,memo:4};
  candidates.sort((a,b)=>(priority[b.p.symbol]||0)-(priority[a.p.symbol]||0)||a.p.id.localeCompare(b.p.id));
  const steps=[[0,0],[1,0],[-1,0],[0,-1],[0,1],[-.72,-.72],[.72,-.72],[-.72,.72],[.72,.72]];
  const controls=[[w-45,0,45,94],[w-81,h-48,81,48]];
  const tool=ParkPaths.reserve(w,h);if(tool)controls.push(tool);
  if(leg!==null)controls.push([0,h-50,w-96,50]);
  const avoid=[...controls,...reserved(w,h)];
  function routeNear(x,y,dx,dy,road){
   if(!segments.length)return 0;
   const span=Math.max(dx,dy)/2+4;
   for(const t of road){
    if(x>Math.max(t.a[0],t.b[0])+span||x<Math.min(t.a[0],t.b[0])-span||y<Math.min(t.a[1],t.b[1])-span||y>Math.max(t.a[1],t.b[1])+span)continue;
    if(lineDistance([x,y],t.a,t.b)<Math.min(dx,dy)*.38+4)return 1
   }
   return 0
  }
  const sz=factor(full());
  const origins=candidates.map(({pt:[x,y]})=>[x-2.3,y-2.3,4.6,4.6]);
  // All candidate positions lie inside this rectangle. Cull far-away
  // obstructions once per pin, preserving the placement cost and tie order.
  const road=segments.filter(t=>Math.min(t.a[0],t.b[0])<w+32&&Math.max(t.a[0],t.b[0])>-32&&Math.min(t.a[1],t.b[1])<h+32&&Math.max(t.a[1],t.b[1])>-32);
  function place({p,pt},fixedSize){
   const k=p.symbol,prior=priorLayout?.glyphs.get(p.id);
   let best,low=Infinity;
   const reach=fixedSize?138:105,l=pt[0]-reach,r=pt[0]+reach,t=pt[1]-reach,b=pt[1]+reach;
   const near=q=>q[0]<r&&q[1]<b&&q[0]+q[2]>l&&q[1]+q[3]>t;
   const taken=slots.filter(near),fixed=avoid.filter(near);
   const pins=origins.filter(o=>near(o)&&(Math.abs(o[0]+2.3-pt[0])>=.25||Math.abs(o[1]+2.3-pt[1])>=.25));
   const lanes=full()?[]:road.filter(e=>Math.min(e.a[0],e.b[0])<=r&&Math.min(e.a[1],e.b[1])<=b&&Math.max(e.a[0],e.b[0])>=l&&Math.max(e.a[1],e.b[1])>=t);
   for(const f of fixedSize?[fixedSize]:[sz,sz*.82]){
    const [dx,dy]=iconSize(k,f,fixedSize?enemyZoom:1),distance=Math.min(25,Math.max(dx,dy)*.62+4);
    for(const radius of fixedSize?[1,1.62,2.16,2.86,3.6]:[1,1.62,2.16]){
     for(const [a,b]of steps){
      if(!a&&!b&&radius!==1)continue;
      const x=Math.min(w-dx/2-1,Math.max(dx/2+1,pt[0]+a*radius*distance));
      const y=Math.min(h-dy/2-1,Math.max(dy/2+1,pt[1]+b*radius*distance));
      const box=[x-dx/2,y-dy/2,dx,dy];
      let cost=dist(pt,[x,y])+(fixedSize||f===sz?0:15);
      if(prior)cost+=Math.min(27,.72*Math.hypot(x-pt[0]-prior[0],y-pt[1]-prior[1]));
      if(k==='chainsaw'&&!full()&&y>pt[1]-dy*.65)cost+=30;
      if(cost>=low)continue;
      for(const other of taken){cost+=overlap(box,other,1.2)*8;if(cost>=low)break}
      if(cost>=low)continue;
      for(const other of fixed){cost+=overlap(box,other,2)*16;if(cost>=low)break}
      if(cost>=low)continue;
      for(const other of pins){cost+=overlap(box,other,1)*3;if(cost>=low)break}
      if(cost>=low)continue;
      if(lanes.length&&routeNear(x,y,dx,dy,lanes))cost+=distance*1.48;
      if(cost<low){low=cost;best={x,y,box,f}}
      if(cost===0)break;
     }
     if(low<=distance*1.08)break
    }
    if(low<distance*1.2)break
   }
   slots.push(best.box);
   return {p,pt,...best}
  }
  // Choose compact sizes at the original scale. Enlarged enemies can then
  // move to free space without shrinking themselves or displacing supplies.
  // Keep the exact same offset from the geographic anchor during a pan.
  // Reserve survivors before fitting newly visible objects near the edge.
  if(priorLayout)for(const t of candidates){
   const old=priorLayout.glyphs.get(t.p.id);
   if(!old)continue;
   const f=sz*old[2],ratio=f/old[3],x=t.pt[0]+old[0]*ratio,y=t.pt[1]+old[1]*ratio;
   const [dx,dy]=iconSize(t.p.symbol,f),box=[x-dx/2,y-dy/2,dx,dy];
   if(box[0]<1||box[1]<1||box[0]+dx>w-1||box[1]+dy>h-1||
    controls.some(q=>overlap(box,q,1))||slots.some(q=>overlap(box,q,.5)))continue;
   // A zoom changes the separation of ink, adjacent anchors and route
   // lanes in screen pixels. Keep the direction only if it is still clear.
   if(!panFrom&&(avoid.some(q=>overlap(box,q,.5))||
     origins.some(o=>overlap(box,o,.5)&&(Math.abs(o[0]+2.3-t.pt[0])>.25||Math.abs(o[1]+2.3-t.pt[1])>.25))||
     !full()&&routeNear(x,y,dx,dy,road)))continue;
   Object.assign(t,{x,y,f,box,kept:true});slots.push(box)
  }
  const drawings=candidates.map(t=>t.kept?t:place(t));
  slots.length=reservedEnemies;
  for(const t of drawings)if(t.kept||section(t.p.symbol)!=='enemy')slots.push(t.box);
  const tips=[];
  for(const t of drawings){
   if(!t.kept&&section(t.p.symbol)==='enemy')Object.assign(t,place(t,t.f));
   const {p,pt,x,y,box}=t;
   layoutState.glyphs.set(p.id,[x-pt[0],y-pt[1],t.f/sz,t.f]);
   obstacles.push([...box,12]);
   if(dist(pt,[x,y])>4){
    const leader='M'+pt.join(' ')+' L'+x+' '+y;
    const ink=p.enc?'#7a1015':({photo:'#b100a7',quest:'#154d30',memo:'#76430e',glimpse:'#582573',chainsaw:'#a33909'})[p.symbol]||'#093c71';
    t.ink=ink;t.leader=leader;
    tips.push({cx:pt[0],cy:pt[1],r:small?2:2.45,fill:ink,stroke:'#fff7df','stroke-width':.9,'data-tip':p.id,'pointer-events':'none'})
   }
  }
  const leaders=el('g',{class:'marker-lines'},g),dots=el('g',{class:'marker-origins'},g);
  // Share one shadow pass per palette. Anchors and hover data still belong
  // to the individual symbols, and remain independent of pointer gestures.
  const glyphs=el('g',{class:'marker-images'},g),foes=el('g',{class:'marker-enemies'},g);
  for(const {ink,leader}of drawings)if(ink){
   for(const [stroke,sw]of [['#f6ecd4',2.4],[ink,1.08]])el('path',{d:leader,stroke,'stroke-width':sw,opacity:.94,'pointer-events':'none'},leaders)
  }
  for(const t of tips)el('circle',t,dots);
  for(const {p,pt,x,y,f}of drawings)mark(p.enc?foes:glyphs,p.symbol,x,y,f,p,{anchor:pt});
  for(const {p,t,x,y,factor}of indoor?.enemies||[]){
   if(x<0||x>w||y<0||y>h)continue;
   const actor=mark(foes,p.symbol,x,y,factor,{...p,note:t.basis,local:true});
   actor.dataset.roomFoe=t.id
  }
 }
 // The glyphs never receive pointer events. The map observes cursor coordinates
 // against the displayed ink (including any offset), without changing its target.
 const hitList=[];
 let hoverId='',timer=0;
 function leave(){
  clearTimeout(timer);hoverId='';$('mapHint').hidden=true
 }
 function describe(p){
  const name=p.item==='LhOW_SecondValve'?'取回的阀柄':p.item==='LhOW_MusicBoxKey'?'装饰钥匙':p.name;
  const sub=[];
  if(p.enc){
   const actor=D.encounters[p.enc];
   const via=EncounterChoices.note(p.enc);if(via)sub.push(via);
   const traps=actor.pts.filter(pt=>pt[2]).length,walks=actor.pts.length-traps;
   sub.push(p.place||p.local?p.note:actor.manual?'条件触发位置':'关卡配置位置');
   const context=EncounterLayer.note(p.enc);if(context)sub.push(context);
   if(actor.pts.length)sub.push([walks&&('活动点 '+walks),traps&&('埋伏点 '+traps)].filter(Boolean).join(' · '));
   if(!['frame','mary','pyramid','flesh','eddie'].includes(p.symbol))sub.push('实际位置随战况变化')
  }else if(collectibles.includes(p.symbol)){
   sub.push(defs()[p.symbol].title+' · '+pad(p.number)+(p.ngplus?' · 新游戏＋':p.normalonly?' · 首轮':''));
   if(p.cubePhoto)sub.push(p.note);
   if(p.roomReward)sub.push('与劳拉对话后自动获得，标记为餐厅位置');
   else if(p.difficulties.length<3)sub.push('谜题难度 · '+p.difficulties.map(k=>diffs[k]).join(' / '));
   else if(p.symbol==='glimpse')sub.push('靠近调查，触发回响')
  }else if(p.symbol==='chainsaw')sub.push('新游戏＋ · 牧场招牌对面','检查路边原木堆，拾取电锯');
  else if(p.category==='quest')sub.push(p.ngplus?'任务道具 · 新游戏＋':'任务道具');
  else{
   const t=p.supplyRule&&rules()[p.supplyRule];
   const num=t?.values[state.combat][0]?.[p.category];
   if(t){
    sub.push(t.name+' · '+diffs[state.combat]+'难度');
    if(p.supplyRule==='血肉之唇 · 二阶段')sub.push('等首领撞开 I7 东墙，从靠走廊的缺口进隔间')
    sub.push(num===0?'配置目标为零，当前仅作对照':(num!=null?'全场配置目标 '+num+'，单点数量不固定':'随战斗配置分配'))
   }else sub.push('补给 · 关卡放置点')
  }
  const icon=p.symbol==='glimpse'?p.media?.image||defs().glimpse.src:
   (p.icon&&['memo','photo','quest','weapon'].includes(p.category)?p.icon:defs()[p.symbol].src);
  return '<img src="'+esc(icon)+'" alt=""><div><b>'+esc(name)+'</b>'+sub.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>'
 }
 function watch(e){
  if(e.pointerType==='touch'||e.buttons||e.target.closest('.click:not(.roomHot)')||!hitList.length)return leave();
  const map=$('map'),bounds=map.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
  let pick=null,score=Infinity;
  for(const t of hitList){
   const dx=Math.abs(x-t.x),dy=Math.abs(y-t.y);
   if(dx>t.w/2+2||dy>t.h/2+2)continue;
   if(dx*dx+dy*dy<score){pick=t;score=dx*dx+dy*dy}
  }
  if(!pick)return leave();
  if(pick.p.id===hoverId)return;
  leave();hoverId=pick.p.id;
  timer=setTimeout(()=>{
   if(hoverId!==pick.p.id||$('dialog').open||map.hasPointerCapture(e.pointerId))return leave();
   const card=$('mapHint');card.dataset.type=pick.p.symbol;card.innerHTML=describe(pick.p);card.hidden=false;
   const clamp=(n,max)=>Math.max(6,Math.min(n,max-6));
   const right=pick.x+pick.w/2+12,left=pick.x-pick.w/2-card.offsetWidth-12;
   card.style.left=clamp(right+card.offsetWidth+6<=bounds.width?right:left,bounds.width-card.offsetWidth)+'px';
   card.style.top=clamp(pick.y-card.offsetHeight/2,bounds.height-card.offsetHeight)+'px'
  },135)
 }
 function beginFrame(){hitList.length=0;leave()}
 function synchronize(){
  beginFrame();
  const b=$('mapLayers');b.hidden=!isRoute()||!mi||original;
  if(!b.hidden){
   const count=RoomGuide.miniPlan()?0:visible(mi).length;
   b.textContent=count?'地图筛选 '+count:'地图筛选';b.title=visit(mi)?'夜间重访，仅筛选本段资源':'筛选本层收藏品、物资和敌人'
  }
 }
 function reset(){
  state.hiddenIcons=[];state.riskLayer='near';state.allCandidates=false
 }
 function filterPanel(inAtlas){
  const m=mi;if(!m)return '';
  const v=visit(m);
  const pool=source(m,true),all=batch(m).filter(p=>allowed(p)&&p.symbol);
  const zero=all.filter(onlyZero).length;
  const conditional=all.filter(p=>p.supplyRule);
  const types=new Set(conditional.map(p=>p.supplyRule));
  const counts={};for(const p of pool)counts[p.symbol]=(counts[p.symbol]||0)+1;
  const row=k=>{
   const t=defs()[k],on=!hidden(k)&&(section(k)!=='enemy'||state.riskLayer!=='off');
   const size=Math.min(1,27/t.w,29/t.h);
   return '<button class="pinOption" data-symbol="'+k+'" aria-pressed="'+on+'"><span class="iconHolder"><img src="'+t.src+'" style="width:'+t.w*size+'px;height:'+t.h*size+'px" alt=""></span><span>'+esc(t.title)+'</span><small>'+(counts[k]||0)+'</small></button>'
  };
  const group=(title,keys,tag)=>{
   const test=tag==='monsters'?monsters:keys;
   const n=test.filter(k=>!hidden(k)&&(section(k)!=='enemy'||state.riskLayer!=='off')).length;
   const check='<label class="allOf"><input type="checkbox" data-set="'+tag+'" data-members="'+test.join(' ')+'" '+(n===test.length?'checked':n?'data-mixed':'')+' aria-label="'+title+'整组切换">'+title+'</label>';
   return '<section class="filterBlock"><h3>'+check+'<small>'+keys.reduce((v,k)=>v+(counts[k]||0),0)+' 处</small></h3><div class="pinRows">'+(keys.length?keys.map(row).join(''):'<span class="emptyGroup">本段没有已关联的敌人点位</span>')+'</div></section>'
  };
  const switches='<div class="pinPresets'+(v?.quiet?' quiet':'')+'"><button data-preset="all">'+(v?'本段全显':'全显')+'</button><button data-preset="collection">只看收藏</button><button data-preset="items">只看物资</button>'+(v?.quiet?'':'<button data-preset="enemy">只看敌人</button>')+'<button data-preset="none">全隐</button></div>';
  const special=Array.from(types,rule=>{
   const t=rules()[rule],values=t.values[state.combat][0];
   return '<div class="stockInfo"><b>'+esc(rule)+' · 战斗配置目标</b><p>'+supply.filter(k=>k in values).map(k=>defs()[k].title+' '+values[k]).join('　')+'</p></div>'
  }).join('');
  const mobs=monsters.filter(k=>counts[k]);
  const nt=(m.labels||[]).filter(t=>t.hand).length+(m.marks||[]).filter(t=>t.objective).length;
  const goals=nt?'<label class="goalToggle allOf"><input type="checkbox" data-goals '+(state.goals?'checked':'')+'>显示全部目标文字与指示</label>':'';
  const current=EncounterLayer.section(),choice=EncounterLayer.scope();
  const options=current?[['zone','跟随进度'],['route','整段沿线'],['floor','全图配置']]:[['route','仅沿线'],['floor','全图显示']];
  const scope=inAtlas||v?.quiet?'':'<div class="enemyScope" role="group" aria-label="遇敌范围"><span>敌人</span>'+
   options.map(([k,title])=>'<button data-enemies="'+k+'" aria-pressed="'+(choice===k)+'">'+title+'</button>').join('')+'</div>';
  const localGear=['chainsaw','quest'].filter(k=>counts[k]);
  const gear=localGear.length?group(counts.chainsaw?'武器与道具':'任务道具',localGear,'gear'):'';
  const opening=m.id==='RoadToCity'?'<div class="ranchNote">'+(state.ng?'<span>牧场招牌对面的原木堆</span><button data-find-saw>定位电锯 ›</button>':'切换到新游戏＋，显示牧场电锯和取锯路线。')+'</div>':'';
  const scene=v&&sheet().tags.find(t=>t.scene);
  const jump=scene?'<button data-find-scene>定位'+esc(scene.label)+' ›</button>':'';
  const notice=v?'<div class="ranchNote"><strong>'+esc(v.label)+' · 夜间无敌人</strong>'+jump+'<span>只显示沿路和两处存档支路。白天已拿的补给可能不在。</span></div>':'';
  const cubeRooms=m.id===D.cubeRooms?.mid;
  const cubeLink=cubeRooms?(inAtlas||RoomGuide.here()?.b.id==='cube'?'<div class="ranchNote cubeLink"><button data-cube-open>打开魔方补给房</button><span>五件补给分在三间支路，按连桥阶段查看。</span></div>':'<div class="ranchNote"><span>魔方支路单独绘制。完成腐烂区或荒芜区后，回中心查看「补给房」。</span></div>'):'';
  const context=current?'<div class="ranchNote routeContext">'+(choice==='zone'?'<strong>'+esc(current.title)+' · '+current.ids.length+' 处</strong><span>敌人随进度切换。可用地图下方的「沿途」选择路段。</span>':choice==='route'?'<span>显示整段路线的可能遭遇点，按地点累计。</span>':'<span>包括支路和未确认启用的配置点，不代表本局实际数量。</span>')+'</div>':'';
  const barrierHint=inAtlas&&m.marks?.some(q=>q.group==='Blocked')&&state.hints!=='off'?'红色波浪线汇总不同时段的封锁，沿途通行请看主线。':'';
  const explain=v?'其他街区的记录可在图鉴的地图总览中查看。':(along()?'沿线按当前分段的刷出、埋伏和活动位置筛选。':'全图包含本层不同阶段的配置点。')+'实际出没随剧情和巡逻变化。';
  return '<div class="scopeRow">'+scope+'</div><div class="pinActions">'+switches+goals+'</div>'+
    opening+notice+cubeLink+context+(!along()?EncounterChoices.panel(pool):'')+'<div class="pinColumns">'+gear+group('收藏品',collectibles,'objects')+group('物资',supply,'supplies')+(v?.quiet?'':group('敌人',mobs,'monsters'))+'</div>'+
    (conditional.length?'<div class="uncertain"><p><b>◆</b> 受首领战配置影响。目标值不等于地面的实际数量。'+(zero?('当前'+(state.allCandidates?'显示':'隐藏')+' '+zero+' 处直接绑定且目标为零的点。'):'')+'</p>'+special+
    '<button data-policy aria-pressed="'+(!!state.allCandidates)+'">'+(state.allCandidates?'按难度筛选':'查看全部配置点')+'</button></div>':'')+
    '<p class="pinNote">'+(matchMedia('(any-pointer: coarse)').matches?'单指拖动地图，双指张开放大、捏合缩小。':'悬停图标查看详情，可直接拖动地图。')+explain+barrierHint+'</p>'
 }
 function connect(host,inAtlas){
  const renew=()=>{
   persist();const pos=host.scrollTop;
   host.innerHTML=filterPanel(inAtlas);connect(host,inAtlas);host.scrollTop=pos;
   if(isRoute())fillList(false);if(isRoute())$('difficulty').textContent='战斗 '+diffs[state.combat]+' · 谜题 '+diffs[state.difficulty]+(state.ng?' · 新游戏＋':'');
   draw()
  };
  host.querySelectorAll('[data-encounter-choice]').forEach(b=>b.onclick=()=>{
   const uid=b.dataset.encounterChoice;
   if(EncounterChoices.set(uid)){renew();host.querySelector('[data-encounter-choice="'+uid+'"]')?.focus({preventScroll:true})}
  });
  const roomLink=host.querySelector('[data-cube-open]');
  if(roomLink)roomLink.onclick=()=>RoomGuide.show(RoomGuide.here());
  const goal=host.querySelector('[data-goals]');
  if(goal)goal.onchange=()=>{state.goals=goal.checked;drawBase();renew()};
  host.querySelectorAll('[data-set]').forEach(box=>{
   box.indeterminate=box.hasAttribute('data-mixed');
   box.onchange=()=>{
    const removed=new Set(state.hiddenIcons);
    const keys=box.dataset.members.split(' ');
    for(const k of keys)if(box.checked)removed.delete(k);else removed.add(k);
    if(box.dataset.set==='monsters')state.riskLayer=box.checked?'near':'off';
    state.hiddenIcons=[...removed];renew()
   }
  });
  host.querySelectorAll('[data-enemies]').forEach(b=>b.onclick=()=>{
   EncounterLayer.setScope(b.dataset.enemies);
   if(state.riskLayer==='off'||monsters.every(hidden)){
    state.riskLayer='near';state.hiddenIcons=state.hiddenIcons.filter(k=>!monsters.includes(k))
   }
   renew()
  });
  host.querySelectorAll('[data-symbol]').forEach(b=>b.onclick=()=>{
   const k=b.dataset.symbol;const removed=new Set(state.hiddenIcons);
   if(section(k)==='enemy'&&state.riskLayer==='off'){state.riskLayer='near';monsters.forEach(m=>removed.add(m))}
   if(removed.has(k))removed.delete(k);else removed.add(k);
   state.hiddenIcons=[...removed];if(monsters.every(hidden))state.riskLayer='off';renew()
  });
  host.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
   const k=b.dataset.preset;
   state.hiddenIcons=codes.filter(t=>k==='none'||k==='items'&&!supply.includes(t)||k==='collection'&&!collectibles.includes(t)||k==='enemy'&&!monsters.includes(t));
   state.riskLayer=['none','items','collection'].includes(k)?'off':'near';renew()
  });
  const story=host.querySelector('[data-find-scene]');
  if(story)story.onclick=()=>{
   const j=sheet().tags.findIndex(t=>t.scene);
   if(j<0)return;
   stop();if($('dialog').open)$('dialog').close();
   document.body.classList.remove('open');
   if(inAtlas)go(state.i,state.part);
   zoomLeg(j);
   if(innerWidth<881)$('paper').scrollIntoView({block:'center'})
  };
  const saw=host.querySelector('[data-find-saw]');
  if(saw)saw.onclick=()=>{
   const i=plates.findIndex(p=>p.newGamePlus?.tags.some(t=>t.item==='Chainsaw'));
   if(!state.ng||i<0)return;
   stop();if($('dialog').open)$('dialog').close();
   state.hiddenIcons=state.hiddenIcons.filter(k=>k!=='chainsaw');
   document.body.classList.remove('open');
   go(i);zoomLeg(sheet().tags.findIndex(t=>t.item==='Chainsaw'));
   if(innerWidth<881)$('paper').scrollIntoView({block:'center'})
  };
  const policy=host.querySelector('[data-policy]');if(policy)policy.onclick=()=>{state.allCandidates=!state.allCandidates;renew()}
 }
 function link(){const hash=atlasUrl()+(state.mapVisit||mi.id);if(location.hash!==hash)try{history.replaceState(history.state,'',hash)}catch{}}
 function openAtlas(){
  const mid=mi?.id||state.mapKey;
  if(isRoute()&&sheet().visit)return setMap(mid+'-'+(state.i+1));
  if(full()&&visits.has(state.mapVisit))return setMap(state.mapVisit);
  setMap(mid)
 }
 function setMap(mid,keep=false){
  const v=visits.get(mid),visitID=v?mid:'';
  if(v)mid=v.mid;
  const id=M[mid]?mid:M[sheet().mid]?sheet().mid:({73:'Scene_Historical',88:'Scene_LabBoss',103:'Scene_Lake',130:'Scene_Final'}[state.i+1]||'RoadToCity');
  stop();RouteStops.reset();resetLeg();EncounterLayer.reset();resetFlow();
  if($('dialog').open)$('dialog').close();
  if(v){state.i=v.i;state.part=0}
  chooseRoute(false);state.mode='atlas';state.mapKey=id;state.mapVisit=visitID;original=false;scope='all';
  selected=null;items=[];catalogId='';
  document.body.classList.remove('open');setBase();renderUI();fit(!keep);persist();link()
 }
 function renderPanel(){
  const v=visit(mi);
  const option=(id,title)=>'<option value="'+id+'">'+esc(title)+'</option>';
  $('mapChoice').innerHTML=D.maps.map(t=>{
   const extra=[...visits].filter(([id,q])=>q.mid===t.id);
   return option(t.id,t.title+(extra.length?' · 全部时期':''))+extra.map(([id,q])=>option(id,q.title)).join('')
  }).join('');
  $('mapChoice').value=state.mapVisit||mi.id;
  $('title').textContent=v?.title||mi.title;$('number').textContent=pad(D.maps.indexOf(mi)+1);
  $('subtitle').textContent=v?'第 '+v.ch+' 章 · '+v.label:mi.schematic?'解包场景俯视图 · 分层示意':'中文地图 · 全层标记';$('subtitle').dataset.mapTitle=$('subtitle').textContent;$('subtitle').classList.remove('turn');
  const host=$('pinList');host.innerHTML=filterPanel(true);connect(host,true);host.scrollTop=0;
  $('mapPos').textContent=(1+D.maps.indexOf(mi))+' / '+D.maps.length
 }
 function turn(by){
  const i=D.maps.indexOf(mi),n=D.maps.length,next=D.maps[(i+n+by)%n].id;
  const stage=next+'-'+(state.i+1);setMap(visits.has(stage)?stage:next)
 }
 function bind(){
  const map=$('map');
  map.addEventListener('pointermove',watch,{passive:true});
  for(const event of ['pointerleave','pointerdown','pointercancel','wheel','lostpointercapture'])map.addEventListener(event,leave,{passive:true});
  window.addEventListener('blur',leave);
  window.addEventListener('scroll',leave,{passive:true,capture:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')leave()});
  for(const p of D.points){
   if(!p.symbol)continue;
   if(!byMap.has(p.map))byMap.set(p.map,[]);
   byMap.get(p.map).push(p);
   if(p.enc)byEncounter.set(p.enc,p)
  }
  if(!['floor','route'].includes(state.enemyScope))state.enemyScope='route';
  if(!Array.isArray(state.hiddenIcons))state.hiddenIcons=[];
  if(!Object.hasOwn(diffs,state.combat))state.combat='standard';
  if(!Object.hasOwn(extras,state.extra)){state.extra='quest';if(state.mode==='supply')state.mode='route'}
  $('mapLayers').onclick=()=>{
   if(EncounterLayer.focused()){EncounterLayer.reset();fit()}
   openDialog('地图筛选 · '+(visit(mi)?.title||short(mi)),'<div class="pinFilter" id="quickFilter">'+filterPanel(false)+'</div>');
   $('dialog').dataset.panel='filter';connect($('quickFilter'),false)
  };
  $('mapChoice').onchange=e=>setMap(e.target.value);
  $('mapReturn').onclick=$('resumeGuide').onclick=()=>mode('route');
  $('prevMap').onclick=()=>turn(-1);$('nextMap').onclick=()=>turn(1);
  $('filterJump').onclick=()=>$('pinBoard').scrollIntoView({block:'start'});
 }
 return {bind,beginFrame,mark,iconSize,along,tasks,floorFoes,showInk,visit,openAtlas,hasMap:id=>!!M[id]||visits.has(id),selectedTasks,chooseRoute,resetPrint,turn,setMap,link,renderPanel,record,full,synchronize,drawMain,source,visible,onlyZero,enc:id=>byEncounter.get(id)}
})();
