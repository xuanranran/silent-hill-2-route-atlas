'use strict';
/* All shapes in the comparison are local geometry projected from the level.
   The ordinary map keeps the game's registration for handwritten symbols. */
const Evidence=(()=>{
 const id=()=>String(state.i+1)+(state.part?'-'+state.part:'');
 const select=()=>isRoute()&&AtlasDetails.proof(id());
 const path=ps=>ps.map(p=>'M'+p.map(([a,b])=>a+' '+b).join('L')+'Z').join(' ');
 function controls(){
  const g=$('survey');g.replaceChildren();
  const card=select();$('compare').hidden=!card||original;
  if(original||!card||id()!=='129'||state.hints==='off')return;
  // The route north of the TV room is outside the portion printed on paper.
  const clip=el('clipPath',{id:'hallSlice'},g);
  el('rect',{x:120,y:0,width:341,height:97},clip);
  const layer=el('g',{transform:'scale('+units+')','clip-path':'url(#hallSlice)'},g);
  el('path',{d:path(card.solids.wall||[]),fill:'#36281b',stroke:'#302315','stroke-width':.7,'fill-rule':'evenodd','stroke-linejoin':'round',opacity:.60},layer);
  el('path',{d:path(card.solids.focus||[]),fill:'#342419',stroke:'#372516','stroke-width':.5,'fill-rule':'evenodd',opacity:.6},layer)
 }
 function open(){
  const card=select();if(!card)return;
  if(card===true){
   const key=id();
   openDialog('解包对照','<p class="explain" id="proofWait" role="status">正在载入对照图…</p>');
   const notice=$('proofWait');
   AtlasDetails.need('proof').then(ok=>{
    if(!$('dialog').open||!notice.isConnected||!isRoute()||key!==id())return;
    if(ok&&select()?.solids){open();return}
    notice.innerHTML='对照图载入失败。 <button>重试</button>';
    notice.querySelector('button').onclick=open
   });
   return
  }
  const compare=!!card.old.length;
  openDialog('解包对照　·　'+card.name,
   '<div class="proof"><h3>'+esc(card.title)+'</h3><p>'+esc(card.body)+'</p>'+
   '<figure><svg id="surveyMap" role="img" aria-label="'+esc(card.name)+'的俯视示意，北向上"></svg>'+
   '<figcaption>'+card.labels.map((q,i)=>'<span><b>'+(i+1)+'</b>'+esc(q[2])+'</span>').join('')+'</figcaption></figure>'+
   '<div class="inspectButtons"><span>静态构件投影</span>'+(compare?'<button id="oldTrack" aria-pressed="false">显示旧线</button>':'')+
   '<button id="goBackToMap">返回走线</button></div><p class="explain">'+esc(card.source)+'</p>'+
   '<p class="fine">只画本层相关构件。方向按游戏地图，门扇、可移动物和剧情状态以游戏内为准。</p></div>');
  const box=$('surveyMap'),[l,t,r,b]=card.bounds,w=600,h=Math.min(427,Math.max(244,600*(b-t)/(r-l)));
  const scale=Math.min((w-38)/(r-l),(h-33)/(b-t));
  const pos=([x,y])=>[(x-(r+l)/2)*scale+w/2,(y-(b+t)/2)*scale+h/2];
  box.setAttribute('viewBox',[0,0,w,h].join(' '));
  const defs=el('defs',{},box);
  const pat=el('pattern',{id:'hatch',width:8,height:8,patternTransform:'rotate(36)',patternUnits:'userSpaceOnUse'},defs);
  el('rect',{width:8,height:8,fill:'#a4633e'},pat);
  el('path',{d:'M0 0v8',stroke:'#804328','stroke-width':2},pat);
  const small=el('pattern',{id:'surveyGrid',width:25,height:25,patternUnits:'userSpaceOnUse'},defs);
  el('path',{d:'M 25 0 H0 V25',fill:'none',stroke:'#5a543c','stroke-opacity':.17,'stroke-width':.9},small);
  el('rect',{width:w,height:h,fill:'url(#surveyGrid)'},box);
  const region=el('g',{},box);
  const viewclip=el('clipPath',{id:'detailFrame'},defs);
  const low=pos([l,t]);el('rect',{x:low[0],y:low[1],width:(r-l)*scale,height:(b-t)*scale},viewclip);
  region.setAttribute('clip-path','url(#detailFrame)');
  for(const k of ['other','wall','focus']){
   const lines=card.solids[k]||[];
   const fill={other:'#ad9f84',wall:'#52493e',focus:'url(#hatch)'}[k];
   if(lines.length)el('path',{d:path(lines.map(ps=>ps.map(pos))),fill,stroke:k==='focus'?'#704326':fill,'stroke-width':k==='wall'?1.4:.7,'fill-rule':'evenodd','stroke-linejoin':'round'},region)
  }
  const old=el('g',{id:'surveyPrevious',visibility:'hidden'},region);
  if(compare){
   const d='M'+card.old.map(q=>pos(q).join(' ')).join('L');
   for(const [stroke,sw]of [['#ffe9d8',7],['#a82b21',4.7]])el('path',{d,fill:'none',stroke,'stroke-width':sw,'stroke-dasharray':'8 5','stroke-linecap':'round'},old)
  }
  const d='M'+card.now.map(q=>pos(q).join(' ')).join('L');
  for(const [stroke,sw]of [['#023a35',8],['#64eec6',4.8]])el('path',{d,fill:'none',stroke,'stroke-width':sw,'stroke-linejoin':'round','stroke-linecap':'round'},region);
  const legs=card.now.slice(1).map((a,j)=>[pos(card.now[j]),pos(a)]);
  for(const [a,c]of legs){
   const n=Math.floor(dist(a,c)/69),angle=Math.atan2(c[1]-a[1],c[0]-a[0])*180/Math.PI;
   for(let j=1;j<=n;j++){
    const ratio=j/(n+1),x=a[0]+ratio*(c[0]-a[0]),y=a[1]+ratio*(c[1]-a[1]);
    el('path',{d:'M-5 -5L3 0L-5 5L-1 5L7 0L-1 -5Z',transform:'translate('+x+' '+y+') rotate('+angle+')',fill:'#123d36'},region)
   }
  }
  const used=[];const size=innerWidth<590?35:28;
  for(const [i,v]of card.labels.entries()){
   const pt=pos(v);
   let chosen=[0,0],cost=Infinity;
   for(const len of [size+5,size+17,size+34,size+46])for(const [x,y]of [[-1,0],[1,0],[0,-1],[0,1],[.79,-.79],[-.79,-.79],[.79,.79],[-.79,.79]]){
    const u=pt[0]+x*len,f=pt[1]+y*len,s=size/2+4;
    if(u<s||u>w-s||f<s||f>h-s||used.some(q=>dist(q,[u,f])<size+6))continue;
    let rank=len+(x*y?8:0);
    if(legs.some(([v,m])=>lineDistance([u,f],v,m)<s+3))rank+=100;
    if(card.old.some((q,j)=>j&&lineDistance([u,f],pos(card.old[j-1]),pos(q))<s+1))rank+=95;
    if(card.labels.some(q=>q!==v&&dist(pos(q),[u,f])<s+13))rank+=130;
    if(card.key==='120-2'&&i===1&&!(x===0&&y<0))rank+=60;
    if(card.labels.some(q=>lineDistance(pos(q),pt,[u,f])<8&&dist(pos(q),pt)>1))rank+=95;
    if(rank<cost){cost=rank;chosen=[u,f]}
   }
   used.push(chosen);const [x,y]=chosen;
   const a='M'+pt.join(' ')+'L'+chosen.join(' ');
   for(const [stroke,sw]of [['#f4e7c9',4],['#14362f',2]])el('path',{d:a,stroke,'stroke-width':sw},box);
   el('rect',{x:x-size/2,y:y-size/2,rx:5,width:size,height:size,fill:'#173d35',stroke:'#e9f6e4','stroke-width':1.8},box);
   el('text',{x,y:y+1,fill:'#f4ffed','font-family':'Body,sans-serif','font-size':size*.65,'font-weight':'bold','text-anchor':'middle','dominant-baseline':'central'},box).textContent=i+1
  }
  if(compare)$('oldTrack').onclick=()=>{
   const show=old.getAttribute('visibility')==='hidden';
   old.setAttribute('visibility',show?'visible':'hidden');
   $('oldTrack').textContent=show?'隐藏旧线':'显示旧线';$('oldTrack').setAttribute('aria-pressed',String(show));
   $('oldTrack').parentElement.querySelector('span').textContent=show?'红虚线为 4.5 旧线':'静态构件投影'
  };
  $('goBackToMap').onclick=()=>$('dialog').close();
  const hash='#route-'+id()+'-proof';
  if(location.hash!==hash)try{history.replaceState(history.state,'',hash)}catch{}
 }
 function bind(){
  $('compare').onclick=open;
  for(const ev of ['pointerenter','focus'])$('compare').addEventListener(ev,()=>AtlasDetails.need('proof'));
  $('dialog').addEventListener('close',()=>{
   if(!location.hash.endsWith('-proof')||$('dialog').open)return;
   if(RouteStops.active()!==null&&isRoute()){
    const hash='#route-'+id()+'-stop-'+(RouteStops.active()+1);
    try{history.replaceState(history.state,'',hash)}catch{}
   }else syncLink()
  })
 }
 return {controls,open,bind}
})();
