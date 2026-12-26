'use strict';
// The floor positions remain the original encounter anchors. Appearance
// choices are limited to the classes offered by this particular spawner.
window.NurseRig=(()=>{
 const styles={nurse:'深色长袜',nurse2:'白色长袜',nurse3:'裸腿',nurseOw:'里世界 · 长袜',nurseOw2:'里世界 · 条纹'};
 const pages={pyramid:[20],mannequin:[21,22,23],spider:[22,23,21],lying:[24,25,26],nurse:[27,28],
  mandarin:[29],frame:[30],flesh:[31],mary:[32],eddie:[15,16]};
 const pref='sh2-book-nurse-appearance-v1',reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let choices={},motion=null;
 try{
  const d=JSON.parse(localStorage.getItem(pref));
  if(d&&typeof d.choice==='object'&&d.choice)choices=d.choice;
  if(typeof d.motion==='boolean')motion=d.motion
 }catch{}
 function save(){try{localStorage.setItem(pref,JSON.stringify({choice:choices,motion}))}catch{}}
 const enabled=()=>motion??!reduce.matches;
 const standing=row=>row?.type==='nurse'&&row.pose==='floor';
 function choose(row,key){
  const options=row.entry.styles;
  if(row.type!=='nurse'||!options?.length)return;
  if(options.includes(key)){choices[row.uid]=key;save()}
  const choice=choices[row.uid];
  row.look=options.includes(choice)?choice:row.entry.example;
  row.variant=row.look+(row.pose==='down'?'Down':'')
 }
 function tools(row){
  const group=row.entry.styles;
  const looks=group?.length>1?'<div class="uniform" role="group" aria-label="此点的候选造型">'+group.map(v=>
   '<button type="button" data-look="'+v+'" aria-pressed="'+(row.look===v)+'">'+styles[v]+'</button>').join('')+'</div>':'';
  const note=group?'<div class="lookNote">'+(group.length>1?'该点有 '+group.length+' 种候选，实际造型以本局为准。':'该点指定造型 · '+styles[row.look])+'</div>':'';
  const play=standing(row)?'<button type="button" data-idle aria-pressed="'+enabled()+'">'+(enabled()?'Ⅱ　暂停待机':'▶　原地待机')+'</button>':'';
  const art=pages[row.type]?'<button type="button" data-artwork>原画</button>':'';
  return {above:looks+note,actions:play+art}
 }
 // The public cutaway uses an original breathing and shifting cycle.
 // Each transform is composed about its own joint. The weapon follows
 // the same right-hand transform, so its handle stays seated in the palm.
 function procedural(mesh,ms){
  const u=ms*Math.PI*2/4850,sway=Math.sin(u),slow=Math.sin(u*.5),air=Math.sin(2*u)*.7+Math.sin(4*u)*.14;
  const M=new Float32Array(24*12),p=mesh.pivots;
  for(let i=0;i<24;i++)M[i*12]=M[i*12+5]=M[i*12+10]=1;
  function pivot(i,parent,x,y,z){
   const a=parent*12,b=i*12,h=i*3;
   const c=Math.cos(x),s=Math.sin(x),d=Math.cos(y),t=Math.sin(y),f=Math.cos(z),g=Math.sin(z);
   const X=p[h]*mesh.span/500,Y=p[h+1]*mesh.span/500,Z=p[h+2]*mesh.span/500;
   for(let j=0;j<12;j+=4){
    const v=M[a+j],w=M[a+j+1],r=M[a+j+2],m=v*f+w*g,n=w*f-v*g,l=m*t+r*d;
    const A=m*d-r*t,B=n*c+l*s,C=l*c-n*s;
    M[b+j]=A;M[b+j+1]=B;M[b+j+2]=C;
    M[b+j+3]=M[a+j+3]+(v-A)*X+(w-B)*Y+(r-C)*Z
   }
  }
  for(let j=1;j<=5;j++)pivot(j,j-1,.013*air,.012*sway,.016*slow);
  pivot(6,5,.032*sway,.045*slow,.055*air);pivot(7,6,.03*slow,.04*air,-.055*sway);
  pivot(8,7,.06*Math.sin(u*2),.072*sway,.08*slow+.022*Math.sin(6*u));
  for(const j of [9,14]){
   const sign=j===9?1:-1;
   pivot(j,5,.035*air,sign*.022*sway,.026*slow);
   pivot(j+1,j,.041*slow,.025*sign*air,.054*sign*sway);
   pivot(j+2,j+1,-.056*air,.018*sign*slow,.02*sway);
   pivot(j+3,j+2,.026*sway,.018*air,sign*.015*slow)
  }
  M.set(M.subarray(144,156),156);
  return M
 }
 function transform(mesh,ms){
  if(!mesh.idle)return procedural(mesh,ms);
  const {seconds,frames,moves}=mesh.idle;
  const u=ms/(seconds*1000)%1*frames,k=Math.floor(u),a=k*288,b=(k+1)%frames*288,r=u-k;
  const M=new Float32Array(288);
  for(let i=0;i<288;i++)M[i]=(moves[a+i]+(moves[b+i]-moves[a+i])*r)*((i&3)===3?mesh.span:1)/8192;
  return M
 }
 function deform(mesh,ms){
  if(!mesh.skin||ms==null||!(mesh.idle||mesh.pivots))return mesh;
  const M=transform(mesh,ms),skin=mesh.skin,src=mesh.points;
  const points=new Float32Array(src.length),light=mesh.lighting,lighting=light?new Int8Array(light.length):null;
  for(let i=0;i<src.length;i+=3){
   const x=src[i],y=src[i+1],z=src[i+2];
   const a=skin[i]*12,b=skin[i+1]*12,r=skin[i+2]/255;
   for(let j=0;j<3;j++){
    const p=a+j*4,q=b+j*4;
    const A=M[p]+(M[q]-M[p])*r,B=M[p+1]+(M[q+1]-M[p+1])*r,C=M[p+2]+(M[q+2]-M[p+2])*r;
    points[i+j]=A*x+B*y+C*z+M[p+3]+(M[q+3]-M[p+3])*r;
    if(lighting)lighting[i+j]=Math.max(-126,Math.min(126,A*light[i]+B*light[i+1]+C*light[i+2]))
   }
  }
  return {...mesh,points,lighting}
 }
 function change(value){motion=!!value;save()}
 return {choose,enabled,standing,change,tools,deform,pages,reduce,styles}
})();


