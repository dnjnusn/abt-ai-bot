const test=require('node:test'),assert=require('node:assert/strict');
const vision=require('../vision-evidence');

const frame=(id,timestamp,x=.3,confidence=.9)=>({id,timestamp,detections:[{kind:'enemy',x,y:.5,source:'onnx',confidence}]});

test('prepare filters low-confidence model detections but preserves manual marks',()=>{
 const out=vision.prepare([
  {kind:'enemy',x:.4,y:.5,source:'onnx',confidence:.59},
  {kind:'enemy',x:.5,y:.5,source:'onnx',confidence:.8},
  {kind:'player',x:.2,y:.7,source:'manual'},
  {kind:'enemy',x:2,y:.5,source:'manual'}
 ]);
 assert.equal(out.length,2);
 assert.equal(out[0].evidence,'model_candidate');
 assert.equal(out[1].confidence,1);
 assert.throws(()=>vision.prepare([],{minConfidence:1.1}),/invalid vision input/);
});

test('fusion ignores stale, future, malformed and duplicate frame IDs',()=>{
 const now=100000;
 const frames=[
  frame('same',now-30,.3),
  frame('same',now-20,.31),
  frame('current',now,.32),
  frame('stale',now-5000,.33),
  frame('future',now+500,.34),
  {id:'broken',timestamp:now,detections:null}
 ];
 const out=vision.fuse(frames,{now,minFrames:2,maxAgeMs:1000,radius:.05});
 assert.equal(out.length,1);
 assert.equal(out[0].evidence_count,2);
 assert.deepEqual(out[0].frame_ids,['same','current']);
});

test('fusion tracks a moving target across frames using its estimated velocity',()=>{
 const now=200000,frames=[
  frame('a',now-200,.2),
  frame('b',now-100,.23),
  frame('c',now,.29)
 ];
 const out=vision.fuse(frames,{now,minFrames:3,radius:.04});
 assert.equal(out.length,1);
 assert.equal(out[0].evidence_count,3);
 assert.ok(Math.abs(out[0].x-.24)<.02);
});

test('motion forecast reliability is high for steady motion and low after abrupt reversal',()=>{
 const now=310000;
 const steady=vision.fuse([frame('s1',now-200,.2),frame('s2',now-100,.25),frame('s3',now,.3)],{now,minFrames:3,radius:.12})[0];
 const reversal=vision.fuse([frame('r1',now-200,.2),frame('r2',now-100,.26),frame('r3',now,.21)],{now,minFrames:3,radius:.12})[0];
 assert.ok(steady.motion.reliability>=.99);
 assert.ok(reversal.motion.reliability<.65);
 assert.ok(reversal.motion.mean_residual_radius_units>0.75);
});

test('fusion does not merge two same-kind targets from one frame',()=>{
 const now=300000,frames=[
  {id:'a',timestamp:now-10,detections:[{kind:'enemy',x:.2,y:.5,source:'onnx',confidence:.9},{kind:'enemy',x:.8,y:.5,source:'onnx',confidence:.9}]},
  {id:'b',timestamp:now,detections:[{kind:'enemy',x:.21,y:.5,source:'onnx',confidence:.9},{kind:'enemy',x:.79,y:.5,source:'onnx',confidence:.9}]}
 ];
 const out=vision.fuse(frames,{now,minFrames:2,radius:.05});
 assert.equal(out.length,2);
 assert.deepEqual(out.map(x=>x.evidence_count),[2,2]);
});

test('pipeline bounds its frame buffer, rejects stale and duplicate frames, and resets cleanly',()=>{
 const now=400000,p=vision.createPipeline({maxFrames:2,minFrames:2,maxAgeMs:1000});
 assert.equal(p.push(frame('a',now-20),null,{},now).summary.stable_targets,0);
 assert.equal(p.push(frame('b',now-10),null,{},now).summary.stable_targets,1);
 assert.throws(()=>p.push(frame('b',now-9),null,{},now),/duplicate pipeline frame/);
 assert.throws(()=>p.push(frame('old',now-5000),null,{},now),/stale pipeline frame/);
 p.push(frame('c',now),null,{},now);
 assert.deepEqual(p.status().frame_ids,['b','c']);
 assert.equal(p.reset().buffered_frames,0);
});

