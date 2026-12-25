'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoOutcome=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const LABELS={win:new Set(['victory','win','level_complete','胜利','关卡完成']),loss:new Set(['defeat','loss','game_over','失败','战败']),active:new Set(['battle','playing','战斗中','进行中'])};
function detect(input={}){
 const explicit=String(input.phase||'').trim().toLowerCase();
 if(['win','loss','active'].includes(explicit))return {status:explicit,confidence:1,source:'explicit_state',confirmed:true};
 const labels=(Array.isArray(input.detections)?input.detections:[]).filter(x=>x&&x.kind==='ui'&&Number.isFinite(x.confidence)&&x.confidence>=.9&&x.confidence<=1).map(x=>String(x.label||'').trim().toLowerCase());
 const matches=['win','loss','active'].filter(status=>labels.some(label=>LABELS[status].has(label)));
 if(matches.length>1)return {status:'unknown',confidence:0,source:'conflicting_ui_evidence',confirmed:false,requires_review:true,conflict:true,conflicting_statuses:matches,reason:'同时检测到互相矛盾的战斗状态；拒绝猜测胜负'};
 if(matches.length===1){const status=matches[0];return {status,confidence:.9,source:'high_confidence_ui_label',confirmed:status!=='active',requires_review:status==='active'}}
 return {status:'unknown',confidence:0,source:'insufficient_evidence',confirmed:false,requires_review:true,reason:'没有明确且高置信度的胜负界面证据；不猜测战斗结果'}
}
return {detect}
});
