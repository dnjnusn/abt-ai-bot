'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoControlLoop=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const fail=(code,message)=>({ok:false,code,message});
function freezeTree(value,seen=new WeakSet()){
 if(!value||typeof value!=='object'||seen.has(value)||ArrayBuffer.isView(value))return value;
 seen.add(value);for(const key of Object.keys(value))freezeTree(value[key],seen);return Object.freeze(value);
}
function copyTree(value,seen=new WeakMap()){
 if(!value||typeof value!=='object')return value;
 if(ArrayBuffer.isView(value))return value.slice?value.slice():value;
 if(value instanceof ArrayBuffer)return value.slice(0);
 if(seen.has(value))return seen.get(value);
 const copy=Array.isArray(value)?[]:{};
 seen.set(value,copy);
 for(const key of Object.keys(value))copy[key]=copyTree(value[key],seen);
 return copy;
}
const cycleView=cycle=>cycle?freezeTree(copyTree(cycle)):null;
function create(options={}){
 const pipeline=options.orchestrator,device=options.deviceBridge,clock=typeof options.now==='function'?options.now:()=>Date.now();
 if(!pipeline||typeof pipeline.ingest!=='function'||typeof pipeline.decide!=='function')throw new TypeError('orchestrator with ingest/decide is required');
 let stopped=false,sequence=0,generation=0,observationRequest=0,executionInFlight=false,lastCycle=null;const events=[];
 const log=(type,details={})=>{events.push({type,at:clock(),details});if(events.length>200)events.shift()};
 function commitObservation(observation,suggestions,decisionInput){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(!observation||observation.valid!==true){log('observation_rejected',{reason:observation&&observation.error});return {ok:false,stage:'observe',observation}}
  const decision=freezeTree(pipeline.decide(suggestions,clock(),decisionInput));
  if(!decision||decision.valid!==true){log('decision_rejected',{reason:decision&&decision.error});return {ok:false,stage:'decide',observation,decision}}
  sequence++;lastCycle={id:'cycle-'+sequence,at:clock(),observation:freezeTree(observation),decision,execution:'not_attempted',verification:null,learning:null};
  log('cycle_planned',{cycleId:lastCycle.id,actions:decision.plan&&decision.plan.actions?decision.plan.actions.length:0});
  return {ok:true,cycle:cycleView(lastCycle),executionEnabled:false};
 }
 function observe(input,suggestions=[],decisionInput={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  generation++;observationRequest++;
  return commitObservation(pipeline.ingest(input,clock()),suggestions,decisionInput);
 }
 async function observePixels(frame,suggestions=[],decisionInput={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(typeof pipeline.ingestPixels!=='function')return fail('PIXEL_INGEST_UNAVAILABLE','当前视觉管线没有像素帧入口');
  const epoch=generation,request=++observationRequest;
  let observation;
  try{observation=await pipeline.ingestPixels(frame,clock())}
  catch(error){if(stopped||epoch!==generation||request!==observationRequest)return fail('OBSERVATION_SUPERSEDED','异步帧已被更新观察或停止操作取代');log('pixel_ingest_failed',{message:String(error&&error.message||error)});return fail('PIXEL_INGEST_FAILED','像素帧处理失败')}
  if(stopped||epoch!==generation||request!==observationRequest)return fail('OBSERVATION_SUPERSEDED','异步帧已被更新观察或停止操作取代');
  generation++;
  return commitObservation(observation,suggestions,decisionInput);
 }
 async function executeConfirmed(action,confirmation){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(options.automaticInputEnabled!==true)return fail('EXECUTION_DISABLED','自动输入开关关闭；仅生成建议，不执行设备动作');
  if(!lastCycle)return fail('NO_ACTIVE_CYCLE','必须先完成观察和决策');
  const cycle=lastCycle,epoch=generation;
  if(executionInFlight||cycle.execution!=='not_attempted')return fail('EXECUTION_ALREADY_ATTEMPTED','当前周期已有动作执行或执行尝试；禁止重复触发');
  if(!action||!action.id||!cycle.decision||!cycle.decision.plan||!Array.isArray(cycle.decision.plan.actions))return fail('ACTION_NOT_PLANNED','动作必须来自当前周期的战术计划');
  const planned=cycle.decision.plan.actions.find(item=>item&&String(item.id||'')===String(action.id));
  if(!planned||JSON.stringify(planned)!==JSON.stringify(action))return fail('ACTION_NOT_PLANNED','拒绝执行不属于当前周期计划的动作');
  if(!confirmation||confirmation.confirmed!==true||confirmation.actionId!==String(action.id)||confirmation.cycleId!==cycle.id)return fail('CONFIRMATION_REQUIRED','必须对当前周期中的同一动作提供明确人工确认');
  if(!device||!device.capabilities||device.capabilities.canRunAutopilot!==true)return fail('DEVICE_CAPABILITY_UNVERIFIED','设备实时画面和动态触控能力尚未双重验证');
  if(!['tap','swipe','wait'].includes(action.type))return fail('INVALID_ACTION','动作类型无效');
  if(typeof device.execute!=='function')return fail('DEVICE_EXECUTOR_UNAVAILABLE','设备执行器不可用');
  executionInFlight=true;cycle.execution='in_flight';
  try{
   const result=await device.execute(action);
   cycle.execution=result&&result.ok?'executed':'failed';
   if(stopped||epoch!==generation||lastCycle!==cycle){log('execution_completed_stale',{cycleId:cycle.id,ok:!!(result&&result.ok)});return {...(result||{}),interrupted:true,code:'EXECUTION_CONTEXT_CHANGED'}}
   log('execution_result',{ok:!!(result&&result.ok),code:result&&result.code||null});
   return result;
  }catch(error){
   cycle.execution='failed';log('execution_error',{cycleId:cycle.id,message:String(error&&error.message||error)});
   return fail('DEVICE_EXECUTION_FAILED','设备动作执行失败');
  }finally{executionInFlight=false}
 }
 function verify(input={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(!lastCycle)return fail('NO_ACTIVE_CYCLE','没有可验证的战斗周期');
  if(lastCycle.verification)return fail('OUTCOME_ALREADY_VERIFIED','当前周期已有验证结果；请创建新观察周期后再验证');
  if(typeof pipeline.detectOutcome!=='function')return fail('OUTCOME_VERIFIER_UNAVAILABLE','战斗结果验证器不可用');
  const outcome=pipeline.detectOutcome(input);
  if(!outcome||typeof outcome!=='object'||!['win','loss','active','unknown'].includes(outcome.status)||typeof outcome.confirmed!=='boolean'){
   log('outcome_rejected',{reason:'invalid_verifier_result'});
   return fail('INVALID_OUTCOME_RESULT','结果验证器返回了无效状态');
  }
  lastCycle.verification=Object.freeze({...outcome});
  log('outcome_verified',{status:outcome.status,confirmed:outcome.confirmed===true});
  return lastCycle.verification;
 }
 function learn(input={}){
  if(stopped)return fail('LOOP_STOPPED','控制闭环已停止');
  if(!lastCycle||!lastCycle.verification)return fail('VERIFICATION_REQUIRED','必须先完成结果验证，再进行复盘');
  if(lastCycle.learning)return fail('REVIEW_ALREADY_COMPLETED','当前周期已完成复盘');
  if(typeof pipeline.review!=='function')return fail('REVIEW_UNAVAILABLE','战斗复盘模块不可用');
  const result=pipeline.review({...input,outcome:lastCycle.verification,now:clock()});
  lastCycle.learning={recorded:!!result.recorded,unresolved:!!result.unresolved};
  log('review_completed',{recorded:!!result.recorded,unresolved:!!result.unresolved});
  return result;
 }
 function stop(reason='manual_stop'){
  if(stopped)return {stopped:true};
  stopped=true;generation++;observationRequest++;
  pipeline.stop&&pipeline.stop(reason);
  if(device&&typeof device.emergencyStop==='function')Promise.resolve().then(()=>device.emergencyStop(reason)).catch(()=>{});
  log('loop_stopped',{reason:String(reason)});
  return {stopped:true,reason:String(reason)}
 }
 function snapshot(){return {stopped,sequence,lastCycle:cycleView(lastCycle),events:freezeTree(copyTree(events)),executionInFlight,executionEnabled:!stopped&&options.automaticInputEnabled===true&&!!(device&&device.capabilities&&device.capabilities.canRunAutopilot===true)}}
 return Object.freeze({observe,observePixels,executeConfirmed,verify,learn,stop,snapshot});
}
return {create}
});