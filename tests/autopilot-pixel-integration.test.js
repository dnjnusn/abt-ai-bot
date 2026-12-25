'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Orchestrator=require('../autopilot-orchestrator');
test('pixel observations pass through the local detector adapter before tracking',async()=>{
 const o=Orchestrator.create({frameClock:()=>1000,detector:async()=>[
  {kind:'enemy',x:.4,y:.5,confidence:.93},
  {kind:'enemy',x:.6,y:.5,confidence:.1},
  {kind:'not-a-game-class',x:.2,y:.2,confidence:.99}
 ]});
 const result=await o.ingestPixels({id:'fixture-1',timestamp:1000,width:4,height:4,rowBytes:16,pixelFormat:'rgba8',data:new Uint8Array(64)},1000);
 assert.equal(result.valid,true);
 assert.equal(result.detector.modelValidated,false);
 assert.equal(result.detector.accepted,1);
 assert.equal(result.tracks.length,1);
 assert.equal(result.tracks[0].kind,'enemy');
 assert.equal(result.executionEnabled,false);
});
