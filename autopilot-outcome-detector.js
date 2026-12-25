'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoOutcome=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const LABELS={win:new Set(['victory','win','level_complete','胜利','关卡完成']),loss:new Set(['defeat','loss','game_over','失败','战败']),active:new Set(['battle','playing','战斗中','进行中'])};
function detect(input={}){
 const explicit=String(input.phase||'').trim().toLowerCase();
 if(['win','loss','active'].includes(explicit))return {status:explicit,confidence:1,source:'explicit_state',confirmed:true};
 const detections=Array.isArray(input.detections)?input.detections:[],limit= Math.min(1000,detections.length),matchesSet=new Set();let rejected=0,scanned=0;
 for(let i=0;i<limit;i++){scanned++;if(!Object.prototype.hasOwnProperty.call(detections,i)){rejected++;continue}const row=detections[i];if(!row||typeof row!=='object'||Array.isArray(row)||row.kind!=='ui'||!Number.isFinite(row.confidence)||row.confidence<.9||row.confidence>1){rejected++;continue}const label=String(row.label||'').trim().toLowerCase();for(const status of ['win','loss','active'])if(LABELS[status].has(label))matchesSet.add(status)}
 const matches=['win','loss','active'].filter(status=>matchesSet.has(status));
 if(matches.length>1)return {status:'unknown',confidence:0,source:'conflicting_ui_evidence',confirmed:false,requires_review:true,conflict:true,conflicting_statuses:matches,meta:{scanned,rejected,unscanned:Math.max(0,detections.length-limit)},reason:'同时检测到互相矛盾的战斗状态；拒绝猜测胜负'};
 if(matches.length===1){const status=matches[0];return {status,confidence:.9,source:'high_confidence_ui_label',confirmed:status!=='active',requires_review:status==='active',meta:{scanned,rejected,unscanned:Math.max(0,detections.length-limit)}}}
 return {status:'unknown',confidence:0,source:'insufficient_evidence',confirmed:false,requires_review:true,meta:{scanned,rejected,unscanned:Math.max(0,detections.length-limit)},reason:'没有明确且高置信度的胜负界面证据；不猜测战斗结果'}
}
return {detect}
});
