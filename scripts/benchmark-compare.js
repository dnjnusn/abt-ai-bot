'use strict';
const {performance}=require('node:perf_hooks'),path=require('node:path');
const root=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('usage: node scripts/benchmark-compare.js <before-worktree>');
const versions={before:{backup:require(path.join(root,'backup-center.js')),contracts:require(path.join(root,'data-contracts.js'))},after:{backup:require('../backup-center'),contracts:require('../data-contracts')}};
const records=Array.from({length:1500},(_,i)=>({id:'r'+i,title:'battle '+i,played_at:'2026-01-01T00:00:00.000Z',result:i%3?'win':'loss'}));
const entries=Array.from({length:2500},(_,i)=>['unregistered-'+i,'x'.repeat(i%97+1)]);entries.push(['abt-battle-journal-v1',JSON.stringify(records)]);
const store=()=>{const m=new Map(entries);return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null}};
function measure(fn){for(let i=0;i<5;i++)fn();const t=[];for(let i=0;i<35;i++){const a=performance.now();fn();t.push(performance.now()-a)}t.sort((a,b)=>a-b);return {p50_ms:+t[17].toFixed(3),p95_ms:+t[33].toFixed(3),ops_s:Math.round(1000/(t.reduce((a,b)=>a+b,0)/t.length))}}
const result={};for(const [key,v] of Object.entries(versions)){result[key]={storage_report:measure(()=>v.backup.storageReport(store())),schema_audit:measure(()=>v.contracts.audit('abt-battle-journal-v1',records)),backup_bundle:measure(()=>v.backup.createBundle({length:1,key:i=>i===0?'abt-battle-journal-v1':null,getItem:()=>JSON.stringify(records)}))}}
const comparison={};for(const name of Object.keys(result.before)){comparison[name]={};for(const metric of Object.keys(result.before[name])){const before=result.before[name][metric].p50_ms,after=result.after[name][metric].p50_ms;comparison[name][metric]={before_p50_ms:before,after_p50_ms:after,speedup:+(before/after).toFixed(3),improved:after<before}}}
console.log('ABT_BEFORE_AFTER '+JSON.stringify({node:process.version,workload:{records:records.length,storage_keys:entries.length},result,comparison}));
