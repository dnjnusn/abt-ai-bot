'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{assess}=require('../threat-assessment');
test('incoming hazards and nearby shooters rank above routine enemies',()=>{const r=assess([{kind:'player',x:.4,y:.5},{kind:'enemy',x:.9,y:.5},{kind:'shooter',x:.55,y:.5},{kind:'projectile',x:.48,y:.5}]);assert.equal(r.threats[0].kind,'projectile');assert.equal(r.risk_level,'高')});
test('low health raises caution but is not inferred when absent',()=>{const marks=[{kind:'player',x:.5,y:.5},{kind:'enemy',x:.6,y:.5}];assert.equal(assess(marks).low_health_ratio,null);assert.ok(assess(marks,{health:1,max_health:5}).threats[0].score>assess(marks).threats[0].score)});
test('invalid and out-of-range annotations are ignored',()=>{assert.equal(assess([{kind:'danger',x:2,y:0}]).threats.length,0)});
test('model marks remain explicitly unverified and no game action is executed',()=>{const r=assess([{kind:'projectile',x:.2,y:.2,source:'model',confidence:.95}]);assert.match(r.threats[0].evidence,/需人工核验/);assert.match(r.limitations.join(' '),/不会自动/)});

test('threat assessment rejects oversized annotation batches before scoring',()=>{assert.throws(()=>assess(Array(12001).fill({kind:'enemy',x:.5,y:.5})),/invalid threat assessment/)});
