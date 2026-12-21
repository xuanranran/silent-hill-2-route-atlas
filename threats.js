'use strict';
// Coordinates use the same 800-unit registration as the route. A location
// symbol is screen-sized. Area outlines always use projected map vertices.
const EncounterLayer=(()=>{
 const ink='#8b1b1b',fill='#ab271b';
 let focusId='',detail='activity';
 const names={activity:'出没点',trip:'触发区',spawn:'刷新区',chase:'追击区',work:'行动范围'};
 const data=id=>D.encounters[id];
 const location=(enemy,pos)=>pos?enemy.pts[pos-1]:enemy.at;
 const toScreen=pt=>screen([pt[0]*units,pt[1]*units]);
 const desc=(e,n)=>n?(e.pts[n-1][2]?'伏击位':'活动点'):'刷出点';
 const near=()=>sheet().foes||[];
 const recordAt=location;
 function reset(){focusId='';detail='activity';$('threatFocus').hidden=true;delete $('threatFocus').dataset.key}
 function controls(){
  const b=$('intel');b.hidden=original||!isRoute()||(!near().length&&!sheet().storyFoes);
  if(original||!focusId)$('threatFocus').hidden=true;
  if(!b.hidden){
   const caption=state.riskLayer==='off'?'敌情已隐藏':near().length?'敌情 '+near().length:'剧情遭遇';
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
  return MapIcons.mark($('threats'),p.symbol,x,y,scale*.44,p,{index})
 }
 function drawLinked(id){
  const enemy=data(id),menu=$('threatFocus');
  const list=enemy.areas[detail]||[];
  for(const a of list)drawArea(a,detail,true);
  const [w,h]=dims();const anchors=[enemy.at,...enemy.pts];
  anchors.forEach((p,k)=>{
   const [x,y]=toScreen(p);
   if(x<0||x>w||y<0||y>h)return;
   if(k&&detail!=='activity')return;
   glyph(x,y,id,k,.92)
  });
  const caption=detail==='activity'?'轮廓是刷出点。实心三角标出埋伏位置，空心菱形标出其他活动位置。':
    (list.some(a=>a.kind==='bound')?'虚线是组件尺寸外框，游戏文件未指定完整形状。':'实线按游戏组件的形状和朝向投影。')+
    ({trip:'进入后可能启动刷新事件。',spawn:'用于刷新判定。',chase:'用于追击判定。',work:'对应行动点的配置。'}[detail]||'')+
    (list.some(a=>!a.instance)?' 含继承值。':'');
  menu.hidden=false;
  const key=id+':'+detail;
  if(menu.dataset.key!==key){
   menu.dataset.key=key;
   menu.innerHTML='<div><b>'+esc(enemy.name)+'</b><button id="leaveThreat" aria-label="关闭敌情定位">×</button></div>'+
    '<div class="regionTabs">'+Object.keys(names).filter(t=>t==='activity'||enemy.areas[t]?.length).map(t=>
     '<button data-zone="'+t+'" aria-pressed="'+(detail===t)+'">'+names[t]+'</button>').join('')+'</div>'+
    '<p>'+esc(caption)+'</p>';
   $('leaveThreat').onclick=()=>{reset();fit(!isRoute())};
   menu.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>focus(id,b.dataset.zone))
  }
 }
 function reframe(){
  const e=data(focusId);if(!e||!mi||e.map!==mi.id){reset();fit(!isRoute());return}
  const pts=detail==='activity'?[e.at,...e.pts]:[e.at,...e.areas[detail].flatMap(a=>a.points)];
  const xx=pts.map(p=>p[0]*units),yy=pts.map(p=>p[1]*units);
  const [w,h]=dims(),l=Math.min(...xx),r=Math.max(...xx),t=Math.min(...yy),b=Math.max(...yy);
  const room=Math.max(110,h-145),desired=Math.max((r-l)/(.72*w),(b-t)/(.72*room),110/Math.min(w,room));
  zoom=Math.max(1,Math.min(18,Math.max(2048/w,mi.height/h)/desired));
  const projected=Math.max(2048/w,mi.height/h)/zoom;
  center=[(l+r)/2,(t+b)/2+Math.min(61,h*.16)*projected];draw()
 }
 function focus(id,next='activity'){
  if(!data(id)||data(id).map!==mi?.id)return;
  stop();if($('dialog').open)$('dialog').close();
  resetLeg();focusId=id;detail=data(id).areas[next]?.length?next:'activity';original=false;setBase();reframe()
 }
 function inspectGroup(group){
  if(group.length===1){focus(group[0].id);return}
  listDialog(group.map(q=>[q.id,q.index,q.order]),true)
 }
 function listDialog(rows=near(),limited=false){
  const author=sheet(),story=author.storyFoes||[];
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
   return '<button class="trackEntry" data-target="'+id+'" data-species="'+esc(e.name)+'"><i>'+pad(j+1)+'</i><div><b>'+esc(e.name)+'</b><small>'+location+' · '+extra+'</small><small class="atStop">'+(isRoute()&&Number.isFinite(f)?'约 '+Math.round(f*100)+'% · '+esc(tag.label):'')+'</small></div><em>'+Object.keys(names).filter(k=>e.areas[k]).map(k=>names[k]).join(' · ')+'</em><strong>›</strong></button>'
  }).join('');
  const kinds=[...new Set(rows.map(r=>data(r[0]).name))];
  const storyHtml=story.map(([a,b])=>'<p class="beat"><b>'+esc(a)+'</b>　'+esc(b)+' · 剧情提示</p>').join('');
  openDialog(limited?'此处的敌情':'沿线敌情', '<div class="riskPanel">'+
    (limited?'':'<div class="regionTabs"><button data-layer="near">仅沿线</button><button data-layer="floor">全图显示</button>'+(triggers?'<button data-layer="trip">触发区</button>':'')+'<button data-layer="off">隐藏敌人</button></div>')+
    '<p class="note">下方按路线顺序列出可能的遭遇。选择单条查看其活动点和触发范围。多个配置点可能对应同一位首领。</p>'+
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
    b.setAttribute('aria-pressed',String((state.riskLayer==='off'?'off':state.riskLayer==='trip'&&triggers?'trip':state.enemyScope)===(b.dataset.layer==='near'?'route':b.dataset.layer)));
    b.onclick=()=>{state.enemyScope=b.dataset.layer==='floor'?'floor':'route';state.riskLayer=b.dataset.layer==='floor'?'near':b.dataset.layer;if(state.riskLayer!=='off')state.hiddenIcons=state.hiddenIcons.filter(k=>!Object.values(D.field.enemyTypes).includes(k));resetLeg();reset();$('dialog').close();persist();fit()}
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
  $('intel').onclick=()=>listDialog();
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&focusId){reset();fit(!isRoute())}})
 }
 return {reset,controls,bind,route:()=>render(false),floor:()=>render(true),focus,focused:()=>!!focusId,reframe}
})();
