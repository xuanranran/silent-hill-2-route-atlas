'use strict';
// A visit belongs to a particular traversal of a waypoint. The square can
// be mounted on a wall, so use the standing position for the animation.
const RouteStops=(()=>{
 let list=[],next=0,active=null,left=0,span=0,spotlight=false;
 const btn=()=>$('visits'),card=()=>$('visitCard');
 const all=()=>entries.flatMap(e=>(e.page.stops||[]).map((s,j)=>({...e,s,j})));
 function hide(){
  const prior=active;active=null;spotlight=false;left=0;card().hidden=true;btn().classList.remove('here');
  if(prior!==null&&walker&&isRoute()&&!original)position()
 }
 function reset(){
  hide();list=[];next=0;btn().hidden=true
 }
 function seek(){
  const local=spotlight;hide();if(local)fit();next=0;
  while(next<list.length&&list[next].f<fraction-.000001)next++
 }
 function controls(){
  const arr=sheet().stops||[];
  btn().hidden=original||!isRoute()||EncounterLayer.focused();
  if(btn().hidden){if(active!==null){hide();syncLink()}return}
  const watch=arr.some(s=>s.type==='wait');
  btn().classList.toggle('watch',watch);
  const text=arr.length?(watch?'观察 ':'存档 ')+arr.length:'存档顺序';
  if(btn().dataset.text!==text){
   btn().dataset.text=text;
   btn().innerHTML=(watch?'<b aria-hidden="true">Ⅱ</b>':'<img alt="" width="15" height="15" src="'+esc(D.markers.save)+'">')+text;
   btn().setAttribute('aria-label',text+'，查看停留和存档顺序')
  }
 }
 function layout(s,project){
  const end=segments.at(-1),total=end.start+end.len;
  list=(s.stops||[]).map((st,j)=>{
   const edge=segments.find(t=>t.source>st.i),f=st.i===0?0:edge?edge.start/total:1;
   return {...st,j,f,xy:project(st.at)}
  });
  if(active!==null){
   if(list[active]){if(state.dwell!=='notify'||!running)fraction=list[active].f}
   else hide()
  }
  if(EncounterLayer.focused())return;
  const seen=[];
  for(const v of list){
   if(v.type!=='save'||seen.some(pt=>dist(pt,v.xy)<1))continue;
   const [x,y]=v.xy;
   seen.push(v.xy);obstacles.push([x-11,y-11,22,22,7]);
   const g=el('g',{class:'click','data-save':v.order,transform:'translate('+x+' '+y+')'},$('symbols'));
   const ink=state.hints!=='off'&&mi?.marks?.find(q=>q.name===v.symbol);
   const size=ink&&ink.box[2]/scale>=20?0:20;
   if(size)el('image',{href:D.markers.save,x:-size/2,y:-size/2,width:size,height:size},g);
   el('rect',{x:-12,y:-12,width:24,height:24,fill:'transparent'},g);
   el('title',{},g).textContent=v.place+' · 手动存档';
   clickable(g,v.place+'，查看存档位置',()=>jump(state.i,state.part,v.j))
  }
 }
 function tone(t){
  const v=list.find(s=>s.i===t.i);
  if(v?.type==='wait')return 'watch';
  return v&&/存档|红方块|九格/.test(t.label)?'save':''
 }
 function tags(s){
  if(leg!==null||EncounterLayer.focused())return;
  const seen=[];
  for(const v of list){
   if(v.type!=='save'||s.tags.some(t=>t.i===v.i&&tone(t)==='save')||seen.some(p=>dist(v.xy,p)<12))continue;
   seen.push(v.xy);
   const n=labels.length;
   const count=list.filter(t=>t.type==='save'&&dist(t.xy,v.xy)<1).length;
   callout(v.xy,count>1?'往返存档':'存档','存','save',()=>jump(state.i,state.part,v.j));
   if(labels.length===n)continue;
   const rect=labels.at(-1);
   if(labels.slice(0,-1).some(b=>overlap(b,rect,2)>0)){
    labels.pop();guideLines.pop();$('pins').lastChild.remove();
    $('leaders').lastChild.remove();$('leaders').lastChild.remove()
   }
  }
 }
 function caption(){
  if(active===null||state.dwell==='notify'&&running&&!card().classList.contains('await'))return '';
  return $('visitTitle').textContent
 }
 function show(j,manual=false){
  const v=list[j],save=v.type==='save',persist=manual||state.dwell==='manual';
  active=j;next=j+1;span=left=persist?Infinity:save?2800:4300;
  card().classList.toggle('watch',!save);
  card().classList.toggle('await',persist);
  $('visitTitle').textContent=save?'存档 '+pad(v.order)+'　'+v.place:'观察巡逻　'+v.place;
  $('visitNote').textContent=save?'靠近红方块，在游戏里互动并选择存档栏位。':v.note;
  $('visitGo').textContent=!persist&&state.dwell==='notify'?'收起':'继续走';
  card().style.setProperty('--remain','1');card().hidden=false;
  btn().classList.add('here');position();
  if(persist)stop()
 }
 // Dwell is wall clock time even when the guide runs at 4x. No clock here
 // models the enemy's movement or causes an in-game action.
 function tick(dt,target){
  if(active!==null){
   left-=dt;
   if(left<=0)hide();
   else if(state.dwell!=='notify'){
    card().style.setProperty('--remain',String(left/span));
    return true
   }
  }
  const v=list[next];
  if(v&&v.f<=target+.000001){
   fraction=v.f;position();show(next);
   return true
  }
  return false
 }
 function reframe(){
  if(!spotlight||active===null||!mi)return fit();
  // A shared doorway can be revisited several times. Limit the detail
  // view to the actual approach and exit around this specific stop.
  const v=list[active],path=sheet().path;
  const p=path[v.i],r=mi.id.startsWith('City')||mi.id==='RoadToCity'?46:69;
  const near=path.slice(Math.max(0,v.i-5),v.i+6).filter(q=>dist(p,q)<=r);
  near.push(v.at);
  const [w,h]=dims(),k=units;
  const x=near.map(t=>t[0]*k),y=near.map(t=>t[1]*k);
  const left=Math.min(...x),right=Math.max(...x),top=Math.min(...y),bottom=Math.max(...y);
  const want=Math.max((right-left)/(.60*w),(bottom-top)/(.60*h),r*2.5/Math.min(w,h));
  const ratio=Math.max(2048/w,mi.height/h)/want;
  const pathWidth=Math.max(...path.map(q=>q[0]))-Math.min(...path.map(q=>q[0]));
  const pathHeight=Math.max(...path.map(q=>q[1]))-Math.min(...path.map(q=>q[1]));
  const whole=Math.max(pathWidth*k/(w*.69),pathHeight*k/(h*.7));
  if(whole<=want||ratio<1.01)return fit();
  center=[(left+right)*.5,(top+bottom)*.5];zoom=Math.min(15,ratio);draw()
 }
 function jump(i,part,j){
  stop();if($('dialog').open)$('dialog').close();
  if(i!==state.i||part!==state.part||leg!==null||EncounterLayer.focused()||original)go(i,part);
  else{hide();fit()}
  if(!list[j])return;
  fraction=list[j].f;position();renderArrows();show(j,true);spotlight=true;reframe();setPlay();
  const link='#route-'+(i+1)+(part?'-'+part:'')+'-stop-'+(j+1);
  try{history.replaceState(history.state,'',link)}catch{}
 }
 function open(){
  const ordered=all(),local=ordered.filter(v=>v.page===sheet());
  const button=({s,i,j,part,page})=>'<button class="crossing stopRow" data-route="'+i+'" data-part="'+part+'" data-visit="'+j+'"><b>'+
   (s.type==='save'?pad(s.order):'Ⅱ')+'</b><div>'+esc(s.place)+'<small>'+esc(s.note||page.name)+'</small></div><span>分图 '+pad(i+1)+(part?' · 续'+part:'')+' ›</span></button>';
  const body=local.length?'<h3>本图停留</h3>'+local.map(button).join(''):'';
  const watches=ordered.filter(v=>v.s.type==='wait');
  const patrols='<details><summary>酒店员工区与地下室　·　观察 '+watches.length+' 次</summary>'+watches.map(button).join('')+'</details>';
  const chaptersHTML=D.chapters.map(c=>{
   const visits=ordered.filter(v=>v.s.type==='save'&&v.page.ch===c.id);
   return visits.length?'<details '+(c.id===sheet().ch?'open':'')+'><summary>'+c.id+'　'+esc(c.name)+'　·　'+visits.length+' 次</summary>'+visits.map(button).join('')+'</details>':''
  }).join('');
  openDialog('沿途停留',body+'<p class="note">点击地点可定位。红方块需要在游戏中手动存档。观察点请等巡逻走远再出发，播放时间与敌人位置无关。可在设置里改为等你继续。</p>'+patrols+'<h3>全程存档顺序　'+D.saveSummary.locations+' 处 · '+D.saveSummary.visits+' 次</h3>'+chaptersHTML);
  $('content').querySelectorAll('[data-visit]').forEach(b=>b.onclick=()=>jump(+b.dataset.route,+b.dataset.part,+b.dataset.visit))
 }
 function release(){
  if(active===null)return false;
  const local=spotlight;hide();if(local)fit();syncLink();return true
 }
 function bind(){
  btn().onclick=open;
  $('visitGo').onclick=()=>{if(!running)play();else release()}
 }
 return {reframe,spotlight:()=>spotlight,caption,reset,seek,controls,layout,tags,tone,tick,bind,jump,release,active:()=>active}
})();
