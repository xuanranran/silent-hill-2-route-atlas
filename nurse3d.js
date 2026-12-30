'use strict';
// Shared motion state and skinning for chapter cutaways and town buildings.
window.EnemyMotion=(()=>{
 const styles={...FieldSurvey.labels,nurse:'深色长袜',nurse2:'白色长袜',nurse3:'裸腿',nurseOw:'里世界 · 长袜',nurseOw2:'里世界 · 条纹'};
 const pref='sh2-book-nurse-appearance-v1',store='sh2-moving-actors-1';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const options=[['all','全部动态'],['focus','仅选中'],['off','静止']];
 let choices={},scope=null;
 const scratch=new WeakMap();
 try{
  const v=JSON.parse(localStorage.getItem(pref)),t=localStorage.getItem(store);
  if(v&&typeof v.choice==='object'&&v.choice)choices=v.choice;
  if(options.some(s=>s[0]===t))scope=t
 }catch{}
 const policy=()=>scope??(reduce.matches?'off':'all');
 function change(next){
  if(!options.some(q=>q[0]===next))return;
  scope=next;try{localStorage.setItem(store,next)}catch{}
 }
 function choose(row,key){
  const entries=row.entry.styles;
  if(!entries?.length)return;
  if(entries.includes(key)){
   choices[row.uid]=key;
   try{localStorage.setItem(pref,JSON.stringify({choice:choices}))}catch{}
  }
  row.look=entries.includes(choices[row.uid])?choices[row.uid]:(entries.includes(row.entry.example)?row.entry.example:entries[0]);
  const base=FieldSurvey.extra[row.look]||row.look;
  const variant=base+(row.pose==='down'?'Down':row.pose==='crawl'&&base.startsWith('lf')?'Low':'');
  row.variant=variant in FieldSurvey.rest?variant:base;
  BookStudy.reset(row)
 }
 function uniform(row){
  const entries=row.entry.styles;
  if(!entries||entries.length<2)return '';
  return '<div class="uniform" role="group" aria-label="此点的候选造型">'+entries.map(v=>
   '<button type="button" data-look="'+v+'" aria-pressed="'+(row.look===v)+'">'+styles[v]+'</button>').join('')+'</div>'
 }
 function tools(row){
  const group=row.entry.styles;
  const note=group?'<div class="lookNote">'+(group.length>1?'该点有 '+group.length+' 种候选，实际造型以本局为准。':'该点指定造型 · '+styles[row.look])+'</div>':'';
  const animate=policy()!=='off'&&!row.hold;
  return {above:uniform(row)+note,actions:'<button type="button" data-idle aria-pressed="'+animate+'">'+(animate?'Ⅱ　暂停':'▶　播放')+'</button>'}
 }
 // Interpolate between the last and first pose as well. Translation is
 // recorded relative to the size of the actor, not the floor or camera.
 function palette(idle,clock,span,buffer){
  const {seconds,frames,moves,bones}=idle;
  const x=clock/(seconds*1000)%1*frames,k=Math.floor(x),t=x-k;
  const stride=bones*12,n=k*stride,m=(k+1)%frames*stride;
  const M=buffer||new Float32Array(stride);
  for(let i=0;i<stride;i++)M[i]=(moves[n+i]+(moves[m+i]-moves[n+i])*t)*((i&3)===3?span:1)/4096;
  return M
 }
 function deform(mesh,ms){
  if(!mesh.skin||ms==null||!mesh.idle)return mesh;
  let dst=scratch.get(mesh);
  if(!dst){
   dst={...mesh,points:new Float32Array(mesh.points.length),lighting:mesh.lighting?new Int8Array(mesh.lighting.length):null,M:new Float32Array(mesh.idle.bones*12)};
   scratch.set(mesh,dst)
  }
  if(dst.clock===ms)return dst;
  dst.clock=ms;
  const M=palette(mesh.idle,ms,mesh.span,dst.M),skin=mesh.skin,src=mesh.points;
  const points=dst.points,light=mesh.lighting,lighting=dst.lighting;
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
  return dst
 }
 // Anchor the camera to a whole-cycle bounding box. Never normalize
 // individual frames; it would make the floor swim as a hand moves.
 function basis(row,yaw,tilt,up){
  const a=yaw+Math.PI*.5,c=Math.cos(a),s=Math.sin(a),u=Math.sin(tilt),t=Math.cos(tilt);
  let f=[c,s,0],n=[0,0,['under','ceiling'].includes(row.pose)?-1:1];
  if(row.pose==='wall'){
   const m=Math.cos(up??a),v=Math.sin(up??a);
   const side=c*v-s*m,sign=side<0?-1:1;
   n=[m,v,0];f=Math.abs(row.pitch)>45?[0,0,Math.sign(row.pitch)]:Math.abs(c*m+s*v)>.98?[v,-m,0]:[v*sign,-m*sign,0]
  }
  const r=[f[1]*n[2]-f[2]*n[1],f[2]*n[0]-f[0]*n[2],f[0]*n[1]-f[1]*n[0]];
  const space=[r,f,n];
  return [...space.map(p=>p[0]),...space.map(p=>p[2]*t-p[1]*u),...space.map(p=>p[1]*t+p[2]*u)]
 }
 function framing(box,axes,w,h,zoom=1){
  const mid=[],radius=[];
  for(let j=0;j<3;j++){
   let a=0,b=0;
   for(let i=0;i<3;i++){
    const k=axes[j*3+i];
    a+=(box[0][i]+box[1][i])*.5*k;
    b+=Math.abs(k)*(box[1][i]-box[0][i])*.5
   }
   mid.push(a);radius.push(b)
  }
  const k=.92*Math.min((w-8)/(2*radius[0]+1),(h-8)/(2*radius[1]+1))*zoom;
  return {mid,k,radius}
 }
 function phase(row){
  // Desynchronise groups without changing their map positions.
  let v=13;
  for(const c of row.uid)v=(Math.imul(31,v)+c.charCodeAt(0))>>>0;
  return v%4361
 }
 return {choose,uniform,tools,change,policy,options,reduce,styles,deform,palette,basis,framing,phase}
})();
