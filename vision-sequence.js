'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTVisionSequence=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const validFrame=x=>x&&typeof x.id==='string'&&x.id&&typeof x.name==='string'&&Number.isInteger(x.width)&&x.width>0&&Number.isInteger(x.height)&&x.height>0&&Array.isArray(x.marks);
function list(sessions=[],{levelId='',battleId=''}={}){if(!Array.isArray(sessions))throw new TypeError('sessions must be an array');return sessions.filter(validFrame).filter(x=>(!levelId||x.level_id===levelId)&&(!battleId||x.battle_id===battleId)).map(x=>({id:x.id,name:x.name,width:x.width,height:x.height,updated_at:x.updated_at||'',level_id:x.level_id||'',battle_id:x.battle_id||'',marks:x.marks})).sort((a,b)=>String(a.updated_at).localeCompare(String(b.updated_at))||a.id.localeCompare(b.id))}
function compare(before,after,{moveThreshold=.006,matchRadius=.06}={}){
 if(!validFrame(before)||!validFrame(after)||!Number.isFinite(moveThreshold)||moveThreshold<0||!Number.isFinite(matchRadius)||matchRadius<=0)throw new TypeError('invalid frame comparison');
 const left=before.marks.map((mark,index)=>({mark,index})).filter(x=>x.mark&&typeof x.mark.kind==='string'&&Number.isFinite(x.mark.x)&&Number.isFinite(x.mark.y));
 const right=after.marks.map((mark,index)=>({mark,index})).filter(x=>x.mark&&typeof x.mark.kind==='string'&&Number.isFinite(x.mark.x)&&Number.isFinite(x.mark.y));
 const usedRight=new Set(),usedLeft=new Set(),matches=[];
 for(const a of left){let best=null,distance=Infinity;for(const b of right){if(usedRight.has(b.index)||a.mark.kind!==b.mark.kind)continue;const d=Math.hypot(a.mark.x-b.mark.x,a.mark.y-b.mark.y);if(d<distance){best=b;distance=d}}
  if(best&&distance<=matchRadius){usedLeft.add(a.index);usedRight.add(best.index);matches.push({kind:a.mark.kind,distance:+distance.toFixed(5),status:distance>moveThreshold?'moved':'stable',from:{x:a.mark.x,y:a.mark.y},to:{x:best.mark.x,y:best.mark.y}})}
 }
 const removed=left.filter(x=>!usedLeft.has(x.index)).map(x=>({kind:x.mark.kind,x:x.mark.x,y:x.mark.y}));
 const added=right.filter(x=>!usedRight.has(x.index)).map(x=>({kind:x.mark.kind,x:x.mark.x,y:x.mark.y}));
 return {before_id:before.id,after_id:after.id,matched:matches.length,stable:matches.filter(x=>x.status==='stable').length,moved:matches.filter(x=>x.status==='moved').length,added:added.length,removed:removed.length,changes:{matches,added,removed},limitation:'仅比较人工标注点的类别与归一化坐标；不比较原始截图像素，不代表游戏物理变化或因果关系。'};
}
function compareSequence(frames,options){
 if(!Array.isArray(frames)||frames.some(x=>!validFrame(x)))throw new TypeError('frames must contain valid frames');
 const ordered=[...frames].sort((a,b)=>String(a.updated_at||'').localeCompare(String(b.updated_at||''))||a.id.localeCompare(b.id));
 const comparisons=[];for(let i=1;i<ordered.length;i++)comparisons.push(compare(ordered[i-1],ordered[i],options));
 return {frame_count:ordered.length,frame_ids:ordered.map(x=>x.id),comparisons,level_id:ordered[0]?.level_id||'',battle_id:ordered[0]?.battle_id||'',ordering:'updated_at ascending, then id',limitation:'只对已有标注帧进行差异比较；原始截图文件需由用户自行保留。'};
}
return {list,compare,compareSequence};
});