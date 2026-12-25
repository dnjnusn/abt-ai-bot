(()=>{'use strict';
const fail=m=>{throw new Error(m)},clamp=n=>Math.max(0,Math.min(1,n));
const MODEL=new Set(['model','onnx','detector']);
function prepare(marks=[],{minConfidence=.6}={}){
 if(!Array.isArray(marks)||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1)fail('invalid vision input');
 const out=[];
 for(const m of marks)if(m&&typeof m.kind==='string'&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.x>=0&&m.x<=1&&m.y>=0&&m.y<=1&&(!MODEL.has(m.source)||Number.isFinite(m.confidence)&&m.confidence>=minConfidence))out.push({...m,confidence:Number.isFinite(m.confidence)?clamp(m.confidence):1,evidence:MODEL.has(m.source)?'model_candidate':'manual_or_imported'});
 return out;
}
function fuse(frames,{minFrames=2,radius=.045,minConfidence=.6,maxAgeMs=2000,now=Date.now()}={}){
 if(!Array.isArray(frames)||!Number.isInteger(minFrames)||minFrames<1||!Number.isFinite(radius)||radius<=0||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||!Number.isFinite(now))fail('invalid fusion options');
 const tracks=[],grid=new Map(),seen=new Set(),cell=(x,y)=>[Math.floor(x/radius),Math.floor(y/radius)],key=(x,y)=>x*65536+y;
 for(const frame of frames.slice().sort((a,b)=>(a?.timestamp??0)-(b?.timestamp??0)||String(a?.id??'').localeCompare(String(b?.id??'')))){
  if(!frame||typeof frame.id!=='string'||!frame.id||seen.has(frame.id)||!Number.isFinite(frame.timestamp)||frame.timestamp>now+100||now-frame.timestamp>maxAgeMs||!Array.isArray(frame.detections))continue;
  seen.add(frame.id);
  const detections=prepare(frame.detections,{minConfidence}).filter(d=>d.evidence==='model_candidate').sort((a,b)=>a.kind.localeCompare(b.kind)||a.x-b.x||a.y-b.y||a.confidence-b.confidence||String(a.source).localeCompare(String(b.source)));
  for(const d of detections){
   const [cx,cy]=cell(d.x,d.y);let best=-1,bestDistance=Infinity,kindGrid=grid.get(d.kind);if(!kindGrid){kindGrid=new Map();grid.set(d.kind,kindGrid)}
   for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++)for(const i of kindGrid.get(key(x,y))||[]){
    const t=tracks[i];if(t.kind!==d.kind||t.frames.has(frame.id))continue;
    const elapsed=Math.max(0,frame.timestamp-t.lastTimestamp),px=t.lastX+t.vx*elapsed,py=t.lastY+t.vy*elapsed,dist=Math.hypot(px-d.x,py-d.y),gate=t.hasVelocity?radius*1.5:radius;if(dist<Math.min(bestDistance,gate)){best=i;bestDistance=dist}
   }
   if(best<0){best=tracks.length;tracks.push({kind:d.kind,frames:new Set(),weight:0,x:0,y:0,lastX:d.x,lastY:d.y,lastTimestamp:frame.timestamp,vx:0,vy:0,hasVelocity:false,confidence:0,confidenceWeight:0});const bucket=kindGrid.get(key(cx,cy));if(bucket)bucket.push(best);else kindGrid.set(key(cx,cy),[best])}
   const t=tracks[best],oldCell=cell(t.lastX,t.lastY),w=Math.max(.01,d.confidence);t.frames.add(frame.id);t.x+=d.x*w;t.y+=d.y*w;t.weight+=w;t.confidence+=d.confidence*w;t.confidenceWeight+=w;const elapsed=frame.timestamp-t.lastTimestamp;if(elapsed>0){const vx=(d.x-t.lastX)/elapsed,vy=(d.y-t.lastY)/elapsed;t.vx=t.hasVelocity?t.vx*.35+vx*.65:vx;t.vy=t.hasVelocity?t.vy*.35+vy*.65:vy;t.hasVelocity=true}t.lastTimestamp=frame.timestamp;t.lastX=d.x;t.lastY=d.y;const nextCell=cell(t.lastX,t.lastY);if(oldCell[0]!==nextCell[0]||oldCell[1]!==nextCell[1]){const oldBucket=kindGrid.get(key(oldCell[0],oldCell[1]));if(oldBucket){const at=oldBucket.indexOf(best);if(at>=0)oldBucket.splice(at,1);if(!oldBucket.length)kindGrid.delete(key(oldCell[0],oldCell[1]))}const nextKey=key(nextCell[0],nextCell[1]),nextBucket=kindGrid.get(nextKey);if(nextBucket)nextBucket.push(best);else kindGrid.set(nextKey,[best])}
  }
 }
 return tracks.filter(t=>t.frames.size>=minFrames).map(t=>({kind:t.kind,x:+(t.x/t.weight).toFixed(5),y:+(t.y/t.weight).toFixed(5),confidence:+(t.confidence/t.confidenceWeight).toFixed(4),source:'model',evidence_count:t.frames.size,frame_ids:[...t.frames]}));
}
function analyze(frames,policy,context={},options={}){
 const evidence=fuse(frames,options),engine=typeof module!=='undefined'&&module.exports?require('./decision-engine'):window.ABTDecision;
 if(!engine?.rank)fail('decision engine unavailable');
 const decisions=engine.rank(evidence,policy,context);
 return {evidence,decisions,summary:{frames_seen:new Set((frames||[]).filter(f=>f&&typeof f.id==='string').map(f=>f.id)).size,stable_targets:evidence.length,decision_count:decisions.length,manual_confirmation_required:true,automatic_input_enabled:false}};
}
function toActionPlan(frames,policy,context={},options={}){
 const result=analyze(frames,policy,context,options),actions=result.decisions.filter(d=>d&&typeof d.action==='string'&&d.target&&Number.isFinite(d.target.x)&&Number.isFinite(d.target.y)&&d.target.x>=0&&d.target.x<=1&&d.target.y>=0&&d.target.y<=1).slice(0,8).map((d,i)=>({sequence:i+1,type:'tap_candidate',label:d.action,priority:d.priority,target:{x:d.target.x,y:d.target.y},execute:false,requires_confirmation:true,reason:d.reason,confidence:d.confidence}));
 const plan={project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:new Date(options.now??Date.now()).toISOString(),control_mode:'manual_confirmation_required',safety:{automatic_input_enabled:false},screen:{coordinate_system:'normalized_0_to_1'},actions,evidence:{frames_seen:result.summary.frames_seen,stable_targets:result.summary.stable_targets,frame_ids:result.evidence.flatMap(x=>x.frame_ids||[])}};
 const engine=typeof module!=='undefined'&&module.exports?require('./action-plan'):window.ABTActionPlan;
 if(!engine?.create)fail('action plan engine unavailable');
 return engine.create(plan);
}

function createPipeline({maxFrames=5,maxAgeMs=2000,minFrames=2,radius=.045,minConfidence=.6}={}){
 if(!Number.isInteger(maxFrames)||maxFrames<2||maxFrames>30||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||!Number.isInteger(minFrames)||minFrames<1||minFrames>maxFrames||!Number.isFinite(radius)||radius<=0||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1)fail('invalid pipeline limits');
 const options={maxAgeMs,minFrames,radius,minConfidence},frames=[];
 const snapshot=(policy,context,now)=>analyze(frames,policy,context,{...options,now});
 return {
  push(frame,policy,context={},now=Date.now()){
   if(!frame||typeof frame.id!=='string'||!frame.id||!Number.isFinite(frame.timestamp)||!Array.isArray(frame.detections)||!Number.isFinite(now))fail('invalid pipeline frame');
   if(frame.timestamp>now+100||now-frame.timestamp>maxAgeMs)fail('stale pipeline frame');
   for(let i=frames.length-1;i>=0;i--)if(frames[i].timestamp<now-maxAgeMs)frames.splice(i,1);
   if(frames.some(x=>x.id===frame.id))fail('duplicate pipeline frame');
   frames.push(frame);if(frames.length>maxFrames)frames.shift();
   return snapshot(policy,context,now);
  },
  analyze(policy,context={},now=Date.now()){return snapshot(policy,context,now)},
  plan(policy,context={},now=Date.now()){return toActionPlan(frames,policy,context,{...options,now})},
  reset(){frames.length=0;return this.status()},
  status(){return {buffered_frames:frames.length,detections:frames.reduce((n,f)=>n+f.detections.length,0),max_frames:maxFrames,frame_ids:frames.map(f=>f.id)}}
 };
}
const api={prepare,fuse,analyze,toActionPlan,createPipeline};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.ABTVisionEvidence=api;
})();