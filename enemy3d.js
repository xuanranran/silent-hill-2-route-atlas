'use strict';
// Actor anchors use the same level transform as the floor itself. A route
// can reference one authored activity point instead of the initial spawn.
window.FoeDeck=(()=>{
 const labels=BOOK.field.icons,records=BOOK.encounters;
 const town={"717acdd74aebf41f1beb":["717acdd74aebf41f1beb",0,-18304.0,54690.0,0,0.0,"floor","一楼南走廊",0.0,0,0,"creeper"],"db2fc9fb0dfe093ac202":["db2fc9fb0dfe093ac202",0,-16925.0,53881.0,0,0.0,"floor","二楼 7 室门外",0.0,0,0,"creeper"],"89c38d408877c03cc5dc":["89c38d408877c03cc5dc",0,-32397.4,29709.8,0,162.79,"floor","接待处门外",162.79,0,0,"doll"]};
 const keys=['lying','mannequin','nurse','spider','creeper','mandarin','pyramid','frame','flesh','eddie','mary'];
 const glyphs={floor:'',crawl:'匍匐',down:'初始倒地',wall:'墙面',ceiling:'上方',under:'铁网下',high:'高处',bars:'隔栏',fallen:'倒地'};
 const sizes={lying:169,nurse:171,mannequin:178,spider:141,creeper:75,mandarin:189,pyramid:215,frame:201,flesh:205,eddie:175,mary:205};
 const ids=new Map(BOOK.points.map((p,i)=>[p.enc,i]).filter(([uid])=>uid));
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pad=i=>String(i).padStart(2,'0');
 const preference='sh2-book-3d-encounters';
 let options={scope:null,size:1,off:null};
 try{
  const cfg=JSON.parse(localStorage.getItem(preference));
  if(['route','zone','floor'].includes(cfg?.scope))options.scope=cfg.scope;
  if([.74,1,1.32].includes(cfg?.size))options.size=cfg.size;
  if(Array.isArray(cfg?.off))options.off=cfg.off.filter(k=>keys.includes(k))
 }catch{}
 const save=()=>{try{localStorage.setItem(preference,JSON.stringify(options))}catch{}};
 const rad=a=>a*Math.PI/180;
 function decode(v,level){
  const [uid,slot,x,y,h,yaw,pose,place,up,pitch,edge,variant]=v;
  const extra=AtlasPilot.additions[uid],id=extra?.id??ids.get(uid),enemy=extra||records[uid];
  const p=extra?{enc:uid,name:extra.name,symbol:extra.type,difficulties:['light','standard','hard'],only3d:true}:BOOK.points[id];
  const row={id,uid,slot,pt:[x,y,level??h],h,p,entry:enemy,type:p.symbol,name:enemy.name,variant,place,pose,
   edge,level,yaw:rad(yaw),normal:rad(up),pitch,role:extra?extra.random?'随机候选':'剧情起点':slot?(enemy.pts[slot-1][2]?'伏击位':'活动点'):'配置点'};
  EnemyMotion.choose(row);
  return row
 }
 function city(site,spec){
  return site.floors.flatMap((f,i)=>(f.foes||[]).filter(q=>town[q.id]).map(q=>{
   const r=decode(town[q.id],spec.levels[i]);r.part=i;r.hint=f.foeHint;
   return r
  }))
 }
 function mount(stage,button,host){
  const pane=stage.parentElement,drawer=document.createElement('div'),card=document.createElement('div');
  drawer.id=button.id+'Panel';drawer.className='foeDrawer3d';drawer.setAttribute('role','region');drawer.setAttribute('aria-label','立体敌情');
  card.className='foeDetail3d';drawer.hidden=card.hidden=true;
  pane.append(drawer,card);button.hidden=false;button.setAttribute('aria-controls',drawer.id);
  let page=null,sheetKey='',area='',sources=[],stages=[],mode='route',phase=0,live=true;
  let route=[],all=[],rows=[],active=[],chosen=null,hover=null,hit=[],cardKey='',cardVersion=-1,drag=null;
  let yaw=-.63,tilt=.27,zoom=1,modelFrame=0;
  const gestures=new Map();

  let idleFrame=0,lastPaint=0,previous=0,viewer=null,job=null,elapsed=0,cooldown=46;
  const surface=document.createElement('canvas'),ctx=surface.getContext('2d');
  const gpuCanvas=FigureStage.take('actors',()=>{
   if(!live)return;gpu=null;gpuCanvas.remove();surface.dataset.renderer='canvas';host.redraw()
  });
  gpuCanvas.className='actorGPU';gpuCanvas.setAttribute('aria-hidden','true');
  let gpu=null;
  try{gpu=FigureStage.context(gpuCanvas,true)}catch{}
  surface.className='actorMotion';surface.setAttribute('aria-hidden','true');stage.append(surface);
  if(gpu)stage.append(gpuCanvas);
  surface.dataset.renderer=gpu?'webgl2':'canvas';

  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='motionToggle';
  toggle.title='同时播放或暂停地图上所有可见敌人的原地动作';
  const belt=pane.querySelector('#walkBelt,#modelBelt');
  belt.after(toggle);
  const on=q=>!q.hold&&(EnemyMotion.policy()==='all'||EnemyMotion.policy()==='focus'&&q===chosen);
  const moving=()=>live&&!viewer&&!document.hidden&&job?.used.some(t=>on(t.q));
  function animate(now){
   idleFrame=0;
   if(!moving()){previous=0;return}
   if(now-lastPaint>=cooldown-1&&!drag){
    const stamp=performance.now();
    drawActors(now);
    if(chosen&&!card.hidden)look(chosen);
    const effort=performance.now()-stamp;
    const budget=gpu?(matchMedia('(pointer: coarse)').matches?32:16):(job.used.length>12?53:38);
    cooldown=Math.min(110,Math.max(budget,cooldown*.8+effort*.36));
    lastPaint=now
   }
   resumeIdle()
  }
  function resumeIdle(){
   if(!moving()){
    cancelAnimationFrame(idleFrame);idleFrame=0;previous=0;return
   }
   if(!idleFrame)idleFrame=requestAnimationFrame(animate)
  }
  function preference(){
   const mode=EnemyMotion.policy();
   const playing=mode!=='off';
   toggle.hidden=!active.length;
   toggle.setAttribute('aria-pressed',String(playing));
   toggle.setAttribute('aria-label',playing?'暂停地图上的敌人动作':'开启全部敌人的原地动作');
   toggle.innerHTML='<span>敌人</span>'+(mode==='focus'?'选中动态':'动态');
   cardKey='';
   if(!drawer.hidden)list();
   resumeIdle();host.redraw()
  }
  function setPolicy(mode){
   for(const item of sources)item.hold=false;
   EnemyMotion.change(mode);preference()
  }
  toggle.onclick=()=>setPolicy(EnemyMotion.policy()==='off'?'all':'off');
  document.addEventListener('visibilitychange',resumeIdle);
  EnemyMotion.reduce.addEventListener('change',preference);
  const disabled=()=>new Set(state.riskLayer==='off'?keys:state.hiddenIcons.filter(k=>keys.includes(k)));
  const label=q=>[q.role,glyphs[q.pose],q.entry.manual?'条件触发':''].filter(Boolean).join(' · ');
  const number=()=>chosen||hover;
  const pressed=(v)=>' aria-pressed="'+String(!!v)+'"';
  const nearPhase=q=>stages.find(t=>t.ids.includes(q.uid));
  const segment=q=>nearPhase(q)?.title||'';
  const texts=q=>{
   const e=q.entry,story=EncounterChoices.note(q.uid)||page?.foeNotes?.[q.uid]||q.hint||e.timing||'';
   const extra=e.respawn?'此配置允许条件再生。':e.rising?'满足条件后可能起身。':'';
   const more=q.edge?'配置在剖面外缘，保留原始坐标。':'';
   return [story||extra||e.note||'由关卡数据定位。',more].filter(Boolean).join(' ')
  };
  const sourceName=()=>mode==='floor'?(host.city&&host.floor()<0?'整栋配置':'本层配置'):mode==='zone'?stages[phase]?.title||'当前阶段':'整段沿线';
  const mini=FigureStage.take('actorCard',()=>{
   if(!live)return;preview=null;ready='';detailError=true;updateSource();host.redraw()
  });
  let preview=null,inspection=null,requestId=0,loadWait=0,ready='',loading=false,detailError=false;
  function stopDetail(destroy=false){
   clearTimeout(loadWait);requestId++;loading=false;
   ready='';detailError=false;
   preview?.clear();inspection?.release();inspection=null;
   if(destroy){preview?.close();preview=null;mini.width=mini.height=1}
  }
  function quality(q){
   if(q!==chosen)return LocalPieces.label(q);
   if(ready===q.variant)return '高清原模 · GPU';
   if(detailError)return '动态预览';
   return loading?'载入高清…':LocalPieces.label(q)
  }
  function updateSource(){
   const node=card.querySelector('.foeHead3d span');
   if(chosen&&node)node.textContent=quality(chosen)
  }
  function prepare(row){
   if(ready===row.variant&&preview||!live)return;
   stopDetail();
   if(!gpu)return;
   // Rapid route changes need only the small shared diagram. A stable
   // selection warms the full model even before opening the viewer.
   const ticket=requestId;
   loading=true;updateSource();
   loadWait=setTimeout(async()=>{
    if(!live||ticket!==requestId||row!==chosen)return;
    const variant=row.variant;
    let lease;
    try{
     lease=await FigureStage.acquire(row);
     if(ticket!==requestId||!live||chosen!==row||row.variant!==variant){lease.release();return}
     if(!preview){mini.width=mini.height=540;preview=FigureStage.context(mini)}
     if(!preview)throw Error('WebGL 2');
     preview.set(lease.data);ready=variant;
     inspection=lease
    }catch{
     lease?.release();
     if(ticket!==requestId)return;
     detailError=true
    }
    loading=false;updateSource();look(row);host.redraw()
   },300)
  }
  function studio(initialLook){
   if(viewer||!chosen)return;
   const target=chosen;
   const switchLook=(k,remember=true)=>{
    for(const row of sources)if(row.uid===target.uid){
     if(remember)EnemyMotion.choose(row,k);
     else if(row.entry.styles?.includes(k)){row.look=k;row.variant=k+(row.pose==='down'?'Down':'')}
    }
    LocalPieces.need(active)
   };
   if(initialLook)switchLook(initialLook,false);
   const back=host.city?'#building-'+sheetKey+'-foe-'+(target.id+1):host.hash();
   // Share decoded images, but never keep two sets of full textures on
   // the GPU while the large viewer covers the small inspection card.
   stopDetail();
   viewer=ModelStudio.open(target,{
    hash:()=>back,choose:k=>switchLook(k),
    finish:()=>{
     viewer=null;cardKey='';
     if(chosen&&live){prepare(chosen);resumeIdle();host.redraw()}
    }
   });
   resumeIdle()
  }
  function stopActors(){
   cancelAnimationFrame(idleFrame);idleFrame=0;previous=0;job=null;hit=[];
   ctx.clearRect(0,0,surface.width,surface.height)
  }
  function reset(tell=true){
   const was=chosen;stopDetail();
   if(viewer){const activeViewer=viewer;viewer=null;activeViewer.close()}
   chosen=null;hover=null;drag=null;zoom=1;gestures.clear();cardKey='';card.hidden=true;stage.style.cursor='';
   if(was&&tell)host.release?.();resumeIdle()
  }
  function clear(){reset();host.redraw()}
  function visible(show){
   if(show){host.closePins();reset();host.pause()}
   drawer.hidden=!show;button.setAttribute('aria-expanded',String(!!show));
   if(show){list();drawer.scrollTop=0}
   host.redraw()
  }
  function dismiss(){
   if(viewer){viewer.close();return true}
   if(!drawer.hidden){visible(false);button.focus({preventScroll:true});return true}
   if(chosen){clear();return true}
   return false
  }
  function stateInfo(){
   const filter=disabled(),enabled=EncounterChoices.select(route).filter(t=>!filter.has(t.type));
   return {key:sheetKey,mode,phase,counts:stages.map(z=>enabled.filter(q=>z.ids.includes(q.uid)).length),total:enabled.length}
  }
  function wave(i){
   if(i>=stages.length)return;
   visible(false);reset();mode=i<0?'route':'zone';
   if(i>=0){phase=i;host.phase(stages[i])}
   apply()
  }
  // One boss can have several scripted appearances. The two bosses in the
  // final hall really are separate and therefore keep their two meshes.
  const recurring=q=>q.type==='frame'||q.type==='mary'||(q.type==='pyramid'&&sheetKey.split('-')[0]!=='130');
  function featured(){
   const keep=new Map(),progress=host.progress?.()||0;
   for(const r of active){
    if(!recurring(r))continue;
    const score=r===chosen?-5:r===hover?-4:
     (stages[phase]?.ids.includes(r.uid)?0:1)+(Number.isFinite(r.order)?Math.abs(progress-r.order):2);
    const current=keep.get(r.type);
    if(!current||score<current.score)keep.set(r.type,{row:r,score})
   }
   return keep
  }
  function count(){
   const n=active.length;
   button.dataset.count=String(n);button.dataset.scope=mode;button.dataset.phase=String(phase);
   button.dataset.source='game';
   const scopeLabel=mode==='floor'?'本层':mode==='zone'?'阶段':stages.length?'沿线':'';
   button.innerHTML=(scopeLabel?scopeLabel+'<span class="foeScopeName">敌人</span>':'敌人')+' <b>'+(!rows.length&&page?.storyFoes?.length?'剧情':n+'<span> 处</span>')+'</b>';
   button.setAttribute('aria-label','立体敌情，'+sourceName()+' '+n+' 处');
   button.setAttribute('aria-expanded',String(!drawer.hidden));
   const repeats=n>1&&active.every(t=>recurring(t)&&t.type===active[0].type);
   button.dataset.repeated=String(repeats);
   if(repeats){
    button.innerHTML='首领 <b>1<span> 位 · '+n+' 点</span></b>';
    button.setAttribute('aria-label','1 位首领，'+n+' 个出场位置')
   }
   if(page?.yard){
    button.innerHTML='候选 <b>'+n+'<span> 点</span></b>';
    button.setAttribute('aria-label','显示 '+n+' 个候选点，合计单次最多抽取 8 个')
   }
   if(!host.city)host.phaseState?.(stateInfo())
  }
  function apply(){
   const off=disabled(),zone=stages[phase];
   rows=mode==='floor'?all:mode==='zone'&&zone?route.filter(t=>zone.ids.includes(t.uid)):route;
   rows=EncounterChoices.select(rows);
   active=rows.filter(row=>!off.has(row.type));
   if(chosen&&!active.includes(chosen))reset();
   hit=[];hover=null;count();preference();
   LocalPieces.need(active);
   host.redraw()
  }
  function bind(plan,name,key,origin){
   reset(false);visible(false);
   page=plan;area=name;sheetKey=key;phase=0;
   stages=plan?.foeSections||[];
   const wanted=(plan?.foeMode?state.stageEnemyScope:plan?.foeSections?.length?state.valeEnemyScope:state.enemyScope)??'route';
   mode=wanted==='zone'&&!stages.length?'route':wanted;
   if(host.city){
    sources=origin;
    const level=host.floor();
    all=origin.filter(q=>level<0||q.level===level);
    route=all.slice();
    if(origin.length>1)stages=origin.map((q,j)=>({ids:[q.uid],title:(q.level+1)+'F',start:q.part,hint:q.hint}));
    if(wanted==='zone'&&stages.length)mode='zone'
   }else{
    sources=origin.map(t=>decode(t)).filter(q=>allowed(q.p));
    const base=sources.filter(t=>!t.slot);
    all=base.filter(q=>allowed(q.p));
    route=[];
    for(const [uid,slot,t]of (plan.foes||[])){
     const q=sources.find(r=>r.uid===uid&&r.slot===slot);
     if(q&&allowed(q.p)&&!route.some(r=>r.uid===uid)){q.order=t;route.push(q)}
    }
   }
   button.title=area+' · 敌人位置';apply()
  }
  function at(vertex){
   if(!stages.length)return;
   let j=0;
   for(let i=1;i<stages.length;i++)if(vertex>=stages[i].start)j=i;
   if(j!==phase){phase=j;if(mode==='zone')apply();else{count();if(!drawer.hidden)list()}}
  }
  function list(){
   const off=disabled(),allTypes=keys.filter(k=>rows.some(t=>t.type===k)),counts={};
   for(const t of rows)counts[t.type]=(counts[t.type]||0)+1;
   const old=drawer.scrollTop,scope=[['route','整段沿线'],...(stages.length?[['zone','当前阶段']]:[]),['floor',host.city&&host.floor()<0?'整栋全部':'本层全部']];
   const title='<div class="foeHeader3d"><b>'+esc(area)+'</b><button type="button" data-all>'+(!allTypes.length?'全显':allTypes.every(t=>!off.has(t))?'全隐':'全显')+'</button><button type="button" data-close aria-label="收起敌情">×</button></div>';
   const tabs='<div class="foeScope3d" role="group" aria-label="敌人范围">'+scope.map(([k,t])=>'<button type="button" data-range="'+k+'"'+pressed(mode===k)+'>'+t+'</button>').join('')+'</div>';
   const sizes='<div class="foeSizes3d"><span>模型大小</span>'+[[.74,'小'],[1,'标准'],[1.32,'大']].map(([k,v])=>'<button type="button" data-size="'+k+'"'+pressed(k===options.size)+'>'+v+'</button>').join('')+'</div>';
   const icons=new Map();
   for(const q of active)if(!icons.has(q.type))icons.set(q.type,q);
   const dynamic='<div class="foeScope3d movingChoices" role="group" aria-label="敌人动态">'+EnemyMotion.options.map(([v,t])=>
    '<button type="button" data-animate="'+v+'"'+pressed(EnemyMotion.policy()===v)+'>'+t+'</button>').join('')+'</div>';
   const types='<div class="foeTypes3d">'+allTypes.map(t=>'<button type="button" data-type="'+t+'"'+pressed(!off.has(t))+'>'+
    (icons.has(t)?'<canvas width="52" height="52" aria-hidden="true"></canvas>':'')+
    esc(labels[t].title)+' <b>'+(counts[t]||0)+'</b></button>').join('')+'</div>';
   const phases=mode==='zone'?'<div class="foePhases3d">'+stages.map((q,i)=>'<button type="button" data-zone="'+i+'"'+pressed(i===phase)+'>'+esc(q.title)+'</button>').join('')+'</div>':'';
   const list=active.map((q,i)=>{
    const name=esc(q.name),sub=[segment(q),q.place,label(q)].filter(Boolean).join(' · ');
    return '<button type="button" class="foeLine3d" data-actor="'+q.id+'" data-slot="'+q.slot+'"><span>'+pad(i+1)+'</span><canvas width="78" height="76" aria-hidden="true"></canvas><span><b>'+name+'</b><small>'+esc(sub)+'</small></span><i>›</i></button>'
   }).join('');
   const note=page?.storyFoes?.map(t=>t.join(' · ')).join('。')||'';
   const empty=rows.length?'当前分类已隐藏。':note||((route.length===0&&all.length&&mode!=='floor')?'本段没有登记的沿线敌人。可切换到本层全部。':'没有可定位的配置。');
   const hints=button.dataset.repeated==='true'?'同一位首领有多个位置。菱形表示其他位置，点一下可以切换。':mode==='floor'?'包含支路与各阶段已登记位置，实际出场时间不同。':mode==='zone'?stages[phase]?.hint||'':'沿线只取每条配置的一个位置。';
   const description=button.dataset.repeated==='true'?hints:page?.yard?'仅在拉错绳后触发。13 个候选位置中随机抽取，单次上限为 8。':sheetKey.startsWith('88-')?'同一位抽象爸爸在不同地点出现，图上按位置标记。':sheetKey==='98'?'八角厅追击和隔栏演出是同一位三角头。':sheetKey==='67-3'?'标出剧情初始配置。过场后同一个三角头追赶至电梯，不会按路段重复添加。':hints;

   const retry=LocalPieces.failed?'<button type="button" data-retry>重新载入</button>':'';
   const msg=LocalPieces.failed?'当前有图形未载入，请重试。':LocalPieces.loading?'载入动态造型…':'';
   drawer.innerHTML=title+tabs+phases+dynamic+sizes+types+(mode==='floor'?EncounterChoices.panel(active):'')+retry+(msg?'<p class="modelNotice3d" role="status">'+esc(msg)+'</p>':'')+
    '<div class="foeCount3d">'+esc(sourceName())+'　'+active.length+' / '+rows.length+' 处</div><p>'+esc(description)+'标记表示可能出现的位置。</p>'+
    (list||'<p class="foeEmpty3d">'+esc(empty)+'</p>')+
    (note&&active.length?'<p>'+esc(note)+'</p>':'');
   drawer.querySelectorAll('.foeTypes3d canvas').forEach(c=>FieldFigures.preview(c,icons.get(c.parentElement.dataset.type),undefined,undefined,true));
   drawer.querySelectorAll('.foeLine3d canvas').forEach((c,i)=>FieldFigures.preview(c,active[i],undefined,undefined,true));
   drawer.scrollTop=old
  }
  function select(row){
   if(!row)return false;
   if(!active.includes(row)){
    EncounterChoices.set(row.uid);
    mode=route.includes(row)?'route':'floor';
    const off=disabled();off.delete(row.type);options.off=[...off];apply()
   }
   stopActors();
   host.closePins();visible(false);hover=null;chosen=row;cardKey='';[yaw,tilt]=FieldFigures.view(row);zoom=1;
   LocalPieces.shape(row);
   host.focus(row);prepare(row);resumeIdle();host.redraw();
   return true
  }
  function focusById(id,slot){
   const match=q=>q.id===id&&(slot==null||q.slot===slot);
   const q=active.find(match)||route.find(match)||all.find(match);
   return select(q)
  }
  function look(q){
   const canvas=card.querySelector('canvas');
   if(!canvas||!q)return;
   if(preview&&ready===q.variant){
    preview.draw(q,q.clock||0,yaw,tilt,zoom,[0,0]);
    const ctx=canvas.getContext('2d');
    const d=Math.min(canvas.width,canvas.height);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(mini,(canvas.width-d)*.5,(canvas.height-d)*.5,d,d);
    canvas.dataset.pose=q.variant;canvas.dataset.art='mesh'
   }else FieldFigures.preview(canvas,q,yaw,tilt,false,zoom)
  }
  function redrawModel(){
   if(!modelFrame)modelFrame=requestAnimationFrame(()=>{modelFrame=0;if(live&&chosen)look(chosen)})
  }
  function detail(record){
   const q=number();
   if(!record||!q||!drawer.hidden){card.hidden=true;return}
   const locked=!!chosen,point=record?.group||[q];
   const key=[q.uid,q.slot,+locked,point.map(t=>t.id).join(',')].join('/');
   if(key!==cardKey){
    cardKey=key;cardVersion=LocalPieces.revision;
    const same=point.length>1&&locked?'<button type="button" data-next="'+point[(point.indexOf(q)+1)%point.length].id+'">附近 '+point.length+' 处 · 下一处 ›</button>':'';
    const match=route.find(v=>v.uid===q.uid);
    const switchPoint=match?.slot&&locked?'<button type="button" data-other="'+(q.slot?0:match.slot)+'">'+(q.slot?'刷出点':'沿线位置')+'</button>':'';
    const alt=locked&&mode==='floor'&&EncounterChoices.other(q.uid);
    const change=alt&&all.some(t=>t.uid===alt.uid)?'<button type="button" data-alternate="'+alt.uid+'">'+esc(alt.via)+'</button>':'';
    const story=[segment(q),q.place,label(q)].filter(Boolean).join(' · ');
    const name=esc(q.name);
    const widgets=locked?EnemyMotion.tools(q):null;
    card.classList.toggle('locked',locked);card.classList.toggle('hasLooks',!!q.entry.styles);
    card.innerHTML='<div class="foeHead3d"><b>'+name+'</b><span>'+esc(quality(q))+'</span>'+
     (locked?'<button type="button" data-close aria-label="关闭敌人详情">×</button>':'')+'</div>'+
     (locked?'<canvas width="372" height="256" tabindex="0" title="拖动旋转，滚轮或双指缩放" aria-label="立体模型，拖动或方向键旋转，滚轮或双指缩放"></canvas>':'')+
     '<div class="foeSpot3d">'+esc(story)+'</div><p>'+esc(texts(q))+'</p>'+
     (locked?widgets.above+'<div class="foeFoot3d">'+widgets.actions+same+switchPoint+change+
      '<button type="button" data-expand data-studio>动态原模</button><button type="button" data-home>回走线</button></div>':'');
    if(locked)look(q)
   }else if(cardVersion!==LocalPieces.revision){
    // A sharper image can arrive while the pointer is held. Keep the
    // canvas, keyboard focus, drag origin and zoom throughout the swap.
    cardVersion=LocalPieces.revision;
    card.querySelector('.foeHead3d span').textContent=quality(q);
    if(locked)look(q)
   }
   card.hidden=false;
   const W=stage.clientWidth,H=stage.clientHeight,w=card.offsetWidth,h=card.offsetHeight;
   const [x,y]=record.pos;
   let l=x<W*.48?W-w-12:12,t=clamp((H-h)/2,6,H-h-5);
   if(!locked){l=x+w+29<W?x+23:Math.max(6,x-w-24);t=clamp(y-h/2,8,H-h-8)}
   if(W<500&&locked){l=(W-w)*.5;t=y>H*.58?6:H-h-6}
   card.style.transform='translate('+Math.round(Math.max(4,l))+'px,'+Math.round(Math.max(3,t))+'px)'
  }
  function paint(overlay,project,yaw0,tilt0,scale,W,H,minimal=false){
   const target=number(),candidates=[],used=[],unique=featured();
   let spot=null;
   for(const q of active){
    const pos=project(q);
    if(!pos||pos[0]<-20||pos[0]>W+20||pos[1]<-20||pos[1]>H+20)continue;
    const wide=['frame','mandarin','flesh','pyramid','mary'].includes(q.type);
    const minimum=(minimal?15:W<520?23:26)*(q.type==='creeper'?.73:wide?1.22:1);
    const raw=clamp(scale*sizes[q.type],minimum,wide?116:94)*options.size;
    const size=Math.round(q===chosen?Math.max(raw,W<480?60:82):raw);
    const other=unique.has(q.type)&&unique.get(q.type).row!==q;
    candidates.push({q,pos,size:other?18:size,other,group:[q]})
   }
   // Keep the selected anchor exact. At distant zoom only combine very
   // close contacts, and preserve every selectable record in the drawer.
   candidates.sort((a,b)=>Number(b.q===target)-Number(a.q===target)||a.q.id-b.q.id);
   for(const row of candidates){
    const collision=used.find(v=>Math.hypot(v.pos[0]-row.pos[0],v.pos[1]-row.pos[1])<Math.min(17,Math.max(5,.4*Math.min(v.size,row.size))));
    if(collision){collision.group.push(row.q);continue}
    used.push(row)
   }
   used.sort((a,b)=>Number(a.q===target)-Number(b.q===target)||a.pos[1]-b.pos[1]);
   const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(4700000/Math.max(1,W*H)));
   const sw=Math.max(1,Math.round(W*ratio)),sh=Math.max(1,Math.round(H*ratio));
   if(surface.width!==sw||surface.height!==sh){surface.width=sw;surface.height=sh}
   if(gpu&&(gpuCanvas.width!==sw||gpuCanvas.height!==sh)){gpuCanvas.width=sw;gpuCanvas.height=sh}
   job={used,yaw0,tilt0,minimal,W,H,ratio};
   surface.dataset.bossMarkers=String(used.filter(t=>t.other).length);
   surface.dataset.bossModels=String(used.filter(t=>recurring(t.q)&&!t.other).length);
   const now=performance.now();
   drawActors(now);lastPaint=now;
   spot=hit.find(v=>v.q===target);
   detail(spot);
   resumeIdle();
   return hit.map(h=>h.rect)
  }
  function drawActors(now){
   if(!job)return;
   const {used,yaw0,tilt0,minimal,W,H,ratio}=job,target=number();
   const delta=previous?clamp(now-previous,0,140):0;
   previous=now;elapsed+=delta;
   ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);
   hit=[];ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
   for(const record of used){
    const {q,pos:[x,y],size,group}=record;
    if(record.other){
     const r=minimal?5.5:7.5;
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
     ctx.fillStyle='#582c24';ctx.strokeStyle='#ffddbc';ctx.lineWidth=1.5;
     ctx.beginPath();ctx.roundRect(-r,-r,r*2,r*2,2);ctx.fill();ctx.stroke();
     ctx.fillStyle='#ffc49f';ctx.fillRect(-2.3,-2.3,4.6,4.6);ctx.restore();
     record.hd=true;record.rect=[x-10,y-10,20,20];record.rect.hit=()=>true;
     hit.push(record);continue
    }
    if(on(q)){
     if(q.clock==null)q.clock=EnemyMotion.phase(q);
     q.clock+=delta*(q.type==='lying'&&q.pose==='crawl'?.63:1)
    }
    const floor=!['wall','under','ceiling','high'].includes(q.pose);
    if(floor){
     ctx.beginPath();ctx.ellipse(x,y,.25*size,Math.max(2,.092*size),0,0,Math.PI*2);ctx.fillStyle='#28150e5b';ctx.fill()
    }
    if(q.pose==='under'){
     const r=size*.32,rise=Math.sin(tilt0);
     ctx.save();ctx.translate(x,y);ctx.scale(1,rise);ctx.rotate(yaw0);
     ctx.fillStyle='#34433965';ctx.strokeStyle='#4c5141';ctx.lineWidth=.95;
     ctx.fillRect(-r,-r*.47,2*r,.94*r);ctx.strokeRect(-r,-r*.47,2*r,.94*r);
     ctx.beginPath();
     for(let j=-2;j<=2;j++){ctx.moveTo(j*r/3,-r*.47);ctx.lineTo(j*r/3,r*.47)}
     ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.stroke();ctx.restore()
    }
    if(q===target){
     ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x,y-3);ctx.lineTo(x+4,y);ctx.lineTo(x,y+3);ctx.closePath();
     ctx.fillStyle='#ffc577';ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle='#58291d';ctx.stroke()
    }
    record.hd=!!(gpu&&preview&&ready===q.variant&&chosen===q);
    if(record.hd){
     const range=size*3.4;
     preview.draw(q,q.clock||0,yaw0+q.yaw-Math.PI*.5,tilt0,1,[0,0],{up:yaw0+q.normal});
     ctx.drawImage(mini,x-range*.5,y-range*.5,range,range)
    }
    const box=FieldFigures.stamp(gpu&&LocalPieces.shape(q)?null:ctx,q,record.pos,yaw0,tilt0,size);
    const [a,b,w,h]=box;
    if(group.length>1&&!minimal){
     const sx=a+w-3,sy=b+4;
     ctx.beginPath();ctx.roundRect(sx-6.5,sy-6.5,13,13,3);ctx.fillStyle='#752a20';ctx.fill();ctx.strokeStyle='#fff4db';ctx.lineWidth=1;ctx.stroke();
     ctx.fillStyle='#ffefd9';ctx.font='bold 10px Body,sans-serif';ctx.fillText(group.length,sx,sy+.5)
    }
    record.rect=box;hit.push(record)
   }
   ctx.restore();
   if(gpu)gpu.batch(used,yaw0,tilt0,W,H);
   surface.dataset.mode=EnemyMotion.policy();surface.dataset.detail=ready;
   surface.dataset.count=String(used.length);
   surface.dataset.visible=String(used.filter(t=>!t.other&&on(t.q)).length)

  }
  function pick(x,y,touch){
   if(!drawer.hidden)return null;
   const d=touch?5:1;
   for(let i=hit.length-1;i>=0;i--){
    const {rect:[l,t,w,h],q}=hit[i];
    if(x>=l-d&&x<=l+w+d&&y>=t-d&&y<=t+h+d&&(hit[i].rect.hit(x,y,d+1)||hit[i].group.length>1))return q
   }
   return null
  }
  function point(x,y){
   if(chosen||!drawer.hidden)return !!chosen;
   const q=pick(x,y,false);
   if(hover!==q){hover=q;stage.style.cursor=q?'pointer':'';host.redraw()}
   return !!q
  }
  function tap(x,y,touch){
   if(!drawer.hidden){visible(false);return true}
   const q=pick(x,y,touch);
   if(!q||q===chosen){if(chosen)clear();return !!q}
   return select(q)
  }
  drawer.onclick=e=>{
   const v=e.target.closest('button');if(!v)return;
   const d=v.dataset;
   if('close'in d){dismiss();return}
   if('animate'in d){setPolicy(d.animate);return}
   if('encounterChoice'in d){
    if(EncounterChoices.set(d.encounterChoice)){
     apply();drawer.querySelector('[data-encounter-choice="'+d.encounterChoice+'"]')?.focus({preventScroll:true})
    }
    return
   }
   if('range'in d){
    mode=options.scope=d.range;
    if(page?.foeMode)state.stageEnemyScope=mode;
    else if(page?.foeSections?.length){state.valeEnemyScope=mode;state.valeScopeChosen=true}
    else state.enemyScope=mode;
    persist()
   }
   else if('actor'in d){focusById(+d.actor,+d.slot);return}
   else if('zone'in d){
    const pick=stages[+d.zone];if(pick)host.phase(pick);
    return
   }else if('size'in d)options.size=+d.size;
   else if('retry'in d){LocalPieces.retry();return}
   else{
    const off=disabled(),set='type'in d?[d.type]:[...new Set(rows.map(q=>q.type))];
    const none=set.some(k=>off.has(k));
    for(const t of set)none?off.delete(t):off.add(t);
    options.off=[...off];
    state.hiddenIcons=[...new Set([...state.hiddenIcons.filter(k=>!keys.includes(k)),...off])];
    state.riskLayer=keys.every(t=>off.has(t))?'off':'near';persist()
   }
   save();apply()
  };
  card.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.alternate){select(all.find(t=>t.uid===b.dataset.alternate));return}
   if(b.hasAttribute('data-studio')){studio();return}
   if(b.hasAttribute('data-idle')&&chosen){
    if(EnemyMotion.policy()==='off')setPolicy('focus');
    else chosen.hold=!chosen.hold;
    preference();return
   }
   if(b.dataset.look&&chosen?.entry.styles?.includes(b.dataset.look)){
    for(const row of sources)if(row.uid===chosen.uid)EnemyMotion.choose(row,b.dataset.look);
    LocalPieces.need(active);prepare(chosen);cardKey='';resumeIdle();host.redraw();return
   }
   if(b.hasAttribute('data-other')){focusById(chosen.id,+b.dataset.other);return}
   if(b.hasAttribute('data-reset')){[yaw,tilt]=FieldFigures.view(chosen);zoom=1;look(chosen);return}
   if(b.hasAttribute('data-home')){clear();host.home()}
   else if(b.hasAttribute('data-next'))focusById(+b.dataset.next);
   else clear()
  };
  card.onpointerdown=e=>{
   if(!e.target.closest('canvas')||!chosen)return;
   e.preventDefault();e.target.setPointerCapture(e.pointerId);
   gestures.set(e.pointerId,[e.clientX,e.clientY]);anchorArt()
  };
  card.onpointermove=e=>{
   if(!drag||!gestures.has(e.pointerId)||!chosen)return;
   gestures.set(e.pointerId,[e.clientX,e.clientY]);const [a,b]=gestures.values();
   if(b&&drag.distance>1)zoom=clamp(drag.zoom*Math.hypot(b[0]-a[0],b[1]-a[1])/drag.distance,.55,3.3);
   else{
    yaw=drag.yaw-(a[0]-drag.p[0])*.021;
    tilt=clamp(drag.tilt-(a[1]-drag.p[1])*.013,-1.36,1.42)
   }
   redrawModel()
  };
  function anchorArt(){
   const [a,b]=gestures.values();
   drag=a?{yaw,tilt,zoom,p:a,distance:b?Math.hypot(b[0]-a[0],b[1]-a[1]):0}:null
  }
  card.onlostpointercapture=card.onpointerup=card.onpointercancel=e=>{gestures.delete(e.pointerId);anchorArt()};
  card.addEventListener('wheel',e=>{
   if(!chosen||!e.target.closest('canvas'))return;
   e.preventDefault();zoom=clamp(zoom*Math.exp(-clamp(e.deltaY,-220,220)*.002),.55,3.3);redrawModel()
  },{passive:false});
  card.onkeydown=e=>{
   if(!chosen||e.target.nodeName!=='CANVAS')return;
   if(e.key==='ArrowLeft')yaw-=.33;else if(e.key==='ArrowRight')yaw+=.33;
   else if(e.key==='ArrowDown')tilt=Math.max(-1.2,tilt-.17);else if(e.key==='ArrowUp')tilt=Math.min(1.3,tilt+.17);
   else if(e.key==='+'||e.key==='=')zoom=Math.min(3.3,zoom*1.23);else if(e.key==='-')zoom=Math.max(.55,zoom/1.23);
   else if(e.key==='Enter')card.querySelector('[data-studio]')?.click();else return;
   e.preventDefault();e.stopPropagation();look(chosen)
  };
  button.onclick=()=>visible(drawer.hidden);
  const detach=LocalPieces.subscribe(()=>{if(live){count();if(!drawer.hidden)list();host.redraw()}});
  function close(){
   live=false;stopDetail(true);stopActors();surface.width=surface.height=1;surface.remove();toggle.remove();gpu?.close();FigureStage.give(gpuCanvas);FigureStage.give(mini);document.removeEventListener('visibilitychange',resumeIdle);EnemyMotion.reduce.removeEventListener('change',preference);
   cancelAnimationFrame(modelFrame);detach();reset(false);hit=[];button.onclick=null;button.hidden=true;
   drawer.remove();card.remove();FieldFigures.clear()
  }
  return {studio,wave,state:stateInfo,shownIds:()=>new Set(active.map(v=>v.uid)),bind,at,dismiss,point,tap,paint,close,clear,visible,focusById,get link(){
   if(!chosen)return null;
   const placed=route.find(v=>v.uid===chosen.uid);
   return {foe:chosen.id,slot:placed?.slot?chosen.slot:null}
  },get selected(){return chosen},get opened(){return !drawer.hidden}}
 }
 return {mount,city}
})();
