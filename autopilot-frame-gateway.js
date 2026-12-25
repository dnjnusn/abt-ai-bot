'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTAutoFrameGateway=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const finite=n=>Number.isFinite(n)&&n>0;
function create(options={}){
 const detect=options.detect,clock=typeof options.now==='function'?options.now:()=>Date.now();
 if(typeof detect!=='function')throw new TypeError('local detect(frame) function required');
 const maxAge=Math.max(100,Number(options.maxAgeMs)||750),minInterval=1000/Math.max(1,Math.min(30,Number(options.maxFps)||12)),maxPixels=Math.max(4096,Math.min(8294400,Number(options.maxPixels)||2073600));
 let lastTimestamp=0,lastAcceptedAt=-Infinity,busy=false,pending=null,stopped=false,processed=0,dropped=0,failed=0;
 const log=[];
 function event(type,details={}){log.push({type,at:clock(),...details});if(log.length>100)log.shift()}
 function validate(frame,now){
  if(!frame||typeof frame!=='object')return 'frame_required';
  const {width,height,timestamp,data,rowBytes,pixelFormat='rgba8'}=frame;
  if(!finite(width)||!finite(height)||!finite(timestamp)||!Number.isInteger(width)||!Number.isInteger(height))return 'invalid_dimensions_or_timestamp';
  if(width*height>maxPixels)return 'frame_too_large';\n  if(!['rgba8','bgra8'].includes(String(pixelFormat).toLowerCase()))return 'unsupported_pixel_format';\n  if(timestamp>now+100||now-timestamp>maxAge)return 'stale_or_future_frame';
  if(timestamp<=lastTimestamp)return 'non_monotonic_timestamp';
  if(!Number.isInteger(rowBytes)||rowBytes<width*4||!data||typeof data.length!=='number'||data.length<rowBytes*height)return 'invalid_pixel_buffer';
  return null;
 }
 async function drain(){
  if(busy)return;busy=true;
  try{while(pending&&!stopped){const item=pending;pending=null;try{const detections=await detect(item.frame);if(!Array.isArray(detections))throw new TypeError('detector must return an array');processed++;event('inference_complete',{frameId:item.frame.id||'',detections:detections.length});item.resolve({accepted:true,frameId:item.frame.id||'',timestamp:item.frame.timestamp,detections,captureVerified:false});}catch(error){failed++;event('inference_failed',{message:String(error&&error.message||error)});item.resolve({accepted:false,reason:'inference_failed',error:String(error&&error.message||error)});}}}
  finally{busy=false;if(pending&&!stopped)void drain()}
 }
 function submit(frame){
  if(stopped)return Promise.resolve({accepted:false,reason:'stopped'});
  const now=clock(),error=validate(frame,now);if(error){dropped++;event('frame_rejected',{reason:error});return Promise.resolve({accepted:false,reason:error})}
  if(now-lastAcceptedAt<minInterval){dropped++;event('frame_rejected',{reason:'rate_limited'});return Promise.resolve({accepted:false,reason:'rate_limited'})}
  lastTimestamp=frame.timestamp;lastAcceptedAt=now;
  return new Promise(resolve=>{if(pending){pending.resolve({accepted:false,reason:'superseded'});dropped++;event('frame_dropped',{reason:'superseded'})}pending={frame,resolve};void drain()})
 }
 function stop(){stopped=true;if(pending){pending.resolve({accepted:false,reason:'stopped'});pending=null}event('stopped');return snapshot()}
 function snapshot(){return {stopped,busy,queued:pending?1:0,processed,dropped,failed,lastTimestamp,events:log.slice(),liveCaptureVerified:false,executionEnabled:false}}
 return Object.freeze({submit,stop,snapshot,reset(){if(busy||pending)return {ok:false,reason:'inference_in_progress'};stopped=false;lastTimestamp=0;lastAcceptedAt=-Infinity;processed=dropped=failed=0;log.length=0;return {ok:true,...snapshot()}}})
}
return {create}
});