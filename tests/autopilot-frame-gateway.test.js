'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Gateway=require('../autopilot-frame-gateway');
const pixels=()=>new Uint8Array(4*4*4);
function frame(timestamp,id='f'){return {id,timestamp,width:4,height:4,rowBytes:16,data:pixels(),pixelFormat:'rgba8'}}
test('frame gateway validates pixel layout, freshness, and monotonic time',async()=>{
 let now=1000;const g=Gateway.create({now:()=>now,detect:async()=>[]});
 assert.equal((await g.submit(null)).reason,'frame_required');
 assert.equal((await g.submit({...frame(1000),rowBytes:4})).reason,'invalid_pixel_buffer');
 assert.equal((await g.submit(frame(100))).reason,'stale_or_future_frame');
 assert.equal((await g.submit(frame(1000))).accepted,true);
 now=1100;assert.equal((await g.submit(frame(999,'old'))).reason,'non_monotonic_timestamp');
});
test('frame gateway rate-limits inference to the configured local FPS',async()=>{
 let now=1000;const g=Gateway.create({now:()=>now,maxFps:10,detect:async()=>[]});
 assert.equal((await g.submit(frame(1000))).accepted,true);
 now=1050;assert.equal((await g.submit(frame(1050))).reason,'rate_limited');
 now=1100;assert.equal((await g.submit(frame(1100))).accepted,true);
 assert.equal(g.snapshot().processed,2);
});
test('frame gateway keeps only the newest pending frame under inference backpressure',async()=>{
 let now=1000,release;const gate=new Promise(resolve=>release=resolve),seen=[];
 const g=Gateway.create({now:()=>now,maxFps:10,detect:async f=>{seen.push(f.id);if(f.id==='first')await gate;return []}});
 const first=g.submit(frame(1000,'first'));
 now=1100;const second=g.submit(frame(1100,'second'));
 now=1200;const third=g.submit(frame(1200,'third'));
 assert.equal((await second).reason,'superseded');
 release();assert.equal((await first).accepted,true);assert.equal((await third).accepted,true);
 assert.deepEqual(seen,['first','third']);assert.equal(g.snapshot().dropped,1);
});
test('frame gateway does not label imported pixels as verified live capture',async()=>{
 const g=Gateway.create({now:()=>1000,detect:async()=>[{kind:'enemy',x:.5,y:.5}]});
 const result=await g.submit({...frame(1000),captureVerified:true});assert.equal(result.captureVerified,false);
 assert.equal(g.snapshot().liveCaptureVerified,false);assert.equal(g.snapshot().executionEnabled,false);
});
test('frame gateway stops queued work and reports detector failures',async()=>{
 let now=1000;const g=Gateway.create({now:()=>now,detect:async()=>{throw Error('model unavailable')}});
 const result=await g.submit(frame(1000));assert.equal(result.reason,'inference_failed');assert.equal(g.snapshot().failed,1);
 g.stop();assert.equal((await g.submit(frame(1100))).reason,'stopped');
});

test('frame gateway refuses reset while inference is still running',async()=>{
 let release;const gate=new Promise(resolve=>release=resolve);
 const g=Gateway.create({now:()=>1000,detect:async()=>{await gate;return []}});
 const pending=g.submit(frame(1000));assert.equal(g.reset().reason,'inference_in_progress');
 release();assert.equal((await pending).accepted,true);assert.equal(g.reset().ok,true);
});

test('frame gateway rejects unsupported pixel formats and oversized frames before inference',async()=>{
 let calls=0;const g=Gateway.create({now:()=>1000,maxPixels:4096,detect:async()=>{calls++;return []}});
 const base=frame(1000);
 assert.equal((await g.submit({...base,pixelFormat:'yuv420'})).reason,'unsupported_pixel_format');
 assert.equal((await g.submit({...base,width:65,height:65,rowBytes:260,data:new Uint8Array(4)})).reason,'frame_too_large');
 assert.equal(calls,0);assert.equal(g.snapshot().processed,0);
});

test('frame gateway requires owned byte buffers and isolates input mutation',async()=>{
 let received;const source=new Uint8Array(64);source[0]=7;
 const g=Gateway.create({now:()=>1000,detect:async f=>{received=f;return []}});
 const p=g.submit({...frame(1000),data:source});source[0]=99;
 assert.equal((await p).accepted,true);assert.notEqual(received.data,source);assert.equal(received.data[0],7);
 assert.equal((await g.submit({...frame(1100),data:[...pixels()]})).reason,'invalid_pixel_buffer');
});
test('stopping during active inference immediately cancels its result',async()=>{
 let release;const gate=new Promise(resolve=>release=resolve);
 const g=Gateway.create({now:()=>1000,detect:async()=>{await gate;return []}});
 const pending=g.submit(frame(1000,'active'));
 assert.equal(g.snapshot().inFlight,true);
 g.stop();assert.equal((await pending).reason,'stopped_during_inference');
 release();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(g.snapshot().processed,0);assert.equal(g.snapshot().executionEnabled,false);
});

test('gateway event snapshots are detached and immutable',async()=>{
 const gateway=Gateway.create({now:()=>1000,detect:async()=>[]});
 await gateway.submit({id:'frame-1',width:1,height:1,timestamp:1000,rowBytes:4,data:new Uint8Array(4)});
 const first=gateway.snapshot();
 assert.throws(()=>{first.events[0].type='forged'},TypeError);
 assert.throws(()=>{first.events.push({type:'forged'})},TypeError);
 assert.notEqual(gateway.snapshot().events[0].type,'forged');
});
