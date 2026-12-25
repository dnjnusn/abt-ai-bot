'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Outcome=require('../autopilot-outcome-detector');
test('conflicting high-confidence terminal labels never choose a winner',()=>{
 const result=Outcome.detect({detections:[
  {kind:'ui',label:'victory',confidence:.99},
  {kind:'ui',label:'defeat',confidence:.99}
 ]});
 assert.equal(result.status,'unknown');
 assert.equal(result.confirmed,false);
 assert.equal(result.conflict,true);
 assert.deepEqual(result.conflicting_statuses,['win','loss']);
});
test('out-of-range confidence cannot confirm terminal state',()=>{
 const result=Outcome.detect({detections:[{kind:'ui',label:'victory',confidence:1.5}]});
 assert.equal(result.status,'unknown');
 assert.equal(result.confirmed,false);
});
test('single exact high-confidence terminal label remains confirmable',()=>{
 const result=Outcome.detect({detections:[{kind:'ui',label:'victory',confidence:.99}]});
 assert.equal(result.status,'win');
 assert.equal(result.confirmed,true);
});
test('explicit game state remains the authoritative input',()=>{
 const result=Outcome.detect({phase:'loss',detections:[{kind:'ui',label:'victory',confidence:.99}]});
 assert.equal(result.status,'loss');
 assert.equal(result.source,'explicit_state');
});

test('outcome detector rejects sparse and array-shaped UI evidence rows',()=>{
 const sparse=new Array(2);sparse[1]={kind:'ui',label:'victory',confidence:.99};
 const result=Outcome.detect({detections:sparse});
 assert.equal(result.status,'win');
 assert.equal(result.meta.scanned,2);
 assert.equal(result.meta.rejected,1);
 const shaped=Outcome.detect({detections:[Object.assign([1],{kind:'ui',label:'victory',confidence:.99})]});
 assert.equal(shaped.status,'unknown');
 assert.equal(shaped.meta.rejected,1);
});
test('outcome detector caps untrusted evidence scanning at 1000 rows',()=>{
 const detections=Array.from({length:1001},()=>({kind:'ui',label:'victory',confidence:.99}));
 detections[1000]={kind:'ui',label:'defeat',confidence:.99};
 const result=Outcome.detect({detections});
 assert.equal(result.status,'win');
 assert.equal(result.meta.scanned,1000);
 assert.equal(result.meta.unscanned,1);
});
