'use strict';
const {performance}=require('node:perf_hooks'),path=require('node:path');
const root=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('usage: node scripts/benchmark-compare.js <before-worktree>');
const before={backup:require(path.join(root,'backup-center.js'))},after={backup:require('../backup-center')};
const records=Array.from({length:1500},(_,i)=>({id:'r'+i,title:'battle '+i,played_at:'2026-01-01T00:00:00.000Z',result:i%3?'win':'loss'}));
const entries=Array.from({length:2500},(_,i)=>['unregistered-'+i,'x'.repeat(i%97+1)]);entries.push(['abt-battle-journal-v1',JSON.stringify(records)]);
const map=new Map(entries),keys=[...map.keys()],storage={get length(){return keys.length},key:i=>keys[i]??null,getItem:k=>map.get(k)??null};
function pairedMeasure(a,b){const left=[],right=[],batch=5,samples=60;for(let n=0;n<samples;n++){const first=n%2===0?[['before',a,left],['after',b,right]]:[['after',b,right],['before',a,left]];for(const [,fn,out] of first){const start=performance.now();for(let i=0;i<batch;i++)fn();out.push((performance.now()-start)/batch)}}const stats=xs=>{xs.sort((x,y)=>x-y);return {p50_ms:+xs[29].toFixed(4),p95_ms:+xs[56].toFixed(4),ops_s:Math.round(1000/(xs.reduce((x,y)=>x+y,0)/xs.length))}};return {before:stats(left),after:stats(right)}}
const result={storage_report:pairedMeasure(()=>before.backup.storageReport(storage),()=>after.backup.storageReport(storage))};
const speed={p50:result.storage_report.before.p50_ms/result.storage_report.after.p50_ms,p95:result.storage_report.before.p95_ms/result.storage_report.after.p95_ms,throughput:result.storage_report.after.ops_s/result.storage_report.before.ops_s};
const gate={p50_speedup:+speed.p50.toFixed(3),p95_speedup:+speed.p95.toFixed(3),throughput_speedup:+speed.throughput.toFixed(3),passed:speed.p50>=1.05&&speed.p95>=0.9&&speed.throughput>=1.02};
const report={benchmark:'paired-same-runner-before-after',node:process.version,workload:{records:records.length,storage_keys:entries.length,batch_size:5,paired_samples:60},result,gate};
console.log('ABT_BEFORE_AFTER '+JSON.stringify(report));
if(!gate.passed)process.exitCode=1;
