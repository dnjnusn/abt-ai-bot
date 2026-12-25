'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTDeviceBridge=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const unavailable=(code,message)=>({ok:false,code,message});
const validAction=a=>!!a&&typeof a==='object'&&(
 a.type==='tap'&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>=0&&a.x<=1&&a.y>=0&&a.y<=1||
 a.type==='swipe'&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.toX)&&Number.isFinite(a.toY)&&[a.x,a.y,a.toX,a.toY].every(n=>n>=0&&n<=1)||
 a.type==='wait'&&Number.isFinite(a.durationMs)&&a.durationMs>=0&&a.durationMs<=5000
);
function inspectCapabilities(input={}){
 const verified=input.verified===true&&typeof input.evidenceId==='string'&&input.evidenceId.trim().length>0;
 const liveFrameInput=verified&&input.liveFrameInput===true,crossAppTouch=verified&&input.crossAppTouch===true;
 return Object.freeze({source:String(input.source||'unverified'),verified,evidenceId:verified?input.evidenceId:null,liveFrameInput,crossAppTouch,canRunAutopilot:liveFrameInput&&crossAppTouch,limitations:[...(!verified?['设备能力尚无宿主验证证据']:[]),...(!liveFrameInput?['无法读取已验证的游戏 App 实时画面']:[]),...(!crossAppTouch?['没有已验证的跨 App 动态触控执行接口']:[])]});
}
function create(adapter={}){
 const capabilities=inspectCapabilities(adapter.capabilities||{});let stopped=false,actions=0;
 async function execute(action){
  if(stopped)return unavailable('DEVICE_BRIDGE_STOPPED','设备桥已停止。');
  if(!capabilities.crossAppTouch||typeof adapter.execute!=='function')return unavailable('DEVICE_CONTROL_UNAVAILABLE','没有经过验证的跨 App 动态触控接口；未执行游戏操作。');
  if(!validAction(action))return unavailable('INVALID_ACTION','动作无效或坐标/时长超出安全范围。');
  try{const result=await adapter.execute(Object.freeze({...action}));actions++;return {ok:true,result,actionCount:actions}}catch(error){return unavailable('DEVICE_EXECUTION_FAILED',String(error&&error.message||error))}
 }
 async function capture(){
  if(stopped)return unavailable('DEVICE_BRIDGE_STOPPED','设备桥已停止。');
  if(!capabilities.liveFrameInput||typeof adapter.capture!=='function')return unavailable('LIVE_FRAME_UNAVAILABLE','没有经过验证的游戏实时画面输入接口。');
  try{return {ok:true,frame:await adapter.capture()}}catch(error){return unavailable('FRAME_CAPTURE_FAILED',String(error&&error.message||error))}
 }
 async function emergencyStop(reason='emergency_stop'){
  stopped=true;
  try{if(typeof adapter.emergencyStop==='function')await adapter.emergencyStop(String(reason));return {ok:true,stopped:true,reason:String(reason)}}catch(error){return {ok:false,stopped:true,code:'STOP_SIGNAL_FAILED',message:String(error&&error.message||error)}}
 }
 return Object.freeze({capabilities,execute,capture,emergencyStop,snapshot:()=>({stopped,actions,capabilities})});
}
return {inspectCapabilities,create,validAction}
});