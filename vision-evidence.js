(()=>{'use strict';
const fail=m=>{throw new Error(m)};
const clamp=n=>Math.max(0,Math.min(1,n));
function prepare(marks=[],{minConfidence=.6}={}){
 if(!Array.isArray(marks)||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1)fail('invalid vision input');
 return marks.filter(m=>m&&typeof m.kind==='string'&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.x>=0&&m.x<=1&&m.y>=0&&m.y<=1&&(!['model','onnx','detector'].includes(m.source)||Number.isFinite(m.confidence)&&m.confidence>=minConfidence)).map(m=>({...m,confidence:Number.isFinite(m.confidence)?clamp(m.confidence):1,evidence:m.source&&['model','onnx','detector'].includes(m.source)?'model_candidate':'manual_or_imported'}));
}
function fuse(frames,{minFrames=2,radius=.045,minConfidence=.6,maxAgeMs=2000,now=Date.now()}={}){
 if(!Array.isArray(frames)||!Number.isInteger(minFrames)||minFrames<1||!Number.isFinite(radius)||radius<=0||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||!Number.isFinite(now))fail('invalid fusion options');
 const tracks=[],seenFrames=new Set();
 for(const frame of frames){
  if(!frame||typeof frame.id!=='string'||!frame.id||seenFrames.has(frame.id)||!Number.isFinite(frame.timestamp)||frame.timestamp>now+100||now-frame.timestamp>maxAgeMs||!Array.isArray(frame.detections))continue;
  seenFrames.add(frame.id);
  for(const d of prepare(frame.detections,{minConfidence})){
   if(d.evidence!=='model_candidate')continue;
   let best=null,bestDistance=radius;
   for(const track of tracks){if(track.kind!==d.kind||track.frames.has(frame.id))continue;const dist=Math.hypot(track.x-trackSumX(track)/track.weight,d.y-trackSumY(track)/track.weight);if(dist<bestDistance){best=track;bestDistance=dist}}
   if(!best){best={kind:d.kind,frames:new Set(),weight:0,x:0,y:0,confidence:0,confidenceWeight:0};tracks.push(best)}
   const w=Math.max(.01,d.confidence);best.frames.add(frame.id);best.x+=d.x*w;best.y+=d.y*w;best.weight+=w;best.confidence+=d.confidence*w;best.confidenceWeight+=w;
  }
 }
 return tracks.filter(t=>t.frames.size>=minFrames).map(t=>({kind:t.kind,x:+(t.x/t.weight).toFixed(5),y:+(t.y/t.weight).toFixed(5),confidence:+(t.confidence/t.confidenceWeight).toFixed(4),source:'model',evidence_count:t.frames.size,frame_ids:[...t.frames]}));
}
function trackSumX(t){return t.x}
function trackSumY(t){return t.y}
const api={prepare,fuse};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.ABTVisionEvidence=api;
})();