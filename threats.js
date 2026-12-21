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
 // Ring contours follow the recorded coordinates. Padding is only for
 // legibility of the ink. Do not convert symbol size into combat range.
 function drawCluster(group,small){
  const anchors=group.items,all=anchors.flatMap(a=>a.cloud),pts=all.length?all:anchors.map(a=>[a.x,a.y]);
  if(pts.length<=1)return;
  const cx=group.x,cy=group.y;
  // Draw disconnected clusters separately. A long route on one patrol
  // graph is not a license to shade an entire room or a different wing.
  const limit=small?27:39;
  const close=pts.filter(p=>Math.hypot(p[0]-cx,p[1]-cy)<=limit);
  if(close.length<2)return;
  const left=Math.min(...close.map(q=>q[0])),right=Math.max(...close.map(q=>q[0])),top=Math.min(...close.map(q=>q[1])),bottom=Math.max(...close.map(q=>q[1]));
  if(Math.hypot(right-left,bottom-top)<10)return;
  const r=small?6:8;
  const X=(left+right)/2,Y=(top+bottom)/2;
  const a=(right-left)/2+r,b=(bottom-top)/2+r;
  const factor=Math.max(1,...close.map(pt=>Math.hypot((pt[0]-X)/a,(pt[1]-Y)/b)));
  el('ellipse',{cx:X,cy:Y,rx:a*factor,ry:b*factor,stroke:ink,fill,'stroke-dasharray':'4 3','fill-opacity':.05,'stroke-opacity':.8,'stroke-width':1.5,'pointer-events':'none','data-cluster':close.length},$('threats'));
 }
 const hits=()=>isRoute()?near():items.filter(p=>p.map===mi?.id&&p.enc).map(p=>[p.enc,0]);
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
 function ring(x,y,r,name,run,opts={}){
  const g=el('g',{class:'risk-mark click',transform:'translate('+x+' '+y+')','data-risk':opts.id||'story','data-place':opts.index||0},$('threats'));
  el('title',{},g).textContent=name;
  const shape={rx:r,ry:r*1.1,transform:'rotate(-11)',fill,stroke:ink,'stroke-width':1.8,'fill-opacity':.13};
  el('ellipse',{...shape,stroke:'#f8d7b4','stroke-width':3.3,'fill-opacity':0,opacity:.65},g);
  el('ellipse',{...shape,'stroke-dasharray':opts.focus?'none':'5 3'},g);
  if(r>9)el('path',{d:'M'+(-r*.68)+' '+(-r*.74)+' Q'+(r*.24)+' '+(-r*1.58)+' '+(r*.95)+' '+(-r*.46),stroke:ink,fill:'none',opacity:.67,'stroke-width':1.1},g);
  if(opts.small){
   el('path',{d:'M-2 -2L2 2M-2 2L2 -2',stroke:ink,'stroke-width':'1.6','stroke-linecap':'round'},g);
  }else{
   const t=el('text',{x:0,y:0,'font-family':'Body,sans-serif','font-size':r>11?12:10,'font-weight':'bold','text-anchor':'middle','dominant-baseline':'central',fill:ink,stroke:'#f8e1cd','stroke-width':2,'paint-order':'stroke'},g);
   t.textContent=opts.count>1?String(opts.count):opts.glyph||'!';
  }
  if(run)clickable(g,name,run);
  else g.setAttribute('pointer-events','none')
 }
 const letters={'卧躯':'卧','蜘蛛人偶':'蛛','泡泡头护士':'护','护士':'护','爬虫':'虫','曼达林':'曼','三角头':'△','人偶':'偶','血肉之唇':'唇'};
 function drawLinked(id){
  const enemy=data(id),menu=$('threatFocus');
  const list=enemy.areas[detail]||[];
  for(const a of list)drawArea(a,detail,true);
  const [w,h]=dims();const anchors=[enemy.at,...enemy.pts];
  anchors.forEach((p,k)=>{
   const [x,y]=toScreen(p);
   if(x<0||x>w||y<0||y>h)return;
   const place=desc(enemy,k);
   ring(x,y,k?8:13,enemy.name+' · '+place,null,{focus:k===0,glyph:k?p[2]?'伏':'行':letters[enemy.name]||'!',index:k,id})
  });
  const caption=detail==='activity'?'圈出刷出点和行动记录，伏表示伏击位，行表示其他活动点。':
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
    (limited?'':'<div class="regionTabs"><button data-layer="near">出没标记</button><button data-layer="activity">活动分布</button>'+(triggers?'<button data-layer="trip">触发区</button>':'')+'<button data-layer="off">隐藏红圈</button></div>')+
    '<p class="note">红圈标出刷出点和附近活动位置，数字为合并的记录数。选择一条查看游戏配置。实线为已知范围，虚线为点位或尺寸外框，均不表示攻击距离。</p>'+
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
    b.setAttribute('aria-pressed',String((!triggers&&state.riskLayer==='trip'?'near':state.riskLayer)===b.dataset.layer));
    b.onclick=()=>{state.riskLayer=b.dataset.layer;resetLeg();reset();$('dialog').close();persist();fit()}
  })
 }

 function render(forFloor){
  const [w,h]=dims(),small=w<545;
  if(focusId){drawLinked(focusId);return}
  if(!forFloor&&state.riskLayer==='off')return;
  const rows=hits();
  if(!forFloor&&sheet().storyFoes)for(const [label,name]of sheet().storyFoes){
   const at=sheet().tags.find(t=>t.label===label);
   if(at){const [x,y]=toScreen(sheet().path[at.i]);ring(x,y,15,name+' · 剧情提示',()=>listDialog(),{glyph:'!',id:'story'})}
  }
  if(!rows.length)return;
  const groups=[],seen=new Set();
  if(forFloor)rows.sort((a,b)=>Number(b[0]===selected?.enc)-Number(a[0]===selected?.enc));
  const more=[];
  for(const [id,index,order,related=[]] of rows){
   const e=data(id),pos=location(e,index),[x,y]=toScreen(pos);
   if(!forFloor&&state.riskLayer==='trip')for(const a of e.areas.trip||[]){
    const key=a.points.join();
    if(seen.has(key))continue;
    seen.add(key);drawArea(a,'trip',true)
   }
   if(!forFloor&&state.riskLayer==='activity')related.forEach(j=>more.push({id,index:j,order,pt:toScreen(recordAt(e,j)),e}));
   if(x<0||x>w||y<0||y>h)continue;
   const cloud=[[x,y],...related.map(j=>toScreen(recordAt(e,j)))];
   const hit={id,index,order,x,y,e,cloud},r=small?9:11;
   const pack=groups.find(g=>Math.hypot(g.x-x,g.y-y)<r*2+3);
   if(pack)pack.items.push(hit);else groups.push({x,y,items:[hit]})
  }
  const tagged=new Set(),named=[];
  const shown=groups.map(p=>[p.x,p.y]);
  for(const marker of more){
   const [x,y]=marker.pt;
   if(x<0||x>w||y<0||y>h||shown.some(p=>dist(p,marker.pt)<11))continue;
   shown.push(marker.pt);
   ring(x,y,6,marker.e.name+' · '+desc(marker.e,marker.index),()=>focus(marker.id),{small:true,id:marker.id,index:marker.index})
  }
  if(!forFloor&&state.riskLayer==='activity')for(const group of groups)drawCluster(group,small);
  for(const group of groups){
   const {x,y,items:g}=group;
   const e=g[0].e,active=forFloor&&g.some(k=>k.id===selected?.enc);
   const keys=[...new Set(g.map(k=>k.e.name))],summary=keys.join('、')+(g.length>1?' · '+g.length+' 条记录':' · '+desc(e,g[0].index));
   const r=active?14:small?9:11;
   const node=$('threats').childElementCount;
   ring(x,y,r,summary,()=>{
    if(!forFloor||g.length>1)return inspectGroup(g);
    const p=items.find(p=>p.enc===g[0].id);
    if(p)chooseItem(p,true);focus(g[0].id)
   },{id:g[0].id,index:g[0].index,count:g.length,glyph:letters[e.name],focus:active});
   if(forFloor)$('threats').children[node].dataset.kind='enemy';
   if(!forFloor&&keys.length===1&&!tagged.has(e.name)&&!labels.some(q=>overlap(q,[x-r,y-r,2*r,2*r])>0)){
    tagged.add(e.name);named.push(group)
   }
  }
  // Keep the route legible. More labels appear on zoom and every marker
  // remains available through the list, including overlapping encounters.
  const max=small?(labels.length>=6||groups.length>6?0:1):Math.min(3,Math.max(1,Math.floor(w*h/190000)));
  for(const {x,y,items:g}of named.slice(0,max)){
   const before=labels.length,leadCount=$('leaders').childElementCount,pinCount=$('pins').childElementCount;
   const e=g[0].e;
   callout([x,y],e.name+(e.rising?'·可能起身':e.under?'·下方':''),'!','risk',()=>inspectGroup(g));
   const box=labels.at(-1);
   if(labels.length>before&&(labels.slice(0,-1).some(other=>overlap(box,other,2)>0)||points.some(a=>overlap(box,[a[0]-3,a[1]-3,6,6]))||groups.some(q=>overlap(box,[q.x-8,q.y-8,16,16])))){
    labels.pop();guideLines.pop();
    while($('pins').childElementCount>pinCount)$('pins').lastChild.remove();
    while($('leaders').childElementCount>leadCount)$('leaders').lastChild.remove();
   }
  }
 }
 function bind(){
  $('intel').onclick=()=>listDialog();
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&focusId){reset();fit(!isRoute())}})
 }
 function obstaclesForRoute(){
  if(focusId||state.riskLayer==='off')return [];
  const r=dims()[0]<545?10:12;
  return near().map(([id,index])=>{const [x,y]=toScreen(recordAt(data(id),index));return [x-r,y-r,r*2,r*2]})
 }
 return {reset,controls,bind,obstaclesForRoute,route:()=>render(false),floor:()=>render(true),focus,focused:()=>!!focusId,reframe}
})();
