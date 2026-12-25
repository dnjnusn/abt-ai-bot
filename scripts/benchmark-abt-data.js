'use strict';
const {performance}=require('node:perf_hooks');
const contracts=require('../data-contracts');
const backup=require('../backup-center');
const rows=Array.from({length:1000},(_,i)=>({id:'r'+i,title:'battle '+i,played_at:'2026-01-01T00:00:00.000Z',result:'win'}));
const storage={length:1,key:i=>i===0?'abt-battle-journal-v1':null,getItem:k=>k==='abt-battle-journal-v1'?JSON.stringify(rows):null,setItem(){},removeItem(){}};
function bench(name,fn,iterations=300){for(let i=0;i<30;i++)fn();const start=performance.now();for(let i=0;i<iterations;i++)fn();const elapsed=performance.now()-start;return {name,iterations,elapsed_ms:+elapsed.toFixed(2),ops_per_second:Math.round(iterations/(elapsed/1000))}}
const results=[bench('schema-audit-1000-records',()=>contracts.audit('abt-battle-journal-v1',rows)),bench('storage-audit',()=>contracts.auditStorage(storage)),bench('backup-canonical-1000-records',()=>backup.createBundle(storage),50)];
process.stdout.write(JSON.stringify({benchmark:'abt-data-baseline',node:process.version,results,note:'本基准用于记录同一 runner 上的相对变化；CI 机器负载会影响绝对耗时。'},null,2)+'\n');
