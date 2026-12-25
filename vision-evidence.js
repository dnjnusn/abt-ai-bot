(()=>{'use strict';
const fail=m=>{throw new Error(m)},clamp=n=>Math.max(0,Math.min(1,n)),TAXONOMY=typeof module==='object'&&module.exports?require('./vision-taxonomy'):typeof window!=='undefined'?window.ABTVisionTaxonomy:null;
const MODEL=new Set(['model','onnx','detector']);
function validFrames(frames,{maxAgeMs=2000,now=Date.now()}={}){const seen=new Set();return frames.slice().sort((a,b)=>(a?.timestamp??0)-(b?.timestamp??0)||String(a?.id??'').localeCompare(String(b?.id??''))).filter(frame=>{if(!frame||typeof frame.id!=='string'||!frame.id||seen.has(frame.id)||!Number.isFinite(frame.timestamp)||frame.timestamp>now+100||now-frame.timestamp>maxAgeMs||!Array.isArray(frame.detections))return false;seen.add(frame.id);return true})}
function auditMarks(marks=[]){
 if(!Array.isArray(marks))fail('marks must be an array');
 const issues=[],valid=[],seen=new Map(),known=new Set((TAXONOMY?.categories||[]).map(x=>x.id)),rows=[],cells=new Map(),cellSize=.006,collisions=[];
 const cellKey=(x,y)=>x+','+y;
 for(let index=0;index<marks.length;index++){
  const issue=(type,message)=>issues.push({index,type,message});
  if(!Object.prototype.hasOwnProperty.call(marks,index)){issue('invalid_record','标注数组不允许存在空槽位');continue}
  const m=marks[index];
  if(!m||typeof m!=='object'||Array.isArray(m)){issue('invalid_record','标注记录格式无效');continue}
  if(typeof m.kind!=='string'||!m.kind.trim()){issue('missing_kind','缺少目标类别');continue}
  if(!Number.isFinite(m.x)||!Number.isFinite(m.y)){issue('invalid_coordinate','坐标必须是有限数字');continue}
  if(m.x<0||m.x>1||m.y<0||m.y>1){issue('out_of_bounds','坐标超出归一化图片范围 0–1');continue}
  if(!known.has(m.kind))issue('unknown_kind','未知类别：'+m.kind+'；请确认类别，不自动改写');
  const key=m.kind+'|'+m.x.toFixed(5)+'|'+m.y.toFixed(5),prior=seen.get(key);
  if(prior!==undefined)issue('duplicate_mark','与第 '+(prior+1)+' 个标注位置和类别重复');
  else seen.set(key,index);
  valid.push(index);
  const row={m,index},cx=Math.floor(m.x/cellSize),cy=Math.floor(m.y/cellSize);
  for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++)for(const priorRow of cells.get(cellKey(x,y))||[]){
   if(priorRow.m.kind!==m.kind&&Math.hypot(priorRow.m.x-m.x,priorRow.m.y-m.y)<=cellSize)collisions.push({prior:priorRow.index,index});
  }
  const key2=cellKey(cx,cy),bucket=cells.get(key2);if(bucket)bucket.push(row);else cells.set(key2,[row]);rows.push(row);
 }
 collisions.sort((a,b)=>a.prior-b.prior||a.index-b.index);
 for(const pair of collisions)issues.push({index:pair.index,type:'category_collision',message:'与第 '+(pair.prior+1)+' 个不同类别标注位置过近；请复核是否误标'});
 return {total:marks.length,valid_count:valid.length,issue_count:issues.length,issues,valid_indices:valid,ready:issues.length===0};
}
function prepare(marks=[],{minConfidence=.6}={}){
 if(!Array.isArray(marks)||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1)fail('invalid vision input');
 const out=[];
 for(const m of marks){if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.kind!=='string'||!TAXONOMY?.isKnown(m.kind)||!Number.isFinite(m.x)||!Number.isFinite(m.y)||m.x<0||m.x>1||m.y<0||m.y>1)continue;const hasConfidence=m.confidence!==undefined&&m.confidence!==null;if(hasConfidence&&(!Number.isFinite(m.confidence)||m.confidence<0||m.confidence>1))continue;if(MODEL.has(m.source)&&(!hasConfidence||m.confidence<minConfidence))continue;out.push({...m,confidence:hasConfidence?m.confidence:1,evidence:MODEL.has(m.source)?'model_candidate':'manual_or_imported'})}
 return out;
}
function fuse(frames,{minFrames=2,radius=.045,minConfidence=.6,maxAgeMs=2000,now=Date.now()}={}){
 if(!Array.isArray(frames)||!Number.isInteger(minFrames)||minFrames<1||!Number.isFinite(radius)||radius<=0||!Number.isFinite(minConfidence)||minConfidence<0||minConfidence>1||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||!Number.isFinite(now))fail('invalid fusion options');
 const tracks=[],grid=new Map(),cell=(x,y)=>[Math.floor(x/radius),Math.floor(y/radius)],key=(x,y)=>x+','+y;
 for(const frame of validFrames(frames,{maxAgeMs,now})){
  for(const kindGrid of grid.values())kindGrid.clear();
  for(let i=0;i<tracks.length;i++){const t=tracks[i],elapsed=Math.max(0,frame.timestamp-t.lastTimestamp),[x,y]=cell(t.lastX+t.vx*elapsed,t.lastY+t.vy*elapsed),kindGrid=grid.get(t.kind)||new Map(),k=key(x,y),bucket=kindGrid.get(k);if(!grid.has(t.kind))grid.set(t.kind,kindGrid);if(bucket)bucket.push(i);else kindGrid.set(k,[i])}
  const candidates=prepare(frame.detections,{minConfidence}).filter(d=>d.evidence==='model_candidate').sort((a,b)=>b.confidence-a.confidence||a.kind.localeCompare(b.kind)||a.x-b.x||a.y-b.y||String(a.source).localeCompare(String(b.source)));
  const duplicateRadius=radius*.2,duplicateRadius2=duplicateRadius*duplicateRadius,duplicateGrid=new Map(),deduplicated=[];
  for(const d of candidates){const gx=Math.floor(d.x/duplicateRadius),gy=Math.floor(d.y/duplicateRadius),kindGrid=duplicateGrid.get(d.kind)||new Map();let duplicate=null;for(let y=gy-1;y<=gy+1&&!duplicate;y++)for(let x=gx-1;x<=gx+1&&!duplicate;x++)for(const prior of kindGrid.get(key(x,y))||[])if((prior.x-d.x)**2+(prior.y-d.y)**2<=duplicateRadius2){duplicate=prior;break}
   if(duplicate){duplicate.duplicate_count=(duplicate.duplicate_count||0)+1;continue}
   d.duplicate_count=0;deduplicated.push(d);const k=key(gx,gy),bucket=kindGrid.get(k);if(bucket)bucket.push(d);else kindGrid.set(k,[d]);if(!duplicateGrid.has(d.kind))duplicateGrid.set(d.kind,kindGrid);
  }
  const detections=deduplicated.sort((a,b)=>a.kind.localeCompare(b.kind)||a.x-b.x||a.y-b.y||a.confidence-b.confidence||String(a.source).localeCompare(String(b.source)));
  for(const d of detections){
   const [cx,cy]=cell(d.x,d.y);let best=-1,bestDistance=Infinity,kindGrid=grid.get(d.kind);if(!kindGrid){kindGrid=new Map();grid.set(d.kind,kindGrid)}
   for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++)for(const i of kindGrid.get(key(x,y))||[]){
    const t=tracks[i];if(t.kind!==d.kind||t.frames.has(frame.id))continue;
    const elapsed=Math.max(0,frame.timestamp-t.lastTimestamp),px=t.lastX+t.vx*elapsed,py=t.lastY+t.vy*elapsed,dist=(px-d.x)**2+(py-d.y)**2,gate=t.hasVelocity?radius*1.5:radius;if(dist<Math.min(bestDistance,gate*gate)){best=i;bestDistance=dist}
   }
   if(best<0){best=tracks.length;tracks.push({kind:d.kind,frames:new Set(),weight:0,x:0,y:0,lastX:d.x,lastY:d.y,lastTimestamp:frame.timestamp,vx:0,vy:0,hasVelocity:false,confidence:0,motionErrorSum:0,motionErrorCount:0,duplicateCount:0});const bucket=kindGrid.get(key(cx,cy));if(bucket)bucket.push(best);else kindGrid.set(key(cx,cy),[best])}
   const t=tracks[best],w=Math.max(.01,d.confidence);t.duplicateCount+=d.duplicate_count||0;t.frames.add(frame.id);t.x+=d.x*w;t.y+=d.y*w;t.weight+=w;t.confidence+=d.confidence*w;const elapsed=frame.timestamp-t.lastTimestamp;if(elapsed>0){if(t.hasVelocity){const residual=Math.hypot(d.x-(t.lastX+t.vx*elapsed),d.y-(t.lastY+t.vy*elapsed));t.motionErrorSum+=Math.min(1,residual/radius);t.motionErrorCount++}const vx=(d.x-t.lastX)/elapsed,vy=(d.y-t.lastY)/elapsed;t.vx=t.hasVelocity?t.vx*.35+vx*.65:vx;t.vy=t.hasVelocity?t.vy*.35+vy*.65:vy;t.hasVelocity=true}t.lastTimestamp=frame.timestamp;t.lastX=d.x;t.lastY=d.y;
  }
 }
 return tracks.filter(t=>t.frames.size>=minFrames).map(t=>{const x=t.x/t.weight,y=t.y/t.weight,hasMotion=t.frames.size>=3&&t.hasVelocity,horizon=100,maxSpeed=.002,speed=Math.hypot(t.vx,t.vy),scale=speed>maxSpeed?maxSpeed/speed:1,residual=t.motionErrorCount?t.motionErrorSum/t.motionErrorCount:1,reliability=clamp(1-residual/.75),dx=hasMotion?t.vx*horizon*scale:0,dy=hasMotion?t.vy*horizon*scale:0;return {kind:t.kind,x:+x.toFixed(5),y:+y.toFixed(5),confidence:+(t.confidence/t.weight).toFixed(4),source:'model',evidence_count:t.frames.size,duplicate_detections:t.duplicateCount,frame_ids:[...t.frames],motion:hasMotion?{status:'experimental_estimate',horizon_ms:horizon,velocity_per_ms:{x:+(t.vx*scale).toFixed(7),y:+(t.vy*scale).toFixed(7)},reliability:+reliability.toFixed(3),mean_residual_radius_units:+residual.toFixed(3),predicted:{x:+Math.max(0,Math.min(1,t.lastX+dx)).toFixed(5),y:+Math.max(0,Math.min(1,t.lastY+dy)).toFixed(5)}}:null}});
}
function analyze(frames,policy,context={},options={}){
 const now=options.now??Date.now(),maxAgeMs=options.maxAgeMs??2000,evidence=fuse(frames,{...options,now}),engine=typeof module!=='undefined'&&module.exports?require('./decision-engine'):window.ABTDecision;
 if(!engine?.rank)fail('decision engine unavailable');
 const decisions=engine.rank(evidence,policy,context);
 const motion=evidence.filter(x=>x.motion),lowConfidence=evidence.filter(x=>!Number.isFinite(x.confidence)||x.confidence<.65),lowReliability=motion.filter(x=>!Number.isFinite(x.motion.reliability)||x.motion.reliability<.65),duplicateDetections=evidence.reduce((n,x)=>n+(Number(x.duplicate_detections)||0),0),meanConfidence=evidence.length?evidence.reduce((n,x)=>n+(Number(x.confidence)||0),0)/evidence.length:0;return {evidence,decisions,summary:{frames_seen:validFrames(frames,{maxAgeMs,now}).length,stable_targets:evidence.length,decision_count:decisions.length,mean_confidence:+meanConfidence.toFixed(4),low_confidence_targets:lowConfidence.length,motion_estimates:motion.length,low_reliability_motion:lowReliability.length,duplicate_detections:duplicateDetections,review_required:lowConfidence.length>0||lowReliability.length>0,manual_confirmation_required:true,automatic_input_enabled:false}};
}
function toActionPlan(frames,policy,context={},options={}){
 const result=analyze(frames,policy,context,options),actions=result.decisions.filter(d=>d&&typeof d.action==='string'&&d.target&&Number.isFinite(d.target.x)&&Number.isFinite(d.target.y)&&d.target.x>=0&&d.target.x<=1&&d.target.y>=0&&d.target.y<=1).slice(0,8).map((d,i)=>{const matches=result.evidence.map(e=>({e,distance:Math.hypot(e.x-d.target.x,e.y-d.target.y)})).filter(x=>x.distance<=.08).sort((a,b)=>a.distance-b.distance).slice(0,3).map(x=>({kind:x.e.kind,source:x.e.source,point:{x:x.e.x,y:x.e.y},distance:+x.distance.toFixed(4),confidence:x.e.confidence,sample_count:x.e.evidence_count,frame_ids:x.e.frame_ids,motion_reliability:x.e.motion?.reliability??null}));return {sequence:i+1,type:'tap_candidate',label:d.action,priority:d.priority,target:{x:d.target.x,y:d.target.y},execute:false,requires_confirmation:true,reason:d.reason,confidence:d.confidence,evidence_trace:{matched_targets:matches,rule_reason:d.reason||'未提供规则说明',matched_evidence:matches.length>0,limitation:matches.length?'空间邻近证据，不代表因果关系或命中保证':'未匹配到邻近目标；仅保留决策规则说明，需人工复核'}}});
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
const api={auditMarks,prepare,fuse,analyze,toActionPlan,createPipeline};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.ABTVisionEvidence=api;
})();