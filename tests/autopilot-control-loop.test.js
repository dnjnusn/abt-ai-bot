'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Loop=require('../autopilot-control-loop');
function fixture(overrides={}){
 const calls=[];
 const orchestrator={
  ingest:input=>({valid:true,state:{frame:input.id}}),
  decide:()=>({valid:true,plan:{actions:[{id:'tap-1',type:'tap',x:.5,y:.5}]}}),
  detectOutcome:input=>({status:input.phase||'unknown',confirmed:input.phase==='win',source:'test'}),
  review:input=>({recorded:input.outcome.status==='win',unresolved:input.outcome.status!=='win'}),
  stop:reason=>calls.push(['stop',reason])
 };
 const device={capabilities:{canRunAutopilot:true},execute:async action=>{calls.push(['execute',action]);return {ok:true}},emergencyStop:async reason=>calls.push(['emergencyStop',reason])};
 return {loop:Loop.create({orchestrator,deviceBridge:device,now:()=>1234,...overrides}),calls};
}
test('control loop runs observation and advisory decision without executing input',()=>{
 const {loop,calls}=fixture();
 const result=loop.observe({id:'frame-1'},[{id:'tap-1',type:'tap',x:.5,y:.5,confidence:.99}]);
 assert.equal(result.ok,true);assert.equal(result.executionEnabled,false);assert.equal(calls.length,0);
 assert.equal(loop.snapshot().lastCycle.execution,'not_attempted');
});
test('device execution stays disabled unless explicit configuration and matching human confirmation exist',async()=>{
 const {loop,calls}=fixture();
 assert.equal((await loop.executeConfirmed({id:'tap-1',type:'tap',x:.5,y:.5}, {confirmed:true,actionId:'tap-1',cycleId:'cycle-1'})).code,'EXECUTION_DISABLED');
 assert.equal(calls.length,0);
});
test('even enabled execution requires verified device capability and action-bound confirmation',async()=>{
 const {loop}=fixture({automaticInputEnabled:true,deviceBridge:{capabilities:{canRunAutopilot:false},execute:async()=>({ok:true})}});
 loop.observe({id:'frame-1'});
 assert.equal((await loop.executeConfirmed({id:'tap-1',type:'tap',x:.5,y:.5},{confirmed:true,actionId:'tap-1',cycleId:'cycle-1'})).code,'DEVICE_CAPABILITY_UNVERIFIED');
 const {loop:loop2}=fixture({automaticInputEnabled:true});
 loop2.observe({id:'frame-1'});
 assert.equal((await loop2.executeConfirmed({id:'tap-1',type:'tap',x:.5,y:.5},{confirmed:true,actionId:'other',cycleId:'cycle-1'})).code,'CONFIRMATION_REQUIRED');
 assert.equal((await loop2.executeConfirmed({id:'tap-1',type:'tap',x:.5,y:.5},{confirmed:true,actionId:'tap-1',cycleId:'wrong-cycle'})).code,'CONFIRMATION_REQUIRED');
});
test('verification and review form a recorded closed-loop tail',()=>{
 const {loop}=fixture();loop.observe({id:'frame-1'});const outcome=loop.verify({phase:'win'});
 assert.equal(outcome.confirmed,true);const review=loop.learn();
 assert.equal(review.recorded,true);assert.equal(loop.snapshot().lastCycle.learning.recorded,true);
});
test('unknown outcome is retained as unresolved and stop blocks later operations',()=>{
 const {loop,calls}=fixture();loop.observe({id:'frame-1'});const outcome=loop.verify({});
 assert.equal(outcome.status,'unknown');const review=loop.learn();assert.equal(review.unresolved,true);
 loop.stop('test-stop');assert.equal(loop.observe({id:'frame-2'}).code,'LOOP_STOPPED');
 assert.deepEqual(calls,[['stop','test-stop']]);
});
test('unplanned or altered actions cannot be executed even with user confirmation',async()=>{
 const {loop,calls}=fixture({automaticInputEnabled:true});loop.observe({id:'frame-1'});
 const forged={id:'tap-1',type:'tap',x:.99,y:.99};
 const result=await loop.executeConfirmed(forged,{confirmed:true,actionId:'tap-1',cycleId:'cycle-1'});
 assert.equal(result.code,'ACTION_NOT_PLANNED');assert.equal(calls.length,0);
});
test('review is blocked until the current cycle has a verified outcome',()=>{
 const {loop}=fixture();loop.observe({id:'frame-1'});
 assert.equal(loop.learn().code,'VERIFICATION_REQUIRED');
});
test('pixel frames enter the same observation and decision cycle',async()=>{
 const calls=[];
 const orchestrator={ingest:input=>({valid:true}),ingestPixels:async frame=>{calls.push(frame.id);return {valid:true,tracks:[{kind:'enemy'}]}},
  decide:()=>({valid:true,plan:{actions:[]}}),detectOutcome:()=>({status:'unknown',confirmed:false}),review:()=>({recorded:false,unresolved:true})};
 const loop=Loop.create({orchestrator,now:()=>99});
 const result=await loop.observePixels({id:'pixel-1'});
 assert.equal(result.ok,true);assert.equal(result.cycle.observation.tracks.length,1);assert.deepEqual(calls,['pixel-1']);
});
test('pixel path fails closed when no pixel ingestion adapter is available',async()=>{
 const {loop}=fixture();assert.equal((await loop.observePixels({id:'pixel-1'})).code,'PIXEL_INGEST_UNAVAILABLE');
});
test('late pixel inference cannot overwrite a newer observation',async()=>{
 let resolve;const orchestrator={ingest:input=>({valid:true,id:input.id}),ingestPixels:()=>new Promise(r=>{resolve=r}),decide:()=>({valid:true,plan:{actions:[]}})};
 const loop=Loop.create({orchestrator,now:()=>10});
 const pending=loop.observePixels({id:'slow-frame'});loop.observe({id:'fresh-frame'});resolve({valid:true,id:'slow-frame'});
 assert.equal((await pending).code,'OBSERVATION_SUPERSEDED');assert.equal(loop.snapshot().lastCycle.observation.id,'fresh-frame');
});
test('stop invalidates in-flight pixel inference and requests device emergency stop',async()=>{
 let resolve;const orchestrator={ingest:()=>({valid:true}),ingestPixels:()=>new Promise(r=>{resolve=r}),decide:()=>({valid:true,plan:{actions:[]}})};
 const loop=Loop.create({orchestrator,deviceBridge:{emergencyStop:async()=>{}},now:()=>10});
 const pending=loop.observePixels({id:'slow-frame'});loop.stop('user-stop');resolve({valid:true});
 assert.equal((await pending).code,'OBSERVATION_SUPERSEDED');assert.equal(loop.snapshot().lastCycle,null);
});
test('a cycle action is single-attempt and cannot be duplicated',async()=>{
 let release;const device={capabilities:{canRunAutopilot:true},execute:()=>new Promise(r=>{release=r})};
 const {loop}=fixture({automaticInputEnabled:true,deviceBridge:device});loop.observe({id:'frame-1'});
 const action={id:'tap-1',type:'tap',x:.5,y:.5},confirm={confirmed:true,actionId:'tap-1',cycleId:'cycle-1'};
 const first=loop.executeConfirmed(action,confirm);
 assert.equal(loop.snapshot().lastCycle.execution,'in_flight');
 assert.equal((await loop.executeConfirmed(action,confirm)).code,'EXECUTION_ALREADY_ATTEMPTED');
 release({ok:true});assert.equal((await first).ok,true);
});
test('a late execution result cannot mutate the newer cycle',async()=>{
 let release;const device={capabilities:{canRunAutopilot:true},execute:()=>new Promise(r=>{release=r})};
 const {loop}=fixture({automaticInputEnabled:true,deviceBridge:device});loop.observe({id:'frame-1'});
 const first=loop.executeConfirmed({id:'tap-1',type:'tap',x:.5,y:.5},{confirmed:true,actionId:'tap-1',cycleId:'cycle-1'});
 loop.observe({id:'frame-2'});release({ok:true});
 assert.equal((await first).code,'EXECUTION_CONTEXT_CHANGED');assert.equal(loop.snapshot().lastCycle.id,'cycle-2');assert.equal(loop.snapshot().lastCycle.execution,'not_attempted');
});
test('stop propagates emergency stop to the device bridge',async()=>{
 const {loop,calls}=fixture();loop.stop('panic');await new Promise(r=>setImmediate(r));
 assert.ok(calls.some(x=>x[0]==='emergencyStop'&&x[1]==='panic'));
});

