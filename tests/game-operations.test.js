'use strict';const test=require('node:test'),assert=require('node:assert/strict'),ops=require('../game-operations');
test('low health routes to Astrotrain before risky play',()=>{const t=ops.buildPlan({screen:'battle',healthPercent:18}).tasks.find(x=>x.id==='repair-return');assert.equal(t.priority,0);assert.equal(t.execute,false);assert.equal(t.requires_confirmation,true)});
test('daily free rewards disappear after collection',()=>{const p=ops.buildPlan({dailyRewardClaimed:true,freeSteelCrateClaimed:true});assert.ok(!p.tasks.some(x=>['daily-reward','free-steel-crate'].includes(x.id)))});
test('surplus low-grade crystals prompt lab evaluation but protect legendary',()=>{const p=ops.buildPlan({crystals:{common:25,uncommon:5,legendary:99},crystalMergeThreshold:20});assert.match(p.tasks.find(x=>x.id==='crystal-lab').reason,/30/);assert.ok(!ops.summarizeInventory({legendary:9}).find(x=>x.rarity==='legendary').craftable)});
test('legendary crystal warning appears inside Pig Lab',()=>assert.ok(ops.buildPlan({screen:'pig_lab',crystals:{legendary:2}}).tasks.some(x=>x.id==='legendary-warning')));
test('Spark Run entry requirements are enforced',()=>assert.ok(ops.buildPlan({screen:'spark_run',rank:19,firstFiveUnlocked:false}).tasks.some(x=>x.id==='spark-eligibility')));
test('Spark Run plan distinguishes Spark from coins and pigs',()=>assert.match(ops.buildPlan({screen:'spark_run',rank:20,firstFiveUnlocked:true}).tasks.find(x=>x.id==='screen-playbook').steps.join(' '),/不是金币或猪/));
test('rewarded ad is optional and requires confirmation',()=>{const t=ops.buildPlan({adAvailable:true,adPurpose:'免费维修'}).tasks.find(x=>x.id==='rewarded-ad');assert.equal(t.execute,false);assert.equal(t.requires_confirmation,true)});
test('all operations preserve manual confirmation',()=>{const p=ops.buildPlan({healthPercent:10,adAvailable:true,adPurpose:'repair',screen:'pig_lab',crystals:{common:40,legendary:3}});assert.equal(p.automatic_input_enabled,false);for(const t of p.tasks){assert.equal(t.execute,false);assert.equal(t.requires_confirmation,true)}});
test('event playbook covers squad bonuses, target and battery budget',()=>{const p=ops.buildPlan({screen:'live_event',eventTarget:'priority target',promotedSquad:'Autobirds'});assert.ok(p.tasks.some(x=>x.id==='event-prep'));assert.match(p.tasks.find(x=>x.id==='screen-playbook').steps.join(' '),/里程碑/)});
test('mission portal can claim finished rewards',()=>assert.ok(ops.buildPlan({screen:'mission_portal',missionReady:true}).tasks.some(x=>x.id==='mission-claim')));

test('map coin collection is recommended only when visible coins are reported',()=>{
 const p=ops.buildPlan({screen:'map',mapCoinsAvailable:3});
 const task=p.tasks.find(x=>x.id==='map-coins');
 assert.ok(task);assert.match(task.reason,/3 个/);assert.equal(task.execute,false);
});
test('level area preparation uses the selected region playbook',()=>{
 const p=ops.buildPlan({screen:'battle',levelArea:'cobalt_plateaus'});
 assert.match(p.tasks.find(x=>x.id==='level-area-prep').title,/Cobalt Plateaus/);
 assert.match(p.tasks.find(x=>x.id==='level-area-prep').steps.join(' '),/速度/);
});
test('unknown area does not fabricate a region-specific strategy',()=>{
 const p=ops.buildPlan({screen:'battle',levelArea:'not-a-real-area'});
 assert.ok(!p.tasks.some(x=>x.id==='level-area-prep'));
});

test('operation progress restores only current task IDs and ignores stale saved entries',()=>{const tasks=[{id:'repair'},{id:'daily'}],p=ops.createProgress(tasks,{repair:{done:true,updated_at:123},old:{done:true},daily:false});assert.deepEqual(Object.keys(p),['repair','daily']);assert.equal(p.repair.done,true);assert.equal(p.daily.done,false)});
test('operation progress updates immutably and summarizes completion',()=>{const tasks=[{id:'a'},{id:'b'},{id:'c'}],before=ops.createProgress(tasks),after=ops.updateProgress(before,'b',true,456);assert.equal(before.b.done,false);assert.equal(after.b.done,true);assert.deepEqual(ops.summarizeProgress(tasks,after),{total:3,completed:1,remaining:2,percent:33})});
test('operation progress rejects malformed updates and handles empty plans',()=>{assert.throws(()=>ops.updateProgress({},'',true),/invalid/);assert.throws(()=>ops.updateProgress({},'x','yes'),/invalid/);assert.deepEqual(ops.summarizeProgress([]),{total:0,completed:0,remaining:0,percent:0})});