test('pipeline action plans retain mandatory manual confirmation and no automatic input',()=>{
 const now=500000,p=vision.createPipeline({maxFrames:3,minFrames:2,maxAgeMs:1000});
 const make=(id,t)=>({id,timestamp:t,detections:[
  {kind:'player',x:.1,y:.5,source:'onnx',confidence:.99},
  {kind:'enemy',x:.8,y:.5,source:'onnx',confidence:.95}
 ]});
 p.push(make('a',now-10),null,{},now);
 p.push(make('b',now),null,{},now);
 const plan=p.plan(null,{character:'test'},now);
 assert.equal(plan.safety.automatic_input_enabled,false);
 assert.equal(plan.control_mode,'manual_confirmation_required');
 assert.ok(plan.actions.every(x=>x.execute===false&&x.requires_confirmation===true));
 assert.ok(plan.actions.every(x=>x.evidence_trace&&typeof x.evidence_trace.matched_evidence==='boolean'&&typeof x.evidence_trace.limitation==='string'));
 assert.ok(plan.actions.some(x=>x.evidence_trace.matched_targets.some(t=>t.kind==='enemy'&&t.sample_count>=2&&t.frame_ids.length===2)));
});

test('fusion accepts tiny spatial radii without relying on packed numeric cell keys',()=>{
 const now=600000,frames=[
  {id:'a',timestamp:now-1,detections:[{kind:'enemy',x:.000001,y:.065536,source:'onnx',confidence:.9},{kind:'enemy',x:.000002,y:0,source:'onnx',confidence:.9}]},
  {id:'b',timestamp:now,detections:[{kind:'enemy',x:.000001,y:.065536,source:'onnx',confidence:.9},{kind:'enemy',x:.000002,y:0,source:'onnx',confidence:.9}]}
 ];
 const out=vision.fuse(frames,{now,minFrames:2,radius:.000001});
 assert.equal(out.length,2);
 assert.ok(out.every(x=>x.evidence_count===2));
});

test('fusion exposes a bounded 100ms motion estimate only after three observations',()=>{
 const now=700000,frames=[
  frame('m1',now-200,.2),
  frame('m2',now-100,.3),
  frame('m3',now,.4)
 ];
 const out=vision.fuse(frames,{now,minFrames:3,radius:.15});
 assert.equal(out.length,1);
 assert.equal(out[0].motion.status,'experimental_estimate');
 assert.equal(out[0].motion.horizon_ms,100);
 assert.ok(Math.abs(out[0].motion.predicted.x-.5)<.02);
 assert.ok(out[0].motion.predicted.x<=1&&out[0].motion.predicted.x>=0);
});

test('motion estimate is absent for two-frame tracks and clamps predictions to the viewport',()=>{
 const now=800000,two=vision.fuse([frame('a',now-100,.9),frame('b',now,.99)],{now,minFrames:2,radius:.2});
 assert.equal(two[0].motion,null);
 const fast=vision.fuse([frame('c',now-200,.7),frame('d',now-100,.9),frame('e',now,1)],{now,minFrames:3,radius:.25});
 assert.equal(fast[0].motion.status,'experimental_estimate');
 assert.ok(fast[0].motion.predicted.x<=1);
 assert.ok(fast[0].motion.predicted.y>=0&&fast[0].motion.predicted.y<=1);
});