test('caller cannot forge a winning outcome during review',()=>{
 const seen=[];const {loop}=fixture();
 loop.observe({id:'frame-1'});loop.verify({phase:'loss'});
 const result=loop.learn({outcome:{status:'win',confirmed:true}});
 assert.equal(result.recorded,false);assert.equal(result.unresolved,true);
 assert.equal(loop.snapshot().lastCycle.verification.status,'loss');
});
test('verification and review can each complete only once per cycle',()=>{
 const {loop}=fixture();loop.observe({id:'frame-1'});
 assert.equal(loop.verify({phase:'win'}).status,'win');
 assert.equal(loop.verify({phase:'loss'}).code,'OUTCOME_ALREADY_VERIFIED');
 loop.learn();assert.equal(loop.learn().code,'REVIEW_ALREADY_COMPLETED');
});
test('malformed verifier output cannot enter the learning stage',()=>{
 const {loop}=fixture({orchestrator:{
  ingest:()=>({valid:true}),decide:()=>({valid:true,plan:{actions:[]}}),
  detectOutcome:()=>({status:'victory',confirmed:'yes'}),review:()=>({recorded:true})
 }});
 loop.observe({id:'frame-1'});
 assert.equal(loop.verify().code,'INVALID_OUTCOME_RESULT');
 assert.equal(loop.learn().code,'VERIFICATION_REQUIRED');
});

test('published cycle snapshots cannot mutate internal plans or execution state',()=>{
 const {loop}=fixture();const observed=loop.observe({id:'frame-1'});
 assert.throws(()=>{observed.cycle.decision.plan.actions[0].x=.99},TypeError);
 assert.throws(()=>{loop.snapshot().lastCycle.execution='executed'},TypeError);
 assert.equal(loop.snapshot().lastCycle.decision.plan.actions[0].x,.5);
 assert.equal(loop.snapshot().lastCycle.execution,'not_attempted');
});

test('nested review and event snapshots are detached from internal state',()=>{
 const {loop}=fixture();loop.observe({id:'frame-1'});loop.verify({phase:'loss'});loop.learn();
 const first=loop.snapshot();
 assert.throws(()=>{first.lastCycle.learning.recorded=true},TypeError);
 assert.throws(()=>{first.events[0].type='forged-event'},TypeError);
 const second=loop.snapshot();
 assert.equal(second.lastCycle.learning.recorded,false);
 assert.notEqual(second.events[0].type,'forged-event');
 assert.equal(second.lastCycle.verification.status,'loss');
});
