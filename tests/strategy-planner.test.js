'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),s=require('../strategy-planner'),ops=require('../game-operations');
test('strategy lab delegates repair queue calculations to Game Operations',()=>{const input=[[{name:'A',health_percent:12}],30];assert.deepEqual(s.rankRepairQueue(...input),ops.rankRepairQueue(...input))});
test('strategy lab delegates mission matching to Game Operations',()=>{const input=[[{id:'m',required_skill:'intel',duration_minutes:20,reward_value:30}],[{id:'b',skills:['intel']}],1,0];assert.deepEqual(s.planMissionAssignments(...input),ops.planMissionAssignments(...input))});
test('strategy lab delegates battery estimates to Game Operations',()=>{const input=[{current_batteries:1,max_batteries:5,target_batteries:3,minutes_per_battery:60,last_updated_at:'2026-01-01T00:00:00Z'},Date.parse('2026-01-01T01:00:00Z')];assert.deepEqual(s.estimateEventBatteryRecovery(...input),ops.estimateEventBatteryRecovery(...input))});
test('action evidence separates low samples and sorts by conservative evidence score',()=>{const rows=[...Array(5)].map(()=>({action:'safe',result:'成功',damage:0})).concat([...Array(5)].map(()=>({action:'risky',result:'失败',damage:2})));const out=s.scoreActionEvidence(rows);assert.equal(out[0].action,'safe');assert.equal(out[0].evidence,'候选策略');assert.equal(out[1].fail,5)});
test('action evidence ignores unknown outcomes and malformed rows',()=>assert.deepEqual(s.scoreActionEvidence([{action:'x',result:'unknown'},{result:'成功'}]),[]));
test('action evidence bounds damage and does not mutate source rows',()=>{const row={action:'safe',result:'成功',damage:99},out=s.scoreActionEvidence([row]);assert.equal(out[0].damage,5);assert.equal(row.damage,99)});

test('strategy lab delegates battle analysis to the canonical Battle Journal',()=>{const rows=Array.from({length:4},(_,i)=>({id:'b'+i,played_at:new Date(Date.UTC(2026,0,1,0,i)).toISOString(),mode:'普通关卡',stage:'关卡A',character:'角色A',weapon:'武器A',result:'win',duration_seconds:60,score:100,coins:10,pigs:2,damage:0,event_batteries:0}));const out=s.analyzeBattleRecords(rows);assert.equal(out.total_records,4);assert.equal(out.best_character.name,'角色A');assert.equal(out.best_matchup.name,'普通关卡 / 关卡A / 角色A / 武器A')});
test('strategy lab battle analysis rejects malformed imports instead of guessing',()=>assert.throws(()=>s.analyzeBattleRecords({records:[]}),/array/));

test('partial outcomes contribute half-weight without being mislabeled as full wins',()=>{const rows=[{action:'balanced',result:'成功'},{action:'balanced',result:'部分成功'},{action:'balanced',result:'失败'},{action:'binary',result:'成功'},{action:'binary',result:'失败'},{action:'binary',result:'失败'}],r=s.scoreActionEvidence(rows),balanced=r.find(x=>x.action==='balanced');assert.equal(balanced.success_rate,.333);assert.equal(balanced.completion_rate,.667);assert.equal(balanced.weighted_success_rate,.5);assert.equal(balanced.partial,1)});
test('action evidence ignores blank action names and handles invalid damage as zero',()=>{const r=s.scoreActionEvidence([{action:' ',result:'成功'},{action:'valid',result:'成功',damage:Infinity}]);assert.equal(r.length,1);assert.equal(r[0].average_damage,0)});

test('action evidence scoring rejects oversized datasets before aggregation',()=>{assert.throws(()=>s.scoreActionEvidence(Array.from({length:12001},()=>({action:'tap',result:'成功'}))),/12000/)});

test('battle analysis rejects oversized history before aggregation',()=>{assert.throws(()=>s.analyzeBattleRecords(Array.from({length:12001},(_,i)=>({id:String(i)}))),/12000/)});
