'use strict';
// A visit describes this particular pass through a building. The left column is
// a route vertex, the right one a step in the surveyed plan. Exit trips may run
// in reverse and a staircase can lead to a different drawing of the same floor.
const RoomNav=(()=>{
 const atlas=window.BOOK,all=window.ROOMS,sites=new Map(all.map(b=>[b.id,b]));
 const cube=atlas.cubeRooms;
 const order={
  CityEast:['flower','gate','martin','martinSt','coffee','bar','bigjay','pet','market','music','sanders','burger','rv','saul','car','katz'],
  CityWest:['bluestairs','park','jack','garage','bowl','flight','roadend','motel','baldwin','doghouse','heaven','moon','theater'],
  CityWestOW:['saveOW','lakeside'],CityEastOW:['rvOW','burgOW','barOW','laundry','lost','tunnel'],
  night:['parkNight','motelNight','bowl']
 };
 const titles={
  martin:'马丁街住宅',martinSt:'马丁街',coffee:'德克萨斯咖啡馆',pet:'宠物中心',rv:'索尔街房车',rvOW:'房车',
  laundry:'洗衣店',saveOW:'车库与存档室',lakeside:'湖畔餐厅',baldwin:'鲍德温门廊',motelNight:'杰克旅馆',
  katz:'林边公寓门前',sanders:'桑德斯街',car:'酒吧后巷',lost:'街口车辆',tunnel:'北侧隧道',bluestairs:'蓝溪停车场',
  park:'瑰水公园',parkNight:'瑰水公园',jack:'加油站后院',flight:'卡罗尔街旧门',roadend:'大道西端',doghouse:'犬舍后院'
 };
 const separate={pet:['宠物中心','珠宝店'],martinSt:['马丁街血迹','马丁街字条'],katz:['林边公寓门前','卡茨街西端'],sanders:['街边橱窗','桑德斯街卡车']};
 const names={
  CityEast:{'尼利酒吧':'bar','妙乐唱片店':'music','欢乐汉堡店':'burger','德克萨斯咖啡馆':'coffee','大市场':'market','大杰咖啡馆':'bigjay','索尔街公寓':'saul','林边公寓':'katz'},
  CityWest:{'瑰水公园':'park','杰克旅馆':'motel','白日梦剧院':'theater','鲍德温庄园':'baldwin','天堂夜总会':'heaven','皮特保龄球馆':'bowl','蓝溪公寓':'bluestairs','月光树林':'moon','奥坦提斯加油站':'jack'},
  CityWestOW:{'湖畔餐厅':'lakeside'},CityEastOW:{'尼利酒吧':'barOW','欢乐汉堡店':'burgOW'},
  night:{'瑰水公园':'parkNight','杰克旅馆':'motelNight','皮特保龄球馆':'bowl'}
 };
 const nameOf=(b,i=0)=>separate[b.id]?.[i]||titles[b.id]||b.name;
 const key=v=>v.b.id+'/'+v.i;
 const visit=(id,i,start,label,anchors,sequence)=>{
  const b=sites.get(id),f=b.floors[i];
  return {b,i,start,label:label||nameOf(b,i),anchors,sequence:sequence||f.steps.map((_,j)=>j)}
 };
 const stops={
  5:[visit('flower',0,0,'',[[1,0]]),visit('martin',0,5,'车库与住宅',[[10,0],[16,0],[19,1],[20,2]],[0,1,2])],
  6:[visit('martin',0,0,'马丁街住宅',[[0,2],[7,3],[8,4],[12,6],[15,7]],[2,3,4,5,6,7]),
     visit('martinSt',0,17,'街口血迹',[[20,1]]),visit('martinSt',1,21,'字条与存档',[[21,0],[22,2]]),
     visit('coffee',0,24,'咖啡馆',[[28,0],[30,1]],[0,1])],
  7:[visit('coffee',0,0,'咖啡馆',[[0,1]],[1,0]),visit('bar',0,6,'尼利酒吧',[[9,0],[12,2],[15,3]])],
  8:[visit('bar',0,0,'酒吧出门',[[0,3],[2,0]],[3,0]),visit('music',0,5,'妙乐唱片店',[[7,0],[8,1],[12,2],[13,3]])],
  9:[visit('music',0,0,'离开唱片店',[[0,3],[1,2],[6,0]],[3,2,0]),visit('saul',0,9,'索尔街公寓 1F',[[12,0],[15,1],[21,2],[23,3]],[0,1,2,3])],
  10:[visit('saul',0,0,'公寓 1F',[[0,3],[2,4],[6,5]],[3,4,5]),
      visit('saul',1,7,'2F',[[7,0],[10,1],[12,2],[18,3],[22,4],[27,5],[29,6],[30,7]]),
      visit('saul',2,31,'3F',[[31,0],[33,1],[39,2],[40,3],[44,4],[48,5],[55,6]]),
      visit('saul',3,56,'后院',[[56,0],[59,1]]),visit('bar',0,61,'尼利酒吧',[[65,0],[68,2],[71,3]],[0,2,3])],
  11:[visit('bar',0,0,'酒吧大厅',[[0,3]],[3]),visit('bar',1,3,'后屋',[[3,0],[6,1],[9,2],[13,3],[15,4]]),
      visit('car',0,16,'后巷取钥匙',[[19,0],[22,1],[24,2]]),visit('katz',0,28,'林边公寓门前',[[30,1]])],
  34:[visit('bluestairs',0,0,'蓝溪停车场',[[0,0],[6,2]]),visit('park',0,15,'瑰水公园',[[17,0],[24,0],[36,2]])],
  35:[visit('motel',0,0,'旅馆接待处',[[0,0],[2,1],[6,2],[10,3]]),
      visit('motel',1,11,'108 与 107',[[11,0],[12,1],[16,2],[19,3],[26,4]]),
      visit('motel',2,28,'回接待处',[[28,0],[31,1],[35,2],[40,3]])],
  36:[visit('heaven',0,0,'夜总会后门',[[47,0],[48,1],[52,2],[55,3],[62,4]]),
      visit('heaven',1,63,'舞厅',[[63,0],[70,1],[72,2]],[0,1,2])],
  37:[visit('heaven',1,0,'夜总会',[[0,2],[4,3]],[2,3]),visit('moon',0,10,'月光树林',[[14,0],[19,1]]),
      visit('theater',0,25,'影厅',[[30,0],[35,1],[43,2],[45,3],[47,4],[50,5],[56,6],[58,7]]),
      visit('theater',1,59,'放映层',[[59,0],[66,1],[71,2],[73,3],[75,4],[81,5]]),
      visit('theater',2,82,'大厅',[[82,0],[84,1],[90,1]])],
  69:[visit('saveOW',0,0,'车库与存档室',[[12,0],[17,1],[19,2],[24,3]]),
      visit('lakeside',0,25,'湖畔餐厅',[[29,0],[32,1],[36,2]])],
  70:[visit('rvOW',0,0,'房车',[[0,0],[4,1],[5,2]]),
      visit('burgOW',0,7,'欢乐汉堡店',[[12,0],[17,1],[20,2],[26,3],[28,4]]),
      visit('barOW',0,35,'尼利酒吧',[[37,0],[40,1],[44,2],[46,3],[51,4]]),
      visit('laundry',0,55,'洗衣店与电话亭',[[58,0],[61,1],[66,2],[70,3],[73,4],[77,5],[78,5]])],
  71:[visit('laundry',0,0,'电话亭',[[0,5]],[5]),visit('tunnel',0,2,'北侧隧道',[[2,0],[8,1],[10,1],[13,2],[16,3]])],
  72:[visit('parkNight',0,0,'瑰水公园',[[4,0],[15,1],[18,2],[28,3]]),
      visit('motelNight',0,30,'旅馆停车场',[[31,0],[33,1]],[0,1]),
      visit('bowl',0,41,'保龄球馆',[[55,0],[61,1],[66,2],[67,3]])]
 };
 const visitsFor=n=>stops[n]||[];
 const garageVisits=[visit('jack',0,0,'加油站后院',[[11,0],[14,1]]),visit('garage',0,28,'千斤顶车库',[[38,0],[40,0],[44,1]])];
 const route=()=>isRoute()&&!state.part?(sheet().side?garageVisits:visitsFor(state.i+1)):[];
 // Only join consecutive sheets if their surveyed transition is the same place.
 function adjoining(by){
  if(sheet().side)return null;
  const current=route(),other=visitsFor(stageNo()+by);
  if(!current.length||!other.length)return null;
  const from=by<0?current[0]:current.at(-1),to=by<0?other.at(-1):other[0];
  if(key(from)!==key(to))return null;
  return {stop:to,n:stageNo()+by}
 }
 const mapGroup=()=>MapIcons.visit(mi)?'night':mi?.id;
 function entries(group=mapGroup()){
  return (order[group]||[]).flatMap(id=>{
   const b=sites.get(id);
   return (separate[id]||[null]).map((_,i)=>({b,i,label:nameOf(b,i)}))
  })
 }
 // The step binding is authoritative where the route includes a close-up.
 // For stretches with no numbered step, follow the door, stair or save event.
 function at(vertex,explicit){
  const list=route();
  if(!list.length)return null;
  const direct=explicit?.room;
  if(direct)return {b:sites.get(direct[0]),i:direct[1],j:direct[2]};
  let v=list[0];
  for(const t of list)if(vertex>=t.start)v=t;
  let j=v.sequence[0];
  for(const [ix,s]of v.anchors)if(vertex>=ix)j=s;
  return {b:v.b,i:v.i,j}
 }
 function link(j){
  if(!route().length)return null;
  const t=sheet().tags[j];
  if(!t)return null;
  if(t.room)return at(t.i,t);
  const v=route().find(s=>s.anchors.some(pair=>pair[0]===t.i));
  if(!v)return null;
  return {b:v.b,i:v.i,j:v.anchors.find(x=>x[0]===t.i)[1]}
 }
 function current(vertex){
  if(!route().length)return null;
  if(leg!==null)return link(leg)||at(sheet().tags[leg].i);
  const hold=RouteStops.active();
  if(hold!==null&&sheet().stops?.[hold])return at(sheet().stops[hold].i);
  if(vertex==null){
   const end=segments?.at(-1);
   vertex=fraction<=.00001||!end?0:RouteFlow.pose(segments,(end.start+end.len)*fraction).edge.source
  }
  const zone=EncounterLayer.section();
  if(EncounterLayer.scope()==='zone'&&zone?.room){
   const v=route().find(t=>t.b.id===zone.room);
   if(!v)return {b:sites.get(zone.room),i:0};
   const a=at(vertex);
   if(v.b!==a.b)return {b:v.b,i:v.i,j:v.sequence[0]}
  }
  return at(vertex)
 }
 function destination(v){
  const now=current();
  const same=q=>q.b.id===v.b.id&&(!separate[v.b.id]||q.i===v.i);
  if(now&&same(now))return now;
  const t=route().find(same);
  return t?{b:t.b,i:t.i,j:t.sequence[0]}:v
 }
 function direct(v){
  const now=current();
  return now&&key(now)===key(v)?now:{b:v.b,i:v.i,j:v.sequence?.[0]}
 }
 function sorted(group){
  const first=route().map(v=>v.b.id);
  return [...new Set([...first,...(order[group]||[])])].map(k=>sites.get(k)).filter(q=>q&&(group==='night'?q.stages.includes(72)||isRoute()&&sheet().side&&['jack','garage'].includes(q.id):q.mid===group&&!q.visitOnly))
 }
 // Only the current leg of a repeat visit belongs in the stepper. Keep
 // the full survey available under “整层步骤” and keep its link IDs stable.
 const copy={
  '5-martin':{note:'钻过卷帘门，穿墙缝进住宅，先到红色方块存档。'},
  '6-martin':{note:'从存档点进入首战房，拿收音机。穿过北间后从西侧窗户翻出去。'},
  '6-coffee':{note:'先从卡茨街进店，走进收银台内侧拿硬币。'},
  '7-coffee':{note:'从收银机沿原路回到卡茨街，再向西走。',labels:{1:'收银机旁出发',0:'原门回到卡茨街'}},
  '7-bar':{note:'第一次进酒吧，先读吧台字条、存档，揭开点唱机上的布。',labels:{3:'取半张唱片'}},
  '8-bar':{note:'拿到半张唱片后，从点唱机沿吧台南侧走回街角斜门。',labels:{3:'从点唱机出发',0:'由斜门离开酒吧'}},
  '9-music':{note:'拿齐唱片和胶水后，翻回前厅，从临街的门离开。',labels:{3:'从后屋出发',2:'翻回前厅',0:'回到尼利街'}},
  '9-saul':{note:'从正门进入，移开柜子进办公室。读桌上的小字条，再拿 5 室钥匙。'},
  '10-saul':{note:'从拿到 5 室钥匙的位置出发，从里面开门，回楼梯间上二楼。',labels:{3:'从办公室出发'}},
  '10-bar':{note:'从街角斜门返回，先到吧台存档。把两半唱片粘好，放入按钮和硬币，选 C 和 2。',labels:{3:'修好自动点唱机'}},
  '11-bar':{note:'点唱机吐出钥匙。沿吧台南侧回到西边的小门，开门进后屋。',labels:{3:'取尼利酒吧钥匙'}},
  '36-heaven':{note:'从更衣室进舞厅，到东墙红色方块存档，再触发剧情。'},
  '37-heaven':{note:'从舞厅出发，经北侧长廊走前门离开夜总会。',labels:{2:'从舞厅出发'}},
  '71-laundry':{note:'从电话亭取走扳手后，沿尼利街向北走。',labels:{5:'电话亭取扳手'}},
  '72-motelNight':{note:'沿内森大道到停车场，在车尾存档。106 室是可选支路。'}
 };
 function plan(v,n=stageNo()){
  const f=v.b.floors[v.i],seq=v.sequence;
  const meta=copy[n+'-'+v.b.id];
  const custom=meta&&(v.b.id!=='saul'||v.i===0)&&(v.b.id!=='bar'||v.i===0)&&(v.b.id!=='heaven'||v.i===1)?meta:null;
  if(!custom&&seq.length===f.steps.length&&seq.every((j,i)=>i===j))return f;
  const steps=seq.map(id=>{
   const t=f.steps[id],name=custom?.labels?.[id];
   return name?{...t,name,note:custom.note}:t
  });
  const line=f.lines.find(q=>!q[0])?.[1]||[];
  const find=pt=>line.findIndex(a=>dist(pt,a)<1);
  const a=find(steps[0].xy),b=find(steps.at(-1).xy);
  let lines=f.lines;
  if(a>=0&&b>=0){
   let path=line.slice(Math.min(a,b),Math.max(a,b)+1);
   if(a>b)path.reverse();
   if(n===8&&v.b.id==='bar')path=[line[8],line[7],line[6],line[1],line[0]];
   lines=path.length>=2?[[0,path]]:[]
  }
  return {...f,steps,lines,note:custom?.note||f.note}
 }
 function mainStep(v,index){
  if(!isRoute())return null;
  const candidates=sheet().tags.map((tag,j)=>[link(j),j]).filter(([a])=>a&&key(a)===key(v));
  candidates.sort(([a],[b])=>Math.abs(a.j-index)-Math.abs(b.j-index));
  if(!candidates.length)return null;
  return candidates[0][1]
 }


 const outline='M3 18h14M5 18V3h10v15M5 3l7 2v13M10 11v1';
 function button(g,v,name){
  const f=v.b.floors[v.i],label='打开'+name+' · '+f.name+' · '+f.steps[v.j].name;
  SvgFrame.text(el('title',{},g),label);
  clickable(g,label,()=>RoomGuide.enter(v));
  g.dataset.openRoom=key(v);g.dataset.roomStep=v.j;g.setAttribute('aria-haspopup','dialog')
 }
 function door(g,x,y,sz,color){
  el('path',{d:outline,transform:'translate('+x+' '+y+') scale('+(sz/20)+')',stroke:color,fill:'none',
    'stroke-linecap':'round','stroke-linejoin':'round','stroke-width':1.9,'pointer-events':'none'},g)
 }
 function callout(v,x,y,w,h,col){
  const g=el('g',{transform:'translate('+(x+w-h)+' '+y+')',class:'roomDoor click'},$('pins'));
  el('rect',{x:0,y:0,width:h,height:h,rx:4,fill:'transparent'},g);
  el('path',{d:'M0 4V'+(h-4),stroke:col[0],'stroke-opacity':.42},g);
  door(g,3,3,h-6,col[0]);
  button(g,v,v.b.name);return g
 }
 let picker=null,navKey='',lastSpot='',activeKey='',lastRow='';
 let source=[];
 const shown=()=>!!mi&&!original&&(isRoute()||MapIcons.full());
 const groupKey=()=>shown()&&order[mapGroup()]?mapGroup():'';
 function listForStrip(){
  if(!shown())return [];
  if(mi.id===cube?.mid){
   const floors=MapIcons.full()?[0,1,2]:state.part&&stageNo()===92?[0]:state.part&&stageNo()===100?[1,2]:[];
   return floors.map(i=>({b:cube,i,label:cube.floors[i].name}))
  }
  return picker||MapIcons.full()?entries():route()
 }
 function stageNo(){return state.i+1}
 function buildStrip(){
  const k=shown()?[state.mode,state.i,state.part,mi.id,mapGroup(),sheet().side,!!picker].join(':'):'';
  if(k===navKey)return;
  navKey=k;lastSpot='';activeKey='';lastRow='';
  const host=$('roomStrip'),track=$('roomTrack'),pick=$('pickRooms');
  source=listForStrip();
  host.hidden=!source.length;
  track.replaceChildren();
  if(host.hidden)return;
  const hub=mi.id===cube?.mid;
  const catalog=!!picker||MapIcons.full();
  pick.hidden=hub;pick.setAttribute('aria-pressed',String(!!picker));
  pick.lastElementChild.textContent=picker?'返回地图':'图上选点';
  $('stripTitle').textContent=hub?'补给房':catalog?'本图 '+source.length+' 处':'沿途详图';
  track.setAttribute('aria-label',hub?'魔方补给支路':catalog?'可查看的建筑与局部图':'按主线经过顺序查看室内图与局部图');
  for(const [j,v]of source.entries()){
   if(j&&!catalog&&!hub){
    const sep=document.createElement('span');sep.className='roomChevron';sep.setAttribute('aria-hidden','true');sep.textContent='›';track.append(sep)
   }
   const b=document.createElement('button');
   b.type='button';b.dataset.venue=key(v);b.setAttribute('aria-haspopup','dialog');
   b.textContent=v.label;
   const compact=({burger:'汉堡店',burgOW:'汉堡店',barOW:'酒吧',laundry:'洗衣店',martin:'住宅',martinSt:v.i?'存档':'血迹',heaven:'夜总会',moon:'树林',katz:'公寓门前',car:'后巷'})[v.b.id];
   if(!catalog&&source.length>=4&&compact&&v.label.length>compact.length){
    b.replaceChildren();
    const normal=document.createElement('span');normal.className='longVenue';normal.textContent=v.label;
    const short=document.createElement('span');short.className='shortVenue';short.textContent=compact;
    b.append(normal,short)
   }
   b.title='查看'+v.b.name+' · '+v.b.floors[v.i].name;
   b.setAttribute('aria-label',b.title);
   b.onclick=()=>RoomGuide.enter(catalog?destination(v):direct(v));
   b.onpointerenter=()=>emphasize(v.b.id);b.onpointerleave=()=>emphasize('');
   b.onfocus=()=>emphasize(v.b.id);b.onblur=()=>emphasize('');
   track.append(b)
  }
  track.scrollLeft=0
 }
 function emphasize(id){
  if(id===lastRow)return;
  lastRow=id;
  for(const a of $('roomAreas').querySelectorAll('[data-site]'))a.classList.toggle('spotlight',a.dataset.site===id)
 }
 function highlight(v){
  const k=v?key(v):'';
  if(activeKey===k)return;
  activeKey=k;
  const track=$('roomTrack');
  for(const b of track.querySelectorAll('[data-venue]')){
   const active=b.dataset.venue===k;
   if(!active){b.removeAttribute('aria-current');continue}
   b.setAttribute('aria-current','step');
   if(track.scrollWidth>track.clientWidth+1){
    const r=b.getBoundingClientRect(),host=track.getBoundingClientRect();
    if(r.right>host.right-3||r.left<host.left+3)track.scrollLeft+=(r.right+r.left-host.left-host.right)/2
   }
  }
 }
 function sync(v){
  buildStrip();
  if(!v){lastSpot='';return}
  const sig=[key(v),v.j,!!picker].join(':');
  if(lastSpot===sig)return;
  lastSpot=sig;
  const btn=$('insideOpen'),floor=v.b.floors[v.i],st=floor.steps[v.j];
  const title=v.b===cube?'补给房':v.b.local?'局部图':'室内图';
  btn.lastChild.textContent=title;
  btn.title='查看'+title+' · '+v.b.name+' · '+floor.name+(st?' · '+st.name:'');
  btn.setAttribute('aria-label',btn.title);
  highlight(picker?null:MapIcons.full()&&v.b!==cube&&!separate[v.b.id]?{b:v.b,i:0}:v)
 }
 function positionAt(vertex){
  if(!route().length||picker||original)return;
  const v=current(vertex);if(v)sync(v)
 }
 function focusOn(venue){
  if(venue.b.id==='garage'&&mapGroup()==='night'&&!picker&&ParkPaths.active()!=='garage'&&!sheet().side){
   ParkPaths.show('garage');return
  }
  const v=destination(venue);RoomGuide.enter(v)
 }
 function markArea(v,ground,printed,match){
  const g=el('g',{class:'click roomHot','data-site':v.b.id,'data-room-floor':match?.plane??v.i,'data-silhouette':match?.key||''},ground);
  // The hit path and its outline come from the same floor as the tile.
  // Only the filled silhouette accepts pointers, never its stroke or name.
  const draw=(p,d,sx,sy)=>{
   const point=screen(p);
   el('path',{d,transform:'translate('+point.join(' ')+') scale('+sx/scale+' '+sy/scale+')',class:'doorShape','pointer-events':'fill','fill-rule':'evenodd','vector-effect':'non-scaling-stroke'},g)
  };
  if(match)draw(match.shape,match.shape[4],1,1);
  else{
   const f=South.plan(v.b,v.i);
   if(f.paper)draw(f.paper,f.foot,mi.scale[0],mi.scale[1])
  }
  if(printed&&!$('map').classList.contains('focusRooms')){
   const [x,y,w,h]=printed;
   if(w>=20&&h>10&&!picker)el('path',{class:'venueLine',d:'M'+x+' '+(y+h+.5)+'h'+w},g)
  }
  const model=Building.supports(v.b.id)&&!picker;
  const label='打开'+nameOf(v.b,v.i)+(model?'整栋立体路线':v.b.local?'局部图':'室内图');
  clickable(g,label,()=>model?Building.open(v.b.id):focusOn(v));
  g.setAttribute('aria-haspopup','dialog');g.setAttribute('tabindex','-1');
  SvgFrame.text(el('title',{},g),label+' · 可拖动缩放')
 }
 function anchor(v){
  const f=South.plan(v.b,v.i),pt=f.steps[Math.floor(f.steps.length/2)]?.xy||[f.w/2,f.h/2];
  return [0,1].map(j=>f.paper[j]+pt[j]*mi.scale[j])
 }
 function drawAreas(){
  const c=groupKey();
  if(!c||!picker&&(leg!==null||EncounterLayer.focused()||RouteStops.spotlight()))return;
  const spots=entries(c),g=$('roomAreas'),[w,h]=dims(),rects={};
  if(!picker&&c==='night'&&South.enabled())spots.push({b:sites.get('garage'),i:0,label:'千斤顶车库'});
  for(const r of inkBounds()){
   const id=names[c]?.[r.title];
   if(id&&r.w>0&&r.h>0)rects[id]=onScreen(r)
  }
  // Put large sites first, then smaller rooms can receive clicks over them.
  const area=v=>v.b.floors[v.i].w*v.b.floors[v.i].h;
  const visible=[];
  for(const v of [...spots].sort((a,b)=>area(b)-area(a))){
   const match=South.contour(v.b,v.i),f=South.plan(v.b,v.i);
   const p=screen(match?.shape||f.paper),x=screen(anchor(v)),r=!v.i&&rects[v.b.id];
   const hit=overlap([0,0,w,h],[p[0],p[1],(match?match.shape[2]:f.w*mi.scale[0])/scale,(match?match.shape[3]:f.h*mi.scale[1])/scale])>0;
   if(hit)markArea(v,g,r,match);
   if(x[0]>=0&&x[0]<=w&&x[1]>=0&&x[1]<=h)visible.push({v,x})
  }
  if(picker)drawPicker(g,visible,w,h)
 }
 const shorten={martin:'马丁街车库',bowl:'保龄球馆',bluestairs:'出口停车场',baldwin:'鲍德温门廊',saveOW:'车库存档室',laundry:'洗衣店',coffee:'德克萨斯咖啡馆',tunnel:'北侧隧道',theater:'白日梦剧院',saul:'索尔街公寓',lost:'卡茨街车辆',rv:'索尔街房车',car:'酒吧后巷'};
 function labelLayout(arr,w,h,ht,fs,style=0){
  const avoid=[[w-55,0,55,101]];
  const result=[],obstacles=[],stack=[],places=arr.map(v=>v.x);
  const crowded=({x:[x,y]})=>places.reduce((s,[a,b])=>s+1/(25+Math.hypot(a-x,b-y)),0);
  const rank=v=>style===1?-v.x[1]:style===2?v.x[1]:-crowded(v);
  const sorted=[...arr].map(v=>({...v,rank:rank(v)})).sort((a,b)=>a.rank-b.rank);
  // Place labels close to their surveyed point. Use a separate leader and
  // preserve the real endpoint when neighbouring buildings share a block.
  for(const {v,x:[x,y]}of sorted){
   const name=shorten[v.b.id]||v.label,main=route().some(q=>q.b===v.b&&(!separate[v.b.id]||v.i===q.i));
   const width=Math.min(w-8,Math.ceil(fs*name.length)+ht+(ht<=27?4:7)),opts=[];
   const push=(l,t)=>{
    l=Math.min(w-width-4,Math.max(4,l));t=Math.min(h-ht-4,Math.max(4,t));
    const r=[l,t,width,ht],ax=Math.max(l,Math.min(l+width,x)),ay=Math.max(t,Math.min(t+ht,y));
    let value=Math.hypot(ax-x,ay-y)+.22*Math.hypot(l+width/2-x,t+ht/2-y);
    for(const ob of avoid)if(overlap(r,ob,2))return;
    for(const other of obstacles)if(overlap(r,other,3))return;
    for(const [p,q]of stack){
     if(crossesBox(p,q,r))value+=65
    }
    for(const ob of obstacles)if(crossesBox([x,y],[ax,ay],ob))value+=85;
    for(const [a,b]of places)if(a>l-4&&a<l+width+4&&b>t-4&&b<t+ht+4)value+=55;
    opts.push([value,r,[ax,ay]])
   };
   for(let k=0;k<10;k++){
    const len=10+k*(ht+4);
    for(const sx of [-1,1])for(const dy of [0,-.5,.5,-1,1]){
     push(x+sx*len-(sx<0?width:0),y+dy*len-ht/2);
     push(x+dy*len-width/2,y+sx*len-(sx<0?ht:0))
    }
    if(opts.some(q=>q[0]<len+ht*.85))break
   }
   if(!opts.length)for(let t=5;t<=h-ht-3;t+=5)for(let l=4;l<=w-width-3;l+=7)push(l,t);
   if(!opts.length)return null;
   const [,rect,end]=opts.sort((a,b)=>a[0]-b[0])[0];
   const [l,t]=rect;obstacles.push(rect);stack.push([[x,y],end]);
   result.push({v,main,name,x,y,l,t,width,end,ht,fs})
  }
  return result
 }
 // A last-resort, screen-space grid gives every venue a labelled target
 // even where the camera is too small to place the longer names freely.
 function compactLayout(arr,w,h){
  const cols=Math.max(2,Math.floor((w-8)/125)),rows=Math.ceil(arr.length/cols);
  const ht=Math.max(20,Math.min(28,Math.floor((h-8)/rows)-4)),gap=(h-rows*ht)/(rows+1);
  const sorted=arr.slice().sort((a,b)=>a.x[1]-b.x[1]),result=[];
  for(let j=0;j<rows;j++){
   const top=gap+j*(ht+gap),space=w-(top<102?60:7);
   const row=sorted.slice(j*cols,(j+1)*cols).sort((a,b)=>a.x[0]-b.x[0]);
   row.forEach(({v,x:[x,y]},i)=>{
    const name=shorten[v.b.id]||v.label,main=route().some(q=>q.b===v.b&&(!separate[v.b.id]||v.i===q.i));
    const slot=space/cols,fs=Math.min(12,Math.floor((slot-ht-9)/name.length));
    const width=Math.min(slot-4,fs*name.length+ht+5);
    const l=6+i*slot+(i?slot-4-width:0);
    const end=[Math.max(l,Math.min(l+width,x)),Math.max(top,Math.min(top+ht,y))];
    result.push({v,main,name,x,y,l,t:top,width,end,ht,fs})
   })
  }
  return result
 }
 function drawPicker(ground,arr,w,h){
  const small=w<570,lines=el('g',{'pointer-events':'none'},ground);
  const dense=arr.length>16&&w*h<156000;
  let layout=labelLayout(arr,w,h,dense?27:small?30:34,dense?11:small?12:14);
  if(dense){
   const score=a=>a?a.reduce((total,v)=>{
    const length=dist(v.end,[v.x,v.y]);
    const crossings=a.filter(b=>b!==v&&crossesBox([v.x,v.y],v.end,[b.l,b.t,b.width,b.ht])).length;
    return total+length+Math.max(0,length-70)*4+crossings*115
   },0):Infinity;
   let value=score(layout);
   for(const variant of [1,2]){
    if(value<430)break;
    const alt=labelLayout(arr,w,h,27,11,variant),cost=score(alt);
    if(cost<value){layout=alt;value=cost}
   }
  }
  layout=layout||labelLayout(arr,w,h,25,11)||compactLayout(arr,w,h);
  for(const {v,main,name,x,y,l,t,width,end,ht,fs}of layout){
   for(const [stroke,size]of [['#fff8e2',3.2],['#254d44',1.35]])el('path',{d:'M'+x+' '+y+'L'+end.join(' '),stroke,'stroke-width':size},lines);
   el('circle',{cx:x,cy:y,r:3.6,stroke:'#fffbe9','stroke-width':1.35,fill:'#144236'},lines);
   const card=el('g',{class:'click roomCard','data-site':v.b.id,'data-room-card':key(v),transform:'translate('+l+' '+t+')'},ground);
   el('rect',{width,height:ht,rx:6,fill:main?'#114638':'#fbf6e8',stroke:main?'#8bf5d5':'#31544d','stroke-width':1.4},card);
   door(card,4,5,ht-10,main?'#9ff6d4':'#226557');
   SvgFrame.text(el('text',{x:ht-1,y:ht/2+1,'font-weight':700,'font-size':fs,fill:main?'#d6fff2':'#193d35','dominant-baseline':'middle'},card),name);
   clickable(card,'打开'+v.label,()=>focusOn(v));card.setAttribute('aria-haspopup','dialog')
  }
 }


 function cancel(restore=true){
  if(!picker)return;
  const prev=picker;picker=null;
  document.body.classList.remove('pickingRooms');
  if(!restore)return;
  resetGesture();zoom=prev.zoom;center=prev.center;manualCamera=prev.manual;
  RoomGuide.sync();draw()
 }
 function pick(){
  if(picker){cancel();return}
  if(!groupKey())return;
  stop();resetGesture();
  picker={zoom,center:center.slice(),manual:manualCamera};
  document.body.classList.add('pickingRooms');
  const [w,h]=dims(),coords=entries().map(anchor);
  const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  center=[(l+r)/2,(t+b)/2];manualCamera=true;
  const wanted=Math.max((r-l)/Math.max(160,.72*w),(b-t)/Math.max(150,.69*h),Math.min(570,coords.length*45+90)/Math.min(w,h));
  zoom=Math.max(1,Math.min(16,Math.max(2048/w,mi.height/h)/wanted));
  RoomGuide.sync();draw()
 }
 function bind(){
  $('pickRooms').onclick=pick;
  // No route action should inherit the temporary selection camera.
  document.addEventListener('click',e=>{
   if(!picker||e.target.closest('#map,#roomStrip,.zoom'))return;
   cancel()
  },true);
  document.addEventListener('keydown',e=>{
   if(picker&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();$('pickRooms').focus({preventScroll:true})}
   else if(picker&&['ArrowRight','ArrowLeft',' '].includes(e.key)&&!e.target.closest('button,select,.click'))cancel()
  },true);
  $('roomTrack').addEventListener('wheel',e=>{
   const row=$('roomTrack');
   if(!e.deltaY||e.deltaX||e.ctrlKey||row.scrollWidth<=row.clientWidth)return;
   const before=row.scrollLeft;row.scrollLeft+=e.deltaY;
   if(before!==row.scrollLeft)e.preventDefault()
  },{passive:false});
  window.addEventListener('hashchange',()=>cancel(false))
 }
 return {route,visitsFor,adjoining,entries,key,current,link,mainStep,plan,sorted,sync,positionAt,drawAreas,callout,bind,cancel,picking:()=>!!picker}
})();
