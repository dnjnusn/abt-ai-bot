'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoControlLoop=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const fail=(code,message)=>({ok:false,code,message});
function create(options={}){
 const pipeline=options.orchestrator,device=options.deviceBridge,clock=typeof options.now==='function'?options.now:()=>Date.now();
 if(!pipeline||typeof pipeline.ingest!=='function'||typeof pipeline.decide!=='function')throw new TypeError('orchestrator with ingest/decide is required');
 let stopped=false,sequence=0,lastCycle=null;const events=[];
 const log=(type,details={})=>{events.push({type,at:clock(),details});if(events.length>200)events.shift()};
 function commitObservation(observation,suggestions,decisionInput){
  if(!observation||observation.valid!==true){log('observation_rejected',{reason:observation&&observation.error});return {ok:false,stage:'observe',observation}}
  const decision=pipeline.decide(suggestions,clock(),decisionInput);
  if(!decision||decision.valid!==true){log('decision_rejected',{reason:decision&&decision.error});return {ok:false,stage:'decide',observation,decision}}
  sequence++;lastCycle={id:'cycle-'+sequence,at:clock(),observation,decision,execution:'not_attempted',verification:null,learning:null};
  log('cycle_planned',{cycleId:lastCycle.id,actions:decision.plan&&decision.plan.actions?decision.plan.actions.length:0});
  return {ok:true,cycle:lastCycle,executionEnabled:false};
 }
 function observe(input,suggestions=[],decisionInput={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  return commitObservation(pipeline.ingest(input,clock()),suggestions,decisionInput);
 }
 async function observePixels(frame,suggestions=[],decisionInput={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(typeof pipeline.ingestPixels!=='function')return fail('PIXEL_INGEST_UNAVAILABLE','当前视觉管线没有像素帧入口');
  const observation=await pipeline.ingestPixels(frame,clock());
  return commitObservation(observation,suggestions,decisionInput);
 }
 async function executeConfirmed(action,confirmation){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(options.automaticInputEnabled!==true)return fail('EXECUTION_DISABLED','自动输入开关关闭；仅生成建议，不执行设备动作');
  if(!lastCycle)return fail('NO_ACTIVE_CYCLE','必须先完成观察和决策');
  if(!action||!action.id||!lastCycle.decision||!lastCycle.decision.plan||!Array.isArray(lastCycle.decision.plan.actions))return fail('ACTION_NOT_PLANNED','动作必须来自当前周期的战术计划');
  const planned=lastCycle.decision.plan.actions.find(item=>item&&String(item.id||'')===String(action.id));
  if(!planned||JSON.stringify(planned)!==JSON.stringify(action))return fail('ACTION_NOT_PLANNED','拒绝执行不属于当前周期计划的动作');
  if(!confirmation||confirmation.confirmed!==true||confirmation.actionId!==String(action.id)||confirmation.cycleId!==lastCycle.id)return fail('CONFIRMATION_REQUIRED','必须对当前周期中的同一动作提供明确人工确认');
  if(!device||!device.capabilities||device.capabilities.canRunAutopilot!==true)return fail('DEVICE_CAPABILITY_UNVERIFIED','设备实时画面和动态触控能力尚未双重验证');
  if(!action||!['tap','swipe','wait'].includes(action.type))return fail('INVALID_ACTION','动作类型无效');
  const result=await device.execute(action);log('execution_result',{ok:!!(result&&result.ok),code:result&&result.code||null});
  if(lastCycle)lastCycle.execution=result&&result.ok?'executed':'failed';
  return result;
 }
 function verify(input={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(!lastCycle)return fail('NO_ACTIVE_CYCLE','没有可验证的战斗周期');
  const outcome=pipeline.detectOutcome(input);if(lastCycle)lastCycle.verification=outcome;
  log('outcome_verified',{status:outcome.status,confirmed:outcome.confirmed===true});
  return outcome;
 }
 function learn(input={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(!lastCycle||!lastCycle.verification)return fail('VERIFICATION_REQUIRED','必须先完成结果验证，再进行复盘');
  const result=pipeline.review({...input,outcome:input.outcome||(lastCycle&&lastCycle.verification)||{status:'unknown',confirmed:false},now:clock()});
  if(lastCycle)lastCycle.learning={recorded:!!result.recorded,unresolved:!!result.unresolved};
  log('review_completed',{recorded:!!result.recorded,unresolved:!!result.unresolved});
  return result;
 }
 function stop(reason='manual_stop'){if(stopped)return {stopped:true};stopped=true;pipeline.stop&&pipeline.stop(reason);log('loop_stopped',{reason:String(reason)});return {stopped:true,reason:String(reason)}}
 function snapshot(){return {stopped,sequence,lastCycle,events:events.slice(),executionEnabled:options.automaticInputEnabled===true&&!!(device&&device.capabilities&&device.capabilities.canRunAutopilot===true)}}
 return Object.freeze({observe,observePixels,executeConfirmed,verify,learn,stop,snapshot});
}
return {create}
});
