const test=require('node:test'),assert=require('node:assert/strict');
const {rank}=require('../decision-engine');
test('empty and malformed marks are safe',()=>{assert.deepEqual(rank(),[]);assert.deepEqual(rank([{kind:'enemy',x:NaN,y:0},{kind:'enemy',x:2,y:0}]),[])});
test('urgent danger outranks attack opportunities',()=>{const r=rank([{kind:'player',x:.5,y:.5},{kind:'danger',x:.55,y:.5},{kind:'enemy',x:.8,y:.5}]);assert.equal(r[0].action,'紧急规避：危险接近角色')});
test('TNT proximity creates chain candidate',()=>{const r=rank([{kind:'tnt',x:.5,y:.5},{kind:'enemy',x:.55,y:.5}]);assert.ok(r.some(x=>x.action.includes('TNT（连锁收益候选）')))});
test('duplicate marks do not duplicate same recommendation',()=>{const r=rank([{kind:'enemy',x:.5,y:.5},{kind:'enemy',x:.5,y:.5}]);assert.equal(r.filter(x=>x.action==='攻击敌方目标').length,1)});
test('learned policy only applies to exact level and character',()=>{const policy={policies:[{level:'1-1',character:'红鸟',action:'攻击 TNT',tests:5,status:'validated_candidate',success_rate:.8,conservative_success_rate:.4,conservative_score:35,avg_damage:0}]};assert.equal(rank([],policy).length,0);assert.ok(rank([],policy,{level:'1-1',character:'红鸟'}).some(x=>x.action==='参考实测策略：攻击 TNT'));assert.equal(rank([],policy,{level:'1-2',character:'红鸟'}).length,0)});
