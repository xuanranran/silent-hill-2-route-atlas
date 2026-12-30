'use strict';
// One focus and filter implementation for both kinds of cutaway. Keys refer
// to the same item catalogue as the flat reader and retain difficulty variants.
window.PinDeck=(()=>{
 const groups=[['弹药',['handgun','shotgun','rifle']],['补给',['drink','syringe']],['收藏',['memo','photo','glimpse']],['道具',['quest','weapon']]];
 const codes=groups.flatMap(t=>t[1]),icons={...BOOK.field.icons,weapon:BOOK.field.icons.chainsaw};
 const accents=['#125891','#206956','#825018','#245e3a'];
 const index=new Map(BOOK.points.map((q,i)=>[q.id,i]));
 const bitmaps=new Map(),hidden=new Set(state.hiddenIcons.filter(t=>codes.includes(t)));
 const no=idx=>String(idx).padStart(2,'0');
 const enabled=p=>p&&codes.includes(p.category)&&allowed(p)&&(!MapIcons.onlyZero(p)||state.allCandidates);
 function caption(q){
  const p=q.p,def=icons[p.category];
  return q.group===3?p.name:q.group===2?def.title+' '+no(p.number)+'　'+p.name:def.title
 }
 function note(q){
  const p=q.p,t=p.supplyRule&&BOOK.field.difficulty[p.supplyRule];
  const label=q.note||p.note||'';
  if(t){
   const n=t.values[state.combat][0]?.[p.category];
   return (q.note?q.note+' ':'')+t.name+' · '+diffs[state.combat]+'难度。'+(n===0?'配置目标为零，仅供对照。':'按战斗状态分配，数量会变化。')
  }
  if(p.roomReward)return '在湖岸餐厅和劳拉对话后自动获得。';
  if(label)return label.replaceAll('{motel}',answer('motel')||'本局密码');
  if(q.group===3)return p.note||q.note||'在指示位置获取道具。';
  if(q.group<2)return '关卡配置的补给位置，实际数量以本局为准。';
  if(p.difficulties?.length<3)return '谜题难度 · '+p.difficulties.map(d=>diffs[d]).join(' / ');
  return p.category==='photo'?'在标记位置拾取奇怪照片。':'在标记位置阅读并收集。'
 }
 const color=q=>({photo:'#b51a9b',glimpse:'#713c99',memo:'#9c641f'}[q.p.category]||accents[q.group]);
 function deck(stage,button,refresh,choose,release=()=>{}){
  const host=stage.parentElement;
  const panel=document.createElement('div'),hint=document.createElement('div');
  panel.className='pinDrawer';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label','本层物资和收藏');
  panel.id=button.id+'Drawer';button.setAttribute('aria-controls',panel.id);
  hint.className='pinDetail';hint.hidden=true;
  host.append(panel,hint);
  let rows=[],marks=[],clusters=[],selected=null,hover=null,focusPoint=null,layerName='',shown=null,live=true;
  function reset(){
   const had=selected;hover=null;selected=null;shown=null;hint.hidden=true;stage.style.cursor='';if(had)release()
  }
  function dismiss(){
   if(!panel.hidden){visible(false);button.focus({preventScroll:true});return true}
   if(selected){reset();refresh();return true}
   return false
  }
  function visible(on){
   panel.hidden=!on;button.setAttribute('aria-expanded',String(!!on));hint.hidden=true;
   if(on){reset();drawList();panel.scrollTop=0;refresh()}
  }
  function drawList(){
   const counts=Object.fromEntries(codes.map(k=>[k,rows.filter(q=>q.p.category===k).length]));
   const all=codes.every(k=>!hidden.has(k));
   const tools='<div class="pinHeading"><b>'+esc(layerName)+'</b><button type="button" data-all>'+ (all?'全隐':'全显')+'</button><button type="button" data-hide aria-label="收起物资和收藏">×</button></div>';
   const filters=groups.map(([label,keys],i)=>{
    const on=keys.filter(k=>!hidden.has(k)).length;
    return '<div class="pinGroup"><button data-batch="'+i+'" type="button" aria-pressed="'+(on===0?'false':on===keys.length?'true':'mixed')+'">'+label+'</button><div>'+keys.map(k=>
     '<button type="button" aria-pressed="'+!hidden.has(k)+'" data-show="'+k+'"><img src="'+esc(icons[k].src)+'" alt="">'+esc(icons[k].title)+' <small>'+counts[k]+'</small></button>').join('')+'</div></div>'
   }).join('');
   const held=marks.filter(q=>q.reveal).length;
   const list=marks.map(q=>'<button class="pinEntry" type="button" data-select="'+q.id+'"'+(q.reveal?' data-locked="true"':'')+'><img alt="" src="'+esc(icons[q.p.category].src)+'"><span>'+esc(caption(q))+'</span><small>'+esc(q.detail||q.room||'定位')+' ›</small></button>').join('');
   const pos=panel.scrollTop;
   panel.innerHTML=tools+filters+'<div class="pinTotal">本层可见 '+(marks.length-held)+' / '+rows.length+(held?'　·　另有 '+held+' 处需破墙':'')+'　·　战斗 '+diffs[state.combat]+'　谜题 '+diffs[state.difficulty]+'</div>'+list+
    (!list?'<p class="pinEmpty">'+(rows.length?'打开上方分类即可查看。':'本层没有符合当前进度与难度的点位。')+'</p>':'');
   panel.scrollTop=pos
  }
  function apply(){
   marks=rows.filter(q=>!hidden.has(q.p.category));
   const count=marks.filter(q=>!q.reveal).length;
   button.innerHTML='物资<span>与收藏</span> <b>'+count+'</b>';
   button.setAttribute('aria-label','物资与收藏，当前显示 '+count+' 处');
   button.setAttribute('aria-expanded',String(!panel.hidden));
   if(!panel.hidden)drawList();
   for(const {p} of marks){
    const k=p.category;
    if(bitmaps.get(k)?.complete)continue;
    const img=bitmaps.get(k)||new Image();
    img.addEventListener('load',()=>{if(live)refresh()},{once:true});
    if(!bitmaps.has(k)){bitmaps.set(k,img);img.src=icons[k].src}
   }
   refresh()
  }
  function update(data,name){
   hidden.clear();for(const k of state.hiddenIcons){if(k==='chainsaw')hidden.add('weapon');else if(codes.includes(k))hidden.add(k)}
   reset();clusters=[];layerName=name;
   rows=[];
   for(const q of data){
    const id=typeof q.id==='number'?q.id:index.get(q.id);
    const p=BOOK.points[id];if(!enabled(p)||rows.some(t=>t.id===id))continue;
    const group=groups.findIndex(t=>t[1].includes(p.category));
    rows.push({...q,id,p,group})
   }
   rows.sort((a,b)=>b.group-a.group||codes.indexOf(a.p.category)-codes.indexOf(b.p.category)||(a.p.number||0)-(b.p.number||0));
   apply()
  }
  function focus(id){
   const q=rows.find(p=>p.id===id);
   if(!q)return false;
   if(hidden.delete(q.p.category))apply();
   if(q.reveal){q.reveal(q.id);return true}
   visible(false);selected=q;hover=null;shown=null;
   choose(q);refresh();return true
  }
  function setGroup(keys){
   const all=keys.every(k=>!hidden.has(k));
   for(const k of keys)all?hidden.add(k):hidden.delete(k);
   state.hiddenIcons=[...new Set([...state.hiddenIcons.filter(k=>k!=='chainsaw'&&!codes.includes(k)),...[...hidden].map(k=>k==='weapon'?'chainsaw':k)])];
   persist();reset();apply()
  }
  button.onclick=()=>visible(panel.hidden);
  panel.onclick=e=>{
   const el=e.target.closest('button');if(!el)return;
   const d=el.dataset;
   if('hide'in d){visible(false);button.focus({preventScroll:true});return}
   if('select'in d){focus(+d.select);stage.focus({preventScroll:true});return}
   const key=d.show?'[data-show="'+d.show+'"]':d.batch?'[data-batch="'+d.batch+'"]':'[data-all]';
   setGroup(d.show?[d.show]:d.batch?groups[+d.batch][1]:codes);
   panel.querySelector(key)?.focus({preventScroll:true})
  };
  hint.onclick=e=>{
   const el=e.target.closest('button');if(!el)return;
   if(el.hasAttribute('data-next'))focus(+el.dataset.next);
   else{reset();refresh();stage.focus({preventScroll:true})}
  };
  function detail(q){
   if(!q||!focusPoint||!panel.hidden){hint.hidden=true;return}
   const i=focusPoint.items;
   const key=q.id+'/'+!!selected+'/'+i.map(v=>v.id).join('-');
   if(shown!==key){
    const p=q.p;
    const image=q.group===2&&p.icon?p.icon:icons[p.category].src;
    const sub=[[q.room,q.detail].filter(Boolean).join(' · '),p.ngplus?'新游戏＋':p.normalonly?'首轮':'',q.group!==2&&p.quantity&&!p.supplyRule?'配置 × '+p.quantity:''].filter(Boolean).join(' · ');
    const same=i.length>1?'<button type="button" data-next="'+i[(i.indexOf(q)+1)%i.length].id+'">附近 '+i.length+' 件　下一件 ›</button>':'';
    hint.classList.toggle('locked',!!selected);
    hint.innerHTML='<div><img src="'+esc(image)+'" alt=""><b>'+esc(caption(q))+'</b>'+(selected?'<button type="button" aria-label="关闭物品详情">×</button>':'')+'</div>'+
     (sub?'<small>'+esc(sub)+'</small>':'')+'<p>'+esc(note(q))+'</p>'+(selected?same:'');
    shown=key
   }
   const [x,y]=focusPoint.xy,W=stage.clientWidth,H=stage.clientHeight;
   hint.hidden=false;
   const w=hint.offsetWidth,h=hint.offsetHeight;
   const left=x>w+34&&x>=W*.44?x-w-27:x+w+25<W-7?x+25:Math.min(W-w-7,Math.max(7,x-w/2));
   const vertical=left<x&&left+w>x;
   const top=vertical?(y>H/2?y-h-27:y+27):y-h/2;
   hint.style.transform='translate('+Math.round(left)+'px,'+Math.round(Math.max(5,Math.min(H-h-6,top)))+'px)'
  }
  // A dot is always at the projected XY. A badge groups very close icons
  // without displacing their anchors; zooming in separates them again.
  function paint(ctx,project,w,h,scale,opt={}){
   clusters=[];focusPoint=null;
   const simple=opt.minimal&&scale<.15;
   const overview=opt.stack&&simple;
   const radius=simple?3.3:Math.min(13,Math.max(w<580?6:7.5,Math.sqrt(scale)*20));
   const active=selected||hover;
   const queue=active?[active,...marks.filter(q=>q!==active)]:marks;
   for(const row of queue){
    if(row.reveal)continue;
    const a=project(row);if(!a)continue;
    const [x,y]=a;
    if(x<-3||y<-3||x>w+3||y>h+3)continue;
    const near=clusters.find(c=>Math.hypot(c.xy[0]-x,c.xy[1]-y)<(overview?17:radius*1.84+3));
    if(near){near.items.push(row);near.extra.push(a)}
    else clusters.push({items:[row],xy:a,extra:[]})
   }
   ctx.save();
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.lineWidth=1.1;ctx.setLineDash([]);
   const disk=(x,y,r,bg,fg)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=bg;ctx.fill();
    if(fg){ctx.strokeStyle=fg;ctx.stroke()}
   };
   for(const cluster of clusters){
    const q=cluster.items[0],p=q.p,[x,y]=cluster.xy;
    const on=active===q,accent=color(q);
    const mini=!on&&(simple||opt.path?.(x,y,radius+2)&&scale<.24);
    const r=on?Math.max(10,radius+2):mini?overview?(cluster.items.length>1?3.3:2.6):3.45:radius;
    if(on)focusPoint=cluster;
    cluster.r=r;
    if(!overview)for(const [a,b]of cluster.extra)disk(a,b,2,accent,'#fff6de');
    const img=bitmaps.get(p.category),d=icons[p.category];
    if(mini){disk(x,y,r,accent,'#fff5db');continue}
    if(on){disk(x,y,r+4.6,'#14302af0','#f6d796');disk(x,y,r+1.8,'#ffe3a1')}
    disk(x+1,y+1,r+.7,'#1a2f294a');
    disk(x,y,r,'#fffdf2',accent);
    const size=r*1.56/Math.max(d.w,d.h);
    if(img?.naturalWidth)ctx.drawImage(img,x-d.w*size/2,y-d.h*size/2,d.w*size,d.h*size);
    else disk(x,y,r*.44,accent);
    if(cluster.items.length>1){
     disk(x+r*.85,y-r*.84,5.7,accent,'#fffae9');
     ctx.font='bold 9px Body,sans-serif';ctx.fillStyle='#fff';
     ctx.fillText(cluster.items.length,x+r*.85,y-r*.84+.5)
    }
   }
   ctx.restore();detail(active);
   return clusters.map(({xy:[x,y],r})=>[x-r-1,y-r-1,r*2+3,r*2+3])
  }
  function pick(x,y,slop=0){
   if(!panel.hidden)return null;
   let hit=null,min=Infinity;
   for(const {xy,r,items} of clusters){
    const d=Math.hypot(x-xy[0],y-xy[1]);
    if(d<min&&d<=r+slop+2){min=d;hit=items[0]}
   }
   return hit
  }
  function point(x,y){
   if(selected||!panel.hidden)return;
   const next=pick(x,y);
   if(next===hover)return;
   hover=next;stage.style.cursor=next?'pointer':'';refresh()
  }
  function tap(x,y,touch){
   if(!panel.hidden){visible(false);return true}
   const q=pick(x,y,touch?6:0);
   if(!q){if(selected){reset();refresh()}return false}
   if(selected===q){reset();refresh();return true}
   return focus(q.id)
  }
  function clear(){reset();refresh()}
  function close(){live=false;button.onclick=null;hint.remove();panel.remove();stage.style.cursor=''}
  return {update,paint,visible,close,dismiss,point,focus,tap,clear,get selected(){return selected}}
 }
 return {deck,enabled}
})();
