'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const OCR=require('../autopilot-ocr-state-adapter');
const Outcome=require('../autopilot-outcome-detector');
const Orchestrator=require('../autopilot-orchestrator');

test('OCR adapter accepts only exact high-confidence terminal phrases',()=>{
 const win=OCR.normalize([{text:'VICTORY!',confidence:.99}]);
 assert.equal(win.status,'win');assert.equal(win.confirmed,true);
 assert.equal(win.detections[0].kind,'ui');
 assert.equal(OCR.normalize([{text:'DEFEAT',confidence:.7}]).status,'unknown');
 assert.equal(OCR.normalize([{text:'Victory Royale maybe',confidence:.99}]).status,'unknown');
});

test('OCR adapter rejects conflicting terminal phrases rather than guessing',()=>{
 const result=OCR.normalize([{text:'VICTORY',confidence:.99},{text:'DEFEAT',confidence:.99}]);
 assert.equal(result.status,'unknown');assert.equal(result.conflict,true);
 assert.deepEqual(result.detections,[]);
});

test('OCR terminal signal enters the existing outcome verifier',()=>{
 const orchestrator=Orchestrator.create();
 const result=orchestrator.detectOutcome({ocr:[{text:'LEVEL COMPLETE',confidence:.98}]});
 assert.equal(result.status,'win');assert.equal(result.confirmed,true);
 assert.equal(result.ocr.status,'win');
});

test('ordinary HUD text and weak OCR remain unresolved',()=>{
 const orchestrator=Orchestrator.create();
 const result=orchestrator.detectOutcome({ocr:[{text:'ENERGY 100',confidence:.99},{text:'DEFEAT',confidence:.6}]});
 assert.equal(result.status,'unknown');assert.equal(result.confirmed,false);
});
