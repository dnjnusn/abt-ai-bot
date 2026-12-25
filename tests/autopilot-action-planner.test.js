'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Planner=require('../autopilot-action-planner');
test('planner keeps high-confidence actions advisory-only and bounded',()=>{
 const out=Planner.plan({now:1000,suggestions:[{id:'a',type:'tap',x:.5,y:.5,confidence:.95,priority:2}],threats:[{score:.7}]});
 assert.equal(out.actions.length,1);assert.equal(out.actions[0].execute,false);assert.equal(out.actions[0].requires_human_confirmation,true);
 assert.equal(out.safety.automatic_input_enabled,false);assert.equal(out.threat_summary.highest_score,.7);
});
test('planner rejects invalid coordinates, unsupported actions and forged confidence',()=>{
 const out=Planner.plan({suggestions:[
  {type:'tap',x:2,y:.5,confidence:.99},
  {type:'launch',x:.5,y:.5,confidence:.99},
  {type:'tap',x:.5,y:.5,confidence:1.5},
  {type:'tap',x:.5,y:.5,confidence:-.1},
  Object.assign([1],{type:'tap',x:.5,y:.5,confidence:.99})
 ]});
 assert.equal(out.actions.length,0);assert.equal(out.meta.rejected,5);
});
test('planner rejects sparse suggestion slots and reports unscanned overflow',()=>{
 const sparse=new Array(3);sparse[1]={type:'tap',x:.2,y:.3,confidence:.99};
 const out=Planner.plan({suggestions:sparse});
 assert.equal(out.meta.scanned,3);assert.equal(out.meta.rejected,2);assert.equal(out.actions.length,1);
 const huge=Planner.plan({suggestions:Array.from({length:2002},(_,i)=>({type:'tap',x:.5,y:.5,confidence:.99,priority:i}))});
 assert.equal(huge.meta.scanned,2000);assert.equal(huge.meta.unscanned,2);assert.equal(huge.actions.length,3);assert.equal(huge.meta.truncated,1997);
});
test('planner caps action output at five and bounds untrusted text fields',()=>{
 const suggestions=Array.from({length:8},(_,i)=>({id:'x'.repeat(300),type:'wait',x:.5,y:.5,confidence:.99,reason:'r'.repeat(400),priority:1e100}));
 const out=Planner.plan({suggestions,maxActions:99});
 assert.equal(out.actions.length,5);assert.equal(out.meta.truncated,3);
 assert.equal(out.actions[0].id.length,128);assert.equal(out.actions[0].reason.length,240);
 assert.equal(out.actions[0].priority,1_000_000);
});
