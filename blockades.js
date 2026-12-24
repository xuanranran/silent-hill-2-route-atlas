'use strict';
// Only authored red-wave images are blockades. Door locks, handwritten goals
// and the crosses on town objectives are different layers. The table names
// the route sheets which need a passable or earlier state of the same ink.
// Include the floor and continuation in the key: IDs recur across widgets.
const Blockades=(()=>{
 const rules={
  Woodside_1F:{
   Entrance_DoubleDoors:{clear:['12'],note:'从正门进入大厅后，身后的入口会封上。'},
   F1_BLOCKED_CorridorNear103:{clear:['22','23'],other:'F1_UnlockedCorridor103',note:'103 室附近的走廊另有解锁标记。'}
  },
  Woodside_2F:{
   F2_BLOCKED_Apt201_AfterPH:{clear:['13','14','17','18','19','20','24'],other:'F2_SINGLE_DOOR_Apt201',use:['24'],note:'201 室的封锁笔迹在房内剧情之后才出现。'}
  },
  BlueCreek_2F:{
   BC_F2_Entrance_Door_Terrace_212_Blocked:{clear:['25','26','29','30'],other:'BC_F2_Entrance_Door_Terrace_212',note:'去三楼和带时针返回时，走 212 室北侧外廊门。'},
   BC_F2_Blockade_Traversal_Disgust:{clear:['25','26','29'],other:'BC_F2_Traversal_Disgust',use:['29'],note:'H 门内要先破墙进卫生间，取分针后这个破口才封上。'}
  },
  BlueCreek_3F:{
   BC_F3_Entrance_Pass_305:{clear:['27'],note:'从外廊翻窗进 305 后间。'},
   BC_F3_Blockade:{clear:['27','28'],note:'从 306 室钻通风口进入 304 室一侧的小间。'},
   BC_F3_BLOCKED_Door:{clear:['28'],other:'BC_F3_Destroyed_Doors',note:'在 307 室降下收音机取时针，再从打开的门去外廊。'}
  },
  BlueCreek_1F:{
   BC_F1_BLOCKED_BF:{clear:['33'],other:'BC_F1_Locked_Door_Lobby',note:'装好秒针后能从大厅的 S 门进入战斗区。'},
   BC_F1_BLOCKED_Corridor:{clear:['33'],note:'从 101 室一侧回楼梯间后，走廊的封锁状态会改变。'}
  },
  Hospital_FW_3F:{
   BOSS_ROOM:{clear:['54'],note:'追劳拉进入 I7 的这段需要经过病房入口。'}
  },
  Hospital_OW_2F:{
   BLOCKEDPATH_DISGUST:{clear:['56','60'],note:'经护士站往返时，保留通往锁链箱的走廊。'},
   BLOCKEDPATH_DISGUST2:{clear:['56','60'],other:'SINGLE_DOOR_1',note:'西侧走廊有两种门口标记，按锁链箱进度切换。'},
   BLOCKEDPATH_FEAR:{clear:['56','60'],note:'去卫生间和 M2 再折返时，南侧锁链所在的走廊可通行。'},
   BLOCKEDPATH_ANGER:{clear:['56','60','61','63'],note:'沿东侧锁链去院长室，取到密码后从东走廊回锁链箱。'},
   SINGLE_DOOR_LADYOFTHEDOOR_SOLVED:{clear:['56','60','61','63','67'],other:'PUZZLE_LADYOFTHEDOOR_SOLVED',use:['67'],note:'女像门的封锁笔迹属于解谜后的状态。'}
  },
  Toluca_Prison_OW_1F_Serpent:{
   Gen_BLOCKED_PATH_3:{clear:['76'],note:'先穿过东廊升起的横闸。拉总闸后横闸会落下。'}
  },
  Toluca_Prison_OW_BF:{
   Broken_path:{clear:['86'],other:'PASSAGE_7',note:'先挤过变形栅栏，身后的栅栏随后坍塌。'}
  },
  Labyrinth_MainArea:{
   BLOCKED_PATH:{clear:['89'],note:'第一次从首领区域出来时，经东边长廊到魔方。'}
  },
  Labyrinth_FearPathDown:{
   BLOCKED_PATH_2:{clear:['98'],other:'SINGLE_DOOR_4',note:'从 Ⅳ 梯下来后钻过低洞去八角厅。'},
   BLOCKED_PATH_3:{clear:['100'],note:'取到剪线钳后，在原铁丝网处剪开通道。'}
  },
  Labyrinth_AngerPath:{
   BLOCKED_PATH_7:{clear:['101'],note:'触发三角头后转身，在蠕动的墙处穿过去。'}
  },
  LakeviewHotel_OW_3F:{
   DOUBLE_DOORS_3_CONFERENCE_BLOCKED:{clear:['110','116'],other:'DOUBLE_DOORS_3',note:'取 107 室钥匙和回来开壁炉都要经过会议室双门。'},
   BLOCKED_PATH_2:{clear:['116'],other:'PASSAGE_1',note:'开壁炉后移柜破墙，穿到 317 室。'}
  },
  LakeviewHotel_FW_2F:{
   BLOCKED_PATH_9:{clear:['127'],other:'EXTENDED_MOVEMENT_SQUEEZE',note:'从卫生间一侧的缝隙穿出去，进入阅读室。'}
  },
  LakeviewHotel_FW_BF:{
   DOUBLE_DOOR:{clear:['128'],note:'从贮酒间穿出后开楼梯门，触发安吉拉剧情。'}
  }
 };
 function resolve(map,page,ref,raw=false,hints='on'){
  const marks=(map?.marks||[]).filter(q=>q.group==='Blocked');
  const skip=new Set(),alternates=new Map(),exceptions=[];
  const byName=rules[map?.id];
  const street=!!marks[0]?.roadIDs;
  const combined=raw||!page||(!street&&hints==='full');
  for(const q of marks){
   const r=byName?.[q.name],pass=q.passage;
   const clear=page&&(street?
    pass?.ch===page.ch&&(!pass.sheet||pass.sheet===page.name):
    r?.clear.includes(ref));
   if(clear)exceptions.push({name:q.name,note:street?pass.detail:r.note});
   if(raw)continue;
   const usePassage=clear&&!combined;
   if(usePassage)skip.add(q.name);
   // Never paint a through-arrow under a wave. A later opening can also
   // be unavailable before the player has reached the corresponding wing.
   if(r?.other&&(!usePassage||r.use&&!r.use.includes(ref))){
    skip.add(r.other);alternates.set(r.other,q.name)
   }
  }
  return {marks,street,skip,alternates,exceptions,combined,count:marks.length-(combined?0:exceptions.length)}
 }
 // Use the visible part of the three brushes, excluding transparent
 // padding. The stored box and transform of the map image stay intact.
 function footprint(node){
  const src=node.getAttribute('href');
  const [u,v,l,r]=src.endsWith('01_C_TB.webp')?[12/512,500/512,81/256,173/256]:
    src.endsWith('02_A.webp')?[18/256,238/256,26/256,230/256]:[81/256,174/256,30/256,234/256];
  const [x,y,w,h]=['x','y','width','height'].map(k=>+node.getAttribute(k));
  const matrix=node.transform.baseVal.consolidate()?.matrix;
  const points=[u,v].flatMap(a=>[l,r].map(b=>{
   const p=new DOMPoint(x+a*w,y+b*h);return matrix?p.matrixTransform(matrix):p
  }));
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
 }
 return {resolve,footprint}
})();
