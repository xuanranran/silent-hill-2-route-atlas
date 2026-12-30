'use strict';
// Coordinates use the same 800-unit registration as the route. A location
// symbol is screen-sized. Area outlines always use projected map vertices.
const EncounterLayer=(()=>{
 const ink='#8b1b1b',fill='#ab271b';
 let focusId='',detail='activity';
 const names={activity:'出没点',travel:'行动路线',conceal:'可能藏点',trip:'触发区',spawn:'刷新区',chase:'追击区',work:'行动范围'};
 const data=id=>D.encounters[id]?.inactive?null:D.encounters[id];
 const location=(enemy,pos)=>pos?enemy.pts[pos-1]:enemy.at;
 const toScreen=pt=>screen([pt[0]*units,pt[1]*units]);
 const desc=(e,n)=>n?(e.pts[n-1][2]?'伏击位':'活动点'):'刷出点';
 // The three Otherworld street visits have distinct sets of encounters.
 // On other maps the existing route/full-map preference stays independent.
 const explanations=Object.assign({},...window.PLATES.map(p=>p.encounterNotes));
 const note=(id,showStage=true)=>{
  const s=isRoute()?sheet():null,e=data(id);
  const stage=showStage?s?.foeSections?.find(t=>t.ids.includes(id)):null;
  const context=s?.foeNotes?.[id]||explanations[id]||e?.timing||'';
  const repeat=s?.previousFoes?.[id];
  const text=[stage?.title,context];
  if(repeat)text.push('与分图 '+repeat+' 为同一配置点');
  if(e?.respawn)text.push('允许条件再生');
  return text.filter(Boolean).join(' · ')
 };
 const parts=()=>isRoute()?sheet()?.foeSections:null;
 const defaultValeScope='route';
 // The phase buttons preview just this sheet. Explicit filter choices persist.
 let preview=null;
 const clearPreview=()=>{preview=null};
 const scope=()=>!isRoute()?'floor':!parts()?state.enemyScope:sheet().foeMode?
  (preview===sheet()?'zone':state.stageEnemyScope):(state.valeEnemyScope||defaultValeScope);
 function setScope(key){
  clearPreview();
  if(parts()&&sheet().foeMode)state.stageEnemyScope=key;
  else if(parts()){
   state.valeEnemyScope=key;
   state.valeScopeChosen=true
  }
  else state.enemyScope=key
 }
 function section(){
  const all=parts();
  if(!all)return null;
  const index=leg===null?null:sheet().tags[leg]?.i;
  for(let j=all.length-1;j>0;j--){
   if(index==null?fraction+.000001>=all[j].at:index>=all[j].start)return all[j]
  }
  return all[0]
 }
 function near(){
  const page=sheet(),s=section();
  if(isRoute()&&scope()==='floor'&&!page.visit?.quiet)return MapIcons.floorFoes(page.mid);
  if(!s)return page.foes||[];
  if(scope()==='route')return page.foes;
  return page.foes.filter(t=>s.ids.includes(t[0]))
 }
 function sectionControl(){
  const zones=parts();if(!zones)return;
  const row=$('brief').querySelector('.blurb.risk');
  if(sheet().foeMode){
   row.classList.add('stageBrief');
   row.innerHTML='<b>沿途</b><div class="phaseControls" role="group" aria-label="按事件查看敌人"><button data-phase="-1">整段沿线</button>'+
    zones.map((t,i)=>'<button data-phase="'+i+'">'+esc(t.title)+' <span>'+t.ids.length+'</span></button>').join('')+
    '</div><span id="foeHint"></span>';
   row.querySelector('.phaseControls').onclick=e=>{
    const option=e.target.closest('[data-phase]');if(!option)return;
    const j=Number(option.dataset.phase);
    if(j>=0){preview=sheet();jumpSection(j)}
    else{
     stop();resetLeg();reset();RouteStops.release();setScope('route');persist();
     if(original){original=false;setBase()}
     fit();setPlay();RoomGuide.sync()
    }
   };
   return
  }
  row.classList.add('foeBrief');
  row.innerHTML='<b>沿途</b><select id="foeSection" aria-label="选择敌情路段">'+zones.map((t,j)=>
   '<option value="'+j+'">'+pad(j+1)+'　'+esc(t.title)+'</option>').join('')+'</select><span id="foeHint"></span>';
  $('foeSection').onchange=e=>jumpSection(+e.target.value)
 }
 function jumpSection(j){
  const zone=parts()?.[j];if(!zone)return;
  stop();resetLeg();reset();RouteStops.release();
  if(original){original=false;setBase()}
  fraction=zone.at;waiting=0;RouteStops.seek();syncLink();fit();setPlay();
  RoomGuide.sync()
 }
 function updateHint(){
  const list=$('foeSection'),z=section();
  if(!z)return;
  if(sheet().foeMode){
   const controls=$('brief').querySelector('.phaseControls');
   if(!controls)return;
   const chosen=scope(),off=state.riskLayer==='off';
   const at=chosen==='zone'?parts().indexOf(z):chosen==='route'?-1:-2;
   const key=at+'|'+off+'|'+state.hiddenIcons.join(',');
   if(controls.dataset.choice===key)return;
   controls.dataset.choice=key;
   controls.querySelectorAll('button').forEach(el=>{
    const i=Number(el.dataset.phase);
    el.setAttribute('aria-pressed',String(i===at));
    if(i<0)return;
    const group=parts()[i],count=off?0:group.ids.filter(id=>!state.hiddenIcons.includes(MapIcons.enc(id)?.symbol)).length;
    el.querySelector('span').textContent=count;
    el.title=group.hint
   });
   $('foeHint').textContent=off?'敌人已隐藏。可在地图筛选中打开。':at===-2?'全图包含其他路线、非必经房间以及未确认启用的配置。':at===-1?sheet().risk:z.hint;
   return
  }
  if(!list)return;
  list.value=String(parts().indexOf(z));
  $('foeHint').textContent=z.hint;
  list.title='跳到 '+z.title+' · '+z.ids.length+' 处沿线提示'
 }
 const recordAt=location;
 function reset(){focusId='';detail='activity';$('threatFocus').hidden=true;delete $('threatFocus').dataset.key}
 function controls(){
  const b=$('intel'),z=section();
  updateHint();
  b.hidden=original||!isRoute()||(!z&&!near().length&&!sheet().storyFoes);
  if(original||!focusId)$('threatFocus').hidden=true;
  if(!b.hidden){
   const count=near().filter(([id])=>!state.hiddenIcons.includes(MapIcons.enc(id)?.symbol)).length;
   const label=scope()==='floor'?'全图配置':sheet().foeCountName||(scope()==='route'?'沿线敌情':sheet().foeMode?z.title:'本区敌情');
   const caption=state.riskLayer==='off'?'敌情已隐藏':z||scope()==='floor'||sheet().foeCountName?label+' '+count:near().length?'敌情 '+count:'剧情遭遇';
   if(b.textContent!==caption)b.textContent=caption;
   b.setAttribute('aria-label','查看本段敌情与范围');
  }
 }
 function drawArea(area,tag,solid=false){
  const path=area.points.map(q=>q.map(t=>(t*units).toFixed(3)).join(',')).join(' ');
  const explicit=area.kind!=='bound',color=tag==='trip'?'#8c2114':ink;
  el('polygon',{points:path,stroke:color,fill,'fill-opacity':solid?.115:.045,
    'stroke-opacity':solid?.96:.59,'stroke-width':solid?2:1.25,
    'stroke-linejoin':'round','stroke-dasharray':explicit?'none':'6 4','vector-effect':'non-scaling-stroke',
    'data-area':tag,'data-basis':area.kind},$('zones'))
 }
 function glyph(x,y,id,index=0,scale=.86){
  const p=MapIcons.enc(id);
  if(!p)return;
  if(index){
   const g=el('g',{'data-place':index,'data-risk':id,transform:'translate('+x+' '+y+')','pointer-events':'none'},$('threats'));
   const ambush=!!data(id).pts[index-1][2];
   el('path',{d:ambush?'M0 -4.6 4.5 3.5H-4.5Z':'M0 -4 4 0 0 4 -4 0Z',fill:ambush?'#8f251d':'#ffeed0',stroke:ambush?'#ffeed0':'#6c2519','stroke-width':1.35},g);
   return g
  }
  return MapIcons.mark($('threats'),p.symbol,x,y,scale,p,{index})
 }
 function onRoute(enemy,tab){
  if(tab==='travel')return !!enemy.travel?.length;
  if(tab==='conceal')return !!enemy.conceal?.length;
  return tab==='activity'||!!enemy.areas[tab]?.length
 }
 function focusedMarks(enemy,id,tab){
  const first=toScreen(enemy.at);
  if(tab==='travel'){
   const pts=enemy.travel.map(toScreen),inkline=pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ');
   for(const [edge,w,dash] of [['#ffebcd',4.7,''],['#802d26',2.4,'6 4']]){
    el('polyline',{points:inkline,stroke:edge,'stroke-dasharray':dash,'stroke-linejoin':'round','stroke-width':w,fill:'none','pointer-events':'none'},$('intelMarks'))
   }
   for(const p of [pts[0],pts.at(-1)])el('circle',{cx:p[0],cy:p[1],r:3.4,fill:'#82271b',stroke:'#fff3db','stroke-width':1.4},$('intelMarks'));
   const dot=el('circle',{cx:0,cy:0,r:5,fill:'#ab412a',stroke:'#ffedbc','stroke-width':1.65,'pointer-events':'none'},$('intelMarks'));
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const flow=el('animateMotion',{path:'M'+pts.map(p=>p.join(' ')).join(' L'),dur:'5s',begin:'indefinite',rotate:'auto',fill:'freeze'},dot);
    if(flow.beginElement)flow.beginElement();else dot.setAttribute('transform','translate('+first.join(' ')+')')
   }else dot.setAttribute('transform','translate('+first.join(' ')+')');
   return (enemy.circuit!=null?'配置包含循环巡逻。':'单向示意。')+(enemy.arrival?'末端为'+enemy.arrival+'。':'')+'点间走法按可通行区域推算，可在 3D 查看动作。'
  }
  const words=[];
  for(const [i,[kind,pt,initial,room]]of enemy.conceal.entries()){
   const [x,y]=toScreen(pt);
   const count=enemy.conceal.length;
   el('circle',{cx:x,cy:y,r:count>8?3.1:5.5,fill:initial?'#ae5623':'#7f2738',stroke:'#ffefd2','stroke-width':1.4,'pointer-events':'none'},$('intelMarks'));
   if(initial)el('circle',{cx:x,cy:y,r:count>8?5.5:8,stroke:'#8d381b','stroke-width':1.5,fill:'none'},$('intelMarks'));
   const text=(room?room+' · ':'')+kind;if(!words.includes(text))words.push(text)
  }
  glyph(...first,id,0,.76);
  return '未击倒时留意'+words.slice(0,4).join('、')+(words.length>4?'等位置':'')+'。'+(enemy.conceal.length>1?enemy.conceal.length+' 个候选点属于同一只敌人。':'')
 }

 function drawLinked(id){
  const enemy=data(id),menu=$('threatFocus');
  const list=enemy.areas[detail]||[];
  for(const a of list)drawArea(a,detail,true);
  const [w,h]=dims(),extra=['travel','conceal'].includes(detail);const anchors=extra?[]:[enemy.at,...enemy.pts];
  anchors.forEach((p,k)=>{
   const [x,y]=toScreen(p);
   if(x<0||x>w||y<0||y>h)return;
   if(k&&detail!=='activity')return;
   glyph(x,y,id,k,.92)
  });
  const caption=extra?focusedMarks(enemy,id,detail):detail==='activity'?'轮廓是刷出点。实心三角标出埋伏位置，空心菱形标出其他活动位置。':
    (list.some(a=>a.kind==='bound')?'虚线是组件尺寸外框，游戏文件未指定完整形状。':'实线按游戏组件的形状和朝向投影。')+
    ({trip:'进入后可能启动刷新事件。',spawn:'用于刷新判定。',chase:'用于追击判定。',work:'对应行动点的配置。'}[detail]||'')+
    (list.some(a=>!a.instance)?' 含继承值。':'');
  menu.hidden=false;
  const key=id+':'+detail;
  if(menu.dataset.key!==key){
   menu.dataset.key=key;
   menu.innerHTML='<div><b>'+esc(enemy.name)+'</b><button id="leaveThreat" aria-label="关闭敌情定位">×</button></div>'+
    '<div class="regionTabs">'+Object.keys(names).filter(t=>onRoute(enemy,t)).map(t=>
     '<button data-zone="'+t+'" aria-pressed="'+(detail===t)+'">'+names[t]+'</button>').join('')+'</div>'+
    '<p>'+esc(note(id)?note(id)+' '+caption:caption)+'</p>';
   $('leaveThreat').onclick=()=>{reset();fit(!isRoute())};
   menu.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>focus(id,b.dataset.zone))
  }
 }
 function reframe(){
  const e=data(focusId);if(!e||!mi||e.map!==mi.id){reset();fit(!isRoute());return}
  const pts=detail==='travel'?e.travel:detail==='conceal'?[e.at,...e.conceal.map(p=>p[1])]:detail==='activity'?[e.at,...e.pts]:[e.at,...e.areas[detail].flatMap(a=>a.points)];
  const xx=pts.map(p=>p[0]*units),yy=pts.map(p=>p[1]*units);
  const [w,h]=dims(),l=Math.min(...xx),r=Math.max(...xx),t=Math.min(...yy),b=Math.max(...yy);
  const room=Math.max(110,h-145),desired=Math.max((r-l)/(.72*w),(b-t)/(.72*room),(detail==='travel'||detail==='conceal'?Math.min(500,Math.max(170,1820*Math.abs(mi.scale?.[0]||.115))):110)/Math.min(w,room));
  zoom=Math.max(1,Math.min(18,Math.max(2048/w,mi.height/h)/desired));
  const projected=Math.max(2048/w,mi.height/h)/zoom;
  center=[(l+r)/2,(t+b)/2+Math.min(61,h*.16)*projected];draw()
 }
 function focus(id,next='activity'){
  if(!data(id)||data(id).map!==mi?.id)return;
  stop();if($('dialog').open)$('dialog').close();
  resetLeg();focusId=id;detail=onRoute(data(id),next)?next:'activity';original=false;setBase();reframe()
 }
 function inspectGroup(group){
  if(group.length===1){focus(group[0].id);return}
  listDialog(group.map(q=>[q.id,q.index,q.order]),true)
 }
 function listDialog(rows=near(),limited=false){
  const author=sheet(),story=author.storyFoes||[];
  const z=section(),whole=isRoute()&&scope()==='floor',byArea=!!z&&scope()==='zone';
  const arc=[0];
  for(let k=1;k<author.path.length;k++)arc.push(arc.at(-1)+dist(author.path[k-1],author.path[k]));
  const triggers=rows.some(row=>data(row[0]).areas.trip?.length);
  const list=rows.map(([id,n,f],j)=>{
   const e=data(id);
   const location=desc(e,n);
   const tag=author.tags.reduce((best,t)=>{
    const f0=arc[t.i]/arc.at(-1);
    return Math.abs(f0-f)<best.diff?{label:t.label,diff:Math.abs(f0-f)}:best
   },{label:'',diff:Infinity});
   const extra=e.rising?'可能起身':e.under?'铁网下方':e.crawl?'匍匐出没':e.manual?'条件触发':'场景记录';
   const where=parts()?.find(a=>a.ids.includes(id));
   const detail=note(id,false);
   const descr=z||whole?(where?where.title:'全图记录')+(detail?' · '+detail:''):(isRoute()&&Number.isFinite(f)?'约 '+Math.round(f*100)+'% · '+tag.label+(detail?' · '+detail:''):detail);
   return '<button class="trackEntry" data-target="'+id+'" data-species="'+esc(e.name)+'"><i>'+pad(j+1)+'</i><div><b>'+esc(e.name)+'</b><small>'+location+' · '+extra+'</small><small class="atStop">'+esc(descr)+'</small></div><em>'+Object.keys(names).filter(k=>k!=='activity'&&onRoute(e,k)).map(k=>names[k]).join(' · ')+'</em><strong>›</strong></button>'
  }).join('');
  const kinds=[...new Set(rows.map(r=>data(r[0]).name))];
  const storyHtml=story.map(([a,b])=>'<p class="beat"><b>'+esc(a)+'</b>　'+esc(b)+' · 剧情提示</p>').join('');
  const head=byArea?z.title+' · 敌情':whole?'全图配置':'沿线敌情';
  const help=!whole&&!byArea&&author.encounterHelp?author.encounterHelp:z||whole?(whole?'列出本张图的全部配置，包括支路、条件事件及未开启自动刷新的记录。':byArea?
    z.hint+' 播放、拖动进度条或选择路段时自动切换。':'各区沿线提示按顺序汇总，实际遭遇随触发条件和走法变化。'):
    '下方按路线顺序列出可能的遭遇。选择单条查看其活动点和触发范围。多个配置点可能对应同一位首领。';
  openDialog(limited?'此处的敌情':head, '<div class="riskPanel">'+
    (limited?'':'<div class="regionTabs">'+(z?'<button data-layer="zone">跟随进度</button><button data-layer="near">整段沿线</button><button data-layer="floor">全图配置</button>':'<button data-layer="near">仅沿线</button><button data-layer="floor">全图显示</button>')+(triggers?'<button data-layer="trip">触发区</button>':'')+'<button data-layer="off">隐藏敌人</button></div>')+
    '<p class="note">'+esc(help)+'</p>'+
    (z&&!rows.length?'<p class="emptyRisk">本区暂无确认的主路遭遇点。绕路、引怪或触发事件仍可能遇敌。</p>':'')+
    (storyHtml&&!limited?storyHtml:'')+
    (kinds.length>1?'<div class="species"><button data-filter="all">全部</button>'+kinds.map(s=>'<button data-filter="'+esc(s)+'">'+esc(s)+'</button>').join('')+'</div>':'')+
    '<div class="riskRows">'+list+'</div></div>');
  const box=$('content');
  const filter=key=>{
   box.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(key===b.dataset.filter)));
   box.querySelectorAll('[data-target]').forEach(b=>b.hidden=key!=='all'&&key!==b.dataset.species)
  };
  filter('all');
  box.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>filter(b.dataset.filter));
  box.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>focus(b.dataset.target));
  box.querySelectorAll('[data-layer]').forEach(b=>{
    b.setAttribute('aria-pressed',String((state.riskLayer==='off'?'off':state.riskLayer==='trip'&&triggers?'trip':scope())===(b.dataset.layer==='near'?'route':b.dataset.layer)));
    b.onclick=()=>{const layer=b.dataset.layer;
     setScope(layer==='floor'?'floor':layer==='zone'?'zone':'route');
     state.riskLayer=['off','trip'].includes(layer)?layer:'near';
     if(state.riskLayer!=='off')state.hiddenIcons=state.hiddenIcons.filter(k=>!Object.values(D.field.enemyTypes).includes(k));
     reset();$('dialog').close();persist();
     if(z)draw();else{resetLeg();fit()}
    }
  })
 }

 function render(forFloor){
  if(focusId){drawLinked(focusId);return}
  if(!forFloor&&state.riskLayer==='off')return;
  const [w,h]=dims();
  if(forFloor){
   for(const p of items.filter(p=>p.map===mi.id)){
    const [x,y]=screen(p.xy);
    if(x<0||x>w||y<0||y>h)continue;
    const g=glyph(x,y,p.enc,0,p===selected?.97:.65);
    if(g)g.dataset.kind='enemy'
   }
   return
  }
  const seen=new Set();
  for(const [id,k,order,related=[]]of near()){
   const e=data(id),p=MapIcons.enc(id);
   if(!p||state.hiddenIcons.includes(p.symbol))continue;
   if(state.riskLayer==='trip')for(const a of e.areas.trip||[]){
    const sig=a.points.join();if(seen.has(sig))continue;seen.add(sig);drawArea(a,'trip',true)
   }

  }
 }
 function bind(){
  if(!['near','off','trip'].includes(state.riskLayer))state.riskLayer='near';
  if(!['zone','route','floor'].includes(state.stageEnemyScope))state.stageEnemyScope='route';
  // 5.0.2 persisted 'zone' even when the user never touched the filter.
  const oldDefault=state.valeEnemyScope==='zone'&&!state.valeScopeChosen;
  if(oldDefault||!['zone','route','floor'].includes(state.valeEnemyScope))state.valeEnemyScope=defaultValeScope;
  $('intel').onclick=()=>listDialog();
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&focusId){reset();fit(!isRoute())}})
 }
 return {reset,clearPreview,controls,bind,section,sectionControl,scope,setScope,near,note,route:()=>render(false),floor:()=>render(true),focus,focusID:()=>focusId,focused:()=>!!focusId,reframe}
})();
