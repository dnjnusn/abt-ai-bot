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