// Local artbook leaves are kept separate from the public pose images.
window.ArtPages=(()=>{
 function open(row,finished){
  const pages=NurseRig.pages[row.type];
  const dlg=document.createElement('dialog');
  dlg.className='artPages';dlg.setAttribute('aria-label',row.name+'原画');
  dlg.innerHTML='<div class="artTop"><h3>'+esc(row.name)+' · 原画</h3><small></small><button type="button" data-quit aria-label="关闭原画">返回 3D　×</button></div>'+
   '<div class="artImage"><img draggable="false" hidden alt=""><div class="artStatus" role="status"></div></div>'+
   '<div class="artBar"><button type="button" data-side="-1" aria-label="上一张">‹</button><span></span><button type="button" data-side="1" aria-label="下一张">›</button>'+
   '<button type="button" data-minus aria-label="缩小">−</button><button type="button" data-fit>复位</button><button type="button" data-plus aria-label="放大">＋</button></div>'+
   '<input hidden type="file" accept=".sh2models,application/octet-stream,application/json" aria-label="载入含原画的本机模型包">';
  document.body.append(dlg);dlg.showModal();
  const get=s=>dlg.querySelector(s),stage=get('.artImage'),status=get('.artStatus'),img=get('img'),file=get('input');
  const contacts=new Map(),clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  let index=0,request=0,closed=false,k=1,x=0,y=0,start=null;
  const point=e=>{const r=stage.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]};
  const anchor=()=>{
   const [a,b]=contacts.values();
   const p=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a;
   return a?{p,k,x,y,d:b?Math.hypot(b[0]-a[0],b[1]-a[1]):0}:null
  };
  function paint(){
   if(img.hidden)return;
   const w=stage.clientWidth,h=stage.clientHeight,p=Math.min(w/img.naturalWidth,h/img.naturalHeight);
   const a=img.naturalWidth*p,b=img.naturalHeight*p;
   const rx=Math.max(0,(a*k-w)*.5),ry=Math.max(0,(b*k-h)*.5);
   x=clamp(x,-rx,rx);y=clamp(y,-ry,ry);
   img.style.width=a+'px';img.style.height=b+'px';
   img.style.transform='translate('+x+'px,'+y+'px) scale('+k+')';
   stage.style.cursor=k>1?'grab':'zoom-in';
   get('[data-minus]').disabled=k<=1;
   get('[data-plus]').disabled=k>=6;
   get('[data-fit]').textContent=k===1?'复位':Math.round(k*100)+'%'
  }
  function reset(){contacts.clear();start=null;k=1;x=y=0;paint()}
  function zoom(value,at=[0,0]){
   const r=clamp(value,1,6)/k;
   x=at[0]+(x-at[0])*r;y=at[1]+(y-at[1])*r;k*=r;paint()
  }
  function help(text){
   if(closed)return;
   status.hidden=false;img.hidden=true;
   status.innerHTML='<b>'+esc(text)+'</b><p>请选用包含画集的 5.8.3 或更新版本 .sh2models 文件。仅在本机读取。</p><button type="button" data-choose>载入本机模型包</button>';
   for(const el of dlg.querySelectorAll('[data-minus],[data-plus],[data-fit]'))el.disabled=true
  }
  async function show(n){
   if(closed)return;
   const ticket=++request;index=clamp(n,0,pages.length-1);
   const page=pages[index];
   reset();img.hidden=true;
   get('.artTop small').textContent='官方画集　第 '+page+' 页';
   get('.artBar span').textContent=(index+1)+' / '+pages.length;
   get('[data-side="-1"]').disabled=index===0;
   get('[data-side="1"]').disabled=index===pages.length-1;
   if(!LocalPieces.hasArt(page)){help('原画保存在本机版中');return}
   status.hidden=false;status.textContent='正在载入画集…';
   try{
    const content=await LocalPieces.originalPage(page);
    if(ticket!==request||closed)return;
    img.alt=row.name+' · 官方画集第 '+page+' 页';
    img.src='data:image/jpeg;base64,'+content;
    await img.decode();
    if(ticket!==request||closed)return;
    status.hidden=true;img.hidden=false;get('[data-fit]').disabled=false;reset()
   }catch{if(ticket===request)help('此页原画未能载入')}
  }
  file.onchange=async()=>{
   if(!file.files.length)return;
   try{
    status.textContent='正在读取本机模型包…';
    await LocalPieces.load(file.files[0]);show(index)
   }catch{help('模型包无法识别')}
  };
  dlg.onclick=e=>{
   const t=e.target.closest('button');if(!t)return;
   const d=t.dataset;
   if('quit'in d){close();return}
   if('choose'in d){file.value='';file.click();return}
   if(d.side){show(index+Number(d.side));return}
   if('minus'in d)zoom(k/1.4);else if('plus'in d)zoom(k*1.4);else if('fit'in d)reset()
  };
  dlg.onkeydown=e=>{
   if(e.key==='ArrowLeft')show(index-1);else if(e.key==='ArrowRight')show(index+1);
   else if(e.key==='+'||e.key==='=')zoom(k*1.4);else if(e.key==='-')zoom(k/1.4);else return;
   e.preventDefault()
  };
  stage.addEventListener('wheel',e=>{if(!img.hidden){e.preventDefault();zoom(k*Math.exp(-clamp(e.deltaY,-240,240)*.002),point(e))}},{passive:false});
  stage.ondblclick=e=>{if(!img.hidden)zoom(k>1?1:2.25,point(e))};
  stage.onpointerdown=e=>{
   if(img.hidden||e.button!==0)return;
   e.preventDefault();stage.setPointerCapture(e.pointerId);contacts.set(e.pointerId,point(e));start=anchor()
  };
  stage.onpointermove=e=>{
   if(!start||!contacts.has(e.pointerId))return;
   contacts.set(e.pointerId,point(e));const now=anchor();
   k=clamp(start.k*(start.d>0?now.d/start.d:1),1,6);
   x=now.p[0]+(start.x-start.p[0])*k/start.k;y=now.p[1]+(start.y-start.p[1])*k/start.k;
   paint()
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{contacts.delete(e.pointerId);start=anchor()};
  const observer=new ResizeObserver(paint);observer.observe(stage);
  function close(){
   if(closed)return;
   closed=true;request++;observer.disconnect();contacts.clear();img.removeAttribute('src');
   if(dlg.open)dlg.close();
   dlg.remove();finished()
  }
  dlg.oncancel=e=>{e.preventDefault();close()};dlg.onclose=close;
  show(0);return {close}
 }
 return {open}
})();
