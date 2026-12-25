'use strict';
(function(root,factory){
 const req=typeof module==='object'&&module.exports?require:null;
 const api=factory(req?req('./autopilot-ocr-state-adapter'):root.ABTAutoOCRState,req?req('./autopilot-outcome-detector'):root.ABTAutoOutcome);
 if(req)module.exports=api;else root.ABTAutoOCRReplay=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(OCR,Outcome){
 function replay(jsonl,options={}){
  const parsed=OCR.normalizeJSONL(jsonl,options);
  if(!parsed.valid)return {valid:false,error:'invalid_ocr_batch',errors:parsed.errors||[],meta:parsed.meta||null,events:[]};
  const seen=new Set(),events=[],errors=[];
  let lastTimestamp=0;
  for(const event of parsed.events){
   if(seen.has(event.frameID)){errors.push({frameID:event.frameID,error:'duplicate_frame_id'});continue}
   seen.add(event.frameID);
   if(event.timestampMs<lastTimestamp){errors.push({frameID:event.frameID,error:'non_monotonic_timestamp'});continue}
   lastTimestamp=event.timestampMs;
   const outcome=Outcome.detect({detections:event.detections});
   const consistent=event.status==='unknown'
    ? outcome.status==='unknown'&&!event.confirmed
    : outcome.status===event.status&&outcome.confirmed===true&&event.confirmed===true;
   events.push({frameID:event.frameID,timestampMs:event.timestampMs,status:consistent?outcome.status:'unknown',confirmed:consistent&&outcome.confirmed,source:'offline_ocr_replay',evidenceCount:event.detections.length});
  }
  return {valid:errors.length===0,events,errors,meta:{inputEvents:parsed.events.length,replayed:events.length,rejected:errors.length,executionEnabled:false,sideEffects:false}};
 }
 return {replay};
});
