'use strict';
// A floor-independent inspection camera. Playback and the turntable have
// separate clocks; closing the inspector returns to the same encounter.
window.ModelStudio=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const action=(cmd,text,tip='')=>'<button type="button" data-cmd="'+cmd+'"'+(tip?' title="'+tip+'" aria-label="'+tip+'"':'')+'>'+text+'</button>';
 const names={lf:'表世界',lfOw:'里世界',lfLow:'匍匐',lfOwLow:'里世界 · 匍匐',lfDown:'伏地',lfOwDown:'里世界 · 伏地',
  doll:'站立',dollDown:'倒地伏击',wall:'攀附',under:'铁网下方',over:'地面',creeper:'地面',sword:'大刀',spearA:'长矛 A',spearB:'长矛 B',
  boss1:'高处',boss2:'下层',boss3:'地面',boss4:'倒地',bossFrame:'追逐',bossStanding:'落地',bossCage:'悬挂',bossCold:'冷库'};
 function open(row,host){
  const dlg=document.createElement('dialog');
  dlg.className='figureStudio';
  dlg.setAttribute('aria-label',row.name+' · 动态原模');
  dlg.innerHTML='<div class="fsHead"><div class="fsMark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M16 2 29 9v14L16 30 3 23V9Z M3 9l13 7 13-7 M16 16v14M9.5 5.5l13 7v7"/></svg></div>'+
   '<div class="fsLabel"><small>动态原模</small><h2>'+esc(row.name)+'<span></span></h2></div>'+
   '<div class="fsSource"><i></i><span role="status">载入中</span></div>'+action('copy','复制链接','复制公开的动态原模链接')+action('close','<span>返回地图</span> ×','返回地图')+'</div>'+
   '<div class="fsView" tabindex="0" role="group" aria-label="拖动旋转，双指缩放或移动，方向键旋转">'+
   '<div class="fsFloor" aria-hidden="true"></div><canvas class="fsGL"></canvas><canvas class="fsCPU" hidden></canvas>'+
   '<div class="fsAngles">'+action('front','正面')+action('back','背面')+action('turn','环视','切换自动环视')+'</div>'+
   '<div class="fsTools">'+action('plus','＋','放大')+action('minus','−','缩小')+action('pan','平移','切换平移与旋转')+action('reset','复位','恢复初始镜头')+'</div>'+
   '<div class="fsReadout"><span></span><small></small></div><div class="fsHint">拖动旋转　滚轮或双指缩放</div>'+
   '<div class="fsWait" role="status">正在读取动态模型…</div></div>'+
   '<div class="fsOutfits"></div><div class="fsBar">'+action('play','暂停')+
   '<div class="fsTrack"><input type="range" min="0" max="10000" value="0" aria-label="动作进度"><span></span></div>'+
   '<select aria-label="动作播放速度"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>'+
   action('replay','重播','从头播放动作')+'</div>';
  document.body.append(dlg);
  const $=s=>dlg.querySelector(s),btn=k=>$('[data-cmd="'+k+'"]');
  const glCanvas=FigureStage.take('inspect',()=>{
   if(!closed&&gpu){gpu=null;fallback();load()}
  });
  glCanvas.className='fsGL';$('.fsGL').replaceWith(glCanvas);
  const cpu=$('.fsCPU'),stage=$('.fsView'),seek=$('input'),speed=$('select');
  const contacts=new Map();
  let gpu=null,closed=false,started=false,duration=1,seconds=0,ticket=0;
  let frame=0,previous=0,drawAt=0,dirty=true,source='',last='',mode='',locked=null;
  let yaw,tilt,zoom,pan,drag=null,turn=false,move=false;
  let elapsedPulse=0;
  let running=!EnemyMotion.reduce.matches&&!row.hold&&EnemyMotion.policy()!=='off';
  const current=()=>[yaw,tilt,zoom,pan];
  let capFocus=false,viewed=null,libraryId=-1,clipTicket=0,restLength=0;
  const shelf=document.createElement('div');shelf.className='clipShelf';shelf.hidden=true;
  $('.fsOutfits').before(shelf);
  shelf.innerHTML='<div class="clipControls"><label class="clipKind"><b>动作库</b><select aria-label="动作类别"></select></label>'+
   '<button type="button" data-move="-1" title="上个动作" aria-label="上个动作">‹</button>'+
   '<select aria-label="选择动作" class="clipSelect"></select><button type="button" data-move="1" title="下个动作" aria-label="下个动作">›</button>'+
   '<button type="button" data-move="reset">回到初始</button></div><div class="clipMeta" role="status"></div>';
  const kind=shelf.querySelector('select'),pick=shelf.querySelector('.clipSelect'),message=shelf.querySelector('.clipMeta');
  let lastForm='',entries=[],filtered=[],enabled=false;
  const quick=new Set(Object.values(FieldSurvey.walk));
  function refreshShelf(){
   const look=BookStudy.appearance(row),family=BookStudy.alias(look);
   enabled=!!gpu&&source==='mesh'&&FieldSurvey.local&&!!family;
   shelf.hidden=!enabled;
   if(!enabled)return;
   if(lastForm!==family){
    lastForm=family;
    entries=FieldSurvey.clips.filter(r=>r[1]===family).sort((a,b)=>Number(quick.has(b[0]))-Number(quick.has(a[0]))||a[0]-b[0]);
    const cats=['移动','藏身','攀爬与匍匐','待机','起身','攻击','受击','倒地与退场','事件与其他'];
    const parts=cats.filter(k=>entries.some(r=>r[2]===k));
    for(const e of entries)if(!parts.includes(e[2]))parts.push(e[2]);
    kind.replaceChildren(new Option('全部 '+entries.length,''));
    for(const k of parts)kind.add(new Option(k+' '+entries.filter(r=>r[2]===k).length,k));
    if(libraryId>=0&&!entries.some(t=>t[0]===libraryId))libraryId=-1
   }
   optionsFor();
   if(libraryId>=0)readClip(libraryId,running);else meta()
  }
  function optionsFor(){
   filtered=entries.filter(r=>!kind.value||kind.value===r[2]);
   const options=filtered.map((r,i)=>{
    const el=new Option(String(i+1).padStart(2,'0')+'　'+r[3],String(r[0]));el.title=r[6];return el
   });
   if(!kind.value)options.unshift(new Option('初始姿势','-1'));
   pick.replaceChildren(...options);
   pick.value=String(libraryId)
  }
  function meta(){
   const key=BookStudy.index.get(libraryId);
   if(!key){
    const desc=row.pose==='down'?'起身动作可单独查看，不代表必定起身。':'选择动作查看姿势和时长。';
    message.textContent=(row.type==='nurse'&&['nurse','nurse2','nurse3'].includes(BookStudy.appearance(row))?'后脑局部起伏　·　':'')+desc;
    message.title='';pick.title='';return
   }
   message.textContent=key[2]+'　·　'+key[4]+' 帧　·　'+key[5].toFixed(2)+' 秒'+(key[7]>=10?'　·　原始位移速率约 '+(key[7]/100).toFixed(2)+' 米/秒':'')+'　·　原地查看';
   message.title=pick.title=key[6]
  }
  async function readClip(id,play=true){
   const seq=++clipTicket,stamp=ticket,look=BookStudy.appearance(row);
   if(!enabled||!gpu||closed)return;
   let next=null;
   if(id>=0){
    message.textContent='正在读取动作…';shelf.setAttribute('aria-busy','true');
    try{
     next=await BookStudy.sample(look,id);
     if(closed||seq!==clipTicket||stamp!==ticket||!gpu)return;
    }catch{
     if(seq!==clipTicket||closed)return;
     message.textContent='这段动作暂时无法载入，已保留上一个姿势。';
     pick.value=String(libraryId);return
    }finally{if(seq===clipTicket)shelf.removeAttribute('aria-busy')}
   }else shelf.removeAttribute('aria-busy');
   libraryId=id;viewed=next;dlg.dataset.clip=String(id);
   duration=next?.seconds||restLength;seconds=0;previous=0;
   running=play;controls();meta();paintSoon()
  }
  kind.onchange=()=>{
   optionsFor();pick.selectedIndex=0;readClip(+pick.value,!EnemyMotion.reduce.matches||running)
  };
  pick.onchange=()=>readClip(+pick.value,!EnemyMotion.reduce.matches||running);
  shelf.onclick=e=>{
   const cmd=e.target.closest('button')?.dataset.move;if(!cmd)return;
   if(cmd==='reset'){kind.value='';optionsFor();pick.value='-1'}
   else{const n=pick.options.length;pick.selectedIndex=(Math.max(0,pick.selectedIndex)+Number(cmd)+n)%n}
   readClip(+pick.value,!EnemyMotion.reduce.matches||running)
  };
  const rear=document.createElement('button');
  rear.type='button';rear.dataset.cmd='cap';rear.textContent='后脑近看';rear.hidden=row.type!=='nurse';
  $('.fsAngles').append(rear);
  function closeup(){
   turn=move=false;zoom=1;yaw=Math.PI;tilt=.14;capFocus=true;
   pan=[0,0];controls();paintSoon()
  }

  function begin(){
   capFocus=false;
   [yaw,tilt]=FieldFigures.view(row);zoom=1;pan=[0,0];move=false;turn=false;
   drag=null;contacts.clear();controls();paintSoon()
  }
  function controls(){
   for(const [id,v]of [['play',running],['turn',turn],['pan',move]])btn(id).setAttribute('aria-pressed',String(v));
   rear.setAttribute('aria-pressed',String(capFocus));
   btn('play').textContent=running?'Ⅱ　暂停':'▶　播放';
   btn('plus').disabled=zoom>=5.5;btn('minus').disabled=zoom<=.46;
   stage.style.cursor=move?'move':'grab';
   $('.fsHint').textContent=move?'拖动平移　双指缩放':'拖动旋转　滚轮或双指缩放'
  }
  function indicators(){
   const part=row.look?EnemyMotion.styles[row.look]+(row.pose==='down'?' · 倒地':''):names[row.variant]||'';
   $('.fsLabel h2 span').textContent=part;
   $('.fsReadout span').textContent=[row.place,row.entry?.manual?'条件触发':''].filter(Boolean).join(' · ');
   $('.fsOutfits').innerHTML=EnemyMotion.uniform(row);
   $('.fsOutfits').hidden=!$('.fsOutfits').childElementCount;
   dlg.dataset.pose=row.variant;dlg.dataset.uid=row.uid;
   $('.fsFloor').hidden=row.pose==='wall'||row.pose==='under'||row.pose==='ceiling'
  }
  function setStatus(tag,text,description=''){
   dlg.dataset.art=tag;$('.fsSource span').textContent=text;$('.fsReadout small').textContent=description
  }
  function resize(){
   const bounds=stage.getBoundingClientRect();
   if(!bounds.width||!bounds.height)return;
   const w=bounds.width,h=bounds.height,dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3100000/(w*h)));
   const resolution=gpu?dpr:Math.min(dpr,Math.sqrt(1250000/(w*h)));
   const surface=gpu?glCanvas:cpu;
   surface.width=Math.max(1,Math.round(w*resolution));surface.height=Math.max(1,Math.round(h*resolution));
   paintSoon()
  }
  function update(){
   const pos=seconds/duration;
   const stamp=seconds.toFixed(2)+' / '+duration.toFixed(2)+' s';
   seek.value=String(Math.round(pos*10000));
   seek.style.setProperty('--progress',(pos*100).toFixed(2)+'%');
   if(last!==stamp){
    $('.fsTrack span').textContent=stamp;
    seek.setAttribute('aria-valuetext',stamp);last=stamp
   }
  }
  function paintSoon(){
   dirty=true;
   if(!frame&&!closed&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function draw(time){
   frame=0;
   if(closed||document.hidden)return;
   const dt=previous?clamp(time-previous,0,110)*.001:0;previous=time;
   if(running&&started){
    seconds=(seconds+dt*Number(speed.value))%duration;elapsedPulse+=dt*Number(speed.value)*1000
   }
   if(turn&&!contacts.size)yaw-=dt*.54;
   if(started&&(dirty||time-drawAt>(gpu?15:58))){
    dirty=false;drawAt=time;
    if(gpu){
     const visual={...row,waveTime:elapsedPulse,headFocus:capFocus};
     if(viewed&&row.pose!=='floor')visual.pose='floor';
     gpu.draw(visual,seconds*1000,...current(),false,viewed)
    }
    else FieldFigures.preview(cpu,{...row,clock:seconds*1000},yaw,tilt,false,zoom,true,[pan[0]*cpu.width,pan[1]*cpu.height]);
    const mesh=LocalPieces.shape(row);
    if(mesh?.box){
     const basis=EnemyMotion.basis(row,yaw,tilt),w=stage.clientWidth,h=stage.clientHeight;
     const metrics=EnemyMotion.framing(mesh.box,basis,w,h,zoom);
     const floor=$('.fsFloor'),dx=Math.round(pan[0]*w),dy=Math.round(pan[1]*h+metrics.radius[1]*metrics.k-h*.38);
     floor.style.transform='translate('+dx+'px,'+dy+'px)';
     floor.style.opacity=String(clamp(1-Math.abs(tilt)*.68,0,.85))
    }
    update()
   }
   if(started&&(running||turn)&&!frame)frame=requestAnimationFrame(draw)
  }
  let address='';
  function publishAddress(){
   const anchor=host.hash()+'-model'+(row.type==='nurse'&&row.look?'-'+row.look:'');
   address=anchor;
   if(location.hash!==anchor)try{history.replaceState(history.state,'',anchor)}catch{}
   return 'https://xuanranran.github.io/silent-hill-2-route-atlas/?v=624'+(state.ng?'&ng=1':'')+anchor
  }
  async function copy(){
   const href=publishAddress(),b=btn('copy');
   let ok=false;
   if(navigator.clipboard?.writeText)try{await navigator.clipboard.writeText(href);ok=true}catch{}
   if(!ok){
    const text=document.createElement('input');
    text.className='fsLink';text.value=href;text.readOnly=true;
    $('.fsHead').append(text);text.select();
    try{ok=document.execCommand('copy')}catch{}
    if(ok)text.remove();
    else{text.onblur=()=>text.remove();text.focus();text.select()}
   }
   b.textContent=ok?'已复制':'已选中链接';
   setTimeout(()=>{if(!closed)b.textContent='复制链接'},1750)
  }
  function use(shape,high=false){
   const ratio=started?seconds/duration:0;
   const data=high?shape:gpu?FigureStage.bindPlate(shape):null;
   if(gpu)gpu.set(data);
   duration=high?shape.seconds:shape.idle.seconds;
   seconds=duration*ratio;
   source=high?'mesh':gpu?'depth':'software';
   started=true;previous=0;
   $('.fsWait').hidden=true;
   if(high){
    setStatus(source,'高清原模 · GPU',shape.faces.toLocaleString('zh-CN')+' 个三角面');
    restLength=duration;refreshShelf()
   }
   else if(gpu)setStatus(source,'动态预览 · GPU','正在载入高清原模…');
   else setStatus(source,'兼容模式','使用彩色深度图演示动作');
   paintSoon()
  }
  function fallback(){
   gpu?.close();gpu=null;glCanvas.hidden=true;cpu.hidden=false;
   resize()
  }
  async function load(){
   const my=++ticket;
   started=false;previous=0;seconds=0;duration=1;source='';locked=null;
   shelf.hidden=true;enabled=false;viewed=null;clipTicket++;
   $('.fsWait').hidden=false;$('.fsWait').textContent='正在读取动态原模…';
   setStatus('loading','正在载入');
   indicators();resize();begin();
   const key=row.variant,request={...row};
   publishAddress();
   const face=()=>{
    if(my!==ticket||closed||source==='mesh')return;
    const shape=LocalPieces.shape(request,!gpu||mode==='error');
    if(!shape||shape===locked)return;
    locked=shape;
    try{use(shape)}catch{fallback();use(shape)}
    if(mode==='error')setStatus(source,'动态预览','高清资源暂不可用，可重试')
   };
   mode='';
   const remove=LocalPieces.subscribe(face);
   if(detach)detach();detach=remove;
   face();
   if(!gpu)return;
   try{
    const lease=await FigureStage.acquire(request),data=lease.data;
    try{
     if(my!==ticket||closed||key!==row.variant||!gpu)return;
     use(data,true);btn('retry')?.remove()
    }finally{lease.release()}
   }catch(e){
    if(my!==ticket||closed)return;
    mode='error';face();
    if(!started){$('.fsWait').hidden=false;$('.fsWait').textContent='资源未能载入。请检查网络后重试。'}
    setStatus(source||'failed','动态预览','高清资源暂不可用，可重试');
    if(!btn('retry'))$('.fsTools').insertAdjacentHTML('beforeend',action('retry','重试'));
    console.warn('高清原模读取失败',e.message)
   }
  }
  let detach=null;
  function close(){
   clipTicket++;enabled=false;
   if(closed)return;
   closed=true;ticket++;observer.disconnect();detach?.();cancelAnimationFrame(frame);
   document.removeEventListener('visibilitychange',visibility);contacts.clear();
   gpu?.close();gpu=null;cpu.width=1;FigureStage.give(glCanvas);
   // A different incoming hash belongs to the next view.
   if(location.hash===address)try{history.replaceState(history.state,'',host.hash())}catch{}
   if(dlg.open)dlg.close();
   dlg.remove();host.finish()
  }
  function visibility(){
   previous=0;
   if(document.hidden){cancelAnimationFrame(frame);frame=0}else paintSoon()
  }
  function zoomAt(next,center=[0,0]){
   const value=clamp(next,.46,5.5);
   pan=pan.map((v,i)=>clamp(center[i]+(v-center[i])*value/zoom,-1.75,1.75));
   zoom=value;controls();paintSoon()
  }
  function command(k){
   if(k==='copy'){copy();return}
   if(k==='close'){close();return}
   if(k==='retry'){LocalPieces.retry();load();return}
   if(k==='play'){running=!running;previous=0}
   if(k==='replay'){seconds=0;elapsedPulse=0;running=true;previous=0}
   if(k==='pan')move=!move;
   if(k==='turn'){turn=!turn;previous=0}
   if(k==='reset'){begin();return}
   if(k==='cap'){closeup();return}
   if(k==='front'||k==='back'){if(capFocus)zoom=1;capFocus=false;turn=false;yaw=k==='back'?Math.PI:0;tilt=.1;pan=[0,0]}
   if(k==='plus'||k==='minus')zoomAt(zoom*(k==='plus'?1.23:1/1.23));
   controls();paintSoon()
  }
  dlg.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.look){
    if(row.look!==b.dataset.look){host.choose(b.dataset.look);load()}
   }else if(b.dataset.cmd)command(b.dataset.cmd)
  };
  seek.oninput=()=>{seconds=Math.min(duration-.00005,duration*Number(seek.value)/10000);elapsedPulse=seconds*1000;running=false;controls();paintSoon()};
  speed.onchange=()=>{previous=0;paintSoon()};
  const cameraPoint=e=>{const r=stage.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]};
  const grip=()=>{
   const [a,b]=contacts.values();
   const center=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a;
   return a?{center,yaw,tilt,zoom,pan,d:b?Math.hypot(b[0]-a[0],b[1]-a[1]):0}:null
  };
  stage.addEventListener('wheel',e=>{
   e.preventDefault();const pos=cameraPoint(e);
   zoomAt(zoom*Math.exp(-clamp(e.deltaY,-225,225)*.002),[pos[0]/stage.clientWidth,pos[1]/stage.clientHeight])
  },{passive:false});
  stage.addEventListener('dblclick',e=>{if(!e.target.closest('button'))begin()});
  stage.oncontextmenu=e=>e.preventDefault();
  stage.onpointerdown=e=>{
   if(e.target.closest('button')||!started)return;
   e.preventDefault();stage.setPointerCapture(e.pointerId);
   contacts.set(e.pointerId,cameraPoint(e));drag=grip();turn=false;controls()
  };
  stage.onpointermove=e=>{
   if(!contacts.has(e.pointerId)||!drag)return;
   contacts.set(e.pointerId,cameraPoint(e));
   const {center,d}=grip(),delta=center.map((v,i)=>v-drag.center[i]);
   if(drag.d>0||move||e.shiftKey||e.buttons===2){
    zoom=clamp(drag.zoom*(drag.d>0?d/drag.d:1),.46,5.5);
    pan=center.map((v,i)=>{
     const side=i?stage.clientHeight:stage.clientWidth;
     return clamp(v/side+(drag.pan[i]-drag.center[i]/side)*zoom/drag.zoom,-1.75,1.75)
    })
   }else{
    const gain=4.8/Math.max(340,Math.min(stage.clientHeight,stage.clientWidth));
    yaw=drag.yaw-delta[0]*gain;tilt=clamp(drag.tilt-delta[1]*gain,-1.52,1.52)
   }
   controls();paintSoon()
  };
  stage.onpointercancel=stage.onpointerup=stage.onlostpointercapture=e=>{if(contacts.delete(e.pointerId))drag=grip()};
  dlg.onkeydown=e=>{
   if(e.target.closest('button,select,input')||e.ctrlKey||e.metaKey)return;
   const k=e.key;
   if(k===' ')command('play');
   else if(k==='Home')command('reset');
   else if(k==='-'||k==='='||k==='+')command(k==='-'?'minus':'plus');
   else if(k==='ArrowLeft'||k==='ArrowRight'){turn=false;yaw+=k==='ArrowLeft'?-.18:.18}
   else if(k==='ArrowUp'||k==='ArrowDown')tilt=clamp(tilt+(k==='ArrowUp'?.14:-.14),-1.52,1.52);
   else return;
   e.preventDefault();controls();paintSoon()
  };
  dlg.oncancel=e=>{e.preventDefault();close()};dlg.onclose=close;
  try{gpu=FigureStage.context(glCanvas)}catch{}

  const observer=new ResizeObserver(resize);
  dlg.showModal();if(!gpu)fallback();
  observer.observe(stage);document.addEventListener('visibilitychange',visibility);
  stage.focus({preventScroll:true});load();return {close}
 }
 return {open}
})();
