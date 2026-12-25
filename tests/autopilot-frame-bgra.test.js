'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Gateway=require('../autopilot-frame-gateway');
test('frame gateway accepts copied BGRA8 buffers with padded row stride',async()=>{
 const g=Gateway.create({now:()=>1000,detect:async frame=>{
  assert.equal(frame.pixelFormat,'bgra8');assert.equal(frame.rowBytes,20);return [];
 }});
 const result=await g.submit({id:'bgra-padded',timestamp:1000,width:4,height:4,rowBytes:20,pixelFormat:'bgra8',data:new Uint8Array(80)});
 assert.equal(result.accepted,true);
});
test('frame gateway rejects BGRA8 buffers shorter than padded row stride',async()=>{
 const g=Gateway.create({now:()=>1000,detect:async()=>[]});
 const result=await g.submit({timestamp:1000,width:4,height:4,rowBytes:20,pixelFormat:'bgra8',data:new Uint8Array(64)});
 assert.equal(result.reason,'invalid_pixel_buffer');
});
