'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const State=require('../autopilot-game-state');
test('observation rejects coercion, oversized dimensions and excessive detections',()=>{
 const base={timestamp:1000,width:100,height:100,detections:[]};
 assert.equal(State.createObservation({...base,timestamp:'1000'}).valid,false);
 assert.equal(State.createObservation({...base,width:9000}).valid,false);
 assert.equal(State.createObservation({...base,detections:Array.from({length:501},()=>({kind:'enemy',x:.5,y:.5}))}).valid,false);
});
test('observation rejects forged confidence but keeps valid normalized detections',()=>{
 const r=State.createObservation({timestamp:1000,width:100,height:100,detections:[
  {kind:'enemy',x:.2,y:.3,confidence:1.2},{kind:'enemy',x:.4,y:.5,confidence:-.1},
  {kind:'enemy',x:.6,y:.7,confidence:.9}
 ]});
 assert.equal(r.valid,true);assert.equal(r.value.detections.length,1);assert.equal(r.value.rejected_detections,2);
});
test('state selects newest valid observation and never enables execution',()=>{
 const old=State.createObservation({timestamp:1000,width:10,height:10,detections:[{kind:'enemy',x:.1,y:.2}]});
 const fresh=State.createObservation({timestamp:2000,width:10,height:10,detections:[{kind:'player',x:.5,y:.5}]});
 const state=State.createState([old,fresh],{phase:'active',confidence:1.5});
 assert.equal(state.frame_id,fresh.value.id);assert.equal(state.player.length,1);assert.equal(state.targets.length,0);
 assert.equal(state.status.confidence,null);assert.equal(state.execution_allowed,false);
});

test('observation rejects sparse detection arrays and array-shaped detection records',()=>{
 const sparse=new Array(2);sparse[1]={kind:'enemy',x:.2,y:.3,confidence:.9};
 const base={timestamp:1000,width:100,height:100};
 assert.equal(State.createObservation({...base,detections:sparse}).valid,false);
 const shaped=State.createObservation({...base,detections:[Object.assign([1],{kind:'enemy',x:.2,y:.3,confidence:.9})]});
 assert.equal(shaped.valid,true);
 assert.equal(shaped.value.detections.length,0);
 assert.equal(shaped.value.rejected_detections,1);
});
