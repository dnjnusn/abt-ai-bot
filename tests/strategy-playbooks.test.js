'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),api=require('../strategy-playbooks');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/gameplay-strategy-playbooks.json'),'utf8'));
test('strategy catalog validates unique IDs and complete playbook structure',()=>{const out=api.validateCatalog(catalog);assert.equal(out.valid,true);assert.equal(out.count,catalog.playbooks.length);});
test('strategy catalog covers 13 existing plus 15 game-specific progression playbooks',()=>{assert.equal(catalog.playbooks.length,28);for(const id of ['beach-assault','jenga-mode','caves-route','pig-city','cobalt-plateaus','jungle-challenge','plasma-gate','telepod-scan','accessory-fit','crystal-economy','war-pass','daily-quests','crate-planning','map-cleanup','account-recovery'])assert.ok(catalog.playbooks.some(p=>p.id===id),id);});
test('search ranks relevant playbooks and supports scope filtering',()=>{const out=api.search(catalog,'TNT 连锁');assert.ok(out.length);assert.equal(out[0].playbook.id,'tnt-chain');assert.ok(api.search(catalog,'水晶','水晶').every(x=>x.playbook.scope.includes('水晶')));});
test('scope list and coverage are derived from the source catalog',()=>{const s=api.scopes(catalog),c=api.coverage(catalog);assert.ok(s.includes('Beach Assault'));assert.equal(c.total,28);assert.equal(c.withStopConditions,28);});
test('invalid and duplicate catalogs fail closed',()=>{assert.throws(()=>api.validateCatalog({schema_version:1,playbooks:[]})===false,/./);const bad={schema_version:1,playbooks:[catalog.playbooks[0],{...catalog.playbooks[0]}]};assert.throws(()=>api.validateCatalog(bad),/duplicate/);});
test('search does not mutate source data',()=>{const before=JSON.stringify(catalog);api.search(catalog,'任务');assert.equal(JSON.stringify(catalog),before);});

test('multi-word playbook queries tokenize on whitespace and score each matching term',()=>{const out=api.search(catalog,'Beach Assault');assert.equal(out[0].playbook.id,'beach-assault');assert.equal(out[0].score,2)});
test('playbook catalog rejects oversized catalogs before ranking',()=>{assert.throws(()=>api.validateCatalog({schema_version:1,playbooks:Array(2001).fill(catalog.playbooks[0])}),/invalid playbook catalog/)});

test('multi-word playbook queries tokenize whitespace and prefer matching titles over incidental mentions',()=>{const out=api.search(catalog,'Beach Assault');assert.equal(out[0].playbook.id,'beach-assault');assert.equal(out[0].score,2);assert.equal(out[0].title_score,2);assert.equal(api.search(catalog,'TNT 连锁')[0].playbook.id,'tnt-chain')});
test('playbook catalog rejects oversized catalogs before ranking',()=>{assert.throws(()=>api.validateCatalog({schema_version:1,playbooks:Array(2001).fill(catalog.playbooks[0])}),/invalid playbook catalog/)});
