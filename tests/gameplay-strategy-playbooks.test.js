'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/gameplay-strategy-playbooks.json'),'utf8'));
test('gameplay strategy playbooks cover core combat, progression and operations domains',()=>{
  assert.equal(catalog.schema_version,1);
  assert.equal(catalog.language,'zh-CN');
  assert.ok(catalog.playbooks.length>=12);
  const ids=new Set();
  for(const p of catalog.playbooks){
    assert.ok(p.id&&p.name);
    assert.equal(ids.has(p.id),false,'duplicate playbook: '+p.id);
    ids.add(p.id);
    for(const field of ['scope','when','steps','measure','stop'])assert.ok(Array.isArray(p[field])&&p[field].length>0,p.id+' missing '+field);
    assert.ok(p.steps.every(x=>typeof x==='string'&&x.length<=240));
    assert.ok(p.stop.length>0,'every plan needs a stop condition');
  }
});
test('strategy catalog explicitly prevents unsupported certainty and autonomous game actions',()=>{
  assert.match(catalog.policy,/不自动点击/);
  assert.match(catalog.policy,/不消费货币/);
  assert.ok(catalog.playbooks.every(p=>p.steps.length>=3));
  assert.ok(catalog.playbooks.some(p=>p.id==='post-battle-learning'));
  assert.ok(catalog.playbooks.some(p=>p.id==='resource-budget'));
});
