'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTVisionSequence=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const MAX_SESSIONS=2000,MAX_FRAMES=500,MAX_MARKS=12000,MAX_PAIR_WORK=200000,MAX_SEQUENCE_WORK=2000000;
const validFrame=x=>x&&typeof x.id==='string'&&x.id&&typeof x.name==='string'&&Number.isInteger(x.width)&&x.width>0&&Number.isInteger(x.height)&&x.height>0&&Array.isArray(x.marks)&&x.marks.length<=500;
function list(sessions=[],{levelId='',battleId=''}={}){if(!Array.isArray(sessions)||sessions.length>MAX_SESSIONS)throw new TypeError('sessions must be an array of at most 2000 frames');return sessions.filter(validFrame).filter(x=>(!levelId||x.level_id===levelId)&&(!battleId||x.battle_id===battleId)).map(x=>({id:x.id,name:x.name,width:x.width,height:x.height,updated_at:x.updated_at||'',level_id:x.level_id||'',battle_id:x.battle_id||'',marks:x.marks})).sort((a,b)=>String(a.updated_at).localeCompare(String(b.updated_at))||a.id.localeCompare(b.id))}
function compare(before,after,{moveThreshold=.006,matchRadius=.06,aspectRatio=1}={}){
 if(!validFrame(before)||!validFrame(after)||![moveThreshold,matchRadius,aspectRatio].every(Number.isFinite)||moveThreshold<0||matchRadius<=0||aspectRatio<.1||aspectRatio>10)throw new TypeError('invalid frame comparison');
 if(before.marks.length*after.marks.length>MAX_PAIR_WORK)throw new RangeError('frame pair matching exceeds 200000 candidate pairs');
 const left=before.marks.map((mark,index)=>({mark,index})).filter(x=>x.mark&&typeof x.mark.kind==='string'&&Number.isFinite(x.mark.x)&&Number.isFinite(x.mark.y)&&x.mark.x>=0&&x.mark.x<=1&&x.mark.y>=0&&x.mark.y<=1);
 const right=after.marks.map((mark,index)=>({mark,index})).filter(x=>x.mark&&typeof x.mark.kind==='string'&&Number.isFinite(x.mark.x)&&Number.isFinite(x.mark.y)&&x.mark.x>=0&&x.mark.x<=1&&x.mark.y>=0&&x.mark.y<=1);
 const edges=left.map((a,i)=>right.map((b,j)=>({i,j,d:Math.hypot((a.mark.x-b.mark.x)*aspectRatio,a.mark.y-b.mark.y)})).filter(e=>left[i].mark.kind===right[e.j].mark.kind&&e.d<=matchRadius).sort((a,b)=>a.d-b.d||a.j-b.j));
 const rightOwner=new Array(right.length).fill(-1),assignment=new Array(left.length).fill(-1);
 function augment(i,seen){for(const edge of edges[i]){if(seen.has(edge.j))continue;seen.add(edge.j);const owner=rightOwner[edge.j];if(owner<0||augment(owner,seen)){rightOwner[edge.j]=i;assignment[i]=edge.j;return true}}return false}
 left.map((_,i)=>i).sort((a,b)=>edges[a].length-edges[b].length||a-b).forEach(i=>augment(i,new Set()));
 const matches=[],usedLeft=new Set(),usedRight=new Set();
 assignment.forEach((j,i)=>{if(j<0)return;const a=left[i],b=right[j],distance=Math.hypot((a.mark.x-b.mark.x)*aspectRatio,a.mark.y-b.mark.y);usedLeft.add(a.index);usedRight.add(b.index);matches.push({kind:a.mark.kind,distance:+distance.toFixed(5),status:distance>moveThreshold?'moved':'stable',from:{x:a.mark.x,y:a.mark.y},to:{x:b.mark.x,y:b.mark.y}})});
 const removed=left.filter(x=>!usedLeft.has(x.index)).map(x=>({kind:x.mark.kind,x:x.mark.x,y:x.mark.y}));
 const added=right.filter(x=>!usedRight.has(x.index)).map(x=>({kind:x.mark.kind,x:x.mark.x,y:x.mark.y}));
 return {before_id:before.id,after_id:after.id,matched:matches.length,stable:matches.filter(x=>x.status==='stable').length,moved:matches.filter(x=>x.status==='moved').length,added:added.length,removed:removed.length,changes:{matches,added,removed},aspect_ratio:aspectRatio,limitation:'采用最大匹配数的同类标注匹配，并按画面宽高比计算距离；仅比较人工标注点，不分析原始像素，也不代表游戏物理变化或因果关系。'};
}
function trackSequence(frames,{matchRadius=.06,aspectRatio=1,maxGapFrames=0}={}){
 if(!Array.isArray(frames)||frames.length>MAX_FRAMES||frames.some(x=>!validFrame(x))||new Set(frames.map(x=>x.id)).size!==frames.length||!Number.isFinite(matchRadius)||matchRadius<=0||matchRadius>1||!Number.isFinite(aspectRatio)||aspectRatio<.1||aspectRatio>10||maxGapFrames!==0)throw new TypeError('invalid tracking input; gap bridging is disabled');
 const ordered=[...frames].sort((a,b)=>String(a.updated_at||'').localeCompare(String(b.updated_at||''))||a.id.localeCompare(b.id));
 const total=ordered.reduce((n,f)=>n+f.marks.length,0);if(total>MAX_MARKS)throw new RangeError('tracking exceeds 12000 annotation marks');
 let work=0,nextId=1;const tracks=[],trackById=new Map(),byFrame=[],skipped=[];let previous=null,active=[];
 for(const frame of ordered){
  const marks=frame.marks.map((mark,index)=>({mark,index})).filter(x=>x.mark&&typeof x.mark.kind==='string'&&Number.isFinite(x.mark.x)&&Number.isFinite(x.mark.y)&&x.mark.x>=0&&x.mark.x<=1&&x.mark.y>=0&&x.mark.y<=1);
  if(!previous||previous.level_id!==frame.level_id||previous.battle_id!==frame.battle_id){if(previous)skipped.push({before_id:previous.id,after_id:frame.id,reason:previous.battle_id!==frame.battle_id?'different_battles':'different_levels'});active=[];previous=frame;const rows=marks.map(({mark,index})=>{const track={track_id:'track-'+nextId++,kind:mark.kind,observations:[{frame_id:frame.id,frame_name:frame.name,mark_index:index,x:mark.x,y:mark.y}],first_frame_id:frame.id,last_frame_id:frame.id,matches:0};tracks.push(track);return{mark_index:index,track_id:track.track_id,status:'new'}});byFrame.push({frame_id:frame.id,assignments:rows});active=rows.map(x=>({track_id:x.track_id,mark:marks.find(m=>m.index===x.mark_index)?.mark}));continue;}
  work+=active.length*marks.length;if(work>MAX_SEQUENCE_WORK)throw new RangeError('tracking exceeds 2000000 candidate pairs; split the session');
  const edges=[];for(let i=0;i<active.length;i++)for(let j=0;j<marks.length;j++){const a=active[i],b=marks[j];if(!a.mark||a.mark.kind!==b.mark.kind)continue;const distance=Math.hypot((a.mark.x-b.mark.x)*aspectRatio,a.mark.y-b.mark.y);if(distance<=matchRadius)edges.push({i,j,distance})}
  edges.sort((a,b)=>a.distance-b.distance||a.i-b.i||a.j-b.j);const usedA=new Set(),usedB=new Set(),assignments=new Map(),next=[];
  for(const edge of edges){if(usedA.has(edge.i)||usedB.has(edge.j))continue;usedA.add(edge.i);usedB.add(edge.j);const prior=active[edge.i],current=marks[edge.j],track=tracks.find(t=>t.track_id===prior.track_id);if(!track)continue;track.observations.push({frame_id:frame.id,frame_name:frame.name,mark_index:current.index,x:current.mark.x,y:current.mark.y,distance:+edge.distance.toFixed(5)});track.last_frame_id=frame.id;track.matches++;assignments.set(edge.j,{mark_index:current.index,track_id:track.track_id,status:edge.distance>.006?'matched_moved':'matched_stable',distance:+edge.distance.toFixed(5)});next.push({track_id:track.track_id,mark:current.mark});}
  marks.forEach(({mark,index},j)=>{if(usedB.has(j))return;const track={track_id:'track-'+nextId++,kind:mark.kind,observations:[{frame_id:frame.id,frame_name:frame.name,mark_index:index,x:mark.x,y:mark.y}],first_frame_id:frame.id,last_frame_id:frame.id,matches:0};tracks.push(track);trackById.set(track.track_id,track);assignments.set(j,{mark_index:index,track_id:track.track_id,status:'new'});next.push({track_id:track.track_id,mark});});
  byFrame.push({frame_id:frame.id,assignments:[...assignments.values()].sort((a,b)=>a.mark_index-b.mark_index)});active=next;previous=frame;
 }
 return {frame_count:ordered.length,annotation_count:total,candidate_pairs:work,track_count:tracks.length,tracks,frames:byFrame,skipped_boundaries:skipped,parameters:{match_radius:matchRadius,aspect_ratio:aspectRatio,max_gap_frames:0},limitations:['仅追踪用户提供的人工标注点，不执行原始像素识别。','使用相邻帧贪心最近邻匹配；遮挡或长时间消失会结束旧轨迹并创建新轨迹。','跨关卡、跨战斗不会延续身份；不进行跨帧缺失补偿。','track_id 是本次分析内的临时身份，不是游戏角色真实身份。']};
}
function compareSequence(frames,options){
 if(!Array.isArray(frames)||frames.length>MAX_FRAMES||frames.some(x=>!validFrame(x))||new Set(frames.map(x=>x.id)).size!==frames.length)throw new TypeError('frames must contain up to 500 valid frames with unique IDs');
 const totalMarks=frames.reduce((n,x)=>n+x.marks.length,0);if(totalMarks>MAX_MARKS)throw new RangeError('sequence exceeds 12000 annotation marks');
 const ordered=[...frames].sort((a,b)=>String(a.updated_at||'').localeCompare(String(b.updated_at||''))||a.id.localeCompare(b.id));
 let pairWork=0;for(let i=1;i<ordered.length;i++){const a=ordered[i-1],b=ordered[i];if(a.level_id!==b.level_id||a.battle_id!==b.battle_id)continue;pairWork+=a.marks.length*b.marks.length;if(pairWork>MAX_SEQUENCE_WORK)throw new RangeError('sequence comparison exceeds 2000000 candidate pairs; split the session into smaller batches')}
 const comparisons=[],skipped_pairs=[];for(let i=1;i<ordered.length;i++){const a=ordered[i-1],b=ordered[i],reason=a.battle_id!==b.battle_id?'different_battles':a.level_id!==b.level_id?'different_levels':'';if(reason)skipped_pairs.push({before_id:a.id,after_id:b.id,reason});else comparisons.push(compare(a,b,options))}
 return {frame_count:ordered.length,annotation_count:totalMarks,candidate_pairs:pairWork,frame_ids:ordered.map(x=>x.id),comparisons,skipped_pairs,level_id:ordered[0]?.level_id||'',battle_id:ordered[0]?.battle_id||'',ordering:'updated_at ascending, then id',limitation:'只比较同一关卡/战斗的相邻标注帧；跨关卡或跨战斗自动跳过，原始截图文件需由用户自行保留。'};
}
return {MAX_SESSIONS,MAX_FRAMES,MAX_MARKS,MAX_PAIR_WORK,MAX_SEQUENCE_WORK,list,compare,compareSequence,trackSequence};
});