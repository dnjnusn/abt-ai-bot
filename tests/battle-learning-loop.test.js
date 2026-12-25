'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),journal=require('../game-battle-log'),learning=require('../battle-learning-loop');
test('battle learning links only valid annotations to canonical battle records',()=>{
 const records=[journal.createRecord({result:'win',stage:'Forest',character:'Optimus'},1000,'b1'),journal.createRecord({result:'loss',stage:'Desert',character:'Bumblebee'},2000,'b2')];
 const annotations=[{battle_id:'b1',action:' Dodge ',predicted:'Dodge',damage:2},{battle_id:'b2',action:'Attack',predicted:'Dodge',failure:'missed timing',damage:8},{battle_id:'missing',action:'ignore'},{battle_id:'b1',action:'   '},{battle_id:{id:'b1'},action:'invalid'},{battle_id:'b1',action:42}];
 const out=learning.analyze(records,annotations);
 assert.equal(out.linked_annotations,2);assert.equal(out.unlinked_annotations,4);
 assert.equal(out.strategy_evidence.length,2);assert.equal(out.decision_comparison.matched,1);assert.equal(out.decision_comparison.mismatched,1);
 assert.equal(out.failure_patterns.considered,1);assert.equal(out.failure_patterns.modes[0].reason,'missed timing');
});
test('battle learning truncates untrusted free text and clamps damage without mutating annotations',()=>{
 const records=[journal.createRecord({result:'loss'},1000,'b1')],annotations=[{battle_id:'b1',action:'A'.repeat(5000),failure:'F'.repeat(5000),predicted:'P'.repeat(5000),damage:99,extra:{secret:true}}],before=JSON.stringify(annotations);
 const out=learning.analyze(records,annotations);
 assert.equal(out.linked_annotations,1);assert.equal(out.failure_patterns.modes[0].reason.length,160);assert.equal(out.decision_comparison.mismatches[0].predicted.length,160);assert.equal(out.strategy_evidence[0].average_damage,5);assert.equal(JSON.stringify(annotations),before);
});
test('battle learning enforces bounded inputs and ignores quit outcomes in strategy evidence',()=>{
 const records=[journal.createRecord({result:'quit'},1000,'b1')];
 const out=learning.analyze(records,[{battle_id:'b1',action:'retry'}]);
 assert.equal(out.strategy_evidence.length,0);assert.equal(out.linked_annotations,1);
 assert.throws(()=>learning.analyze(Array(2001).fill({})),/2000 records/);
 assert.throws(()=>learning.analyze([],Array(2001).fill({})),/2000 records/);
});
