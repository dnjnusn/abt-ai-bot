'use strict';
(function(root,factory){const state=typeof module==='object'&&module.exports?require('./autopilot-game-state'):root.ABTAutoGameState;const api=factory(state);if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoDetectorAdapter=api})(typeof globalThis!=='undefined'?globalThis:this,function(GameState){
const clamp=n=>Math.max(0,Math.min(1,n)),ModelValidation=typeof module==='object'&&module.exports?require('./autopilot-model-validation'):root.ABTAutoModelValidation;
function normalize(predictions,options={}){
 if(!Array.isArray(predictions))return {valid:false,error:'predictions_must_be_array'};
 const threshold=Number.isFinite(options.minConfidence)?clamp(options.minConfidence):.55,limit=Math.max(1,Math.min(500,Number(options.maxDetections)||120)),rows=[],rejected={invalid:0,low_confidence:0,unknown_class:0};
 for(const p of predictions){
  if(!p||typeof p!=='object'||!GameState.KINDS.has(String(p.kind))){rejected.unknown_class++;continue}
  if(!Number.isFinite(p.confidence)||p.confidence<threshold){rejected.low_confidence++;continue}
  const row=GameState.normalizeDetection({...p,source:'detector'});
  if(!row){rejected.invalid++;continue}
  rows.push(row);
 }
 rows.sort((a,b)=>b.confidence-a.confidence);
 return {valid:true,detections:rows.slice(0,limit),meta:{source:'detector',modelId:String(options.modelId||'unidentified-local-model'),modelValidated:false,confidenceThreshold:threshold,received:predictions.length,accepted:Math.min(rows.length,limit),truncated:Math.max(0,rows.length-limit),rejected}};
}
return {normalize}
});