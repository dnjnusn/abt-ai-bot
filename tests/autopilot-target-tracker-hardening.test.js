'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Tracker=require('../autopilot-target-tracker');
const det=(x=.5)=>({kind:'enemy',x,y:.5,confidence:.95,source:'model'});
test('tracker bounds per-frame detections and validates entries before retaining them',()=>{
 const t=Tracker.create({maxDetections:2});
 assert.equal(t.push({id:'a',timestamp:1000,detections:[det(),det(),det()]},1000).valid,false);
 assert.equal(t.push({id:'b',timestamp:1000,detections:[null]},1000).valid,false);
 assert.equal(t.snapshot(1000).frame_count,0);
});
test('tracker owns immutable frame snapshots and enforces frame time order',()=>{
 const t=Tracker.create({minConfidence:.5}),rows=[det(.4)];
 assert.equal(t.push({id:'a',timestamp:1000,detections:rows},1000).valid,true);
 rows[0].x=.99;
 assert.equal(t.push({id:'b',timestamp:1100,detections:[det(.41)]},1100).valid,true);
 assert.equal(t.snapshot(1100).tracks.length,1);
 assert.equal(t.push({id:'c',timestamp:1050,detections:[det()]},1100).valid,false);
 assert.equal(t.snapshot(1100).frame_count,2);
});
test('tracker rejects future and expired frames without advancing timestamp',()=>{
 const t=Tracker.create({maxAgeMs:500});
 assert.equal(t.push({id:'future',timestamp:1200,detections:[]},1000).valid,false);
 assert.equal(t.push({id:'stale',timestamp:100,detections:[]},1000).valid,false);
 assert.equal(t.push({id:'valid',timestamp:1000,detections:[]},1000).valid,true);
});

test('tracker rejects invalid coordinates and out-of-range confidence',()=>{
 const t=Tracker.create();
 assert.equal(t.push({id:'bad-x',timestamp:1000,detections:[{...det(),x:1.1}]},1000).valid,false);
 assert.equal(t.push({id:'bad-confidence',timestamp:1000,detections:[{...det(),confidence:2}]},1000).valid,false);
 assert.equal(t.snapshot(1000).frame_count,0);
});

test('tracker rejects duplicate frame IDs and unknown game taxonomy',()=>{
 const t=Tracker.create();
 assert.equal(t.push({id:'same',timestamp:1000,detections:[det()]},1000).valid,true);
 assert.deepEqual(t.push({id:'same',timestamp:1100,detections:[det()]},1100),{valid:false,error:'帧 ID 重复'});
 assert.equal(t.push({id:'unknown',timestamp:1100,detections:[{...det(),kind:'made_up'}]},1100).valid,false);
 assert.equal(t.snapshot(1100).frame_count,1);
 assert.equal(t.snapshot(1100).latest_timestamp,1000);
});

test('tracker rejects sparse detection arrays and array-shaped detections',()=>{
 const t=Tracker.create();
 const sparse=new Array(2);sparse[1]=det();
 assert.equal(t.push({id:'sparse',timestamp:1000,detections:sparse},1000).valid,false);
 assert.equal(t.push({id:'array-row',timestamp:1000,detections:[Object.assign([1],{kind:'enemy',x:.5,y:.5,confidence:.9})]},1000).valid,false);
 assert.equal(t.snapshot(1000).frame_count,0);
});
