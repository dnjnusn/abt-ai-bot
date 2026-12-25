'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoOCRState=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const LABELS=new Map([
 ['VICTORY','win'],['LEVEL COMPLETE','win'],['MISSION COMPLETE','win'],['胜利','win'],['关卡完成','win'],['任务完成','win'],
 ['DEFEAT','loss'],['GAME OVER','loss'],['MISSION FAILED','loss'],['失败','loss'],['战败','loss'],['任务失败','loss']
]);
function normalize(rows,options={}){
 if(!Array.isArray(rows))return {valid:false,error:'ocr_rows_must_be_array'};
 const min=Number.isFinite(options.minConfidence)?Math.max(.5,Math.min(1,options.minConfidence)):.92;
 const limit=Math.max(1,Math.min(64,Number(options.maxRows)||24)),signals=[],rejected={invalid:0,low_confidence:0,unmatched:0};
 const scanned=Math.min(rows.length,limit);
 for(let i=0;i<scanned;i++){
  const row=rows[i];
  if(!Object.prototype.hasOwnProperty.call(rows,i)||!row||typeof row!=='object'||Array.isArray(row)||typeof row.text!=='string'||!Number.isFinite(row.confidence)||row.confidence<0||row.confidence>1){rejected.invalid++;continue}
  if(row.confidence<min){rejected.low_confidence++;continue}
  const text=row.text.trim().toUpperCase().replace(/[!！。.,:：;；\\s]+$/g,'').replace(/^[!！。.,:：;；\\s]+/g,'');
  const status=LABELS.get(text);
  if(!status){rejected.unmatched++;continue}
  signals.push({kind:'ui',label:status==='win'?'victory':'defeat',confidence:row.confidence,source:'on_device_ocr',text:row.text.slice(0,96)});
 }
 const statuses=[...new Set(signals.map(x=>x.label))];
 return {valid:true,detections:statuses.length===1?signals:[],status:statuses.length===1?statuses[0]==='victory'?'win':'loss':'unknown',confirmed:statuses.length===1,conflict:statuses.length>1,meta:{source:'ocr_exact_phrase',minConfidence:min,accepted:signals.length,scanned,unscanned:Math.max(0,rows.length-scanned),rejected}};
}
function normalizeEnvelope(envelope,options={}){
 if(!envelope||typeof envelope!=='object'||envelope.schema!=='abt-ocr-battle-state-v1')return {valid:false,error:'invalid_ocr_envelope_schema'};
 if(typeof envelope.frameID!=='string'||!envelope.frameID.trim()||!Number.isFinite(envelope.timestampMs)||envelope.timestampMs<=0)return {valid:false,error:'invalid_ocr_envelope_frame'};
 if(!['win','loss','unknown'].includes(envelope.status)||typeof envelope.confirmed!=='boolean'||typeof envelope.conflict!=='boolean'||!Array.isArray(envelope.evidence))return {valid:false,error:'invalid_ocr_envelope_state'};
 const min=Number.isFinite(options.minConfidence)?Math.max(.5,Math.min(1,options.minConfidence)):.92;
 if(envelope.conflict&&(envelope.status!=='unknown'||envelope.confirmed||envelope.evidence.length))return {valid:false,error:'inconsistent_ocr_conflict'};
 const evidence=envelope.evidence.filter(x=>{if(!x||typeof x!=='object'||Array.isArray(x)||typeof x.text!=='string'||!Number.isFinite(x.confidence)||x.confidence<min||x.confidence>1||!['win','loss'].includes(x.label))return false;const text=x.text.trim().toUpperCase().replace(/[!！。.,:：;；\s]+$/g,'').replace(/^[!！。.,:：;；\s]+/g,'');return LABELS.get(text)===x.label}).map(x=>({kind:'ui',label:x.label==='win'?'victory':'defeat',confidence:x.confidence,source:'on_device_ocr',text:x.text.slice(0,96)}));
 if(evidence.length!==envelope.evidence.length)return {valid:false,error:'invalid_ocr_envelope_evidence'};
 const labels=[...new Set(evidence.map(x=>x.label==='victory'?'win':'loss'))];
 if(envelope.status==='unknown'&&(envelope.confirmed||evidence.length)||envelope.status!=='unknown'&&(!envelope.confirmed||labels.length!==1||labels[0]!==envelope.status))return {valid:false,error:'inconsistent_ocr_envelope_evidence'};
 return {valid:true,status:envelope.status,confirmed:envelope.confirmed,conflict:envelope.conflict,detections:evidence,meta:{source:'native_ocr_json_envelope',frameId:envelope.frameID,timestampMs:envelope.timestampMs,accepted:evidence.length}};
}
function normalizeJSONL(input,options={}){
 if(typeof input!=='string')return {valid:false,error:'jsonl_must_be_string'};
 const maxBytes=Math.max(1024,Math.min(5_000_000,Number(options.maxBytes)||2_000_000));
 if(new TextEncoder().encode(input).length>maxBytes)return {valid:false,error:'jsonl_too_large'};
 const lines=input.split(/\r?\n/).filter(line=>line.trim());
 const maxEvents=Math.max(1,Math.min(10_000,Number(options.maxEvents)||2_000));
 if(lines.length>maxEvents)return {valid:false,error:'too_many_ocr_events'};
 const events=[],errors=[];
 for(let i=0;i<lines.length;i++){let event;try{event=JSON.parse(lines[i])}catch(_){errors.push({line:i+1,error:'invalid_json'});continue}const result=normalizeEnvelope(event,options);if(!result.valid)errors.push({line:i+1,error:result.error});else events.push({...result,frameID:event.frameID,timestampMs:event.timestampMs})}
 return {valid:errors.length===0,events,errors,meta:{count:lines.length,accepted:events.length,rejected:errors.length}};
}
return {normalize,normalizeEnvelope,normalizeJSONL}
});
