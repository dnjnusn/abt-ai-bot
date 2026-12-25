'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoActionPlanner=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const clamp=n=>Math.max(0,Math.min(1,n)),ALLOWED=new Set(['tap','swipe','wait']);
function plan(input={}){
 const threats=Array.isArray(input.threats)?input.threats:[],suggestions=Array.isArray(input.suggestions)?input.suggestions:[],minConfidence=Number.isFinite(input.minConfidence)?clamp(input.minConfidence):.8,maxActions=Math.max(1,Math.min(5,Number(input.maxActions)||3)),scanLimit=Math.min(2000,suggestions.length),rows=[];
 let rejected=0;
 for(let i=0;i<scanLimit;i++){
  if(!Object.prototype.hasOwnProperty.call(suggestions,i)){rejected++;continue}
  const x=suggestions[i];
  if(!x||typeof x!=='object'||Array.isArray(x)||!ALLOWED.has(x.type)||!Number.isFinite(x.x)||!Number.isFinite(x.y)||x.x<0||x.x>1||x.y<0||x.y>1||(x.confidence!==undefined&&(!Number.isFinite(x.confidence)||x.confidence<0||x.confidence>1))){rejected++;continue}
  rows.push({id:String(x.id||'candidate-'+i).slice(0,128),type:x.type,x:+x.x.toFixed(4),y:+x.y.toFixed(4),confidence:Number.isFinite(x.confidence)?x.confidence:0,reason:String(x.reason||'未提供决策理由').slice(0,240),priority:Number.isFinite(x.priority)?Math.max(-1_000_000,Math.min(1_000_000,x.priority)):0});
 }
 rows.sort((a,b)=>b.priority-a.priority||b.confidence-a.confidence);
 const selected=rows.slice(0,maxActions),blocked=selected.filter(x=>x.confidence<minConfidence),accepted=selected.filter(x=>x.confidence>=minConfidence).map((x,i)=>({...x,sequence:i+1,execute:false,requires_human_confirmation:true}));
 const threatCount=Math.min(1000,threats.length);let highest=0;
 for(let i=0;i<threatCount;i++){const x=threats[i];if(x&&Number.isFinite(x.score))highest=Math.max(highest,x.score)}
 return {schema:'abt-advisory-plan-v1',created_at:new Date(Number.isFinite(input.now)?input.now:Date.now()).toISOString(),mode:'advisory_only',actions:accepted,blocked:blocked.map(x=>({...x,reason:'置信度低于门槛'})),threat_summary:{count:threatCount,highest_score:highest},meta:{scanned:scanLimit,unscanned:Math.max(0,suggestions.length-scanLimit),rejected,truncated:Math.max(0,rows.length-maxActions)},safety:{automatic_input_enabled:false,requires_human_confirmation:true,no_game_currency_spend:true},limitations:['坐标候选不代表游戏输入坐标已校准','动作建议不等于已执行','低置信度候选被阻止','每次最多扫描 2,000 条建议与 1,000 条威胁记录']}
}
return {plan}
});