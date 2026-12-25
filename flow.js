'use strict';
// Screen-space lane layout. The route stored in the atlas remains in paper coordinates.
const RouteFlow = (() => {
  const add = (p,d,n=1) => [p[0]+d[0]*n,p[1]+d[1]*n];
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
  const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
  const length = a => Math.hypot(...a);
  const mix = (a,b,f) => add(a,sub(b,a),f);
  const unit = d => d.map(x=>x/length(d));
  const normal = d => [-d[1],d[0]];
  const EPS = 1e-5;

  // Split at either end of every shared interval. A one-way remainder stays centred.
  // A pen-width offset is large in world units at overview scale. Near a
  // barrier, fan the shared lanes towards the accessible side.
  function barrierLimits(a,b,n,barriers,gap){
    const d=unit(sub(b,a)),size=length(sub(b,a));
    let low=-Infinity, high=Infinity;
    for(const [u,v] of barriers){
      const p=dot(sub(u,a),d),q=dot(sub(v,a),d);
      if(Math.max(p,q)<-gap*.55||Math.min(p,q)>size+gap*.55)continue;
      const left=dot(sub(u,a),n),right=dot(sub(v,a),n);
      if(Math.min(left,right)>0)high=Math.min(high,Math.max(0,Math.min(left,right)-1.5));
      if(Math.max(left,right)<0)low=Math.max(low,Math.min(0,Math.max(left,right)+1.5));
    }
    return [low,high];
  }
  function split(nodes, modes, gap, barriers, garden) {
    const edges=[];
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1],b=nodes[i],delta=sub(b,a),len=length(delta);
      if(len<EPS)continue;
      edges.push({a,b,len,d:unit(delta),i,mode:modes[i],cuts:[0,len],peers:[],
        bound:garden?.bounds?.[i-1]??Infinity,level:garden?.floors?.[i-1]||'1',
        outdoors:!!garden&&i>garden.start&&i<=garden.end,transfer:i===garden?.transfer});
    }
    for(const e of edges)for(const f of edges){
      // A nearby theater floor must not deflect the outdoor approach.
      if(e===f||e.transfer||f.transfer||e.level!==f.level||e.outdoors!==f.outdoors||Math.abs(dot(e.d,f.d))<.986)continue;
      const u=dot(sub(f.a,e.a),e.d),v=dot(sub(f.b,e.a),e.d);
      const lo=Math.max(0,Math.min(u,v)),hi=Math.min(e.len,Math.max(u,v));
      if(hi-lo<.15)continue;
      const sep=t=>cross(f.d,sub(add(e.a,e.d,t),f.a));
      // In the surveyed gardens the two walks can be separated by a hedge
      // or wall even if both fit under one stroke at full-sheet zoom. Only
      // the same centreline traversed twice should split into separate lanes.
      const tolerance=e.outdoors?EPS:Math.min(.92*Math.min(e.bound,f.bound),Math.max(6.2,gap*.8));
      if(Math.max(Math.abs(sep(lo)),Math.abs(sep(hi)))>tolerance)continue;
      e.cuts.push(lo,hi);
      e.peers.push({f,lo,hi,sep});
    }
    const lanes=[];
    for(const e of edges){
      e.cuts.sort((a,b)=>a-b);
      for(let k=1;k<e.cuts.length;k++){
        const lo=e.cuts[k-1],hi=e.cuts[k],t=(lo+hi)/2;
        if(hi-lo<EPS)continue;
        const peers=e.peers.filter(q=>q.lo<=t&&q.hi>=t);
        const group=[e,...peers.map(q=>q.f)].sort((p,q)=>p.i-q.i);
        const rank=group.indexOf(e),sign=Math.sign(dot(group[0].d,e.d));
        // Distances to walls and furniture come from the registered floor.
        // The narrowest part of a shared run limits both directions.
        const separation=Math.min(gap,Math.min(...group.map(t=>t.bound))*1.35/Math.max(1,peers.length));
        const lane=(rank-(group.length-1)/2)*sign*separation;
        // Average small differences in the authored out/back coordinates.
        const centre=peers.reduce((sum,q)=>sum-q.sep(t)*Math.sign(dot(e.d,q.f.d)),0)/group.length;
        // For distinct close parallel lines keep the authored left/right ordering.
        let shift=(group.length===2&&Math.abs(centre)>.5?-Math.sign(centre)*separation/2:lane)+centre;
        const n=normal(e.d);
        if(barriers.length&&peers.length){
          const [low,high]=barrierLimits(add(e.a,e.d,lo),add(e.a,e.d,hi),n,barriers,gap);
          const width=separation*(group.length-1);
          const base=Math.min(high-width,Math.max(low,centre-width/2));
          shift=Math.max(low,Math.min(high,base+width/2+shift-centre));
        }
        shift=Math.max(-e.bound,Math.min(e.bound,shift));
        const a=add(add(e.a,e.d,lo),n,shift),b=add(add(e.a,e.d,hi),n,shift);
        // When the same hall is walked three times, alternate colours by
        // direction even if two visits are both described as returns.
        let mode=e.mode;
        if(rank&&group.some(p=>dot(group[0].d,p.d)<0)){
          const blue=(group[0].mode==='^')!==(sign<0);
          mode=blue?'^':e.mode==='~'?'~':'-';
        }
        lanes.push({a,b,d:e.d,len:hi-lo,pair:!!peers.length,shift,i:e.i,mode,transfer:e.transfer,gap:separation,limit:e.bound,level:e.level});
      }
    }
    return lanes;
  }

  // At overview scale two separate corridors can be only a few pixels apart.
  // Limit the full lane separation to half the space before the next corridor.
  function spacing(nodes,gap){
    let result=gap;
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1],d=sub(nodes[i],a),size=length(d);
      if(size<6)continue;
      const axis=unit(d);
      for(let j=i+2;j<nodes.length;j++){
        const u=sub(nodes[j-1],a),v=sub(nodes[j],a),l=dot(u,axis),r=dot(v,axis);
        if(Math.abs(r-l)<.997*length(sub(u,v)))continue;
        if(Math.min(size,Math.max(l,r))-Math.max(0,Math.min(l,r))<6)continue;
        const distance=(Math.abs(cross(axis,u))+Math.abs(cross(axis,v)))/2;
        if(distance>gap*.66)result=Math.min(result,Math.max(5.8,distance/2));
      }
    }
    return result;
  }
  function layout(nodes,modes,gap=9,barriers=[],garden=null){
    gap=spacing(nodes,gap);
    const lanes=split(nodes,modes,gap,barriers,garden);
    const joints=[];
    for(let i=1;i<lanes.length;i++){
      const p=lanes[i-1],q=lanes[i],bend=dot(p.d,q.d),den=cross(p.d,q.d);
      // The cutscene changes the player's position. Do not round the last
      // street corner into the first point of the alley on the other side.
      if(p.transfer||q.transfer){joints.push(null);continue}
      const delta=sub(q.a,p.b),separation=length(delta);
      const space=Math.min(gap,p.limit,q.limit);
      const cap=Math.min(space*1.65,p.len*.43,q.len*.43);
      if(bend<-.95){
        // Centre the cap on the actual turning point. The two halves inherit the
        // colours of the arriving and departing lanes respectively.
        const r=Math.min(space*.56,Math.max(space*.28,separation/2),p.len*.4,q.len*.4);
        p.b=add(p.b,p.d,-r);q.a=add(q.a,q.d,r);
        const reach=1.333*r;
        joints.push({kind:'turn',c:add(p.b,p.d,reach),d:add(q.a,q.d,-reach)});
      }else if(bend>.985){
        if(separation>.12){
          const dist=Math.min(15,Math.max(5,separation*2.4));
          const left=Math.min(p.len*.42,dist*(p.pair?.3:1));
          const right=Math.min(q.len*.42,dist*(q.pair?.3:1));
          p.b=add(p.b,p.d,-left);q.a=add(q.a,q.d,right);
          joints.push({kind:'rail',c:add(p.b,p.d,(left+right)*.44),d:add(q.a,q.d,-(left+right)*.44)});
        }else joints.push(null);
      }else{
        // The intersection of the two offset lines gives both sides of a bend
        // the same corner. Limit the miter on short legs and acute angles.
        const u=cross(delta,q.d)/den,v=cross(delta,p.d)/den;
        if(Math.max(Math.abs(u),Math.abs(v))<=cap){
          const corner=add(p.b,p.d,u),r=Math.min(space*.68,(p.len+u)*.30,(q.len-v)*.30);
          p.b=add(corner,p.d,-r);q.a=add(corner,q.d,r);
          joints.push({kind:'bend',c:mix(p.b,corner,2/3),d:mix(q.a,corner,2/3)});
        }else{
          const a=Math.min(space*.65,p.len*.36),b=Math.min(space*.65,q.len*.36);
          p.b=add(p.b,p.d,-a);q.a=add(q.a,q.d,b);
          joints.push({kind:'bend',c:add(p.b,p.d,a*.8),d:add(q.a,q.d,-b*.8)});
        }
      }
    }
    // Keep one arc-length table for the pen strokes, chevrons and cursor.
    const segments=[];
    if(!lanes.length)return segments;
    const first=lanes[0],final=lanes.at(-1);
    const loop=length(sub(nodes[0],nodes.at(-1)))<EPS&&dot(first.d,final.d)<-.985;
    let total=0,last=nodes[0];
    function emit(b,edge,kind){
      const delta=sub(b,last),len=length(delta);
      if(len<EPS)return;
      segments.push({a:last,b,start:total,len,gap:edge.gap,level:edge.level,margin:edge.limit,angle:Math.atan2(delta[1],delta[0])*180/Math.PI,
        pair:edge.pair,mode:edge.mode,source:edge.i,kind});
      last=b;total+=len;
    }
    // Short fans join the centre pin. For a loop each fan is half of the
    // same round cap, so the player's tangent is continuous at the seam.
    function terminal(p,origin,dir){
      const tip=dir===1?p.a:p.b;
      if(length(sub(tip,origin))<EPS)return;
      const run=Math.min(p.len*.38,loop?gap*.55:gap*1.4);
      const contact=add(tip,p.d,dir*run);
      if(dir===1)p.a=contact;else p.b=contact;
      return f=>{
        const along=loop?1-Math.cos(f*Math.PI/2):f;
        const lateral=loop?Math.sin(f*Math.PI/2):f*f*(3-2*f);
        return add(add(origin,p.d,dir*run*along),sub(tip,origin),lateral);
      };
    }
    const entry=terminal(first,nodes[0],1),exit=terminal(final,nodes.at(-1),-1);
    if(entry)for(let n=1;n<=7;n++)emit(entry(n/7),first,'start');
    for(const [i,p] of lanes.entries()){
      if(i){
        const j=joints[i-1],prev=lanes[i-1],a=prev.b,b=p.a;
        if(j){
          const steps=j.kind==='turn'?14:8;
          for(let k=1;k<=steps;k++){
            const t=k/steps;
            const x=mix(a,j.c,t),y=mix(j.c,j.d,t),z=mix(j.d,b,t);
            emit(mix(mix(x,y,t),mix(y,z,t),t),k<=steps/2?prev:p,j.kind);
          }
        }else emit(b,p,'join');
      }
      emit(p.b,p,'line');
    }
    if(exit)for(let n=6;n>=0;n--)emit(exit(n/7),final,'end');
    return segments;
  }

  function at(segments,s){
    let lo=0,hi=segments.length-1;
    while(lo<hi){
      const m=(lo+hi)>>1,t=segments[m];
      if(t.start+t.len<s)lo=m+1;else hi=m;
    }
    const e=segments[lo];
    const point=mix(e.a,e.b,Math.max(0,Math.min(1,(s-e.start)/e.len)));
    return {point,edge:e};
  }
  function pose(segments,s){
    const {point,edge}=at(segments,s);
    const a=at(segments,s-2.2).point,b=at(segments,s+2.2).point;
    return {point,edge,angle:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI};
  }
  // Follow the common stem from a sheet boundary until the routes diverge.
  // Return the neighbour's points in travel order, clipping even a partial edge.
  function common(left,right){
    if(!left||!right||left.mid!==right.mid||left.mid==='schema')return 0;
    const a=left.path,b=right.path;
    if(length(sub(a.at(-1),b[0]))>EPS)return 0;
    if([a,b].some(path=>length(sub(path.at(-1),path[0]))<EPS))return 0;
    let i=a.length-2,j=1,p=a.at(-1),shared=0;
    while(i>=0&&j<b.length){
      const u=sub(a[i],p),v=sub(b[j],p),du=length(u),dv=length(v);
      if(du<EPS){i--;continue}
      if(dv<EPS){j++;continue}
      if(dot(u,v)<.99995*du*dv)break;
      shared+=Math.min(du,dv);
      p=du<=dv?a[i]:b[j];
      if(du<=dv)i--;
      if(dv<=du)j++;
    }
    return shared;
  }
  function trim(path,limit,fromEnd){
    const points=fromEnd?[...path].reverse():path,result=[];
    for(let i=1;i<points.length&&limit>EPS;i++){
      const a=points[i-1],b=points[i],d=length(sub(b,a));
      if(d<EPS)continue;
      const stop=mix(a,b,Math.min(1,limit/d));
      result.push(fromEnd?[stop,a,a[2],path.length-i]:[a,stop,b[2],i]);
      limit-=d;
    }
    return fromEnd?result.reverse():result;
  }
  // Guard the ends of two permanent blockades beside return lanes:
  // the window at Exam Room 5 and the corridor by the director's office.
  const jamb={Hospital_FW_3F:'BLOCKED_PATH_3',Hospital_FW_2F:'BLOCKEDPATH_1'};
  function bars(marks,cur,project){
    const result=[];
    for(const q of marks||[]){
      if(!q.roadIDs&&q.name!==jamb[cur.mid])continue;
      if(q.passage?.ch===cur.ch&&(!q.passage.sheet||q.passage.sheet===cur.name))continue;
      const [x,y,w,h]=q.box,tr=/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)/.exec(q.transform);
      const cx=tr?+tr[1]:x+w/2,cy=tr?+tr[2]:y+h/2,a=(tr?+tr[3]:0)*Math.PI/180;
      const ends=q.src.endsWith('02_A.webp')?[26,230]:[30,234];
      result.push(ends.map(t=>{
        const offset=(t/256-.5)*h;
        return project([(cx-Math.sin(a)*offset)/2.56,(cy+Math.cos(a)*offset)/2.56]);
      }));
    }
    return result;
  }
  // Layout on adjacent sheets can contain a different number of visits
  // to the same doorway. Pin the shared bend to the actual sheet boundary
  // and ease the residual displacement into both sides of the turn.
  function anchorTurns(track,stops,gap,barriers){
    if(!stops.length)return track;
    const points=[track[0].a,...track.map(t=>t.b)];
    const distance=[0,...track.map(t=>t.start+t.len)];
    const fixes=stops.map(([j,p])=>{
      let reach=gap*2;
      for(const [a,b] of barriers){
        const dir=sub(b,a);
        const t=Math.max(0,Math.min(1,dot(sub(p,a),dir)/(dot(dir,dir)||1)));
        const near=length(sub(p,add(a,dir,t)));
        reach=Math.min(reach,Math.max(.01,near-length(sub(p,points[j]))));
      }
      return {s:distance[j],d:sub(p,points[j]),reach}
    });
    for(let i=0;i<points.length;i++){
      for(const {s,d,reach} of fixes){
        const v=Math.max(0,1-Math.abs(distance[i]-s)/reach);
        if(v)points[i]=add(points[i],d,v*v*(3-2*v));
      }
    }
    for(const [j,p] of stops)points[j]=p;
    const result=[];let start=0;
    for(let i=0;i<track.length;i++){
      const a=points[i],b=points[i+1],delta=sub(b,a),len=length(delta);
      if(len<EPS)continue;
      result.push({...track[i],a,b,len,start,angle:Math.atan2(delta[1],delta[0])*180/Math.PI});
      start+=len;
    }
    return result;
  }
  function track(pages,i,project,gap,marks){
    const cur=pages[i],before=common(pages[i-1],cur),after=common(cur,pages[i+1]);
    const lead=before?trim(pages[i-1].path,before,true):[];
    const tail=after?trim(pages[i+1].path,after,false):[];
    const legs=[...lead,...trim(cur.path,Infinity,false),...tail];
    // On small overview maps cap the lane gap to the paper-space width
    // of a street so a return stroke cannot jump to the other side.
    const scale=length(sub(project([1,0]),project([0,0])));
    if(marks?.some(m=>m.roadIDs))gap=Math.min(gap,18*scale);
    // A display-pixel offset must also respect narrow passages at full-map
    // scale. In particular the two posts west of 107 have a 12-unit opening.
    const clearance={
      Woodside_1F:14,Woodside_2F:9,Woodside_3F:18,BlueCreek_2F:9,BlueCreek_3F:22,
      Hospital_FW_1F:22,Hospital_OW_1F:19,LakeviewHotel_FW_3F:22,LakeviewHotel_FW_BF:22,
      LakeviewHotel_OW_3F:8,Toluca_Prison_OW_1F_Main:10,Toluca_Prison_OW_1F_Boar:10,
      LakeviewHotel_OW_BF:5.8,LakeviewHotel_OW_EF:5.6,LakeviewHotel_OW_1F:10,LakeviewHotel_OW_GF:6.25,LakeviewHotel_OW_2F:9,Labyrinth_DisgustPath:13}[cur.mid];
    if(clearance)gap=Math.min(gap,clearance*scale);
    const barriers=bars(marks,cur,project);
    const garden=cur.garden||cur.laneBounds?{start:(cur.garden?.start??0)+lead.length,end:(cur.garden?.end??0)+lead.length,
      transfer:cur.transfer?cur.transfer.edge+lead.length:null}:null;
    if(cur.laneBounds){
      const sources=legs.map((t,j)=>j<lead.length?pages[i-1]:j<legs.length-tail.length?cur:pages[i+1]);
      garden.bounds=legs.map((t,j)=>(sources[j].laneBounds?.[t[3]-1]??18)*scale);
      garden.floors=legs.map((t,j)=>sources[j].storeys?.[t[3]-1]||'1')
    }
    if(cur.garden?.maxGap)gap=Math.min(gap,cur.garden.maxGap*scale);
    let route=layout([project(legs[0][0]),...legs.map(t=>project(t[1]))],['-',...legs.map(t=>t[2])],gap,barriers,garden);
    const last=legs.length-tail.length,stops=[];
    if(before)stops.push([route.findIndex(t=>t.source>lead.length),project(cur.path[0])]);
    if(after)stops.push([route.findIndex(t=>t.source>last),project(cur.path.at(-1))]);
    // Always pin the exact handoff. A cafe or room within a street map
    // can have different lane spacing on the two adjacent sheets.
    route=anchorTurns(route,stops.filter(([j])=>j>=0),gap,barriers);
    if(cur.mid==='CityWest'||cur.mid==='CityEast')for(const t of route)t.paperSource=t.source-lead.length;
    const active=route.filter(t=>t.source>lead.length&&t.source<=last);
    const base=active[0].start;
    return {route,active:active.map(t=>({...t,source:t.source-lead.length,start:t.start-base}))};
  }
  return {layout,pose,track};
})();
