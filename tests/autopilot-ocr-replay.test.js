'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Replay=require('../autopilot-ocr-replay');
function event(frameID,timestampMs,status='unknown',evidence=[]){
 return {schema:'abt-ocr-battle-state-v1',frameID,timestampMs,status,confirmed:status!=='unknown',conflict:false,evidence};
}
test('offline replay deterministically verifies native win/loss and unknown OCR events',()=>{
 const jsonl=[
  event('f1',1000,'win',[{text:'VICTORY',confidence:.99,label:'win'}]),
  event('f2',2000,'loss',[{text:'DEFEAT',confidence:.99,label:'loss'}]),
  event('f3',3000)
 ].map(JSON.stringify).join('\n');
 const result=Replay.replay(jsonl);
 assert.equal(result.valid,true);
 assert.deepEqual(result.events.map(x=>x.status),['win','loss','unknown']);
 assert.equal(result.meta.executionEnabled,false);
 assert.equal(result.meta.sideEffects,false);
});
test('offline replay rejects duplicate frame ids and non-monotonic timestamps',()=>{
 const jsonl=[
  event('first',2000),
  event('older',1500),
  event('first',3000)
 ].map(JSON.stringify).join('\n');
 const result=Replay.replay(jsonl);
 assert.equal(result.valid,false);
 assert.deepEqual(result.errors.map(x=>x.error),['non_monotonic_timestamp','duplicate_frame_id']);
 assert.equal(result.events.length,1);
});
test('offline replay rejects malformed batches without partial acceptance',()=>{
 const result=Replay.replay('{"broken":');
 assert.equal(result.valid,false);
 assert.equal(result.error,'invalid_ocr_batch');
 assert.equal(result.events.length,0);
});

test('orchestrator exposes replay without enabling execution',()=>{
 const Orchestrator=require('../autopilot-orchestrator');
 const orchestrator=Orchestrator.create();
 const result=orchestrator.replayOCRBatch(JSON.stringify(event('f1',1000,'win',[{text:'VICTORY',confidence:.99,label:'win'}])));
 assert.equal(result.valid,true);
 assert.equal(result.events[0].status,'win');
 assert.equal(orchestrator.snapshot().executionEnabled,false);
});

test('offline lab loads OCR adapters before orchestrator and exposes JSONL import',()=>{
 const fs=require('node:fs');
 const html=fs.readFileSync(require('node:path').join(__dirname,'..','autopilot-lab.html'),'utf8');
 const state=html.indexOf('autopilot-ocr-state-adapter.js');
 const replay=html.indexOf('autopilot-ocr-replay.js');
 const orchestrator=html.indexOf('autopilot-orchestrator.js');
 assert.ok(state>=0&&replay>state&&orchestrator>replay);
 assert.match(html,/id="ocrFile"/);
 assert.match(html,/id="replayOCR"/);
 assert.match(html,/replayOCRBatch/);
});
