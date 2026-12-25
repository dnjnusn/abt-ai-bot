'use strict';
const {performance}=require('node:perf_hooks'),path=require('node:path');
const root=path.resolve(process.argv[2]||'');if(!process.argv[2])throw Error('usage: node scripts/benchmark-compare.js <before-worktree>');
const versions={before:{backup:require(path.join(root,'backup-center.js')),contracts:require(path.join(root,'data-contracts.js'))},after:{backup:require('../backup-center'),contracts:require('../data-contracts')}};
const records=Array.from({length:1500},(_,i)=>({id:'r'+i,title:'battle '+i,played_at:'2026-01-01T00:00:00.000Z',result:i%3?'win':'loss'}));
const entries=Array.from({length:2500},(_,i)=>['unregistered-'+i,'x'.repeat(i%97+1)]);entries.push(['abt-battle-journal-v1',JSON.stringify(records)]);
const store=()=>{const m=new Map(entries),keys=[...m.keys()];return {get length(){return keys.length},key:i=>keys[i]??null,getItem:k=>m.get(k)??null}};
function measure(fn){for(let i=0;i<5;i++)fn();const t=[];for(let i=0;i<35;i++){const a=performance.now();fn();t.push(performance.now()-a)}t.sort((a,b)=>a-b);return {p50_ms:+t[17].toFixed(3),p95_ms:+t[33].toFixed(3),ops_s:Math.round(1000/(t.reduce((a,b)=>a+b,0)/t.length))}}
const result={};for(const [key,v] of Object.entries(versions)){result[key]={storage_report:measure(()=>v.backup.storageReport(store())),schema_audit:measure(()=>v.contracts.audit('abt-battle-journal-v1',records)),backup_bundle:measure(()=>v.backup.createBundle({length:1,key:i=>i===0?'abt-battle-journal-v1':null,getItem:()=>JSON.stringify(records)}))}}
const comparison={};for(const name of Object.keys(result.before)){comparison[name]={};for(const metric of ['p50_ms','p95_ms','ops_s']){const before=result.before[name][metric==='ops_s'?'ops_s':metric],after=result.after[name][metric==='ops_s'?'ops_s':metric];comparison[name][metric]={before,after,speedup:metric==='ops_s'?+(after/before).toFixed(3):+(before/after).toFixed(3),improved:metric==='ops_s'?after>before:after<before}}}
