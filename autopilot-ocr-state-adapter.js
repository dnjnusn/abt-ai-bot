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
 for(const row of rows.slice(0,limit)){
  if(!row||typeof row.text!=='string'||!Number.isFinite(row.confidence)){rejected.invalid++;continue}
  if(row.confidence<min){rejected.low_confidence++;continue}
  const text=row.text.trim().toUpperCase().replace(/[!！。.,:：;；\s]+$/g,'').replace(/^[!！。.,:：;；\s]+/g,'');
  const status=LABELS.get(text);
  if(!status){rejected.unmatched++;continue}
  signals.push({kind:'ui',label:status==='win'?'victory':'defeat',confidence:Math.max(0,Math.min(1,row.confidence)),source:'on_device_ocr',text:row.text.slice(0,96)});
 }
 const statuses=[...new Set(signals.map(x=>x.label))];
 return {valid:true,detections:statuses.length===1?signals:[],status:statuses.length===1?statuses[0]==='victory'?'win':'loss':'unknown',confirmed:statuses.length===1,conflict:statuses.length>1,meta:{source:'ocr_exact_phrase',minConfidence:min,accepted:signals.length,rejected}};
}
return {normalize}
});
