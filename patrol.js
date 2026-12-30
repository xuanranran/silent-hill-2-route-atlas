'use strict';
// One actor, one clock in level centimetres. Changing camera, focus or the
// currently viewed floor must never move a monster or advance the player's route.
window.FloorWander=(()=>{
 const F=FieldSurvey,S=BookStudy,D=F.strides,pi=Math.PI,tau=2*pi;
 const pref='sh2-3d-area-walk-623';
 const limit=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 let area=true;
 try{area=localStorage.getItem(pref)!=='event'}catch{}
 function set(v){area=v==='area';try{localStorage.setItem(pref,area?'area':'event')}catch{}}
 const active=()=>area;
 const labels={links:'闭合巡逻',pool:'区域巡逻',return:'区间往返',area:'范围内走动',span:'区间往返'};
 const reasons={
  links:'沿关卡中相连的行动点循环。',
  pool:'游戏会从同一组行动点中选择目标。这里示范其中一条走法。',
  return:'按同组可达行动点演示折返，回程顺序为估计。',
  area:'只在关卡标出的活动范围内折返，端点按可走地面推算。',
  span:'在已知移动路段的可通行部分演示往返。'
 };
 const caption=r=>labels[r.mode]+(r.low?' · 匍匐':'');
 const help=r=>reasons[r.mode]+(r.preview?'图中预演活动时的状态，实际出现取决于进度。':'');
 function valid(row,selected){
  const mode=selected?row.presentation:'';
  return !!(row.survey?.roam&&(mode==='roam'||!mode&&area))
 }
 function curveTime(series,w){
  const t=limit(w)*(series.length-1),k=Math.floor(t);
  return (series[k]+((series[k+1]??10000)-series[k])*(t-k))/10000
 }
 function stride(curve,t){
  if(!curve)return t;
  const n=Math.floor(t);
  return n+curveTime(curve,t-n)
 }
 const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const mix=(a,b,k)=>a+(b-a)*k;
 const smooth=x=>x*x*(3-2*x);
 const heading=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
 const delta=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 function random(seed,k){
  let n=(seed+Math.imul(k+1,0x9e3779b1))|0;
  n=Math.imul(n^(n>>>15),0x2c1b3c6d);
  return ((n^(n>>>12))>>>0)/4294967296
 }
 const point=(leg,dist)=>{
  const a=leg.path,d=limit(dist,0,leg.len);
  let j=leg.startIndex||1;
  if(j>=a.length||d<a[j-1].d)j=1;
  while(j<a.length-1&&d>a[j].d)j++;
  const from=a[j-1],to=a[j],r=limit((d-from.d)/Math.max(1e-5,to.d-from.d));
  return [mix(from.p[0],to.p[0],r),mix(from.p[1],to.p[1],r),mix(from.p[2],to.p[2],r)]
 };
 const groups=(row,r)=>{
  if(r.low)return 'low';
  if(row.type==='nurse')return S.appearance(row).startsWith('nurseOw')?'nurseOw':'nurse';
  if(row.type==='mandarin')return S.appearance(row);
  return {lying:'lf',mannequin:'doll',spider:'wall',creeper:'creeper'}[row.type]
 };
 function turning(group,angle,seed){
  const options=D.turns[group];if(!options||Math.abs(angle)<.62)return null;
  const allowed=options.filter(v=>angle*v.radians>0);
  if(!allowed.length)return null;
  const match=allowed.reduce((a,b)=>Math.abs(b.radians-angle)<Math.abs(a.radians-angle)?b:a);
  if(Math.abs(match.radians-angle)>.64&&Math.abs(angle)<2.7)return null;
  return match
 }
 function build(q){
  const r=q.survey.roam,group=groups(q,r),look=S.appearance(q);
  const options=D.walk[group];
  const code=options?options[(r.seed%options.length)]:F.walk[group];
  const stand=r.low?F.rest.lfLow:(F.rest[look]??S.restKey(q,look));
  const clip=S.index.get(code),gait=F.gait[code],speed=gait?.[0]||clip?.[7]||70;
  const period=(clip?.[5]||1)*1000;
  const ends=[],points=r.points,basis=points[0].normal;
  let path=[{d:0,n:0,p:points[0].p}],dist=0,cap=Infinity;
  for(let i=1;i<points.length;i++){
   const v=points[i],prev=path.at(-1).p;
   const d=delta(v.p,prev);if(d<.001)continue;
   if(v.limit>0)cap=Math.min(cap,v.limit);
   dist+=d;path.push({d:dist,p:v.p,n:i});
   if(v.via&&i<points.length-1)continue;
   const first=path[0].p,last=v.p;
   ends.push({path,len:dist,from:heading(first,path[1].p),to:heading(prev,last),a:first,b:last,v,cap});
   path=[{d:0,n:i,p:last}];dist=0;cap=Infinity
  }
  const parts=[],start=r.seed%101/100;
  let clock=0,phase=start*period,walkLength=0;
  const span=(kind,duration,info)=>{
   if(duration<1)return;
   parts.push({...info,kind,aTime:clock,bTime:clock+duration,duration});clock+=duration
  };
  for(let i=0;i<ends.length;i++){
   const leg=ends[i],next=ends[(i+1)%ends.length],v=leg.v;
   let angle=norm(next.from-leg.to);
   if(Math.abs(angle)>pi-.016)angle=(group==='lf'?1:random(r.seed,i+17)<.5?-1:1)*pi;
   const rate=Math.max(.05,Math.min(1,leg.cap/speed)),velocity=speed*rate;
   const ms=1000*leg.len/velocity;
   const entering=phase/period,leaving=(phase+ms*rate)/period;
   const first=stride(gait?.[1],entering),last=stride(gait?.[1],leaving);
   const prev=ends[(i-1+ends.length)%ends.length],corner=norm(leg.from-prev.to);
   const startBend=Math.abs(corner)<.64?corner:0,endBend=Math.abs(angle)<.64?angle:0;
   span('move',ms,{...leg,code,rate,offset:phase,period,curve:gait?.[1],first,last,startBend,endBend});
   walkLength+=leg.len;phase=(phase+ms*rate)%period;
   let seconds=0;
   if(v.wait?.[1]>0)seconds=mix(Math.max(0,v.wait[0]),v.wait[1],random(r.seed,i+57));
   else if(Math.abs(angle)>2.45&&r.mode!=='links')seconds=.3+random(r.seed,i)*.56;
   const lastNode=leg.path.at(-1).n;
   const clear=r.room?Math.min(r.room[lastNode-1],r.room[lastNode%r.room.length]):0;
   if(seconds>.025)span('rest',1000*seconds,{clear,at:leg.b,angle:leg.to,code:stand,offset:0,rate:1});
   if(Math.abs(angle)>=.64){
    const turn=turning(group,angle,r.seed),handle=turn?.id??stand;
    const reps=turn?Math.max(1,Math.round(Math.abs(angle/turn.radians))):1;
    const authored=turn?1000*S.index.get(handle)[5]*reps:0;
    const initial=1000*Math.abs(angle)*180/(pi*(r.profile?.yaw||142));
    const length=turn?limit(initial,authored*.74,authored*1.16):limit(initial,155,1650);
    span('turn',length,{clear,at:leg.b,angle:leg.to,change:angle,code:handle,offset:0,
     curve:turn?.curve,reps,rate:turn?authored/length:1})
   }
  }
  // Stagger patrols that share a lane; start each on a moving leg.
  const initial=parts[0],offset=initial?Math.min(initial.duration*.68,1200)*random(r.seed,31):0;
  return {parts,period:clock,walkLength,code,stand,look,basis,group,offset}
 }
 function init(q){
  if(!q.survey?.roam)return;
  q.roaming=build(q);q.roamTime=q.roaming.offset;q.roamRounds=0;restore(q);
 }
 function place(step,u){
  if(step.kind==='turn'){
   const time=u*step.reps,whole=Math.floor(time);
   const k=step.curve?(whole+curveTime(step.curve,time-whole))/step.reps:smooth(u);
   return [step.at,step.angle+step.change*k]
  }
  if(step.kind==='rest')return [step.at,step.angle];
  const t=(step.offset+u*step.duration*step.rate)/step.period;
  const f=step.last-step.first>.00003?limit((stride(step.curve,t)-step.first)/(step.last-step.first)):u;
  const dist=f*step.len,reach=Math.min(22,step.len*.32);
  const at=point(step,dist),a=point(step,dist-reach),b=point(step,dist+reach);
  let angle=heading(a,b);
  angle-=step.startBend*.5*(1-smooth(limit(dist/reach)));
  angle+=step.endBend*.5*(1-smooth(limit((step.len-dist)/reach)));
  return [at,angle,dist]
 }
 function blendPose(q,previous,step,elapsed,bits){
  if(!previous||!bits||previous.code===step.code)return bits;
  const fade=Math.min(162,step.duration*.32,previous.duration*.35);
  if(elapsed>=fade)return bits;
  const last=S.current(q,previous.code)?.pose;
  if(!last||last.bones!==bits.pose.bones)return bits;
  const pose=bits.pose,alpha=smooth(limit(elapsed/fade));
  const finish=previous.offset+previous.duration*previous.rate;
  const temp=q.fadeBones||(q.fadeBones=new Float32Array(pose.bones*12));
  if(temp.length<pose.bones*12)return bits;
  const sample=(out,ms,repeat)=>{
   pose.sample(out,ms,repeat);last.sample(temp,finish-.01,true);
   for(let i=0;i<pose.bones*12;i++)out[i]=mix(temp[i],out[i],alpha);
   return out
  };
  return {shape:bits.shape,pose:{...pose,sample}}
 }
 function sample(q,dt,on,yaw,tilt,axes){
  let loop=q.roaming;
  if(!loop||loop.look!==S.appearance(q)){
   const fraction=loop?.period?q.roamTime/loop.period:0;
   init(q);loop=q.roaming;q.roamTime=loop.period*fraction
  }
  if(!loop?.period)return null;
  if(on&&dt>0){
   q.roamTime+=dt;
   if(q.roamTime>=loop.period){
    q.roamRounds+=Math.floor(q.roamTime/loop.period);
    q.roamTime%=loop.period
   }
  }
  const t=q.roamTime,parts=loop.parts;
  const k=Math.max(0,parts.findIndex(p=>p.bTime>t));
  const phase=parts[k],elapsed=t-phase.aTime,u=limit(elapsed/phase.duration);
  remember(q);
  const [at,angle,distance]=place(phase,u),dir=[Math.cos(angle),Math.sin(angle),0];
  const state=!on?'暂停':phase.kind==='turn'?'转身':phase.kind==='rest'?'停留':loop.group==='low'?'匍匐巡逻':'巡逻';
  return {at,distance,axes:axes(dir,loop.basis,yaw,tilt),normal:loop.basis,angle,state,
   activeArea:true,moving:phase.kind==='move',turning:phase.kind==='turn',paused:!on,code:phase.code,
   next:parts[(k+1)%parts.length].code,remain:phase.bTime-t,step:k,elapsed,
   ms:phase.offset+elapsed*phase.rate,fraction:t/loop.period,bits:null,ghost:false,gone:false}
 }
 function attach(q,s,notify){
  const get=code=>{
   if(code==null)return null;
   const ready=S.current(q,code);
   if(!ready)S.warm(q,code,notify);
   return ready
  };
  const ready=get(s.code);
  if(!s.activeArea){s.bits=ready;return}
  const loop=q.roaming,parts=loop.parts;
  if(s.remain<1100&&s.next!==s.code)get(s.next);
  if(ready){
   s.bits=blendPose(q,parts[(s.step+parts.length-1)%parts.length],parts[s.step],s.elapsed,ready)
  }
 }
 const paths=q=>q.survey?.roam?.points||[];
 // Keep the phase for a UID when the atlas changes the active step, switches
 // from its shop to the street, or replaces a spawn marker with a route slot.
 const phases=new Map();
 function remember(q){
  if(q.uid&&q.roaming?.period>0)phases.set(q.uid,{time:q.roamTime/q.roaming.period,
   rounds:q.roamRounds,shift:q.passVector})
 }
 function restore(q){
  const held=phases.get(q.uid);if(!held)return;
  q.roamTime=held.time*q.roaming.period;q.roamRounds=held.rounds;
  q.passVector=held.shift
 }
 const reachAt=(q,position)=>{
  const region=q.survey.roam,room=region.room;
  if(!room)return 0;
  const p=region.points,at=position.step,leg=q.roaming.parts[at];
  if(leg.kind!=='move')return leg.clear||0;
  // The allowance is computed over the whole segment in the building.
  // Ease back to a tighter corridor while still on the open side.
  const d=position.distance;
  let i=1;while(i+1<leg.path.length&&leg.path[i].d<d)i++;
  const index=leg.path[i].n-1,k=room.length;
  let value=room[index],before=d-leg.path[i-1].d,after=leg.path[i].d-d;
  if(!value)return 0;
  for(let n=1;n<k&&(before<72||after<72);n++){
   const left=(index-n+k)%k,right=(index+n)%k;
   value=Math.min(value,room[left]+before*.50,room[right]+after*.50);
   before+=delta(p[left].p,p[left+1].p);after+=delta(p[right].p,p[right+1].p)
  }
  return limit(value,0,36)
 };
 function separate(rows,dt){
  const near=rows.filter(v=>v.movement.activeArea&&v.q.survey.roam.room);
  if(!near.length)return;
  const byId=new Map(near.map(v=>[v.q.uid,v]));
  for(const a of near){
   a.shift=[0,0];a.free=reachAt(a.q,a.movement);
   if(!a.q.passSide)a.q.passSide=new Map()
  }
  for(const a of near){
   const u=a.q.uid,A=a.movement;
   for(const v of a.q.survey.roam.withIds){
    const b=byId.get(v);if(!b||u>=v)continue;
    const B=b.movement;
    const x=A.at[0]-B.at[0],y=A.at[1]-B.at[1],dist=Math.hypot(x,y);
    if(dist>158||Math.abs(A.at[2]-B.at[2])>76){a.q.passSide.delete(v);continue}
    let n=a.q.passSide.get(v);
    if(!n){
     const heading=s=>s.moving&&!s.paused?[Math.cos(s.angle),Math.sin(s.angle)]:[0,0];
     const aa=heading(A),bb=heading(B);
     let dx=aa[0]-bb[0],dy=aa[1]-bb[1],s=Math.hypot(dx,dy);
     if(s<.32){dx=Math.cos(A.angle);dy=Math.sin(A.angle);s=1}
     const sign=dx*y-dy*x<0?-1:1;
     n=[-sign*dy/s,sign*dx/s];a.q.passSide.set(v,n)
    }
    const d=x*n[0]+y*n[1],side=Math.sqrt(Math.max(0,dist*dist-d*d));
    if(Math.abs(d)>78||side>142)continue;
    const shareA=A.paused?0:a.free,shareB=B.paused?0:b.free,total=shareA+shareB;
    if(!total)continue;
    const width=Math.min(total,Math.max(0,69-d))*smooth(limit((142-side)/118));
    for(const i of [0,1]){
     a.shift[i]+=n[i]*width*shareA/total;b.shift[i]-=n[i]*width*shareB/total
    }
   }
  }
  for(const a of near){
   const m=a.movement,q=a.q,prev=q.passVector||[0,0],alpha=m.paused?0:1-Math.exp(-dt/76);
   const x=mix(prev[0],a.shift[0],alpha),y=mix(prev[1],a.shift[1],alpha);
   const weight=Math.min(1,a.free/Math.max(.00001,Math.hypot(x,y)));
   q.passVector=[weight*x,weight*y];
   m.at=[m.at[0]+q.passVector[0],m.at[1]+q.passVector[1],m.at[2]];
   m.shifted=weight*Math.hypot(x,y)>.01;
   remember(q)
  }
 }
 return {active,set,caption,help,valid,sample,init,attach,paths,separate}
})();
'use strict';
// The floor owns the projection. The animation clock never writes to the
// stored spawn, the route, the user's chapter progress or enemy counts.
window.FieldPatrol=(()=>{
 const F=FieldSurvey,S=BookStudy,records=FieldRoutes;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),delta=(a,b)=>a.map((v,i)=>b[i]-v);
 const interp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),d3=(a,b)=>Math.hypot(...delta(a,b)),up=[0,0,1];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=(v,f=up)=>{const n=Math.hypot(...v);return n<.00001?f:v.map(x=>x/n)};
 const turn=(a,b,t,forward)=>{
  const c=clamp(dot(a,b),-1,1);
  if(c>.997)return unit(interp(a,b,t));
  const direction=c<-.997?unit(cross(cross(a,forward),a),[1,0,0]):unit(b.map((v,i)=>v-c*a[i]));
  const arc=Math.acos(c)*t;return a.map((v,i)=>v*Math.cos(arc)+direction[i]*Math.sin(arc))
 };
 function axes(dir,n,yaw,tilt){
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.sin(tilt),b=Math.cos(tilt);
  const right=unit(cross(dir,n),Math.abs(n[2])>.95?[1,0,0]:unit(cross([0,0,1],n)));
  const front=unit(cross(n,right));
  const basis=[right,front,n].map(v=>[v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]);
  return [...basis.map(q=>q[0]),...basis.map(q=>q[2]*b-q[1]*a),...basis.map(q=>q[1]*b+q[2]*a)]
 }
 function crossing(box,route){
  // Scale and rotate both ends into the local trigger box. In this frame
  // the boundary is [-1,1]. A diagonal approach must not fire at its AABB.
  if(!route?.segs?.length)return Infinity;
  const [cx,cy,u,v,w,z,base,extent]=box;
  const local=p=>[(p[0]-cx)*u+(p[1]-cy)*v,(p[0]-cx)*w+(p[1]-cy)*z];
  for(const e of route.segs){
   const a=local(e.a),b=local(e.b);
   if(Math.min(Math.abs(e.a[2]+88-base),Math.abs(e.b[2]+88-base))>extent+104)continue;
   let lo=0,hi=1;
   for(let j=0;j<2;j++){
    const d=b[j]-a[j];if(Math.abs(d)<1e-7){if(Math.abs(a[j])>1){lo=2;break}continue}
    const p=(-1-a[j])/d,q=(1-a[j])/d;
    lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
   }
   if(lo<=hi&&route.total>0)return (e.start+lo*e.len)/route.total
  }
  return Infinity
 }
 function triggerTime(config,route){
  if(config.leg&&String(route?.key)!==config.leg)return Infinity;
  if(config.serial){
   let previous=0;
   for(const v of config.serial){
    const arrival=crossing(v,route);
    if(arrival<previous)return Infinity;
    previous=arrival
   }
   return previous
  }
  const boxes=config?.trips;
  return boxes?.length?Math.min(...boxes.map(b=>crossing(b,route))):0
 }
 function pointInside(x,y,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const [a,b]=poly[i],[c,d]=poly[j];
   if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside
  }
  return inside
 }
 function pace(q,p){
  const v=q.type==='lying'?p.low?'low':'lf':q.type==='mannequin'?'doll':q.type==='spider'?'wall':
   q.type==='nurse'?S.appearance(q)?.startsWith('nurseOw')?'nurseOw':'nurse':q.type==='creeper'?'creeper':S.appearance(q);
  return F.walk[v]
 }
 function footPosition(curve,time,length){
  const f=time/length,cycle=Math.floor(f),r=(f-cycle)*(curve.length-1),a=Math.floor(r);
  return cycle+((curve[a]||0)+((curve[a+1]??10000)-(curve[a]||0))*(r-a))*.0001
 }
 function footFraction(seg,elapsed){
  const curve=seg.curve;if(!curve)return clamp(elapsed/(seg.end-seg.start));
  const t=footPosition(curve,(seg.offset+elapsed)*seg.rate,seg.period);
  return clamp((t-seg.first)/(seg.last-seg.first))
 }
 function timing(q){
  const survey=q.survey,points=survey.points;
  let end=0,loopAt=null,last=[Math.cos(q.yaw),Math.sin(q.yaw),0],prev=points[0],walking=0;
  const spans=[];
  for(let j=1;j<points.length;j++){
   const p=points[j],dist=d3(prev.p,p.p);
   const turnSurface=p.surface&&dot(prev.normal,p.normal)<.48;
   const special=turnSurface?(p.normal[2]<-.7?survey.profile?.transition?.corner:survey.profile?.transition?.edge):null;
   const move=p.vault??p.enter??special??pace(q,p),source=S.index.get(move);
   const profile=F.gait[move];
   const stride=clamp(profile?.[0]||source?.[7]||89,16,800);
   const speed=Math.min(p.limit>0?p.limit:Infinity,stride);
   const ms=p.vault!=null||p.enter!=null?1000*(source?.[5]||.57):1000*dist/speed;
   if(ms>1){
    const dir=p.front||unit(delta(prev.p,p.p),last);
    const run={start:end,end:end+ms,a:prev.p,b:p.p,n:prev.normal,m:p.normal,dir,turn:last,code:move,offset:p.enter!=null?0:walking,low:p.low,phase:p.surface?'surface':'walk',entry:p.enter!=null,shift:!!special,rate:speed/stride,gate:q.gateAt?.get(j)??0};
    if(special){run.offset=0;run.rate=1000*source[5]/ms}
    if(p.vault!=null){run.offset=0;run.rate=1;run.phase='vault';run.entry=true}
    if(profile&&source){
     run.period=source[5]*1000;
     run.first=footPosition(profile[1],run.offset*run.rate,run.period);
     run.last=footPosition(profile[1],(run.offset+ms)*run.rate,run.period);
     if(run.last-run.first>.0001)run.curve=profile[1]
    }
    if(j===1)run.turn=dir;
    spans.push(run);last=dir;end+=ms;walking+=ms
   }
   if((p.prep!=null||p.rise)&&p.low&&q.type==='lying'){
    const stand=S.index.get(F.rise);
    if(stand){
     const delay=stand[5]*1000;
     spans.push({start:end,end:end+delay,a:p.p,b:p.p,n:p.normal,m:p.normal,dir:last,turn:last,code:F.rise,offset:0,phase:'rise',entry:true});
     end+=delay;walking=0
    }
   }
   if(survey.loop===j)loopAt=end;
   if(p.wait?.[0]>0){
    const wait=p.wait[0]*1000;
    spans.push({start:end,end:end+wait,a:p.p,b:p.p,n:p.normal,m:p.normal,dir:last,turn:last,code:p.low?F.rest.lfLow:S.restKey(q,S.appearance(q)),offset:0,phase:'wait'});
    end+=wait
   }
   prev=p
  }
  return {spans,loopAt,end,last}
 }
 function describe(q){
  const c=q.survey;
  if(!c)return '';
  if(c.roam)return FloorWander.caption(c.roam);
  if(c.event==='laundry')return '翻窗后 · 视线触发';
  if(c.event==='sunrise')return '向阳侧门 · 上爬后退场';
  if(c.event==='return')return '雕像后 · 追逐';
  if(c.hold)return c.hold;
  if(c.vehicle)return '匍匐 · '+c.vehicle.label;
  const h=c.hides?.length;
  const motion=c.loop!=null?'巡逻':c.low?'匍匐':c.points?.length?c.stop==='退场'?'经过后退场':c.stop==='隐蔽'?'移动后藏身':c.conditional?'条件移动':'单向移动':'';
  return [motion,h?h+' 个藏点':''].filter(Boolean).join(' · ')
 }
 function summary(q){
  const f=q.survey;if(!f)return '';
  if(f.event==='laundry')return '翻窗后随机延迟 3 至 8 秒，之后每 0.3 秒检查视线。背对窗外时卧躯可能翻入，落地匍匐，再起身。';
  if(f.event==='sunrise')return '开向阳侧门，过门后触发。先到走廊，再贴顶、附墙，到三楼高度后退场。';
  if(f.event==='return')return '拿雕像后才会触发的追逐，与初次进门上爬的那只分开。';
  if(f.roam)return FloorWander.help(f.roam);
  if(f.elsewhere)return f.elsewhere;
  if(f.hold)return f.hold+'。不自动推演起身。';
  if(f.vehicle)return (f.vehicle.start?'配置在':'关联爬行点在')+f.vehicle.label+'。经过时留意底盘两侧。';
  if(f.hides?.length){
   const choices=[...new Set(f.hides.map(a=>a.label))];
   const main=f.hides[0];
   const source=[main.room,main.near].filter(Boolean).join(' · ');
   const spot=(source?source+' · ':'')+main.label;
   if(f.hides.length===1)return (main.role==='first'?'初始目标为':'可能藏在这里，留意')+spot+'。';
   const first=main.role==='first'?'初始目标为'+spot+'。':'';
   return first+'未击倒时留意'+choices.join('、')+'。编号是同一只的备选藏点。'
  }
  if(f.points){
   if(f.stop==='原地等待'||f.sleep)return '有停留或休眠配置。可单独回放移动过程。';
   if(f.loop!=null)return '沿有向行动点巡逻。受惊后可能改变线路。';
   if(f.stop==='退场')return '按关卡顺序移动，到达末端后退场。';
   if(f.conditional)return '有条件的移动，点回放可预览。';
   return '沿关卡目标移动，后续取决于现场情况。'
  }
  return ''
 }
 const cityExtras=(mid,rows)=>{
  const side=records[mid]?.extra;if(!side?.length)return rows;
  const seen=new Set(rows.map(v=>v[0]));return rows.concat(side.filter(v=>!seen.has(v[0])))
 };
 function init(q,mid,route){
  const survey=records[mid]?.entries[q.uid];if(!survey)return q;
  q.survey=survey;
  // Floor anchors used to have a generic standing pose on the street even
  // for pawns explicitly placed prone. Keep the initial model consistent
  // with its movement graph, including while it is waiting on a trigger.
  if(q.type==='lying'&&(survey.hold||survey.low&&(!q.slot||survey.points?.length||q.pose==='crawl'))){
   const variant=q.variant.startsWith('lfOw')?'lfOw':'lf';
   q.pose=survey.hold?'down':'crawl';q.variant=variant+(survey.hold?'Down':'Low')
  }
  if(!q.entry.styles&&survey.styles?.length){
   const guess=S.appearance(q);
   const permitted=survey.styles.filter(k=>F.local||!F.extra[k]);
   if(permitted.length){
    q.entry={...q.entry,styles:permitted,example:permitted.includes(guess)?guess:permitted[0]};
    EnemyMotion.choose(q)
   }
  }
  q.gateAt=new Map((survey.checkpoints||[]).map(([n,boxes])=>[n,Math.max(...boxes.map(b=>crossing(b,route)))]));
  q.timeline=survey.points?.length?timing(q):null;
  q.after=Math.max(triggerTime(survey,route),q.gateAt.get(1)||0);q.actorTime=0;
  q.started=false;q.checkpointTime=-1;
  q.atHide=-1;q.lastSample=null;q.ended=false;
  FloorWander.init(q);
  return q
 }
 const pageSpan=5;
 const pageOf=q=>clamp(q.hidingPage||0,0,Math.max(0,Math.ceil((q.survey?.hides?.length||0)/pageSpan)-1));
 const hidingPage=q=>(q.survey?.hides||[]).slice(pageOf(q)*pageSpan,(pageOf(q)+1)*pageSpan);
 function controls(q){
  const s=q.survey;if(!s)return '';
  const showH=s.hides?.length,can=q.timeline?.end>0;
  if(!showH&&!can&&!s.hold&&!s.roam)return '';
  let body='<div class="pathNote"><b>'+esc(describe(q))+'</b><span data-outcome></span></div>';
  if(can||showH||s.roam){
   body+='<div class="pathButtons">';
   if(s.roam)body+='<button type="button" data-journey="roam" title="在固定范围内来回走动">区域巡逻</button>';
   if(can)body+='<button type="button" data-journey="play" title="从起点回放这一只的移动">回放路线</button>';
   if(showH)body+='<button type="button" data-journey="holes" title="查看同一只敌人可能躲藏的位置">查看藏点</button>';
   if(can||showH||s.roam)body+='<button type="button" data-journey="anchor">初始位置</button>';
   body+='</div>'
  }
  if(showH){
   const group=pageOf(q),pages=Math.ceil(showH/pageSpan),base=group*pageSpan;
   if(pages>1)body+='<div class="sitePages"><button type="button" aria-label="上一组藏点" data-hq="-1">‹</button>'+
    '<span>藏点 '+(base+1)+'–'+Math.min(showH,base+pageSpan)+'　/　'+showH+'</span><button type="button" aria-label="下一组藏点" data-hq="1">›</button></div>';
   body+='<div class="hideChoices" role="group" aria-label="备选藏点">'+hidingPage(q).map((h,j)=>{
    const i=base+j;
    return '<button type="button" data-hide-site="'+i+'" aria-pressed="false"><i>'+(i+1)+'</i>'+esc((h.role==='first'?'初始 · ':'')+(h.room?h.room+' ':'')+(h.near?h.near+' ':'')+h.label)+'</button>'
   }).join('')+'</div>'
  }
  if(can||s.roam)body+='<div class="pathMeter"><span aria-hidden="true"></span></div>';
  let explain=s.conditional?'条件触发 · ':s.event==='sunrise'?'一次性事件 · ':'';
  explain+=s.roam?'一圈约 '+Math.round(q.roaming.period/1000)+' 秒 · '+(s.roam.mode==='links'?'关卡闭环':'范围示意'):can?'点位来自关卡，点间走法为示意':'标记为可能位置';
  return '<div class="patrolInfo">'+body+'<small>'+esc(explain)+'</small></div>'
 }
 function reset(q,mode,at=-1){
  q.actorTime=0;q.lastSample=null;q.ended=false;q.atHide=at;q.presentation=mode;q.started=false;
  q.timeline=q.survey?.points?.length?timing(q):null
 }
 function targets(q,mode){
  const s=q.survey;if(!s)return [q.pt];
  if(q.atHide>=0&&mode!=='holes')return [s.hides[q.atHide].at];
  if(mode==='anchor')return [s.points?.[0]?.p||q.origin||q.pt];
  if(mode==='holes')return hidingPage(q).map(h=>h.at);
  if(FloorWander.valid(q,true))return FloorWander.paths(q).map(p=>p.p);
  if(s.points)return s.points.map(v=>v.p);
  return [q.pt,...hidingPage(q).map(v=>v.at)]
 }
 const positionLabel=(h)=>h?h.room?(h.room+' · '+h.label):h.label:'';
 function status(card,q,v){
  const out=card.querySelector('[data-outcome]');
  if(!out||!v)return;
  card.classList.toggle('readingHides',q.presentation==='holes'||q.atHide>=0);
  const label=v.state;
  if(out.textContent!==label)out.textContent=label;
  const meter=card.querySelector('.pathMeter span');
  if(meter)meter.style.transform='scaleX('+clamp(v.fraction||0).toFixed(4)+')';
  if(card.dataset.patrol!==String(q.presentation)+q.atHide){
   card.dataset.patrol=String(q.presentation)+q.atHide;
   for(const el of card.querySelectorAll('[data-hide-site]'))el.setAttribute('aria-pressed',String(+el.dataset.hideSite===q.atHide));
   for(const el of card.querySelectorAll('[data-journey]'))el.setAttribute('aria-pressed',String(el.dataset.journey==='holes'&&q.atHide>=0||el.dataset.journey===(q.presentation||(FloorWander.valid(q,true)?'roam':''))&&q.atHide<0))
  }
 }
 function sample(q,ms,on,selected,progress,yaw,tilt,notify,gpu){
  const cfg=q.survey,t=q.timeline,look=S.appearance(q);
  if(FloorWander.valid(q,selected)){
   const walking=FloorWander.sample(q,ms,on,yaw,tilt,axes);
   if(walking){
    if(gpu)FloorWander.attach(q,walking,notify);
    return walking
   }
  }
  const only=q.presentation,inspect=selected&&q.atHide>=0&&cfg?.hides?.[q.atHide];
  const anchor=selected&&(only==='anchor'||only==='holes');
  const explicit=selected&&only==='play';
  if(!explicit&&q.previousStep>=q.after&&progress+.0001<q.after){q.actorTime=0;q.started=q.ended=false}
  q.previousStep=progress;
  const scheduled=t&&!cfg.hold&&!cfg.sleep&&!cfg.conditional&&progress+1e-6>=(q.after||0);
  const play=!!(t&&(explicit||!anchor&&(scheduled||q.started)));
  const start=t?.spans[0],waitTrigger=q.after>0&&progress+1e-6<q.after;
  const journey=!!(t&&(explicit||play&&on||q.started)&&!inspect&&!anchor);
  let at=q.pt,code=null,time=q.clock||0,normal=null,forward=null,phase='',gone=false,ratio=0,ghost=false;
  const idle=S.restKey(q,look);
  if(inspect){
   at=inspect.at;code=inspect.sequence??null;normal=inspect.normal;forward=inspect.front;
   phase=(q.type==='mannequin'?'藏点预览 ':'藏点 ')+(q.atHide+1)
  }else if(anchor){
   at=cfg?.points?.[0]?.p||q.origin||q.pt;
   phase=only==='anchor'?'初始位置':'已标出藏点'
  }else if(journey&&start){
   if(on){
    q.started=true;
    if(!q.ended)q.actorTime+=ms
   }
   const barrier=explicit?null:t.spans.find(v=>v.gate>progress+1e-6&&v.start<=q.actorTime);
   if(barrier)q.actorTime=barrier.start;
   if(t.loopAt!=null&&q.actorTime>t.end&&t.end>t.loopAt+.1)q.actorTime=t.loopAt+(q.actorTime-t.loopAt)%(t.end-t.loopAt);
   const current=q.actorTime,seg=t.spans.find(r=>r.end>current);
   ratio=t.end?Math.min(1,current/t.end):0;
   if(seg){
    const elapsed=current-seg.start;
    const k=footFraction(seg,elapsed);time=(seg.offset+elapsed)*(seg.rate||1);
    at=interp(seg.a,seg.b,k);
    const angular=Math.acos(clamp(dot(seg.turn,seg.dir),-1,1))*180/Math.PI;
    const v=clamp(elapsed/Math.max(60,Math.min(1000*angular/(cfg.profile?.yaw||165),seg.end-seg.start)));
    const blend=k*k*(3-2*k);
    normal=turn(seg.n,seg.m,blend,seg.dir);
    forward=unit(interp(seg.turn,seg.dir,v),seg.dir);
    if(dot(seg.n,seg.m)<-.997){
     // Parallel transport across the underside of the landing. A linear
     // blend of opposing normals goes through zero and flips the body.
     const tangent=unit(cross(cross(seg.n,seg.dir),seg.n),unit(cross(cross(seg.n,seg.turn),seg.n),[1,0,0]));
     const ang=blend*Math.PI,s=Math.sin(ang),c=Math.cos(ang);
     normal=seg.n.map((x,i)=>c*x-s*tangent[i]);
     forward=tangent.map((x,i)=>c*x+s*seg.n[i])
    }
    code=seg.code;
    phase=seg.phase==='vault'?'翻窗':seg.phase==='rise'?'起身':seg.phase==='wait'?'停留':seg.entry?'进入藏点':seg.phase==='surface'?normal[2]<-.65?'贴顶':'攀爬':seg.low?'匍匐':cfg.loop!=null?'巡逻':'移动';
    if(seg.entry||seg.shift)time=Math.min(time,(S.index.get(code)?.[5]||1)*999.8);
    if(barrier){at=seg.a;code=idle;time=q.clock||0;phase='等待触发'}
   }else{
    q.ended=true;
    const goal=cfg.points.at(-1),h=cfg.hides?.[goal.hide];
    at=goal.p;gone=cfg.stop==='退场';normal=goal.normal;forward=h?.front||t.last;
    code=h?.sequence??(goal.low&&!goal.rise?F.rest.lfLow:cfg.points.some(p=>p.rise)?F.rest[look]:idle);
    phase=gone?'已退场':h?'已藏好':goal.cover?'钻入'+goal.cover:cfg.stop==='进入休眠'?'休眠':cfg.stop==='转入追击'?'转入追击':'到达终点'
   }
  }else if(waitTrigger&&!q.started){
    // An encounter marker is not a second enemy. For a waiting mannequin
    // draw the already loaded body at its first anchor with an idle clip.
    // Never advance actorTime, trigger a route, or choose a random hiding
    // place here. Trigger-only creatures of other kinds retain their marker.
    const pendingDoll=q.type==='mannequin';
    ghost=!pendingDoll;
    phase=pendingDoll?(cfg.hides?.length?'潜伏 · 等待触发':'等待触发'):cfg.event==='sunrise'?'过门触发':cfg.event==='return'?'出门后触发':'等待触发';
    at=cfg.points?.[0]?.p||(pendingDoll?q.origin:null)||q.pt;
    if(pendingDoll)code=idle
  }else if(cfg?.hold)phase=cfg.hold;
  else if(cfg?.sleep)phase='可休眠';
  else if(t&&cfg?.conditional)phase='可回放';
  else if(t)phase='暂停';
  else if(cfg?.hides)phase='留意伏击';
  if(code==null&&!inspect&&!journey&&(F.extra[look]||F.heads[look])&&(!cfg?.hold||F.extra[look]))code=idle;
  let bits=null;
  if(gpu&&code!=null&&!gone&&F.local&&F.onMap.includes(look)){
   bits=S.current(q,code);
   if(!bits)S.warm(q,code,notify)
  }
  if(gpu&&start&&!gone&&on&&(selected||scheduled)&&!q.started)S.warm(q,start.code,notify);
  const space=normal&&forward?axes(forward,normal,yaw,tilt):null;
  const underCar=cfg?.vehicle&&pointInside(at[0],at[1],cfg.vehicle.roof);
  const waiting=q.type==='mannequin'&&!ghost&&!gone&&!underCar&&phase.endsWith('等待触发');
  return {at,bits,ms:time,normal,axes:space,gone,ghost,underCar,waiting,fraction:ratio,state:underCar?'车底':phase,code}
 }
 function marker(ctx,x,y,fill,text='',dim=false){
  ctx.beginPath();ctx.arc(x,y,text?8:3.6,0,Math.PI*2);
  ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=1.25;ctx.strokeStyle=dim?'#e3ded4':'#ffefd7';ctx.stroke();
  if(text){ctx.fillStyle='#fff1d0';ctx.font='bold 10px Body,sans-serif';ctx.fillText(text,x,y+.3)}
 }
 function path(ctx,project,q,W,H){
  const survey=q?.survey;if(!survey)return [];
  const pick=q.atHide,all=q.presentation==='holes';
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin=ctx.lineCap='round';
  const loc=p=>project({pt:p}),boxes=[];
  const route=FloorWander.valid(q,true)?FloorWander.paths(q):survey.points;
  if(route&&!all&&pick<0&&q.presentation!=='anchor'){
   const line=route.map(n=>loc(n.p));
   ctx.beginPath();for(const xy of line)if(xy)ctx.lineTo(...xy);
   ctx.strokeStyle='#391713cb';ctx.lineWidth=3.7;ctx.stroke();ctx.lineWidth=1.75;
   ctx.setLineDash([5,5]);ctx.strokeStyle='#ff9c72';ctx.stroke();ctx.setLineDash([]);
   for(let j=0;j<line.length;j++){
    const p=route[j];if(!line[j]||p.via||p.target===false)continue;
    marker(ctx,...line[j],'#8e3829')
   }
  }
  let j=pageOf(q)*pageSpan;
  for(const h of hidingPage(q)){
   const i=j++;
   if(!all&&pick<0&&q.presentation==='play'&&h.role!=='first')continue;
   if(!all&&pick>=0&&i!==pick)continue;
   const a=loc(h.at);if(!a||a[0]<-16||a[1]<-16||a[0]>W+16||a[1]>H+16)continue;
   const [x,y]=a;
   if(h.start){
    const b=loc(h.start);
    ctx.strokeStyle='#733527';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...b);ctx.lineTo(x,y);ctx.stroke();
    marker(ctx,...b,'#f9c475')
   }
   let l=x,r=y;
   if(boxes.some(b=>Math.hypot(b.x-x,b.y-y)<16)||pick>=0||h.role==='first'){
    for(let k=0;k<16;k++){
     const a=k*Math.PI*.75,d=25+Math.floor(k/5)*16;
     l=x+Math.cos(a)*d;r=y+Math.sin(a)*d;
     if(l>9&&r>9&&l<W-9&&r<H-9&&!boxes.some(b=>Math.hypot(l-b.x,r-b.y)<18))break
    }
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(l,r);ctx.strokeStyle='#5b1b18';ctx.lineWidth=2;ctx.stroke();
    marker(ctx,x,y,'#892418')
   }
   marker(ctx,l,r,h.role==='first'?'#7c3316':'#752837',String(i+1));
   boxes.push({x:l,y:r,at:i})
  }
  ctx.restore();return boxes
 }
 function nextGroup(q,step){
  const n=Math.ceil((q.survey?.hides?.length||0)/pageSpan);
  if(n>0)q.hidingPage=(pageOf(q)+step+n)%n
 }
 return {init,summary,describe,controls,reset,targets,cityExtras,sample,status,path,nextGroup}
})();