test('fusion suppresses near-identical same-frame model detections and reports duplicate count',()=>{
 const now=900000,frames=[
  {id:'a',timestamp:now-10,detections:[
   {kind:'enemy',x:.4,y:.5,source:'onnx',confidence:.91},
   {kind:'enemy',x:.4005,y:.5004,source:'detector',confidence:.98},
   {kind:'enemy',x:.415,y:.5,source:'onnx',confidence:.9}
  ]},
  {id:'b',timestamp:now,detections:[
   {kind:'enemy',x:.401,y:.5,source:'onnx',confidence:.92},
   {kind:'enemy',x:.416,y:.5,source:'onnx',confidence:.9}
  ]}
 ];
 const out=vision.fuse(frames,{now,minFrames:2,radius:.05});
 assert.equal(out.length,2);
 const close=out.find(x=>x.x<.41),nearby=out.find(x=>x.x>.41);
 assert.equal(close.evidence_count,2);
 assert.equal(close.duplicate_detections,1);
 assert.equal(nearby.evidence_count,2);
 assert.equal(nearby.duplicate_detections,0);
});
test('duplicate filtering keeps the highest-confidence detection deterministically',()=>{
 const now=910000,frame={id:'a',timestamp:now,detections:[
  {kind:'enemy',x:.5,y:.5,source:'onnx',confidence:.7},
  {kind:'enemy',x:.5001,y:.5,source:'onnx',confidence:.95}
 ]};
 const out=vision.fuse([frame],{now,minFrames:1,radius:.05});
 assert.equal(out.length,1);
 assert.equal(out[0].confidence,.95);
 assert.equal(out[0].duplicate_detections,1);
});

test('analysis counts only unique valid processed frames, including valid empty frames',()=>{
 const now=950000,frames=[
  frame('valid-a',now-20,.3),
  frame('valid-b',now-10,.31),
  {id:'empty',timestamp:now,detections:[]},
  frame('valid-a',now-5,.32),
  frame('stale',now-5000,.33),
  frame('future',now+500,.34),
  {id:'malformed',timestamp:now,detections:null}
 ];
 const out=vision.analyze(frames,null,{}, {now,minFrames:2,maxAgeMs:1000});
 assert.equal(out.summary.frames_seen,3);
 assert.equal(out.summary.stable_targets,1);
});

test('duplicate frame IDs keep the earliest timestamp regardless of input order',()=>{
 const now=960000,frames=[frame('dup',now,.7),frame('dup',now-10,.2),frame('next',now,.21)];
 const out=vision.analyze(frames,null,{}, {now,minFrames:2,maxAgeMs:1000});
 assert.equal(out.summary.frames_seen,2);
 assert.ok(Math.abs(out.evidence[0].x-.205)<.01);
});

test('vision analysis reports evidence quality, motion reliability, and duplicate filtering counters',()=>{const now=980000,frames=[{id:'q1',timestamp:now-100,detections:[{kind:'enemy',x:.4,y:.5,source:'onnx',confidence:.95},{kind:'enemy',x:.4002,y:.5001,source:'onnx',confidence:.8},{kind:'danger',x:.2,y:.3,source:'onnx',confidence:.62}]},{id:'q2',timestamp:now-50,detections:[{kind:'enemy',x:.42,y:.5,source:'onnx',confidence:.95},{kind:'danger',x:.21,y:.3,source:'onnx',confidence:.62}]},{id:'q3',timestamp:now,detections:[{kind:'enemy',x:.44,y:.5,source:'onnx',confidence:.95},{kind:'danger',x:.22,y:.3,source:'onnx',confidence:.62}]}];const out=vision.analyze(frames,null,{}, {now,minFrames:2,radius:.08});assert.equal(out.summary.frames_seen,3);assert.equal(out.summary.stable_targets,2);assert.equal(out.summary.low_confidence_targets,1);assert.equal(out.summary.motion_estimates,2);assert.equal(out.summary.duplicate_detections,1);assert.equal(out.summary.review_required,true);assert.equal(out.summary.automatic_input_enabled,false)});
test('vision analysis marks an empty evidence set as safe-to-review without fabricated confidence',()=>{const out=vision.analyze([],null,{}, {now:990000});assert.equal(out.summary.stable_targets,0);assert.equal(out.summary.mean_confidence,0);assert.equal(out.summary.low_confidence_targets,0);assert.equal(out.summary.motion_estimates,0);assert.equal(out.summary.review_required,false)});

