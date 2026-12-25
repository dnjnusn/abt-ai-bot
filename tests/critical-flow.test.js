'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const backup=require('../backup-center'),contracts=require('../data-contracts'),priority=require('../target-priority'),structure=require('../structure-analysis'),decision=require('../decision-engine');
function store(seed={}){const data=new Map(Object.entries(seed));return {get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),dump:()=>Object.fromEntries(data)}}
test('critical user workflow: backup, preview, restore, audit and derive evidence-bounded strategy candidates',()=>{
 const source=store({'abt-operations-routines-v1':JSON.stringify({daily:['map:0'],weekly:['event:0']})});
 const bundle=backup.createBundle(source,Date.parse('2026-12-25T00:00:00Z')),target=store({});
 const preview=backup.inspectBundle(bundle,target);assert.equal(preview.item_count,1);assert.ok(preview.added>=2);
 const restored=backup.restoreBundle(bundle,target);assert.equal(restored.restored,1);
 const audit=contracts.auditStorage(target);assert.equal(audit.valid,1);assert.equal(audit.needs_review,0);
 const ranked=priority.rank([{id:'enemy',label:'Enemy',threat:.9,destructibility:.7,chain_gain:.4,urgency:.8,player_risk:.1}]);assert.equal(ranked.items[0].id,'enemy');
 const graph=structure.analyze([{id:'beam',kind:'wood',x:.4,y:.5,load:.8,resistance:.2,support_links:['pillar']},{id:'pillar',kind:'stone',x:.4,y:.7,load:.5,resistance:.9}]);assert.equal(graph.edge_count,1);assert.equal(graph.items[0].id,'beam');
 const tactics=decision.rank([{kind:'player',x:.1,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.49,y:.5},{kind:'enemy',x:.55,y:.5}]);assert.ok(tactics.some(x=>x.action==='TNT 连锁路径：优先检查引爆起点'));
 assert.deepEqual(JSON.parse(target.getItem('abt-operations-routines-v1')),{daily:['map:0'],weekly:['event:0']});
});
test('critical workflow keeps pre-existing local record on backup conflict',()=>{
 const local=store({'abt-battle-journal-v1':'[{"id":"same","result":"local"}]'}),remote=store({'abt-battle-journal-v1':'[{"id":"same","result":"imported"},{"id":"new","result":"win"}]'});
 const bundle=backup.createBundle(remote),preview=backup.inspectBundle(bundle,local);assert.equal(preview.conflicts,1);backup.restoreBundle(bundle,local);
 assert.deepEqual(JSON.parse(local.getItem('abt-battle-journal-v1')),[{id:'same',result:'local'},{id:'new',result:'win'}]);
});

test('end-to-end synthesis fuses multi-frame vision, structure, blast and target priority with manual gate',()=>{
 const api=require('../tactical-synthesis'),now=100000,detections=[{kind:'enemy',x:.7,y:.4,source:'onnx',confidence:.95},{kind:'tnt',x:.5,y:.5,source:'onnx',confidence:.93}],frames=[{id:'f1',timestamp:now-100,detections},{id:'f2',timestamp:now,detections}],nodes=[{id:'beam',kind:'wood',x:.5,y:.5,load:.8,resistance:.2,support_links:['pillar']},{id:'pillar',kind:'stone',x:.5,y:.7,load:.5,resistance:.9}],r=api.synthesize({frames,structureNodes:nodes,explosions:[{id:'blast',x:.5,y:.5,radius:.3}],now});
 assert.equal(r.control.automatic_input,false);assert.equal(r.vision.summary.frames_seen,2);assert.ok(r.vision.evidence.length>=2);assert.equal(r.structure.edge_count,1);assert.ok(r.blast.items.some(x=>x.id==='beam'));assert.ok(r.priorities.items.some(x=>x.id.startsWith('vision:tnt:')));assert.ok(r.priorities.items.some(x=>x.id==='structure:beam'));
});
test('tactical synthesis rejects excessive frames, detections, annotations and malformed input',()=>{
 const api=require('../tactical-synthesis');assert.throws(()=>api.synthesize(null),/object/);assert.throws(()=>api.synthesize({frames:Array(31).fill({detections:[]})}),/frames/);assert.throws(()=>api.synthesize({frames:[{detections:Array(501).fill({})}]}),/frames/);assert.throws(()=>api.synthesize({structureNodes:Array(301).fill({})}),/structure/);assert.throws(()=>api.synthesize({explosions:Array(101).fill({})}),/explosions/);
});
test('empty synthesis remains safe and clearly requests review',()=>{const r=require('../tactical-synthesis').synthesize({frames:[],now:100000});assert.equal(r.vision.summary.frames_seen,0);assert.ok(r.warnings.some(x=>x.includes('没有有效')));assert.equal(r.control.manual_confirmation_required,true)});

