'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTStrategy=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const text=(v,max=100)=>String(v??'').trim().slice(0,max);
function operations(){if(typeof module==='object'&&module.exports)return require('./game-operations');if(typeof globalThis.ABTGameOperations!=='undefined')return globalThis.ABTGameOperations;throw new Error('Game Operations module must load before Strategy Lab')}
function assessResourceBudget(...args){return operations().assessResourceBudget(...args)}
function rankRepairQueue(...args){return operations().rankRepairQueue(...args)}
function planMissionAssignments(...args){return operations().planMissionAssignments(...args)}
function estimateEventBatteryRecovery(...args){return operations().estimateEventBatteryRecovery(...args)}
function rankEventStrategies(...args){return operations().rankEventStrategies(...args)}
function planMissionWindows(...args){return operations().planMissionWindows(...args)}
function evaluateMissionEconomics(...args){return operations().evaluateMissionEconomics(...args)}
function detectOperationConflicts(...args){return operations().detectOperationConflicts(...args)}
function diagnoseFailureModes(...args){const journal=typeof module==='object'&&module.exports?require('./game-battle-log'):globalThis.ABTBattleJournal;if(!journal?.diagnoseFailureModes)throw new Error('Battle Journal failure analysis module must load before Strategy Lab');return journal.diagnoseFailureModes(...args)}
function compareDecisions(...args){const journal=typeof module==='object'&&module.exports?require('./game-battle-log'):globalThis.ABTBattleJournal;if(!journal?.compareDecisions)throw new Error('Battle Journal comparison module must load before Strategy Lab');return journal.compareDecisions(...args)}
function analyzeBattleRecords(records=[],options={}){if(!Array.isArray(records))throw new TypeError('battle records must be an array');const journal=typeof module==='object'&&module.exports?require('./game-battle-log'):globalThis.ABTBattleJournal;if(!journal?.analyze)throw new Error('Battle Journal module must load before Strategy Lab');return journal.analyze(records,{minSamples:3,farmObjective:'balanced',eventObjective:'balanced',...options})}
function scoreActionEvidence(rows=[]){if(!Array.isArray(rows))throw new TypeError('rows must be an array');const groups=new Map();for(const r of rows){if(!r||!r.action||!['成功','部分成功','失败'].includes(r.result))continue;const key=text(r.action),g=groups.get(key)||{action:key,samples:0,success:0,partial:0,fail:0,damage:0};g.samples++;if(r.result==='成功')g.success++;if(r.result==='部分成功')g.partial++;if(r.result==='失败')g.fail++;g.damage+=Math.min(5,Math.max(0,Number(r.damage)||0));groups.set(key,g)}return [...groups.values()].map(g=>{const z=1.28,n=g.samples,p=g.success/n,den=1+z*z/n,center=p+z*z/(2*n),margin=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n),lower=(center-margin)/den;return {...g,success_rate:+(g.success/n).toFixed(3),wilson80_lower:+lower.toFixed(3),average_damage:+(g.damage/n).toFixed(2),evidence:n<3?'不足':n<5?'初步观察':n<10?'候选策略':'较多样本候选',score:+(lower*100-(g.damage/n)*5).toFixed(2)}}).sort((a,b)=>b.score-a.score||b.samples-a.samples)}
return {diagnoseFailureModes,compareDecisions,assessResourceBudget,rankRepairQueue,planMissionAssignments,estimateEventBatteryRecovery,rankEventStrategies,planMissionWindows,evaluateMissionEconomics,detectOperationConflicts,analyzeBattleRecords,scoreActionEvidence};
});
