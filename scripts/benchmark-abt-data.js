'use strict';
const {performance}=require('node:perf_hooks');
const contracts=require('../data-contracts');
const backup=require('../backup-center');
const rows=Array.from({length:1000},(_,i)=>({id:'r'+i,title:'battle '+i,played_at:'2026-01-01T00:00:00.000Z',result:'win'}));
const storage={length:1,key:i=>i===0?'abt-battle-journal-v1':null,getItem:k=>k==='abt-battle-journal-v1'?JSON.stringify(rows):null,setItem(){},removeItem(){}};
// Baseline captured by CI run #1147 on the same Ubuntu/Node 22 workflow.
// Gates use 50% of the observed throughput to tolerate runner variance.
const baseline={source:'CI run #1147',node_major:22,throughput_ops_per_second:{'schema-audit-1000-records':18125,'storage-audit':2207,'backup-canonical-1000-records':617}};
const minimum_ratio=0.5;
function bench(name,fn,iterations=300){for(let i=0;i<30;i++)fn();const samples=[];for(let i=0;i<iterations;i++){const start=performance.now();fn();samples.push((performance.now()-start)*1000)}samples.sort((a,b)=>a-b);const percentile=p=>samples[Math.min(samples.length-1,Math.ceil(samples.length*p)-1)];const total=samples.reduce((a,b)=>a+b,0);const ops=Math.round(iterations/(total/1e6));const reference=baseline.throughput_ops_per_second[name];return {name,iterations,latency_us:{p50:+percentile(.5).toFixed(2),p95:+percentile(.95).toFixed(2)},ops_per_second:ops,baseline_ops_per_second:reference,baseline_ratio:+(ops/reference).toFixed(3),minimum_ratio,passed:ops>=reference*minimum_ratio}}
const results=[bench('schema-audit-1000-records',()=>contracts.audit('abt-battle-journal-v1',rows)),bench('storage-audit',()=>contracts.auditStorage(storage)),bench('backup-canonical-1000-records',()=>backup.createBundle(storage),50)];
const failed=results.filter(x=>!x.passed);
process.stdout.write(JSON.stringify({benchmark:'abt-data-regression-gate',node:process.version,baseline,results,passed:failed.length===0,failed:failed.map(x=>x.name),note:'Same-runner historical throughput baseline; gates require at least 50% of CI run #1147 throughput. This is a regression guard, not an iPad performance claim.'},null,2)+'\n');
if(failed.length)process.exitCode=1;
