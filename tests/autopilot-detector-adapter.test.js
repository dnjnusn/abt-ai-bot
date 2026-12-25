'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Adapter=require('../autopilot-detector-adapter');
test('detector adapter accepts only known game classes and confident normalized positions',()=>{
 const r=Adapter.normalize([
  {kind:'enemy',x:.2,y:.4,confidence:.91},
  {kind:'unknown_bot',x:.3,y:.5,confidence:.99},
  {kind:'projectile',x:.4,y:.5,confidence:.2},
  {kind:'tnt',x:1.2,y:.1,confidence:.99}
 ],{modelId:'local-test',minConfidence:.5});
 assert.equal(r.valid,true);assert.equal(r.detections.length,1);
 assert.equal(r.detections[0].source,'detector');
 assert.equal(r.meta.modelValidated,false);
 assert.equal(r.meta.rejected.unknown_class,1);
 assert.equal(r.meta.rejected.low_confidence,1);
 assert.equal(r.meta.rejected.invalid,1);
});
test('detector adapter bounds result count and clamps threshold',()=>{
 const input=Array.from({length:8},(_,i)=>({kind:'enemy',x:i/10,y:.5,confidence:.9}));
 const r=Adapter.normalize(input,{maxDetections:3,minConfidence:2});
 assert.equal(r.detections.length,0);
 const r2=Adapter.normalize(input,{maxDetections:3,minConfidence:.5});
 assert.equal(r2.detections.length,3);assert.equal(r2.meta.truncated,5);
});
test('detector adapter rejects non-array detector output',()=>{
 assert.equal(Adapter.normalize(null).valid,false);
});

test('detector adapter rejects confidence outside [0,1] instead of clamping forged values',()=>{
 const r=Adapter.normalize([
  {kind:'enemy',x:.2,y:.3,confidence:1.5},
  {kind:'enemy',x:.4,y:.5,confidence:-.1},
  {kind:'enemy',x:.6,y:.7,confidence:.99}
 ],{minConfidence:.5});
 assert.equal(r.detections.length,1);
 assert.equal(r.meta.rejected.invalid,2);
});
test('detector adapter bounds work on oversized prediction batches and reports unscanned rows',()=>{
 const input=Array.from({length:10000},(_,i)=>({kind:'enemy',x:.5,y:.5,confidence:.9,id:String(i)}));
 const r=Adapter.normalize(input,{maxDetections:3});
 assert.equal(r.detections.length,3);
 assert.equal(r.meta.scanned,12);
 assert.equal(r.meta.unscanned,9988);
});

test('detector adapter counts sparse and array-shaped predictions as invalid',()=>{
 const sparse=new Array(2);sparse[1]={kind:'enemy',x:.2,y:.3,confidence:.9};
 const r=Adapter.normalize(sparse);
 assert.equal(r.meta.scanned,2);
 assert.equal(r.meta.rejected.invalid,1);
 assert.equal(r.detections.length,1);
 const shaped=Adapter.normalize([Object.assign([1],{kind:'enemy',x:.2,y:.3,confidence:.9})]);
 assert.equal(shaped.meta.rejected.invalid,1);
 assert.equal(shaped.detections.length,0);
});
