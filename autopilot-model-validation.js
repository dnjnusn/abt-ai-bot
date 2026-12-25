'use strict';
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ABTAutoModelValidation=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const hash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/i.test(value);
 const finite=value=>typeof value==='number'&&Number.isFinite(value);
 const clamp=value=>Math.max(0,Math.min(1,value));
 function validate(report,policy={}){
  const limits={
   minImages:Math.max(1,Math.floor(policy.minImages??100)),
   minMap50:clamp(policy.minMap50??.65),
   minPrecision:clamp(policy.minPrecision??.75),
   minRecall:clamp(policy.minRecall??.65),
   minPerClassSamples:Math.max(1,Math.floor(policy.minPerClassSamples??20))
  };
  const errors=[];
  if(!report||typeof report!=='object'||Array.isArray(report))return {valid:false,qualifiedForAdvisory:false,errors:['report_required'],limits,executionEligible:false};
  if(report.schema!=='abt-detector-evaluation-v1')errors.push('unsupported_report_schema');
  if(typeof report.modelId!=='string'||!report.modelId.trim())errors.push('model_id_required');
  if(!hash(report.modelSha256))errors.push('model_sha256_invalid');
  if(!hash(report.datasetFingerprint))errors.push('dataset_fingerprint_invalid');
  if(report.evaluator!=='abt-local-eval-runner'||typeof report.evaluationRunId!=='string'||!report.evaluationRunId.trim())errors.push('evaluation_provenance_missing');
  const splits=report.splits||{};
  const ids=['train','validation','test'].map(k=>Array.isArray(splits[k])?splits[k]:[]);
  if(ids.some(x=>!x.length))errors.push('all_dataset_splits_required');
  const sets=ids.map(x=>new Set(x));
  if(ids.some((x,i)=>x.length!==sets[i].size||x.some(v=>typeof v!=='string'||!v.trim()||sets.some((s,j)=>j!==i&&s.has(v)))))errors.push('dataset_split_leakage_or_invalid_ids');
  if(ids[2].length<limits.minImages)errors.push('test_set_too_small');
  const metrics=report.metrics||{};
  for(const [key,min] of [['map50',limits.minMap50],['precision',limits.minPrecision],['recall',limits.minRecall]]){
   if(!finite(metrics[key])||metrics[key]<min||metrics[key]>1)errors.push('metric_below_threshold:'+key);
  }
  const classes=Array.isArray(report.perClass)?report.perClass:[];
  if(!classes.length)errors.push('per_class_metrics_required');
  const seen=new Set();
  for(const row of classes){
   if(!row||typeof row.kind!=='string'||!row.kind.trim()||seen.has(row.kind)){errors.push('invalid_or_duplicate_class_metric');continue}
   seen.add(row.kind);
   if(!Number.isInteger(row.samples)||row.samples<limits.minPerClassSamples)errors.push('class_sample_count_too_small:'+row.kind);
   if(!finite(row.map50)||row.map50<limits.minMap50||row.map50>1)errors.push('class_map50_below_threshold:'+row.kind);
  }
  return {valid:errors.length===0,qualifiedForAdvisory:errors.length===0,errors,limits,summary:{modelId:typeof report.modelId==='string'?report.modelId:'',testImages:ids[2].length,classCount:classes.length,metrics:{map50:metrics.map50??null,precision:metrics.precision??null,recall:metrics.recall??null}},executionEligible:false,disclaimer:'结构化评估报告达到门槛，不等于独立审计或实机识别准确率证明；自动输入资格始终为 false'};
 }
 return {validate};
});
