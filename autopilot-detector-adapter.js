'use strict';
(function(root,factory){
 const state=typeof module==='object'&&module.exports?require('./autopilot-game-state'):root.ABTAutoGameState;
 const validation=typeof module==='object'&&module.exports?require('./autopilot-model-validation'):root.ABTAutoModelValidation;
 const api=factory(state,validation);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoDetectorAdapter=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(GameState,ModelValidation){
 const clamp=n=>Math.max(0,Math.min(1,n));
 function normalize(predictions,options={}){
  if(!Array.isArray(predictions))return {valid:false,error:'predictions_must_be_array'};
  const threshold=Number.isFinite(options.minConfidence)?clamp(options.minConfidence):.55;
  const limit=Math.max(1,Math.min(500,Number(options.maxDetections)||120));
  const scanLimit=Math.min(2000,Math.max(limit,limit*4));
  const rows=[],rejected={invalid:0,low_confidence:0,unknown_class:0};
  const scanned=Math.min(predictions.length,scanLimit);
  for(let i=0;i<scanned;i++){
   const p=predictions[i];
   if(!Object.prototype.hasOwnProperty.call(predictions,i)||!p||typeof p!=='object'||Array.isArray(p)){rejected.invalid++;continue}
   if(!GameState.KINDS.has(String(p.kind))){rejected.unknown_class++;continue}
   if(!Number.isFinite(p.confidence)||p.confidence<0||p.confidence>1){rejected.invalid++;continue}
   if(p.confidence<threshold){rejected.low_confidence++;continue}
   const row=GameState.normalizeDetection({...p,source:'detector'});
   if(!row){rejected.invalid++;continue}
   rows.push(row);
  }
  rows.sort((a,b)=>b.confidence-a.confidence);
  const evaluation=options.evaluationReport&&ModelValidation
   ?ModelValidation.validate(options.evaluationReport,options.evaluationPolicy||{}):null;
  return {valid:true,detections:rows.slice(0,limit),meta:{
   source:'detector',modelId:String(options.modelId||'unidentified-local-model'),
   modelValidated:false,evaluationQualified:!!(evaluation&&evaluation.qualifiedForAdvisory),
   evaluationErrors:evaluation?evaluation.errors:null,
   confidenceThreshold:threshold,received:predictions.length,scanned,
   accepted:Math.min(rows.length,limit),truncated:Math.max(0,rows.length-limit),
   unscanned:Math.max(0,predictions.length-scanned),rejected
  }};
 }
 return {normalize};
});
