'use strict';
const {performance}=require('node:perf_hooks'),path=require('node:path');
const root=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('usage: node scripts/benchmark-compare.js <before-worktree>');
const versions={before:{backup:require(path.join(root,'backup-center.js')),contracts:require(path.join(root,'data-contracts.js'))},after:{backup:require('../backup-center'),contracts:require('../data-contracts')}};
const records=Array.from({length:1500},(_,i)=>({id:'r'+i,title:'battle '+i,played_at:'2026-01-01T00:00:00.000Z',result:i%3?'win':'loss'}));
const entries=Array.from({length:2500},(_,i)=>['unregistered-'+i,'x'.repeat(i%97+1)]);entries.push(['abt-battle-journal-v1',JSON.stringify(records)]);
const makeStore=()=>{const map=new Map(entries),keys=[...map.keys()];return {get length(){return keys.length},key:i=>keys[i]??null,getItem:k=>map.get(k)??null}};
const storage=makeStore(),bundleStore={length:1,key:i=>i===0?'abt-battle-journal-v1':null,getItem:()=>JSON.stringify(records)};
function measure(fn){for(let i=0;i<10;i++)fn();const times=[];for(let i=0;i<120;i++){const start=performance.now();fn();times.push(performance.now()-start)}times.sort((a,b)=>a-b);const avg=times.reduce((a,b)=>a+b,0)/times.length;return {p50_ms:+times[59].toFixed(4),p95_ms:+times[113].toFixed(4),ops_s:Math.round(1000/avg)}}
const result={};for(const [name,api] of Object.entries(versions)){result[name]={storage_report:measure(()=>api.backup.storageReport(storage)),schema_audit:measure(()=>api.contracts.audit('abt-battle-journal-v1',records)),backup_bundle:measure(()=>api.backup.createBundle(bundleStore))}}
const comparison={};let noMaterialRegression=true;for(const name of Object.keys(result.before)){comparison[name]={};for(const metric of ['p50_ms','p95_ms','ops_s']){const before=result.before[name][metric],after=result.after[name][metric],speedup=metric==='ops_s'?after/before:before/after;comparison[name][metric]={before,after,speedup:+speedup.toFixed(3),improved:metric==='ops_s'?after>before:after<before};if(metric==='p95_ms'&&after>before*1.1)noMaterialRegression=false}}
const storageSpeedup=comparison.storage_report.p95_ms.speedup;
const gate={no_material_p95_regression:noMaterialRegression,storage_report_p95_speedup:storageSpeedup,passed:noMaterialRegression&&storageSpeedup>=1.1};
const report={benchmark:'same-runner-before-after',node:process.version,workload:{records:records.length,storage_keys:entries.length,samples:120},result,comparison,gate};
console.log('ABT_BEFORE_AFTER '+JSON.stringify(report));
if(!gate.passed)process.exitCode=1;
