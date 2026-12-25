'use strict';
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./vision-evidence'):root.ABTVisionEvidence,typeof module==='object'&&module.exports?require('./autopilot-game-state'):root.ABTAutoGameState);if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoTargetTracker=api})(typeof globalThis!=='undefined'?globalThis:this,function(vision,gameState){
function create(options={}){
 if(!vision?.fuse||!gameState?.KINDS)throw new Error('vision and game-state modules required');
 const frames=[],maxFrames=Math.max(2,Math.min(30,Number(options.maxFrames)||8)),maxAgeMs=Math.max(100,Math.min(10000,Number(options.maxAgeMs)||2000)),maxDetections=Math.max(1,Math.min(500,Number(options.maxDetections)||200));
 const minConfidence=Number.isFinite(options.minConfidence)?Math.max(0,Math.min(1,options.minConfidence)):.6;let last=-Infinity;
 function fused(now,minFrames=2){return vision.fuse(frames,{now,maxAgeMs,minFrames,minConfidence})}
 return Object.freeze({
  push(frame,now=Date.now()){
   if(!frame||typeof frame.id!=='string'||!frame.id||frame.id.length>128||!Number.isFinite(frame.timestamp)||!Array.isArray(frame.detections)||!Number.isFinite(now))return {valid:false,error:'帧格式无效'};
   if(frame.detections.length>maxDetections)return {valid:false,error:'单帧检测数量超出上限'};
   for(let i=0;i<frame.detections.length;i++){const d=frame.detections[i];if(!Object.prototype.hasOwnProperty.call(frame.detections,i)||!d||typeof d!=='object'||Array.isArray(d)||typeof d.kind!=='string'||!gameState.KINDS.has(d.kind)||!Number.isFinite(d.x)||!Number.isFinite(d.y)||d.x<0||d.x>1||d.y<0||d.y>1||(d.confidence!==undefined&&d.confidence!==null&&(!Number.isFinite(d.confidence)||d.confidence<0||d.confidence>1)))return {valid:false,error:'检测项格式或置信度无效'}}
   if(frames.some(row=>row.id===frame.id))return {valid:false,error:'帧 ID 重复'};
   if(frame.timestamp<=last)return {valid:false,error:'帧时间戳必须严格递增'};
   if(frame.timestamp>now+100||now-frame.timestamp>maxAgeMs)return {valid:false,error:'帧已过期或来自未来'};
   const owned={id:frame.id,timestamp:frame.timestamp,detections:frame.detections.map(d=>({kind:d.kind,x:d.x,y:d.y,confidence:Number.isFinite(d.confidence)?d.confidence:null,source:String(d.source||'manual').slice(0,32),id:String(d.id||'').slice(0,128)}))};
   last=frame.timestamp;frames.push(owned);while(frames.length>maxFrames)frames.shift();
   return {valid:true,tracks:fused(now,Math.min(2,frames.length)),frame_count:frames.length,detections:owned.detections.length};
  },
  snapshot(now=Date.now()){return {frame_count:frames.length,latest_timestamp:frames.at(-1)?.timestamp??null,tracks:fused(now)}},
  reset(){frames.length=0;last=-Infinity;return true}
 });
}
return {create}
});