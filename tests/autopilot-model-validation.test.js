'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Validation=require('../autopilot-model-validation');
const Adapter=require('../autopilot-detector-adapter');
const ids=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+'-'+i);
function report(overrides={}){
 return {
  schema:'abt-detector-evaluation-v1',modelId:'abt-yolo-local-v1',
  modelSha256:'a'.repeat(64),datasetFingerprint:'b'.repeat(64),
  evaluator:'abt-local-eval-runner',evaluationRunId:'eval-2026-01',
  splits:{train:ids('train',120),validation:ids('val',40),test:ids('test',120)},
  metrics:{map50:.82,precision:.88,recall:.79},
  perClass:[{kind:'enemy',samples:60,map50:.84},{kind:'player',samples:60,map50:.8}],
  ...overrides
 };
}
test('model evaluation qualifies only with provenance, disjoint splits and minimum metrics',()=>{
 const result=Validation.validate(report());
 assert.equal(result.valid,true);assert.equal(result.qualifiedForAdvisory,true);
 assert.equal(result.executionEligible,false);assert.equal(result.summary.testImages,120);
});
test('model evaluation rejects dataset leakage and repeated IDs',()=>{
 const bad=report();bad.splits.test[0]=bad.splits.train[0];bad.splits.validation[1]=bad.splits.validation[0];
 const result=Validation.validate(bad);
 assert.equal(result.qualifiedForAdvisory,false);
 assert.ok(result.errors.includes('dataset_split_leakage_or_invalid_ids'));
});
test('model evaluation rejects weak metrics, tiny classes and missing provenance',()=>{
 const bad=report({evaluator:'manual',evaluationRunId:'',metrics:{map50:.4,precision:.5,recall:.3},perClass:[{kind:'enemy',samples:2,map50:.3}]});
 const result=Validation.validate(bad);
 assert.equal(result.qualifiedForAdvisory,false);
 assert.ok(result.errors.includes('evaluation_provenance_missing'));
 assert.ok(result.errors.includes('metric_below_threshold:map50'));
 assert.ok(result.errors.includes('class_sample_count_too_small:enemy'));
});
test('detector metadata reports evaluation qualification without claiming model validation',()=>{
 const result=Adapter.normalize([{kind:'enemy',x:.3,y:.4,confidence:.9}],{evaluationReport:report()});
 assert.equal(result.meta.evaluationQualified,true);
 assert.equal(result.meta.modelValidated,false);
});
test('detector adapter does not qualify absent or malformed evaluation evidence',()=>{
 const result=Adapter.normalize([{kind:'enemy',x:.3,y:.4,confidence:.9}],{evaluationReport:{schema:'wrong'}});
 assert.equal(result.meta.evaluationQualified,false);
 assert.equal(result.meta.modelValidated,false);
});