test('battle learning loop links player outcomes to reviewed actions and preserves evidence limits',()=>{
 const api=require('../battle-learning-loop'),journal=require('../game-battle-log'),records=[journal.createRecord({stage:'A',character:'C',weapon:'W',result:'win'},1000,'b1'),journal.createRecord({stage:'A',character:'C',weapon:'W',result:'loss'},2000,'b2'),journal.createRecord({stage:'B',character:'D',weapon:'X',result:'partial'},3000,'b3')],annotations=[{battle_id:'b1',action:'aim high',predicted:'aim high'},{battle_id:'b2',action:'aim high',predicted:'aim low',failure:'missed target'},{battle_id:'b3',action:'hold fire',predicted:'hold fire',failure:'timing'}],r=api.analyze(records,annotations);
 assert.equal(r.records,3);assert.equal(r.linked_annotations,3);assert.equal(r.unlinked_annotations,0);assert.equal(r.strategy_evidence.find(x=>x.action==='aim high').samples,2);assert.equal(r.decision_comparison.comparable,3);assert.equal(r.decision_comparison.mismatched,1);assert.ok(r.failure_patterns.distinct_modes>=1);assert.equal(r.policy.automatic_strategy_change,false);
});
test('battle learning loop ignores orphan annotations and rejects oversized inputs',()=>{
 const api=require('../battle-learning-loop');assert.equal(api.analyze([],[{battle_id:'missing',action:'x'}]).unlinked_annotations,1);assert.throws(()=>api.analyze(Array(2001).fill({}),[]),/2000/);assert.throws(()=>api.analyze([] ,Array(2001).fill({})),/2000/);
});

test('multi-frame annotation tracker preserves local identities and resets at battle boundaries',()=>{
 const api=require('../vision-sequence');
 const frame=(id,time,battle,marks)=>({id,name:id,width:1000,height:600,updated_at:String(time).padStart(4,'0'),level_id:'L1',battle_id:battle,marks});
 const result=api.trackSequence([
  frame('f1',1,'b1',[{kind:'enemy',x:.2,y:.3},{kind:'enemy',x:.8,y:.7}]),
  frame('f2',2,'b1',[{kind:'enemy',x:.21,y:.3},{kind:'enemy',x:.79,y:.7}]),
  frame('f3',3,'b2',[{kind:'enemy',x:.22,y:.3}])
 ]);
 assert.equal(result.frame_count,3);assert.equal(result.track_count,3);assert.equal(result.tracks[0].observations.length,2);assert.equal(result.skipped_boundaries[0].reason,'different_battles');assert.equal(result.frames[1].assignments[0].status,'matched_moved');assert.equal(result.parameters.max_gap_frames,0);
 assert.throws(()=>api.trackSequence([],{maxGapFrames:1}),/gap bridging/);
});
test('tactical synthesis optionally includes bounded annotation identity tracking',()=>{
 const api=require('../tactical-synthesis');
 const annotationFrames=[{id:'a',name:'a',width:100,height:100,updated_at:'1',level_id:'L',battle_id:'B',marks:[{kind:'enemy',x:.2,y:.2}]},{id:'b',name:'b',width:100,height:100,updated_at:'2',level_id:'L',battle_id:'B',marks:[{kind:'enemy',x:.21,y:.2}]}];
 const report=api.synthesize({frames:[],annotationFrames,structureNodes:[],explosions:[],now:100000});
 assert.equal(report.schema_version,'1.1');assert.equal(report.tracking.track_count,1);assert.equal(report.tracking.tracks[0].observations.length,2);assert.equal(report.control.manual_confirmation_required,true);
 assert.throws(()=>api.synthesize({annotationFrames:Array(31).fill(annotationFrames[0])}),/annotation frames/);
});

