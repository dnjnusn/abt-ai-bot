const test=require('node:test'),assert=require('node:assert/strict');
const {rank,solveBallisticAngles,sampleBallisticTrajectory,summarizeCalibration,selectReachableTarget}=require('../decision-engine');
test('empty and malformed marks are safe',()=>{assert.deepEqual(rank(),[]);assert.deepEqual(rank([{kind:'enemy',x:NaN,y:0},{kind:'enemy',x:2,y:0}]),[])});
test('urgent danger outranks attack opportunities',()=>{const r=rank([{kind:'player',x:.5,y:.5},{kind:'danger',x:.55,y:.5},{kind:'enemy',x:.8,y:.5}]);assert.equal(r[0].action,'紧急规避：危险接近角色')});
test('high-confidence multi-frame danger motion adds an early manual-review warning',()=>{const r=rank([{kind:'player',x:.5,y:.5},{kind:'danger',x:.8,y:.5,source:'model',confidence:.92,evidence_count:3,motion:{status:'experimental_estimate',horizon_ms:100,reliability:.95,predicted:{x:.62,y:.5}}}]);const warning=r.find(x=>x.action==='预测危险接近：人工复核');assert.ok(warning);assert.equal(warning.priority,1);assert.deepEqual(warning.target,{x:.62,y:.5});assert.match(warning.reason,/不是碰撞预测/)});
test('motion warning rejects weak, sparse, inconsistent, stale-horizon and out-of-range estimates',()=>{const base={kind:'danger',x:.8,y:.5,source:'model',confidence:.9,evidence_count:3,motion:{status:'experimental_estimate',horizon_ms:100,predicted:{x:.62,y:.5}}};for(const patch of [{confidence:.79},{evidence_count:2},{motion:{...base.motion,reliability:.4}},{motion:{...base.motion,horizon_ms:200}},{motion:{...base.motion,predicted:{x:1.2,y:.5}}}]){const mark={...base,...patch};assert.equal(rank([{kind:'player',x:.5,y:.5},mark]).some(x=>x.action==='预测危险接近：人工复核'),false)}});
test('multi-node TNT network selects a connected chain origin and reports covered targets',()=>{const r=rank([{kind:'player',x:.1,y:.5},{kind:'tnt',x:.35,y:.5},{kind:'tnt',x:.45,y:.5},{kind:'tnt',x:.55,y:.5},{kind:'enemy',x:.61,y:.5},{kind:'structure',x:.58,y:.62}]);const chain=r.find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');assert.ok(chain);assert.match(chain.reason,/TNT 连通组 3 个/);assert.match(chain.reason,/敌方目标/);assert.match(chain.confidence,/爆炸物理模拟/)});
test('TNT proximity creates chain candidate',()=>{const r=rank([{kind:'tnt',x:.5,y:.5},{kind:'enemy',x:.55,y:.5}]);assert.ok(r.some(x=>x.action.includes('TNT（连锁收益候选）')))});
test('duplicate marks do not duplicate same recommendation',()=>{const r=rank([{kind:'enemy',x:.5,y:.5},{kind:'enemy',x:.5,y:.5}]);assert.equal(r.filter(x=>x.action==='攻击敌方目标').length,1)});
test('learned policy only applies to exact level and character',()=>{const policy={policies:[{level:'1-1',character:'红鸟',action:'攻击 TNT',tests:5,status:'validated_candidate',success_rate:.8,conservative_success_rate:.4,conservative_score:35,avg_damage:0}]};assert.equal(rank([],policy).length,0);assert.ok(rank([],policy,{level:'1-1',character:'红鸟'}).some(x=>x.action==='参考实测策略：攻击 TNT'));assert.equal(rank([],policy,{level:'1-2',character:'红鸟'}).length,0)});

test('repeated failure causes warn only for exact level and character',()=>{const policy={failure_summary:[{level:'2-1',character:'擎天柱',action:'攻击 TNT',total:3,causes:[{cause:'TNT连锁判断错误',count:2},{cause:'瞄准偏差',count:1}]}]};const warn=rank([],policy,{level:'2-1',character:'擎天柱'});assert.equal(warn.length,1);assert.match(warn[0].action,/TNT连锁判断错误/);assert.equal(rank([],policy,{level:'2-2',character:'擎天柱'}).length,0);assert.equal(rank([],policy,{level:'2-1',character:'红鸟'}).length,0)});
test('single failure does not trigger warning',()=>{const policy={failure_summary:[{level:'2-1',character:'擎天柱',action:'攻击 TNT',total:1,causes:[{cause:'瞄准偏差',count:1}]}]};assert.equal(rank([],policy,{level:'2-1',character:'擎天柱'}).length,0)});

test('malformed policy values are ignored without crashing or emitting NaN',()=>{const policy={policies:[{level:'3-1',character:'红鸟',action:'bad',tests:5,status:'validated_candidate',success_rate:NaN,avg_damage:0},{level:'3-1',character:'红鸟',action:'also bad',tests:'5',status:'validated_candidate',success_rate:.9,avg_damage:0}],failure_summary:[{level:'3-1',character:'红鸟',action:'坏数据',total:2,causes:[{cause:'无效次数',count:'2'},{cause:'',count:3}]}]};assert.deepEqual(rank([],policy,{level:'3-1',character:'红鸟'}),[])});
test('policy confidence is explicitly tiered and never claims validation',()=>{const base={level:'3-2',character:'红鸟',action:'射击敌人',status:'validated_candidate',success_rate:.8,conservative_success_rate:.4,avg_damage:0};const tier=n=>rank([],{policies:[{...base,tests:n}]},{level:'3-2',character:'红鸟'})[0].confidence;assert.match(tier(3),/初步观察/);assert.match(tier(5),/候选策略/);assert.match(tier(10),/较多样本候选/);assert.doesNotMatch(tier(10),/已验证|validated/)});
test('valid numeric policy remains usable',()=>{const policy={policies:[{level:'3-2',character:'红鸟',action:'射击敌人',tests:3,status:'provisional',success_rate:.7,conservative_success_rate:.3,avg_damage:1}]};const r=rank([],policy,{level:'3-2',character:'红鸟'});assert.equal(r.length,1);assert.match(r[0].action,/射击敌人/)});

test('knowledge index adds source references without changing tactical actions',()=>{const marks=[{kind:'tnt',x:.4,y:.5}];const knowledge={records:[{title:'TNT guide',url:'https://example.org/tnt',topics:['tnt_structures'],source_type:'official_support',content_status:'article_text_collected'}]};const plain=rank(marks),withKnowledge=rank(marks,null,{knowledge});assert.equal(plain.length,1);assert.ok(withKnowledge.some(x=>x.action==='查看相关知识资料（仅供核对）'));assert.deepEqual(withKnowledge.find(x=>x.action==='查看相关知识资料（仅供核对）').sources[0].url,'https://example.org/tnt')});
test('knowledge index rejects unsafe reference URLs',()=>{const records=['http://bad.example','https://user:pass@example.org/tnt','https://example.org:8443/tnt','not-a-url'].map(url=>({title:'bad',url,topics:['tnt_structures']}));assert.equal(rank([{kind:'tnt',x:.4,y:.5}],null,{knowledge:{records}}).length,1)});

test('character weapon profile requires exact character and three verified records',()=>{const profile={profiles:[{character:'Bumblebee',weapon:'样例武器',preferred_target:'样例目标',verified:true,evidence_count:3,notes:'实战样本'}]};assert.ok(rank([],null,{character:'Bumblebee',characterProfile:profile}).some(x=>x.action==='角色专属配置：样例武器 → 样例目标'));assert.equal(rank([],null,{character:'Optimus',characterProfile:profile}).length,0);const weak={profiles:[{...profile.profiles[0],evidence_count:2}]};assert.equal(rank([],null,{character:'Bumblebee',characterProfile:weak}).length,0)});
test('unverified character weapon profile is ignored',()=>{const profile={profiles:[{character:'Bumblebee',weapon:'x',preferred_target:'y',verified:false,evidence_count:9}]};assert.deepEqual(rank([],null,{character:'Bumblebee',characterProfile:profile}),[])});

test('level memory applies only after explicit review and exact level and character',()=>{const p={level_memory:[{level:'4-2',character:'擎天柱',verified:false,reviewed:true,evidence_count:3,recommended_actions:[{action:'先攻击左侧支撑点',success_rate:.8,tests:3}]}]};assert.ok(rank([],p,{level:'4-2',character:'擎天柱'}).some(x=>x.action==='关卡记忆：先攻击左侧支撑点'));assert.equal(rank([],p,{level:'4-3',character:'擎天柱'}).length,0);assert.equal(rank([],p,{level:'4-2',character:'大黄蜂'}).length,0);const weak={level_memory:[{...p.level_memory[0],reviewed:false}]};assert.equal(rank([],weak,{level:'4-2',character:'擎天柱'}).length,0);const legacy={level_memory:[{level:'4-2',character:'擎天柱',verified:true,evidence_count:9,recommended_actions:[{action:'旧数据',success_rate:1}]}]};assert.equal(rank([],legacy,{level:'4-2',character:'擎天柱'}).length,0)});
test('level memory rejects malformed recommendations',()=>{const p={level_memory:[{level:'4-2',character:'擎天柱',verified:false,reviewed:true,evidence_count:3,recommended_actions:[{action:'bad',success_rate:NaN}]}]};assert.deepEqual(rank([],p,{level:'4-2',character:'擎天柱'}),[])});

test('AI feedback summary is an audit note and never changes tactical ranking',()=>{const marks=[{kind:'enemy',x:.8,y:.5},{kind:'danger',x:.55,y:.5},{kind:'player',x:.5,y:.5}];const base=rank(marks);const p={feedback_summary:[{level:'5-1',character:'擎天柱',predicted_action:'攻击 TNT',tests:3,actual_actions:[{action:'攻击 TNT',count:3}],match_rate:1,success_rate:.67,avg_damage:0}]};const withFeedback=rank(marks,p,{level:'5-1',character:'擎天柱'});assert.deepEqual(withFeedback.filter(x=>x.action!=='AI建议复盘（仅供参考）'),base);assert.ok(withFeedback.some(x=>x.action==='AI建议复盘（仅供参考）'&&x.reason.includes('最常见实际动作：攻击 TNT（3 次）')));assert.equal(rank(marks,p,{level:'5-2',character:'擎天柱'}).some(x=>x.action==='AI建议复盘（仅供参考）'),false)});
test('AI feedback summary rejects low samples and malformed metrics',()=>{const p={feedback_summary:[{level:'5-1',character:'擎天柱',predicted_action:'a',tests:2,match_rate:1,success_rate:1,avg_damage:0},{level:'5-1',character:'擎天柱',predicted_action:'b',tests:3,match_rate:2,success_rate:1,avg_damage:0}]};assert.equal(rank([],p,{level:'5-1',character:'擎天柱'}).length,0)});


test('ignores offensive targets behind the automatically advancing player',()=>{const r=rank([{kind:'player',x:.6,y:.5},{kind:'enemy',x:.2,y:.5},{kind:'enemy',x:.8,y:.5},{kind:'tnt',x:.3,y:.5},{kind:'resource',x:.1,y:.5}]);const targets=r.filter(x=>x.target);assert.deepEqual(targets.map(x=>x.target.x),[.8]);});
test('keeps rear urgent hazards visible for safety',()=>{const r=rank([{kind:'player',x:.6,y:.5},{kind:'projectile',x:.4,y:.5}]);assert.ok(r.some(x=>x.action==='拦截或躲避来袭弹体'));});

test('aspect ratio corrects tactical distance for wide screenshots',()=>{const marks=[{kind:'player',x:.2,y:.5},{kind:'danger',x:.3,y:.5}];const square=rank(marks,null,{aspectRatio:1});const wide=rank(marks,null,{aspectRatio:2});assert.ok(wide[0].reason.includes('距离 0.20'));assert.ok(square[0].reason.includes('距离 0.10'));});

test('ballistic solver returns low and high arcs for calibrated inputs',()=>{const r=solveBallisticAngles(5,0,10,10);assert.ok(r);assert.ok(r.low>0&&r.low<45);assert.ok(r.high>45&&r.high<90);});
test('ballistic solver rejects unreachable targets and invalid calibration',()=>{assert.equal(solveBallisticAngles(20,0,5,10),null);assert.equal(solveBallisticAngles(5,0,0,10),null);assert.equal(solveBallisticAngles(-1,0,5,10),null);});

test('calibration requires three matching samples and uses medians',()=>{const rows=[{character:'擎天柱',weapon:'主炮',speed:9,gravity:4},{character:'擎天柱',weapon:'主炮',speed:10,gravity:5},{character:'擎天柱',weapon:'主炮',speed:100,gravity:50},{character:'红鸟',weapon:'主炮',speed:1,gravity:1}];assert.equal(summarizeCalibration(rows.slice(0,2),{character:'擎天柱',weapon:'主炮'}),null);assert.deepEqual(summarizeCalibration(rows,{character:'擎天柱',weapon:'主炮'}),{character:'擎天柱',weapon:'主炮',evidence_count:3,inlier_count:2,outlier_count:1,speed:10,gravity:5,speed_mad:1,gravity_mad:1,speed_relative_mad:.1,gravity_relative_mad:.2,usable_for_target_selection:false,quality_status:'存在异常校准样本：请复核原始记录',reliability:'存在异常校准样本：请复核原始记录'});});
test('calibration rejects invalid samples and mismatched weapons',()=>{assert.equal(summarizeCalibration([{character:'A',weapon:'X',speed:0,gravity:2},{character:'A',weapon:'Y',speed:2,gravity:2},{character:'A',weapon:'X',speed:2,gravity:2}],{character:'A',weapon:'X'}),null);});

test('weapon-specific policies never mix results from another weapon',()=>{const p={policies:[{level:'1-1',character:'红鸟',weapon:'主炮',action:'主炮策略',tests:5,status:'validated_candidate',success_rate:.8,avg_damage:0},{level:'1-1',character:'红鸟',weapon:'副炮',action:'副炮策略',tests:5,status:'validated_candidate',success_rate:1,avg_damage:0}]};const a=rank([],p,{level:'1-1',character:'红鸟',weapon:'主炮'});assert.ok(a.some(x=>x.action==='参考实测策略：主炮策略'));assert.equal(a.some(x=>x.action==='参考实测策略：副炮策略'),false);assert.equal(rank([],p,{level:'1-1',character:'红鸟'}).some(x=>x.action.startsWith('参考实测策略：')),false);});
test('weapon-specific reviewed level memory and feedback stay isolated',()=>{const p={level_memory:[{level:'1-1',character:'红鸟',weapon:'主炮',reviewed:true,evidence_count:3,recommended_actions:[{action:'主炮记忆',success_rate:.8}]},{level:'1-1',character:'红鸟',weapon:'副炮',reviewed:true,evidence_count:3,recommended_actions:[{action:'副炮记忆',success_rate:1}]}],feedback_summary:[{level:'1-1',character:'红鸟',weapon:'主炮',predicted_action:'主炮建议',tests:3,match_rate:1,success_rate:.8,avg_damage:0},{level:'1-1',character:'红鸟',weapon:'副炮',predicted_action:'副炮建议',tests:3,match_rate:1,success_rate:1,avg_damage:0}]};const a=rank([],p,{level:'1-1',character:'红鸟',weapon:'主炮'});assert.ok(a.some(x=>x.action==='关卡记忆：主炮记忆'));assert.ok(a.some(x=>x.reason.includes('3 次建议记录')));assert.equal(a.some(x=>x.action==='关卡记忆：副炮记忆'),false);});

test('learned tactics rank conservative success first and disclose partial success',()=>{const p={policies:[{level:'6-1',character:'擎天柱',weapon:'主炮',action:'低保守率但高旧分',tests:8,status:'validated_candidate',success_rate:.9,conservative_success_rate:.35,conservative_score:999,partial_success_rate:.5,avg_damage:0},{level:'6-1',character:'擎天柱',weapon:'主炮',action:'保守成功率更高',tests:5,status:'validated_candidate',success_rate:.7,conservative_success_rate:.6,conservative_score:1,partial_success_rate:.2,avg_damage:1}]};const r=rank([],p,{level:'6-1',character:'擎天柱',weapon:'主炮'});const x=r.find(x=>x.action==='参考实测策略：保守成功率更高');assert.ok(x);assert.match(x.reason,/部分成功 20%/);assert.equal(r.some(x=>x.action==='参考实测策略：低保守率但高旧分'),false);});
test('equal conservative strategy evidence prefers lower damage then partial success',()=>{const p={policies:[{level:'6-2',character:'红鸟',action:'伤害更高',tests:5,status:'validated_candidate',success_rate:.8,conservative_success_rate:.5,partial_success_rate:.8,avg_damage:3},{level:'6-2',character:'红鸟',action:'伤害更低',tests:3,status:'provisional',success_rate:.7,conservative_success_rate:.5,partial_success_rate:.1,avg_damage:1}]};const r=rank([],p,{level:'6-2',character:'红鸟'});assert.ok(r.some(x=>x.action==='参考实测策略：伤害更低'));assert.equal(r.some(x=>x.action==='参考实测策略：伤害更高'),false);});
test('reviewed level memory prefers lower damage after equal full-success rate',()=>{const p={level_memory:[{level:'6-3',character:'红鸟',reviewed:true,evidence_count:6,recommended_actions:[{action:'高伤害',success_rate:.8,partial_success_rate:.2,avg_damage:3,tests:3},{action:'低伤害',success_rate:.8,partial_success_rate:.1,avg_damage:1,tests:3}]}]};const r=rank([],p,{level:'6-3',character:'红鸟'});const x=r.find(x=>x.action==='关卡记忆：低伤害');assert.ok(x);assert.match(x.reason,/平均受伤 1/);assert.equal(r.some(x=>x.action==='关卡记忆：高伤害'),false);});

test('transform advice reacts to nearby danger without blindly recommending a switch',()=>{
 const marks=[{kind:'player',x:.5,y:.5},{kind:'transform',x:.1,y:.9},{kind:'danger',x:.55,y:.5}];
 const r=rank(marks);
 assert.ok(r.some(x=>x.action.includes('变形规避候选')));
 const safe=rank([{kind:'player',x:.5,y:.5},{kind:'transform',x:.1,y:.9}]);
 assert.ok(safe.some(x=>x.action.includes('保留机器人形态')));
});
test('buddy attack is suggested only when multiple targets are clustered',()=>{
 const r=rank([{kind:'buddy',x:.1,y:.9},{kind:'enemy',x:.7,y:.4},{kind:'shooter',x:.75,y:.42}]);
 assert.ok(r.some(x=>x.action.includes('队友攻击候选')));
 const sparse=rank([{kind:'buddy',x:.1,y:.9},{kind:'enemy',x:.7,y:.4}]);
 assert.ok(!sparse.some(x=>x.action.includes('队友攻击候选')));
});

test('TNT chain edges are undirected and preserve multi-node connectivity',()=>{
 const marks=[{kind:'player',x:.05,y:.5},{kind:'tnt',x:.3,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.5,y:.5},{kind:'enemy',x:.58,y:.5}];
 const chain=rank(marks,null,{aspectRatio:1}).find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');
 assert.ok(chain);assert.ok(chain.target.x>=.49&&chain.target.x<=.51);
});
test('TNT chain graph detects connected explosive clusters and affected targets',()=>{const r=rank([{kind:'player',x:.1,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.5,y:.5},{kind:'enemy',x:.58,y:.5}]);const x=r.find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');assert.ok(x);assert.match(x.reason,/连通组 2 个/);assert.match(x.confidence,/未进行爆炸物理模拟/);});
test('TNT chain advice does not appear without a connected hostile or structural target',()=>{const r=rank([{kind:'player',x:.1,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.5,y:.5}]);assert.ok(!r.some(x=>x.action==='TNT 连锁路径：优先检查引爆起点'));});

test('calibration stability uses median absolute deviation and flags noisy samples',()=>{const rows=[9,10,100].map((speed,i)=>({character:'A',weapon:'X',speed,gravity:[4,5,50][i]}));const r=summarizeCalibration(rows,{character:'A',weapon:'X'});assert.equal(r.speed,10);assert.equal(r.speed_mad,1);assert.equal(r.gravity_mad,1);assert.match(r.reliability,/异常校准样本/);assert.equal(r.outlier_count,1)});

test('spatial indexing preserves TNT chains, nearby threats, and buddy clusters',()=>{
 const {rank}=require('../decision-engine.js');
 const marks=[
  {kind:'player',x:.05,y:.5},
  {kind:'buddy',x:.02,y:.9},
  {kind:'enemy',x:.55,y:.5},
  {kind:'shooter',x:.62,y:.52},
  {kind:'tnt',x:.4,y:.5},
  {kind:'tnt',x:.51,y:.51},
  {kind:'wood',x:.57,y:.55},
  {kind:'structure',x:.59,y:.5}
 ];
 const out=rank(marks,null,{aspectRatio:1});
 assert.ok(out.some(x=>x.action.includes('队友攻击候选')));
 assert.ok(out.some(x=>x.action.includes('TNT 连锁路径')));
 assert.ok(out.some(x=>x.action.includes('检查敌方附近支撑结构')));
});
test('squared spatial distance preserves inclusive radius boundaries',()=>{
 const {rank}=require('../decision-engine.js');
 const atLimit=rank([{kind:'buddy',x:.02,y:.9},{kind:'enemy',x:.1,y:.5},{kind:'enemy',x:.26,y:.5}],null,{aspectRatio:1});
 const outside=rank([{kind:'buddy',x:.02,y:.9},{kind:'enemy',x:.1,y:.5},{kind:'enemy',x:.260001,y:.5}],null,{aspectRatio:1});
 assert.ok(atLimit.some(x=>x.action.includes('队友攻击候选')));
 assert.ok(!outside.some(x=>x.action.includes('队友攻击候选')));
});
test('spatial index respects aspect ratio and exact distance thresholds',()=>{
 const {rank}=require('../decision-engine.js');
 const marks=[{kind:'player',x:.1,y:.1},{kind:'buddy',x:.1,y:.9},{kind:'enemy',x:.2,y:.1},{kind:'enemy',x:.22,y:.1}];
 assert.ok(rank(marks,null,{aspectRatio:1}).some(x=>x.action.includes('队友攻击候选')));
 assert.ok(!rank(marks,null,{aspectRatio:9}).some(x=>x.action.includes('队友攻击候选')));
});

test('calibration summary preserves medians and MAD with one sample traversal',()=>{
 const {summarizeCalibration}=require('../decision-engine.js');
 const samples=[{character:'A',weapon:'B',speed:10,gravity:4},{character:'A',weapon:'B',speed:12,gravity:6},{character:'A',weapon:'B',speed:11,gravity:5},{character:'X',weapon:'B',speed:99,gravity:99}];
 const result=summarizeCalibration(samples,{character:'A',weapon:'B'});
 assert.equal(result.evidence_count,3);assert.equal(result.speed,11);assert.equal(result.gravity,5);assert.equal(result.speed_mad,1);assert.equal(result.gravity_mad,1);
});

test('TNT impact scoring reuses the chain spatial index and ignores nearby TNT-only marks',()=>{
 const marks=[{kind:'player',x:.1,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.48,y:.5},{kind:'enemy',x:.52,y:.5}];
 const result=rank(marks);
 const impact=result.find(x=>x.action==='优先引爆 TNT（连锁收益候选）');
 const chain=result.find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');
 assert.ok(impact);
 assert.ok(chain);
 assert.match(impact.reason,/1 个关联目标标记/);
});

test('TNT chain graph cannot bridge distant explosives through an intervening target',()=>{
 const marks=[{kind:'player',x:.05,y:.5},{kind:'tnt',x:.3,y:.5},{kind:'enemy',x:.4,y:.5},{kind:'tnt',x:.5,y:.5}];
 const r=rank(marks);
 assert.ok(!r.some(x=>x.action==='TNT 连锁路径：优先检查引爆起点'));
});
test('TNT chain graph still detects directly connected explosives affecting a target',()=>{
 const marks=[{kind:'player',x:.05,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.5,y:.5},{kind:'enemy',x:.58,y:.5}];
 const r=rank(marks);
 const chain=r.find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');
 assert.ok(chain);
 assert.match(chain.reason,/连通组 2 个/);
});

test('ballistic low arc remains numerically stable when the two roots nearly coincide',()=>{
 const r=solveBallisticAngles(1e-4,0,1e8,9.81);
 assert.ok(r);
 assert.ok(r.low>0,'low arc must not collapse to zero through subtraction cancellation');
 assert.ok(r.high>=89.999999&&r.high<=90);
});
test('ballistic solver rejects overflowed intermediate calculations',()=>{
 assert.equal(solveBallisticAngles(1e200,0,1e200,9.81),null);
});

test('spatial-index boolean queries preserve TNT and hostile proximity recommendations',()=>{
 const marks=[{kind:'player',x:.1,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.49,y:.5},{kind:'enemy',x:.55,y:.5},{kind:'shooter',x:.65,y:.5},{kind:'buddy',x:.2,y:.5},{kind:'structure',x:.56,y:.5}];
 const r=rank(marks);
 assert.ok(r.some(x=>x.action==='队友攻击候选：优先检查密集目标区'));
 assert.ok(r.some(x=>x.action==='检查敌方附近支撑结构'));
 assert.ok(r.some(x=>x.action==='TNT 连锁路径：优先检查引爆起点'));
});

test('ballistic trajectory sampler reaches the target and exposes bounded samples',()=>{
 const path=sampleBallisticTrajectory(5,0,10,10,30,12);
 assert.equal(path.length,13);
 assert.deepEqual(path[0],{x:0,y:0});
 assert.deepEqual(path.at(-1),{x:5,y:0});
 assert.ok(Math.max(...path.map(p=>p.y))>0);
 assert.equal(sampleBallisticTrajectory(5,0,10,10,0),null);
 assert.equal(sampleBallisticTrajectory(5,0,10,10,90),null);
});
test('ballistic trajectory sampler rejects non-finite inputs and bounds sample count',()=>{
 assert.equal(sampleBallisticTrajectory(NaN,0,10,10,30),null);
 const path=sampleBallisticTrajectory(5,0,10,10,30,1000);
 assert.equal(path.length,129);
});

test('rank keeps the same stable top-eight ordering without sorting every candidate',()=>{
 const marks=[{kind:'player',x:.1,y:.5}];
 for(let i=0;i<40;i++)marks.push({kind:'enemy',x:.2+i*.019,y:.2+(i%3)*.01});
 const result=rank(marks);
 assert.equal(result.length,8);
 assert.deepEqual(result.map(x=>x.priority),result.map(x=>x.priority).slice().sort((a,b)=>a-b));
 assert.ok(result.every(x=>x.action==='攻击敌方目标'));
});
test('rank deduplicates repeated identical marks before selecting top candidates',()=>{
 const marks=[{kind:'enemy',x:.7,y:.5},{kind:'enemy',x:.7,y:.5},{kind:'enemy',x:.8,y:.5}];
 const result=rank(marks);
 assert.equal(result.filter(x=>x.target.x===.7&&x.target.y===.5).length,1);
});

test('reachable target selector follows tactical priority and skips unreachable targets',()=>{
 const marks=[{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5},{kind:'shooter',x:.5,y:.5},{kind:'tnt',x:.7,y:.5}];
 const ranked=[{action:'top but unreachable',priority:1,target:{x:.8,y:.5}},{action:'second reachable',priority:2,target:{x:.5,y:.5}},{action:'third reachable',priority:3,target:{x:.7,y:.5}}];
 const selected=selectReachableTarget(marks,ranked,marks[0],1,1,2);
 assert.equal(selected.target.kind,'shooter');
 assert.equal(selected.action,'second reachable');
 assert.ok(selected.angles.low>0&&selected.angles.high>=selected.angles.low);
});
test('reachable target selector rejects back-facing, malformed and missing candidates',()=>{
 const player={x:.5,y:.5};
 assert.equal(selectReachableTarget([{kind:'enemy',x:.2,y:.5}],[{target:{x:.2,y:.5}}],player,1,1),null);
 assert.equal(selectReachableTarget([{kind:'enemy',x:.8,y:.5}],[{target:{x:.8,y:.5}}],player,0,1),null);
 assert.equal(selectReachableTarget([],[],player,1,1),null);
 assert.equal(selectReachableTarget([{kind:'enemy',x:.8,y:.5}],[{target:{x:.8,y:.5}}],null,1,1),null);
});

test('same-scene verified empirical outcomes weakly adjust tactical priority',()=>{
 const marks=[{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5}];
 const base=rank(marks,null,{level:'L1',character:'Red',weapon:'Blaster'}).find(x=>x.action==='攻击敌方目标');
 const strong=rank(marks,{policies:[{level:'L1',character:'Red',weapon:'Blaster',action:'攻击敌方目标',tests:10,status:'validated_candidate',conservative_success_rate:.9,avg_damage:0}]},{level:'L1',character:'Red',weapon:'Blaster'}).find(x=>x.action==='攻击敌方目标');
 const weak=rank(marks,{policies:[{level:'L1',character:'Red',weapon:'Blaster',action:'攻击敌方目标',tests:10,status:'validated_candidate',conservative_success_rate:.1,avg_damage:0}]},{level:'L1',character:'Red',weapon:'Blaster'}).find(x=>x.action==='攻击敌方目标');
 assert.equal(strong.priority,base.priority-1);
 assert.equal(weak.priority,base.priority+1);
 assert.match(strong.reason,/同关卡实战弱校正 10 次/);
});
test('empirical priority adjustment requires exact context and sufficient validated evidence',()=>{
 const marks=[{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5}],base=rank(marks,null,{level:'L1',character:'Red',weapon:'Blaster'}).find(x=>x.action==='攻击敌方目标');
 for(const policy of [
  {level:'L2',character:'Red',weapon:'Blaster',action:'攻击敌方目标',tests:20,status:'validated_candidate',conservative_success_rate:.99,avg_damage:0},
  {level:'L1',character:'Red',weapon:'Blaster',action:'攻击敌方目标',tests:4,status:'validated_candidate',conservative_success_rate:.99,avg_damage:0},
  {level:'L1',character:'Red',weapon:'Blaster',action:'攻击敌方目标',tests:20,status:'provisional',conservative_success_rate:.99,avg_damage:0}
 ]){
  const result=rank(marks,{policies:[policy]},{level:'L1',character:'Red',weapon:'Blaster'}).find(x=>x.action==='攻击敌方目标');
  assert.equal(result.priority,base.priority);
  assert.doesNotMatch(result.reason,/实战弱校正/);
 }
});

test('rank remains bounded and stable with ten thousand mixed scene marks',()=>{
 const marks=[{kind:'player',x:.04,y:.5}],kinds=['enemy','shooter','wood','glass','stone','structure','tnt','danger','projectile','buddy'];
 for(let i=0;i<10000;i++)marks.push({kind:kinds[i%kinds.length],x:.05+(i%900)/1000,y:.02+((i*37)%950)/1000});
 const first=rank(marks,null,{aspectRatio:16/9}),second=rank(marks,null,{aspectRatio:16/9});
 assert.equal(first.length,8);
 assert.deepEqual(first.map(x=>[x.action,x.priority,x.target]),second.map(x=>[x.action,x.priority,x.target]));
});

test('TNT chain chooses the first strike point with the highest direct target value',()=>{
 const marks=[
  {kind:'player',x:.05,y:.5},
  {kind:'tnt',x:.3,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.5,y:.5},
  {kind:'enemy',x:.26,y:.5},{kind:'shooter',x:.53,y:.5},{kind:'structure',x:.55,y:.5}
 ];
 const plan=rank(marks,null,{aspectRatio:1}).find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');
 assert.ok(plan);
 assert.ok(plan.target.x>=.49&&plan.target.x<=.51,'choose the rightmost TNT beside the high-value shooter');
 assert.match(plan.reason,/2 个敌方目标、1 个结构目标/);
 assert.match(plan.reason,/直接目标价值/);
});
test('TNT chain ranking is stable when unrelated marks are added',()=>{
 const marks=[{kind:'player',x:.05,y:.5},{kind:'tnt',x:.3,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'enemy',x:.48,y:.5}];
 const get=items=>rank(items,null,{aspectRatio:1}).find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');
 const before=get(marks),after=get([...marks,{kind:'wood',x:.9,y:.9},{kind:'resource',x:.8,y:.1}]);
 assert.deepEqual(after.target,before.target);
 assert.equal(after.priority,before.priority);
});
test('vision fusion is deterministic when frames arrive out of timestamp order',()=>{
 const {fuse}=require('../vision-evidence'),now=90000;
 const frames=Array.from({length:5},(_,i)=>({id:'ordered-'+i,timestamp:now-40+i*10,detections:[
  {kind:'enemy',x:.2+i*.025,y:.5,source:'onnx',confidence:.9},
  {kind:'player',x:.05,y:.8,source:'onnx',confidence:.99}
 ]}));
 const chronological=fuse(frames,{now,minFrames:5,radius:.04});
 const shuffled=fuse([frames[3],frames[0],frames[4],frames[2],frames[1]],{now,minFrames:5,radius:.04});
 assert.deepEqual(shuffled,chronological);
 assert.deepEqual(chronological.map(x=>x.frame_ids),[frames.map(x=>x.id),frames.map(x=>x.id)]);
});
test('reachable target index stores only coordinates requested by ranked candidates',()=>{
 const player={x:.02,y:.5},marks=[{kind:'player',...player}],ranked=[];
 for(let i=0;i<10000;i++)marks.push({kind:i%2?'enemy':'shooter',x:.05+(i%900)/1000,y:.02+((i*37)%950)/1000});
 const target={kind:'tnt',x:.92,y:.5};marks.push(target);
 ranked.push({action:'high priority',priority:1,target:{x:.92,y:.5}});
 const selected=selectReachableTarget(marks,ranked,player,2,1,1);
 assert.equal(selected.target,target);
 assert.equal(selected.action,'high priority');
});

test('model evidence confidence conservatively lowers tactical ranking for uncertain targets',()=>{const marks=[{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5,source:'model',confidence:.6,evidence_count:3}];const base=rank([{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5}]).find(x=>x.action==='攻击敌方目标'),low=rank(marks).find(x=>x.action==='攻击敌方目标');assert.equal(low.priority,Math.min(10,base.priority+2));assert.match(low.reason,/模型识别置信度 60%/);assert.match(low.confidence,/多帧模型证据 60%/)});
test('high-confidence model evidence is not boosted and manual marks keep legacy ranking',()=>{const manual=[{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5}],model=[manual[0],{...manual[1],source:'model',confidence:.9,evidence_count:4}];const a=rank(manual).find(x=>x.action==='攻击敌方目标'),b=rank(model).find(x=>x.action==='攻击敌方目标');assert.equal(a.priority,b.priority);assert.match(a.reason,/标注坐标/);assert.match(b.reason,/多帧模型识别置信度 90%，未额外降权/);assert.match(b.confidence,/多帧模型证据 90%/)});
test('confidence penalties are bounded and only applied to model-sourced evidence',()=>{const make=(source,confidence)=>rank([{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5,source,confidence}]).find(x=>x.action==='攻击敌方目标');const base=make('manual',.1),low=make('model',.64),mid=make('model',.65),upper=make('model',.8);assert.equal(low.priority,Math.min(10,base.priority+2));assert.equal(mid.priority,Math.min(10,base.priority+1));assert.equal(upper.priority,base.priority)});

test('overlapping model classes use the least confident evidence conservatively',()=>{const marks=[{kind:'player',x:.1,y:.5},{kind:'enemy',x:.8,y:.5,source:'model',confidence:.95},{kind:'shooter',x:.8,y:.5,source:'model',confidence:.6}];const out=rank(marks);for(const action of ['攻击敌方目标','压制敌方射手']){const item=out.find(x=>x.action===action);assert.ok(item);assert.match(item.reason,/模型识别置信度 60%/);}});
test('low-confidence model threat still produces an urgent manual-review candidate',()=>{const out=rank([{kind:'player',x:.1,y:.5},{kind:'danger',x:.15,y:.5,source:'model',confidence:.6}]);const urgent=out.find(x=>x.action==='紧急规避：危险接近角色');assert.ok(urgent);assert.ok(urgent.priority<=2);assert.match(urgent.reason,/人工核验/);});

test('calibration identifies isolated extreme samples even when MAD looks deceptively small',()=>{
 const rows=[9,10,100].map((speed,i)=>({character:'A',weapon:'X',speed,gravity:[4,5,50][i]}));
 const r=summarizeCalibration(rows,{character:'A',weapon:'X'});
 assert.equal(r.speed,10);assert.equal(r.gravity,5);
 assert.equal(r.outlier_count,1);assert.equal(r.inlier_count,2);
 assert.match(r.quality_status,/异常校准样本/);
});
test('calibration keeps consistent samples clean and reports zero outliers',()=>{
 const rows=[9.9,10,10.1,10.05].map(speed=>({character:'A',weapon:'X',speed,gravity:5}));
 const r=summarizeCalibration(rows,{character:'A',weapon:'X'});
 assert.equal(r.outlier_count,0);assert.equal(r.inlier_count,4);
 assert.match(r.quality_status,/波动较低/);
});

test('calibration quality gate permits only stable, outlier-free empirical parameters',()=>{
 const rows=[9.9,10,10.1,10.05].map(speed=>({character:'A',weapon:'X',speed,gravity:5}));
 const calibration=summarizeCalibration(rows,{character:'A',weapon:'X'});
 assert.equal(calibration.usable_for_target_selection,true);
 const marks=[{kind:'enemy',x:.8,y:.5}],ranked=[{action:'攻击敌方目标',priority:2,target:{x:.8,y:.5}}],player={x:.1,y:.5};
 assert.ok(selectReachableTarget(marks,ranked,player,calibration));
});
test('calibration quality gate blocks outliers, noisy samples, and insufficient evidence',()=>{
 const make=(speeds,gravities)=>speeds.map((speed,i)=>({character:'A',weapon:'X',speed,gravity:gravities[i]}));
 const noisy=summarizeCalibration(make([5,10,15,20],[2,5,8,11]),{character:'A',weapon:'X'});
 const outlier=summarizeCalibration(make([9,10,100],[4,5,50]),{character:'A',weapon:'X'});
 const few=summarizeCalibration(make([10,10],[5,5]),{character:'A',weapon:'X'});
 assert.equal(noisy.usable_for_target_selection,false);
 assert.equal(outlier.usable_for_target_selection,false);
 assert.equal(few,null);
 const marks=[{kind:'enemy',x:.8,y:.5}],ranked=[{action:'攻击敌方目标',priority:2,target:{x:.8,y:.5}}],player={x:.1,y:.5};
 for(const calibration of [noisy,outlier])assert.equal(selectReachableTarget(marks,ranked,player,calibration),null);
});

test('TNT chain ignition considers connectivity as well as direct target value',()=>{const marks=[{kind:'tnt',x:.3,y:.5},{kind:'tnt',x:.4,y:.5},{kind:'tnt',x:.5,y:.5},{kind:'wood',x:.57,y:.5}];const before=JSON.stringify(marks),r=rank(marks),candidate=r.find(x=>x.action==='TNT 连锁路径：优先检查引爆起点');assert.ok(candidate);assert.deepEqual(candidate.target,{x:.4,y:.5});assert.match(candidate.reason,/相邻 TNT 连通奖励/);assert.match(candidate.reason,/潜在覆盖 0 个敌方目标、1 个结构目标/);assert.equal(JSON.stringify(marks),before);});

test('tactical ranking rejects oversized mark and empirical policy batches before scoring',()=>{assert.throws(()=>rank(Array(12001).fill({kind:'enemy',x:.5,y:.5})),/safety limits/);assert.throws(()=>rank([],{policies:Array(2001).fill({})}),/safety limits/);assert.deepEqual(rank({}),[])});

test('tactical ranking retains the ten-thousand-mark workload and rejects excessive batches',()=>{assert.doesNotThrow(()=>rank(Array(10001).fill({kind:'enemy',x:.5,y:.5})));assert.throws(()=>rank(Array(12001).fill({kind:'enemy',x:.5,y:.5})),/safety limits/)});

test('ballistic calibration summary rejects oversized datasets without partial results',()=>{assert.equal(summarizeCalibration(Array(12001).fill({character:'A',weapon:'W',speed:1,gravity:1}),{character:'A',weapon:'W'}),null)});
