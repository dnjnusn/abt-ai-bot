'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),s=require('../strategy-planner'),ops=require('../game-operations');
test('strategy lab reuses the canonical repair queue instead of duplicating it',()=>assert.equal(s.rankRepairQueue,ops.rankRepairQueue));
test('strategy lab reuses the canonical mission matcher instead of duplicating it',()=>assert.equal(s.planMissionAssignments,ops.planMissionAssignments));
test('strategy lab reuses the canonical battery estimator instead of duplicating it',()=>assert.equal(s.estimateEventBatteryRecovery,ops.estimateEventBatteryRecovery));
test('action evidence separates low samples and sorts by conservative evidence score',()=>{const rows=[...Array(5)].map(()=>({action:'safe',result:'成功',damage:0})).concat([...Array(5)].map(()=>({action:'risky',result:'失败',damage:2})));const out=s.scoreActionEvidence(rows);assert.equal(out[0].action,'safe');assert.equal(out[0].evidence,'候选策略');assert.equal(out[1].fail,5)});
test('action evidence ignores unknown outcomes and malformed rows',()=>assert.deepEqual(s.scoreActionEvidence([{action:'x',result:'unknown'},{result:'成功'}]),[]));
test('action evidence bounds damage and does not mutate source rows',()=>{const row={action:'safe',result:'成功',damage:99},out=s.scoreActionEvidence([row]);assert.equal(out[0].damage,5);assert.equal(row.damage,99)});
