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

test('native Swift OCR JSON envelope enters the same outcome verifier',()=>{
 const orchestrator=Orchestrator.create();
 const result=orchestrator.detectOutcome({ocrEnvelope:{
  schema:'abt-ocr-battle-state-v1',frameID:'native-frame-7',timestampMs:7000,
  status:'win',confirmed:true,conflict:false,
  evidence:[{text:'LEVEL COMPLETE',confidence:.98,label:'win'}]
 }});
 assert.equal(result.status,'win');assert.equal(result.confirmed,true);
 assert.equal(result.ocr.meta.source,'native_ocr_json_envelope');
});

test('native OCR envelope rejects inconsistent or malformed terminal evidence',()=>{
 const orchestrator=Orchestrator.create();
 const result=orchestrator.detectOutcome({ocrEnvelope:{
  schema:'abt-ocr-battle-state-v1',frameID:'bad',timestampMs:1,
  status:'win',confirmed:true,conflict:false,
  evidence:[{text:'DEFEAT',confidence:.99,label:'loss'}]
 }});
 assert.equal(result.status,'unknown');assert.equal(result.confirmed,false);
 assert.equal(result.ocrEnvelopeError,'inconsistent_ocr_envelope_evidence');
});

test('native OCR JSONL export imports as a bounded batch',()=>{
 const event={schema:'abt-ocr-battle-state-v1',frameID:'f-1',timestampMs:1700000000000,status:'win',confirmed:true,conflict:false,evidence:[{text:'VICTORY',confidence:.99,label:'win'}]};
 const batch=OCR.normalizeJSONL(JSON.stringify(event)+'\n'+JSON.stringify({...event,frameID:'f-2'}));
 assert.equal(batch.valid,true);assert.equal(batch.events.length,2);assert.equal(batch.events[0].status,'win');
});
test('native OCR JSONL rejects malformed lines and oversized batches',()=>{
 const event={schema:'abt-ocr-battle-state-v1',frameID:'f-1',timestampMs:1700000000000,status:'unknown',confirmed:false,conflict:false,evidence:[]};
 const malformed=OCR.normalizeJSONL(JSON.stringify(event)+'\n{broken');
 assert.equal(malformed.valid,false);assert.equal(malformed.errors[0].error,'invalid_json');
 assert.equal(OCR.normalizeJSONL('x'.repeat(2048),{maxBytes:1024}).error,'jsonl_too_large');
 assert.equal(OCR.normalizeJSONL(Array(3).fill(JSON.stringify(event)).join('\n'),{maxEvents:2}).error,'too_many_ocr_events');
});

test('native OCR envelope cannot forge a terminal label with unrelated text or invalid confidence',()=>{
 const base={schema:'abt-ocr-battle-state-v1',frameID:'forged',timestampMs:1700000000000,status:'win',confirmed:true,conflict:false};
 const unrelated=OCR.normalizeEnvelope({...base,evidence:[{text:'ENERGY 100',confidence:.99,label:'win'}]});
 assert.equal(unrelated.valid,false);
 const overconfident=OCR.normalizeEnvelope({...base,evidence:[{text:'VICTORY',confidence:1.5,label:'win'}]});
 assert.equal(overconfident.valid,false);
});

test('native OCR terminal evidence tolerates harmless whitespace and punctuation only',()=>{
 const valid=OCR.normalizeEnvelope({schema:'abt-ocr-battle-state-v1',frameID:'trimmed',timestampMs:1700000000000,status:'win',confirmed:true,conflict:false,evidence:[{text:'  VICTORY!  ',confidence:.99,label:'win'}]});
 assert.equal(valid.valid,true);
 const forged=OCR.normalizeEnvelope({schema:'abt-ocr-battle-state-v1',frameID:'forged-space',timestampMs:1700000000000,status:'win',confirmed:true,conflict:false,evidence:[{text:'VICTORY IS NOT FINAL',confidence:.99,label:'win'}]});
 assert.equal(forged.valid,false);
});

test('native OCR envelope rejects mixed valid and invalid evidence rows',()=>{
 const result=OCR.normalizeEnvelope({schema:'abt-ocr-battle-state-v1',frameID:'mixed',timestampMs:1700000000000,status:'win',confirmed:true,conflict:false,evidence:[{text:'VICTORY',confidence:.99,label:'win'},{text:'ENERGY 100',confidence:.99,label:'win'}]});
 assert.equal(result.valid,false);
 assert.equal(result.error,'invalid_ocr_envelope_evidence');
});

test('OCR row adapter rejects forged confidence above one and array-shaped rows',()=>{
 const over=OCR.normalize([{text:'VICTORY',confidence:1.5}]);
 assert.equal(over.status,'unknown');assert.equal(over.meta.rejected.invalid,1);
 const shaped=OCR.normalize([Object.assign([1],{text:'VICTORY',confidence:.99})]);
 assert.equal(shaped.status,'unknown');assert.equal(shaped.meta.rejected.invalid,1);
});
test('OCR row adapter accounts for sparse and unscanned evidence rows',()=>{
 const sparse=new Array(2);sparse[1]={text:'VICTORY',confidence:.99};
 const out=OCR.normalize(sparse);
 assert.equal(out.status,'win');assert.equal(out.meta.rejected.invalid,1);assert.equal(out.meta.scanned,2);
 const limited=OCR.normalize([{text:'ENERGY',confidence:.99},{text:'VICTORY',confidence:.99}],{maxRows:1});
 assert.equal(limited.status,'unknown');assert.equal(limited.meta.unscanned,1);
});
test('native OCR envelope rejects sparse and array-shaped evidence rows',()=>{
 const base={schema:'abt-ocr-battle-state-v1',frameID:'shape',timestampMs:1700000000000,status:'win',confirmed:true,conflict:false};
 const sparse=new Array(2);sparse[0]={text:'VICTORY',confidence:.99,label:'win'};
 assert.equal(OCR.normalizeEnvelope({...base,evidence:sparse}).valid,false);
 const shaped=Object.assign([1],{text:'VICTORY',confidence:.99,label:'win'});
 assert.equal(OCR.normalizeEnvelope({...base,evidence:[shaped]}).valid,false);
});