test('multi-frame tracker uses augmenting matches to avoid avoidable identity loss',()=>{
 const api=require('../vision-sequence');
 const frame=(id,t,marks)=>({id,name:id,width:100,height:100,updated_at:String(t),level_id:'L',battle_id:'B',marks});
 const report=api.trackSequence([
  frame('one',1,[{kind:'enemy',x:.5,y:.5},{kind:'enemy',x:.53,y:.5}]),
  frame('two',2,[{kind:'enemy',x:.51,y:.5},{kind:'enemy',x:.48,y:.5}])
 ],{matchRadius:.035});
 assert.equal(report.track_count,2);assert.equal(report.tracks.filter(x=>x.observations.length===2).length,2);assert.equal(report.frames[1].assignments.filter(x=>x.status.startsWith('matched')).length,2);
});

test('multi-frame tracker orders numeric capture timestamps without lexical sorting',()=>{
 const api=require('../vision-sequence');
 const frame=(id,t)=>({id,name:id,width:100,height:100,timestamp:t,level_id:'L',battle_id:'B',marks:[{kind:'enemy',x:.2,y:.2}]});
 const result=api.trackSequence([frame('late',10),frame('early',2)]);
 assert.deepEqual(result.frames.map(x=>x.frame_id),['early','late']);
});

test('tracker preserves supplied order if any frame has no reliable timestamp',()=>{
 const api=require('../vision-sequence');
 const frame=(id,t)=>({id,name:id,width:100,height:100,...(t==null?{}:{timestamp:t}),level_id:'L',battle_id:'B',marks:[{kind:'enemy',x:.2,y:.2}]});
 const result=api.trackSequence([frame('first',10),frame('second',null),frame('third',2)]);
 assert.deepEqual(result.frames.map(x=>x.frame_id),['first','second','third']);
});
test('tactical synthesis imports ONNX predictions as unreviewed candidate tracks only',()=>{
 const api=require('../tactical-synthesis');
 const prelabels={level_id:'L1',battle_id:'B1',bundle:{format:'abt-prelabels-v1',model:'detector.onnx',images:[
  {file_name:'f1.png',time_seconds:1,width:100,height:100,boxes:[{x:.1,y:.1,w:.2,h:.2,kind:'enemy',score:.9}]},
  {file_name:'f2.png',time_seconds:2,width:100,height:100,boxes:[{x:.11,y:.1,w:.2,h:.2,kind:'enemy',score:.8}]}
 ]}};
 const report=api.synthesize({frames:[],prelabels,now:100000});
 assert.equal(report.tracking.track_count,1);assert.equal(report.tracking_source.truth_eligible,false);assert.equal(report.tracking_source.kind,'onnx_unreviewed_prediction');assert.equal(report.tracking.tracks[0].observations[0].confidence,.9);assert.ok(report.warnings.some(x=>x.includes('不是真值')));
 assert.throws(()=>api.synthesize({prelabels,annotationFrames:[{id:'manual',name:'manual',width:100,height:100,level_id:'L1',battle_id:'B1',marks:[]}]}),/选择一种追踪来源/);
});
