'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Bridge=require('../device-bridge'),Engine=require('../autopilot-engine');
test('device bridge fails closed without host verification evidence',async()=>{
 let calls=0;const bridge=Bridge.create({capabilities:{liveFrameInput:true,crossAppTouch:true},execute:async()=>{calls++},capture:async()=>({})});
 assert.equal(bridge.capabilities.canRunAutopilot,false);
 assert.equal((await bridge.execute({type:'tap',x:.5,y:.5})).code,'DEVICE_CONTROL_UNAVAILABLE');
 assert.equal((await bridge.capture()).code,'LIVE_FRAME_UNAVAILABLE');
 assert.equal(calls,0);
});
test('device bridge requires bounded normalized actions even with host attestation',async()=>{
 const seen=[];const bridge=Bridge.create({capabilities:{verified:true,evidenceId:'device-test-001',liveFrameInput:true,crossAppTouch:true},execute:async a=>{seen.push(a);return 'ok'}});
 assert.equal(bridge.capabilities.canRunAutopilot,true);
 assert.equal((await bridge.execute({type:'tap',x:1.1,y:.5})).code,'INVALID_ACTION');
 assert.equal((await bridge.execute({type:'swipe',x:.1,y:.2,toX:.9,toY:.8})).ok,true);
 assert.equal(seen.length,1);
});
test('emergency stop reaches adapter and permanently closes the bridge session',async()=>{
 let stopped='';const bridge=Bridge.create({capabilities:{verified:true,evidenceId:'device-test-002',crossAppTouch:true},execute:async()=>true,emergencyStop:async reason=>{stopped=reason}});
 const result=await bridge.emergencyStop('test_stop');
 assert.equal(result.stopped,true);assert.equal(stopped,'test_stop');
 assert.equal((await bridge.execute({type:'tap',x:.5,y:.5})).code,'DEVICE_BRIDGE_STOPPED');
});
test('autopilot emergency stop propagates to the device bridge',async()=>{
 let called=false;const bridge=Bridge.create({emergencyStop:async()=>{called=true}});
 const engine=Engine.create({deviceBridge:bridge});
 assert.equal(engine.emergencyStop('user_abort').state,Engine.STATES.STOPPED);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(called,true);
 assert.equal(engine.snapshot().state,Engine.STATES.STOPPED);
});
