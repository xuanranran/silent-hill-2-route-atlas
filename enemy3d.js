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
  const id=ids.get(uid),p=BOOK.points[id],enemy=records[uid];
  const row={id,uid,slot,pt:[x,y,level??h],h,p,entry:enemy,type:p.symbol,name:enemy.name,variant,place,pose,
   edge,level,yaw:rad(yaw),normal:rad(up),pitch,role:slot?(enemy.pts[slot-1][2]?'伏击位':'活动点'):'配置点'};
  NurseRig.choose(row);
  return row
 }
 function city(site,spec){
  return site.floors.flatMap((f,i)=>(f.foes||[]).filter(q=>town[q.id]).map(q=>{
   const r=decode(town[q.id],spec.levels[i]);r.part=i;r.hint=f.foeHint;
   return r
  }))
 }
 function mount(stage,button,host){
  const pane=stage.parentElement,drawer=document.createElement('div'),card=document.createElement('div'),input=document.createElement('input');
  drawer.id=button.id+'Panel';drawer.className='foeDrawer3d';drawer.setAttribute('role','region');drawer.setAttribute('aria-label','立体敌情');
  card.className='foeDetail3d';drawer.hidden=card.hidden=true;
  input.type='file';input.hidden=true;input.accept='.sh2models,application/json,application/octet-stream';input.setAttribute('aria-label','选择本机模型包');
  pane.append(drawer,card,input);button.hidden=false;button.setAttribute('aria-controls',drawer.id);
  let page=null,sheetKey='',area='',sources=[],stages=[],mode='route',phase=0,live=true;
  let route=[],all=[],rows=[],active=[],chosen=null,hover=null,hit=[],cardKey='',cardVersion=-1,drag=null,status='';
  let yaw=-.63,tilt=.27,expanded=false,zoom=1,modelFrame=0;
  const gestures=new Map();
  let idleFrame=0,elapsed=0,lastPaint=0,was=0,viewer=null;
  function freezeIdle(keep=false){
   if(idleFrame)cancelAnimationFrame(idleFrame);
   idleFrame=0;was=0;lastPaint=0;
   if(chosen&&!keep)delete chosen.clock
  }
  function animate(now){
   idleFrame=0;
   if(!live||document.hidden||viewer||!NurseRig.standing(chosen)||!NurseRig.enabled())return;
   if(!drag&&now-lastPaint>=(expanded?48:60)){
    elapsed+=was?Math.min(120,now-was):0;
    was=now;chosen.clock=elapsed;lastPaint=now;
    if(expanded)look(chosen);
    else{look(chosen);host.redraw()}
   }
   if(drag)was=0;
   idleFrame=requestAnimationFrame(animate)
  }
  function resumeIdle(){
   if(!NurseRig.standing(chosen)||!live||document.hidden||viewer||!NurseRig.enabled()){
    freezeIdle(true);return
   }
   if(!idleFrame)idleFrame=requestAnimationFrame(animate)
  }
  function resetIdle(){freezeIdle();elapsed=0;resumeIdle();if(chosen)look(chosen);host.redraw()}
  function preference(){
   cardKey='';resumeIdle();if(chosen)look(chosen);host.redraw()
  }
  document.addEventListener('visibilitychange',resumeIdle);
  NurseRig.reduce.addEventListener('change',preference);
  const disabled=()=>new Set(options.off||(state.riskLayer==='off'?keys:state.hiddenIcons.filter(k=>keys.includes(k))));
  const label=q=>[q.role,glyphs[q.pose],q.entry.manual?'条件触发':''].filter(Boolean).join(' · ');
  const number=()=>chosen||hover;
  const pressed=(v)=>' aria-pressed="'+String(!!v)+'"';
  const nearPhase=q=>stages.find(t=>t.ids.includes(q.uid));
  const segment=q=>nearPhase(q)?.title||'';
  const texts=q=>{
   const e=q.entry,story=page?.foeNotes?.[q.uid]||q.hint||e.timing||'';
   const extra=e.respawn?'此配置允许条件再生。':e.rising?'满足条件后可能起身。':'';
   const more=q.edge?'配置在剖面外缘，保留原始坐标。':'';
   return [story||extra||e.note||'由关卡数据定位。',more].filter(Boolean).join(' ')
  };
  const sourceName=()=>mode==='floor'?(host.city&&host.floor()<0?'整栋配置':'本层配置'):mode==='zone'?stages[phase]?.title||'当前阶段':'整段沿线';
  function reset(tell=true){
   const was=chosen;
   freezeIdle();elapsed=0;
   if(viewer){const activeViewer=viewer;viewer=null;activeViewer.close()}
   chosen=null;hover=null;drag=null;expanded=false;zoom=1;gestures.clear();cardKey='';card.hidden=true;stage.style.cursor='';
   if(was&&tell)host.release?.()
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
   if(expanded){maximize(false);return true}
   if(!drawer.hidden){visible(false);button.focus({preventScroll:true});return true}
   if(chosen){clear();return true}
   return false
  }
  function count(){
   const n=active.length;
   button.dataset.count=String(n);button.dataset.scope=mode;button.dataset.phase=String(phase);
   button.dataset.source=LocalPieces.active?'local':'game';
   const scopeLabel=mode==='floor'?'本层':mode==='zone'?'阶段':stages.length?'沿线':'';
   button.innerHTML=(scopeLabel?scopeLabel+'<span class="foeScopeName">敌人</span>':'敌人')+' <b>'+(!rows.length&&page?.storyFoes?.length?'剧情':n+'<span> 处</span>')+'</b>';
   button.setAttribute('aria-label','立体敌情，'+sourceName()+' '+n+' 处');
   button.setAttribute('aria-expanded',String(!drawer.hidden))
  }
  function apply(){
   const off=disabled(),zone=stages[phase];
   rows=mode==='floor'?all:mode==='zone'&&zone?route.filter(t=>zone.ids.includes(t.uid)):route;
   active=rows.filter(row=>!off.has(row.type));
   if(chosen&&!active.includes(chosen))reset();
   hit=[];hover=null;count();
   if(!drawer.hidden)list();
   LocalPieces.need(active);
   host.redraw()
  }
  function bind(plan,name,key,origin){
   reset(false);visible(false);
   page=plan;area=name;sheetKey=key;phase=0;
   stages=plan?.foeSections||[];
   const wanted=options.scope??(plan?.foeMode?state.stageEnemyScope:state.enemyScope)??'route';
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
   const hints=mode==='floor'?'包含支路与各阶段已登记位置，实际出场时间不同。':mode==='zone'?stages[phase]?.hint||'':'沿线只取每条配置的一个位置。';
   const description=sheetKey.startsWith('88-')?'同一首领在不同地点出场，按位置分别标记。':hints;
   const local=LocalPieces.available;
   const models='<div class="foeSources3d">'+(local?
    '<button type="button" data-art="game"'+pressed(!LocalPieces.active)+'>游戏造型</button>'+
    '<button type="button" data-art="local"'+pressed(LocalPieces.active)+'>本机高清</button>':'<b>游戏造型</b>')+
    '<button type="button" data-import>'+(local?'换模型包':'载入本机模型包')+'</button></div>';
   const retain=LocalPieces.saved?'<button type="button" data-forget>移除已保存的模型包</button>':
    LocalPieces.canRemember?'<button type="button" data-remember>在此浏览器记住模型包</button>':'';
   const retry=LocalPieces.failed?'<button type="button" data-retry>重试加载</button>':'';
   const msg=LocalPieces.failed?'部分造型未能完整载入，点重试可重新读取。':status||
    (LocalPieces.loading?'正在载入游戏造型…':LocalPieces.saved?'已保存在此浏览器，清除网站数据后需重新选择。':
     !local?'可选用 .sh2models 查看高清模型。文件只在本机读取。':'');
   drawer.innerHTML=title+tabs+phases+sizes+types+models+retain+retry+(msg?'<p class="modelNotice3d" role="status">'+esc(msg)+'</p>':'')+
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
    mode=route.includes(row)?'route':'floor';
    const off=disabled();off.delete(row.type);options.off=[...off];apply()
   }
   freezeIdle();elapsed=0;
   host.closePins();visible(false);hover=null;chosen=row;cardKey='';[yaw,tilt]=FieldFigures.view(row);expanded=false;zoom=1;
   LocalPieces.illustration(row,true);
   host.focus(row);resumeIdle();host.redraw();
   return true
  }
  function focusById(id,slot){
   const match=q=>q.id===id&&(slot==null||q.slot===slot);
   const q=active.find(match)||route.find(match)||all.find(match);
   return select(q)
  }
  function look(q){
   const canvas=card.querySelector('canvas');
   if(canvas&&q)FieldFigures.preview(canvas,q,yaw,tilt,false,zoom)
  }
  function redrawModel(){
   if(!modelFrame)modelFrame=requestAnimationFrame(()=>{modelFrame=0;if(live&&chosen)look(chosen)})
  }
  function maximize(value){
   if(!chosen)return;
   expanded=value;zoom=1;cardKey='';gestures.clear();drag=null;host.redraw()
  }
  function detail(record){
   const q=number();
   if((!record&&!expanded)||!q||!drawer.hidden){card.hidden=true;return}
   const locked=!!chosen,point=record?.group||[q];
   const key=[q.uid,q.slot,+locked,point.map(t=>t.id).join(',')].join('/');
   if(key!==cardKey){
    cardKey=key;cardVersion=LocalPieces.revision;
    card.classList.toggle('large',expanded);
    const same=point.length>1&&locked?'<button type="button" data-next="'+point[(point.indexOf(q)+1)%point.length].id+'">附近 '+point.length+' 处 · 下一处 ›</button>':'';
    const match=route.find(v=>v.uid===q.uid);
    const switchPoint=match?.slot&&locked?'<button type="button" data-other="'+(q.slot?0:match.slot)+'">'+(q.slot?'刷出点':'沿线位置')+'</button>':'';
    const story=[segment(q),q.place,label(q)].filter(Boolean).join(' · ');
    const name=esc(q.name);
    const widgets=locked?NurseRig.tools(q):null;
    card.classList.toggle('locked',locked);card.classList.toggle('hasLooks',!!q.entry.styles);
    card.innerHTML='<div class="foeHead3d"><b>'+name+'</b><span>'+esc(LocalPieces.label(q))+'</span>'+
     (locked?'<button type="button" data-close aria-label="关闭敌人详情">×</button>':'')+'</div>'+
     (locked?'<canvas width="'+(expanded?920:372)+'" height="'+(expanded?780:256)+'" tabindex="0" title="拖动旋转，滚轮或双指缩放" aria-label="立体模型，拖动或方向键旋转，滚轮或双指缩放"></canvas>':'')+
     '<div class="foeSpot3d">'+esc(story)+'</div><p>'+esc(texts(q))+'</p>'+
     (locked?widgets.above+'<div class="foeFoot3d">'+widgets.actions+(expanded?'<span>拖动旋转 · 双指或滚轮缩放</span><button type="button" data-reset>复位</button>':same+switchPoint)+
     '<button type="button" data-expand>'+ (expanded?'收起':'放大模型')+'</button>'+(expanded?'':'<button type="button" data-home>回走线</button>')+'</div>':'');
    if(locked)look(q)
   }else if(cardVersion!==LocalPieces.revision){
    // A sharper image can arrive while the pointer is held. Keep the
    // canvas, keyboard focus, drag origin and zoom throughout the swap.
    cardVersion=LocalPieces.revision;
    card.querySelector('.foeHead3d span').textContent=LocalPieces.label(q);
    if(locked)look(q)
   }
   card.hidden=false;
   const W=stage.clientWidth,H=stage.clientHeight,w=card.offsetWidth,h=card.offsetHeight;
   if(expanded){card.style.transform='';return}
   const [x,y]=record.pos;
   let l=x<W*.48?W-w-12:12,t=clamp((H-h)/2,6,H-h-5);
   if(!locked){l=x+w+29<W?x+23:Math.max(6,x-w-24);t=clamp(y-h/2,8,H-h-8)}
   if(W<500&&locked){l=(W-w)*.5;t=y>H*.58?6:H-h-6}
   card.style.transform='translate('+Math.round(Math.max(4,l))+'px,'+Math.round(Math.max(3,t))+'px)'
  }
  function paint(ctx,project,yaw0,tilt0,scale,W,H,minimal=false){
   const target=number(),candidates=[],used=[];
   let spot=null;
   for(const q of active){
    const pos=project(q);
    if(!pos||pos[0]<-20||pos[0]>W+20||pos[1]<-20||pos[1]>H+20)continue;
    const wide=['frame','mandarin','flesh','pyramid','mary'].includes(q.type);
    const minimum=(minimal?15:W<520?23:26)*(q.type==='creeper'?.73:wide?1.22:1);
    const raw=clamp(scale*sizes[q.type],minimum,wide?116:94)*options.size;
    const size=Math.round(q===chosen?Math.max(raw,W<480?60:82):raw);
    candidates.push({q,pos,size,group:[q]})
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
   hit=[];ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
   for(const record of used){
    const {q,pos:[x,y],size,group}=record;
    if(q===target)spot=record;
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
    const box=FieldFigures.stamp(ctx,q,record.pos,yaw0,tilt0,size);
    const [a,b,w,h]=box;
    if(group.length>1&&!minimal){
     const sx=a+w-3,sy=b+4;
     ctx.beginPath();ctx.roundRect(sx-6.5,sy-6.5,13,13,3);ctx.fillStyle='#752a20';ctx.fill();ctx.strokeStyle='#fff4db';ctx.lineWidth=1;ctx.stroke();
     ctx.fillStyle='#ffefd9';ctx.font='bold 10px Body,sans-serif';ctx.fillText(group.length,sx,sy+.5)
    }
    record.rect=box;hit.push(record)
   }
   ctx.restore();
   detail(spot);
   return hit.map(h=>h.rect)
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
   const d=v.dataset;status='';
   if('close'in d){dismiss();return}
   if('range'in d){mode=options.scope=d.range}
   else if('actor'in d){focusById(+d.actor,+d.slot);return}
   else if('zone'in d){
    const pick=stages[+d.zone];if(pick)host.phase(pick);
    return
   }else if('size'in d)options.size=+d.size;
   else if('import'in d){input.value='';input.click();return}
   else if('art'in d){LocalPieces.toggle(d.art==='local');return}
   else if('retry'in d){LocalPieces.retry();return}
   else if('remember'in d||'forget'in d){
    v.disabled=true;
    const keep='remember'in d;
    const job=keep?LocalPieces.remember():LocalPieces.forget();
    job.then(()=>{status=keep?'已记住模型包。下次打开会自动载入。':'已移除浏览器中的模型包。'},
     ()=>{status=keep?'暂时无法保存到本机。本页仍可使用已选模型。':'暂时无法移除，请稍后再试。'}).finally(()=>{if(live)list()});
    return
   }
   else{
    const off=disabled(),set='type'in d?[d.type]:keys;
    const none='type'in d?off.has(d.type):all.some(q=>off.has(q.type))||!all.length;
    for(const t of set)none?off.delete(t):off.add(t);
    options.off=[...off]
   }
   save();apply()
  };
  input.onchange=async()=>{
   const f=input.files[0];if(!f)return;
   status='正在读取本机模型包…';list();
   try{await LocalPieces.load(f);status=LocalPieces.legacy?'旧包已载入。护士使用校对后的游戏造型，原画需 5.8.3 模型包。':'已载入本机高清模型。仅在本页使用，除非选择记住。'}
   catch{status='无法识别这个模型包，请使用配套的 .sh2models 文件。'}
   if(live){list();host.redraw()}
  };
  card.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-artwork')&&chosen){
    if(viewer)return;
    freezeIdle(true);
    viewer=ArtPages.open(chosen,()=>{viewer=null;if(chosen&&live){resumeIdle();host.redraw()}});
    return
   }
   if(b.hasAttribute('data-idle')&&NurseRig.standing(chosen)){
    NurseRig.change(!NurseRig.enabled());preference();return
   }
   if(b.dataset.look&&chosen?.entry.styles?.includes(b.dataset.look)){
    for(const row of sources)if(row.uid===chosen.uid)NurseRig.choose(row,b.dataset.look);
    LocalPieces.need(active);LocalPieces.illustration(chosen,true);
    cardKey='';resetIdle();return
   }
   if(b.hasAttribute('data-expand')){maximize(!expanded);return}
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
    yaw=drag.yaw-(a[0]-drag.p[0])*(expanded?.011:.021);
    tilt=clamp(drag.tilt-(a[1]-drag.p[1])*(expanded?.008:.013),-1.36,1.42)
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
   else if(e.key==='Enter')maximize(!expanded);else return;
   e.preventDefault();e.stopPropagation();look(chosen)
  };
  button.onclick=()=>visible(drawer.hidden);
  const detach=LocalPieces.subscribe(()=>{if(live){count();if(!drawer.hidden)list();host.redraw()}});
  function close(){
   live=false;document.removeEventListener('visibilitychange',resumeIdle);NurseRig.reduce.removeEventListener('change',preference);
   cancelAnimationFrame(modelFrame);detach();reset(false);hit=[];button.onclick=null;button.hidden=true;
   drawer.remove();card.remove();input.remove();FieldFigures.clear()
  }
  return {bind,at,dismiss,point,tap,paint,close,clear,visible,focusById,get link(){
   if(!chosen)return null;
   const placed=route.find(v=>v.uid===chosen.uid);
   return {foe:chosen.id,slot:placed?.slot?chosen.slot:null}
  },get selected(){return chosen},get opened(){return !drawer.hidden}}
 }
 return {mount,city}
})();
