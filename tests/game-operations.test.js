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

test('progression playbook prioritizes rescue, map nodes, and fog clearing',()=>{const p=ops.buildPlan({screen:'progression'});const t=p.tasks.find(x=>x.id==='screen-playbook');assert.match(t.steps.join(' '),/救援并解锁新角色/);assert.match(t.steps.join(' '),/清除迷雾/)});
test('Energonicon playbook links metal targets, charge gauge, and ability timing',()=>{const t=ops.buildPlan({screen:'energonicon'}).tasks.find(x=>x.id==='screen-playbook');assert.match(t.steps.join(' '),/Energon Cubes/);assert.match(t.steps.join(' '),/能量槽发亮/)});
test('character and accessory playbooks avoid unsupported best-character claims',()=>{const a=ops.buildPlan({screen:'character_select'}).tasks.find(x=>x.id==='screen-playbook');assert.match(a.steps.join(' '),/不宣称某角色是绝对最优/);const b=ops.buildPlan({screen:'accessories'}).tasks.find(x=>x.id==='screen-playbook');assert.match(b.steps.join(' '),/配件等级/);assert.match(b.steps.join(' '),/传奇水晶/)});
test('Telepod playbook covers pre-unlock access, stat boosts, and armor recharge',()=>{const t=ops.buildPlan({screen:'telepod'}).tasks.find(x=>x.id==='screen-playbook');assert.match(t.steps.join(' '),/正常解锁前/);assert.match(t.steps.join(' '),/自动补充护甲/)});
test('teammate and account safety playbooks cover gifts and cloud save constraints',()=>{const a=ops.buildPlan({screen:'teammate'}).tasks.find(x=>x.id==='screen-playbook');assert.match(a.steps.join(' '),/发送消息和礼物/);const b=ops.buildPlan({screen:'account_backup'}).tasks.find(x=>x.id==='screen-playbook');assert.match(b.steps.join(' '),/只连接一种备份方式/)});

test('mission portal planner uses observed slots and bot availability without gem expansion',()=>{const p=ops.buildPlan({screen:'mission_portal',missionPortalSlots:3,activeMissions:1,availableMissionBots:5});const t=p.tasks.find(x=>x.id==='mission-dispatch');assert.ok(t);assert.match(t.reason,/最多安排 2 个/);assert.match(t.steps.join(' '),/不默认消耗 Pig points 或 Gems/);assert.equal(t.execute,false)});
test('mission portal capacity waits when full or no bots are available',()=>{const full=ops.buildPlan({screen:'mission_portal',missionPortalSlots:2,activeMissions:2,availableMissionBots:3});assert.ok(full.tasks.some(x=>x.id==='mission-capacity'));assert.ok(!full.tasks.some(x=>x.id==='mission-dispatch'));const empty=ops.buildPlan({screen:'mission_portal',missionPortalSlots:2,activeMissions:0,availableMissionBots:0});assert.ok(empty.tasks.some(x=>x.id==='mission-capacity'))});
test('mission portal slot values are bounded to supported 1–3 capacity',()=>{const p=ops.buildPlan({screen:'mission_portal',missionPortalSlots:99,activeMissions:0,availableMissionBots:9});assert.match(p.tasks.find(x=>x.id==='mission-dispatch').reason,/并行槽位 3/);});
test('War Pass and Challenge Run plans surface irreversible team and UTC settlement rules',()=>{const w=ops.buildPlan({screen:'war_pass'}).tasks.find(x=>x.id==='screen-playbook');assert.match(w.steps.join(' '),/本赛季不能更换/);const c=ops.buildPlan({screen:'challenge_run'}).tasks.find(x=>x.id==='screen-playbook');assert.match(c.steps.join(' '),/UTC/);});

test('UTC schedule computes next midnight and next Monday settlement',()=>{const now=Date.parse('2026-12-25T12:00:00Z'),s=ops.getUtcSchedule(now);assert.equal(s.next_daily_reset,'2026-12-26T00:00:00.000Z');assert.equal(s.next_challenge_settlement,'2026-12-28T00:00:00.000Z');assert.equal(s.timezone,'UTC')});
test('UTC schedule rolls to the following Monday when already Monday',()=>{const s=ops.getUtcSchedule(Date.parse('2026-12-28T01:00:00Z'));assert.equal(s.next_challenge_settlement,'2027-01-04T00:00:00.000Z')});
test('free Steel Crate cooldown uses a rolling 24-hour timer',()=>{const now=Date.parse('2026-12-25T12:00:00Z'),cool=ops.getCrateCooldown('2026-12-25T06:00:00Z',now);assert.equal(cool.ready,false);assert.equal(cool.remaining_ms,18*3600000);assert.equal(ops.getCrateCooldown('2026-12-24T10:00:00Z',now).ready,true)});
test('free Steel Crate planner respects observed cooldown without spending Gems',()=>{const now=Date.parse('2026-12-25T12:00:00Z'),p=ops.buildPlan({now,freeSteelCrateClaimedAt:'2026-12-25T06:00:00Z'});const t=p.tasks.find(x=>x.id==='free-steel-crate-cooldown');assert.ok(t);assert.match(t.reason,/18 小时/);assert.ok(!p.tasks.some(x=>x.id==='free-steel-crate'))});

test('mission boost ROI recommends only when time saved per Pig point meets threshold',()=>{const r=ops.evaluateMissionBoost({remaining_minutes:120,boosted_minutes:60,pig_points_cost:10,min_minutes_per_point:5});assert.equal(r.minutes_saved,60);assert.equal(r.minutes_saved_per_pig_point,6);assert.equal(r.recommended,true)});
test('mission boost ROI protects Pig points when value is below threshold',()=>{const r=ops.evaluateMissionBoost({remaining_minutes:60,boosted_minutes:50,pig_points_cost:5,min_minutes_per_point:5});assert.equal(r.minutes_saved_per_pig_point,2);assert.equal(r.recommended,false)});
test('free mission acceleration can be recommended without spending Pig points',()=>{const r=ops.evaluateMissionBoost({remaining_minutes:30,boosted_minutes:10,pig_points_cost:0});assert.equal(r.recommended,true);assert.equal(r.minutes_saved_per_pig_point,null)});
test('mission boost ROI rejects invalid or impossible time inputs',()=>{assert.equal(ops.evaluateMissionBoost({remaining_minutes:10,boosted_minutes:20,pig_points_cost:1}),null);assert.equal(ops.evaluateMissionBoost({remaining_minutes:-1,boosted_minutes:0,pig_points_cost:1}),null);assert.equal(ops.evaluateMissionBoost({remaining_minutes:10,boosted_minutes:5,pig_points_cost:1,min_minutes_per_point:0}),null)});
test('mission portal adds a manual boost ROI task only with complete observed inputs',()=>{const p=ops.buildPlan({screen:'mission_portal',missionBoost:{remaining_minutes:120,boosted_minutes:60,pig_points_cost:10,min_minutes_per_point:5}});const t=p.tasks.find(x=>x.id==='mission-boost-roi');assert.ok(t);assert.equal(t.execute,false);assert.equal(t.requires_confirmation,true);assert.ok(!ops.buildPlan({screen:'mission_portal'}).tasks.some(x=>x.id==='mission-boost-roi'))});