test('annotation audit reports invalid coordinates, unknown kinds, duplicates and category collisions without mutating marks',()=>{
 const marks=[
  {kind:'enemy',x:.4,y:.5},
  {kind:'enemy',x:.4,y:.5},
  {kind:'tnt',x:.402,y:.5},
  {kind:'wood',x:1.2,y:.5},
  {kind:'mystery',x:.8,y:.8},
  {kind:'player',x:NaN,y:.2},
  null
 ];
 const before=JSON.stringify(marks,(k,v)=>Number.isNaN(v)?'NaN':v);
 const out=vision.auditMarks(marks);
 assert.equal(out.total,7);
 assert.equal(out.valid_count,4);
 assert.ok(out.issues.some(x=>x.type==='duplicate_mark'));
 assert.ok(out.issues.some(x=>x.type==='category_collision'));
 assert.ok(out.issues.some(x=>x.type==='out_of_bounds'));
 assert.ok(out.issues.some(x=>x.type==='unknown_kind'));
 assert.ok(out.issues.some(x=>x.type==='invalid_coordinate'));
 assert.ok(out.issues.some(x=>x.type==='invalid_record'));
 assert.equal(out.ready,false);
 assert.equal(JSON.stringify(marks,(k,v)=>Number.isNaN(v)?'NaN':v),before);
});
test('annotation audit accepts valid separated marks and rejects non-array input',()=>{
 const out=vision.auditMarks([{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5},{kind:'tnt',x:.5,y:.2}]);
 assert.equal(out.ready,true);
 assert.equal(out.issue_count,0);
 assert.deepEqual(out.valid_indices,[0,1,2]);
 assert.throws(()=>vision.auditMarks({}),/array/);
});

test('prepare rejects unknown classes and invalid confidence instead of clamping',()=>{
 const out=vision.prepare([
  {kind:'not-a-game-class',x:.2,y:.3,source:'manual'},
  {kind:'enemy',x:.3,y:.4,source:'manual',confidence:1.2},
  {kind:'enemy',x:.4,y:.5,source:'onnx',confidence:-.1},
  {kind:'enemy',x:.5,y:.6,source:'onnx',confidence:.9}
 ]);
 assert.equal(out.length,1);
 assert.equal(out[0].confidence,.9);
 assert.equal(out[0].evidence,'model_candidate');
});
test('prepare rejects sparse and array-shaped mark records',()=>{
 const sparse=new Array(2);sparse[1]={kind:'enemy',x:.5,y:.5,source:'manual'};
 assert.equal(vision.prepare(sparse).length,1);
 assert.equal(vision.prepare([Object.assign([1],{kind:'enemy',x:.5,y:.5,source:'manual'})]).length,0);
});

test('annotation audit rejects sparse mark arrays without treating them as ready',()=>{
 const marks=new Array(3);marks[0]={kind:'player',x:.1,y:.5};marks[2]={kind:'enemy',x:.8,y:.5};
 const out=vision.auditMarks(marks);
 assert.equal(out.total,3);
 assert.equal(out.valid_count,2);
 assert.equal(out.ready,false);
 assert.ok(out.issues.some(x=>x.type==='invalid_record'&&x.index===1));
});
test('spatially indexed annotation audit preserves collision pairs and input order',()=>{
 const marks=[
  {kind:'enemy',x:.200,y:.200},
  {kind:'tnt',x:.204,y:.200},
  {kind:'wood',x:.207,y:.200},
  {kind:'player',x:.8,y:.8},
  {kind:'enemy',x:.205,y:.2}
 ];
 const out=vision.auditMarks(marks),pairs=out.issues.filter(x=>x.type==='category_collision');
 assert.deepEqual(pairs.map(x=>x.index),[1,2,2,4,4]);
 assert.equal(out.valid_count,5);
});
test('spatial annotation index handles large separated label sets without pairwise scanning',()=>{
 const marks=Array.from({length:4000},(_,i)=>({kind:i%2?'enemy':'player',x:(i%100)/100,y:Math.floor(i/100)/100}));
 const out=vision.auditMarks(marks);
 assert.equal(out.total,4000);
 assert.equal(out.valid_count,4000);
 assert.equal(out.issue_count,0);
 assert.equal(out.ready,true);
});
