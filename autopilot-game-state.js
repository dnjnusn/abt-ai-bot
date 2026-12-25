'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoGameState=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const KINDS=new Set(['player','enemy','shooter','projectile','danger','tnt','structure','wood','glass','stone','resource','transform','buddy','ui','obstacle','other']);
const finite=n=>typeof n==='number'&&Number.isFinite(n),clamp=n=>Math.max(0,Math.min(1,n));
function normalizeDetection(x){
 if(!x||typeof x!=='object'||Array.isArray(x)||!KINDS.has(String(x.kind)))return null;
 if(!finite(x.x)||!finite(x.y)||x.x<0||x.x>1||x.y<0||x.y>1)return null;
 if(x.confidence!==undefined&&x.confidence!==null&&(!finite(x.confidence)||x.confidence<0||x.confidence>1))return null;
 return {kind:x.kind,x:+x.x.toFixed(5),y:+x.y.toFixed(5),confidence:finite(x.confidence)?clamp(x.confidence):null,source:String(x.source||'manual').slice(0,40),id:String(x.id||'').slice(0,128),label:String(x.label||'').slice(0,80)};
}
function createObservation(input={},options={}){
 const maxDetections=Math.max(1,Math.min(1000,Number(options.maxDetections)||500));
 if(!input||typeof input!=='object')return {valid:false,error:'observation 必须是对象'};
 const {timestamp,width,height}=input;
 if(!finite(timestamp)||timestamp<=0)return {valid:false,error:'timestamp 必须是正数'};
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0||width>8192||height>8192||width*height>8294400)return {valid:false,error:'画面尺寸无效或超出上限'};
 if(!Array.isArray(input.detections))return {valid:false,error:'detections 必须是数组'};
 if(input.detections.length>maxDetections)return {valid:false,error:'detections 超出单帧数量上限'};
 const detections=[];for(let i=0;i<input.detections.length;i++){if(!Object.prototype.hasOwnProperty.call(input.detections,i))return {valid:false,error:'detections 不允许稀疏数组'};detections.push(normalizeDetection(input.detections[i]))}const valid=detections.filter(Boolean);
 return {valid:true,value:{schema:'abt-game-observation-v1',id:String(input.id||'frame-'+timestamp).slice(0,128),timestamp,width,height,source:String(input.source||'unverified').slice(0,80),detections:valid,rejected_detections:detections.length-valid.length,live_capture_verified:input.liveCaptureVerified===true}};
}
function createState(observations=[],extra={}){
 if(!Array.isArray(observations))observations=[];
 const rows=observations.slice(-30).filter(x=>x&&x.valid&&x.value&&Number.isFinite(x.value.timestamp));
 let latest=null;for(const row of rows)if(!latest||row.value.timestamp>latest.timestamp)latest=row.value;
 const objects=latest?latest.detections:[];
 return {schema:'abt-game-state-v1',updated_at:latest?.timestamp??null,frame_id:latest?.id??null,source:latest?.source??'none',live_capture_verified:!!latest?.live_capture_verified,frame_count:rows.length,objects,player:objects.filter(x=>x.kind==='player'),targets:objects.filter(x=>['enemy','shooter','projectile','danger','tnt','structure','wood','glass','stone'].includes(x.kind)),status:{phase:String(extra.phase||'unknown').slice(0,32),confidence:finite(extra.confidence)&&extra.confidence>=0&&extra.confidence<=1?extra.confidence:null},execution_allowed:false,limitations:['状态来自提供的观察数据；不是游戏 App 实时状态的证明','未验证设备输入前禁止自动操作']};
}
return {KINDS,normalizeDetection,createObservation,createState}
});