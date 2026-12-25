(()=>{'use strict';
const names={danger:'变形躲避危险',projectile:'拦截或躲避来袭弹体',shooter:'压制敌方射手',tnt:'攻击 TNT',structure:'攻击关键支撑点',glass:'评估玻璃结构',wood:'评估木结构',stone:'寻找石结构薄弱点',enemy:'攻击敌方目标',resource:'收集资源',buddy:'发动队友',transform:'准备变形'};
function solveBallisticAngles(dx,dy,speed,gravity){
 if(![dx,dy,speed,gravity].every(Number.isFinite)||dx<=0||speed<=0||gravity<=0)return null;
 const v2=speed*speed;
 if(!Number.isFinite(v2))return null;
 const disc=v2*v2-gravity*(gravity*dx*dx+2*dy*v2);
 if(!Number.isFinite(disc)||disc<0)return null;
 const root=Math.sqrt(Math.max(0,disc)),toDeg=x=>x*180/Math.PI;
 // Rationalize the low-arc root to avoid catastrophic cancellation at long range.
 const lowRatio=(gravity*dx*dx+2*dy*v2)/(dx*(v2+root));
 const highRatio=(v2+root)/(gravity*dx);
 const low=toDeg(Math.atan(lowRatio)),high=toDeg(Math.atan(highRatio));
 return Number.isFinite(low)&&Number.isFinite(high)?{low,high,discriminant:disc}:null;
}
function sampleBallisticTrajectory(dx,dy,speed,gravity,angle,steps=24){
 if(![dx,dy,speed,gravity,angle].every(Number.isFinite)||dx<=0||speed<=0||gravity<=0||angle<=0||angle>=90)return null;
 const radians=angle*Math.PI/180,vx=speed*Math.cos(radians),vy=speed*Math.sin(radians);
 if(!(vx>1e-8))return null;
 const duration=dx/vx;if(!Number.isFinite(duration)||duration<=0)return null;
 const count=Math.max(2,Math.min(128,Math.floor(steps)||24)),points=[];
 for(let i=0;i<=count;i++){const time=duration*i/count,x=vx*time,y=vy*time-.5*gravity*time*time;if(!Number.isFinite(x)||!Number.isFinite(y))return null;points.push({x,y})}
 points[points.length-1]={x:dx,y:dy};
 return points;
}
function summarizeCalibration(samples=[],context={}){
 const character=String(context.character||'').trim(),weapon=String(context.weapon||'').trim();
 if(!character||!weapon||!Array.isArray(samples)||samples.length>12000)return null;
 const rows=samples.filter(x=>x&&x.character===character&&x.weapon===weapon&&Number.isFinite(x.speed)&&x.speed>0&&Number.isFinite(x.gravity)&&x.gravity>0);
 if(rows.length<3)return null;
 const median=a=>{const v=a.slice().sort((x,y)=>x-y),m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2};
 const speeds=rows.map(x=>x.speed),gravities=rows.map(x=>x.gravity),speed=median(speeds),gravity=median(gravities),speed_mad=median(speeds.map(x=>Math.abs(x-speed))),gravity_mad=median(gravities.map(x=>Math.abs(x-gravity))),speed_relative_mad=speed_mad/speed,gravity_relative_mad=gravity_mad/gravity;
 const isOutlier=(value,center,mad)=>mad>0?Math.abs(.6745*(value-center)/mad)>3.5:Math.abs(value-center)>Math.max(Math.abs(center)*.01,1e-9);
 const outlier_count=rows.filter(x=>isOutlier(x.speed,speed,speed_mad)||isOutlier(x.gravity,gravity,gravity_mad)).length,inlier_count=rows.length-outlier_count;
 const quality_status=outlier_count?'存在异常校准样本：请复核原始记录':speed_relative_mad>.15||gravity_relative_mad>.15?'样本波动较大：建议继续校准':'样本波动较低（仅供参考）';
 const usable_for_target_selection=outlier_count===0&&inlier_count>=3&&speed_relative_mad<=.15&&gravity_relative_mad<=.15;
 return {character,weapon,evidence_count:rows.length,inlier_count,outlier_count,speed,gravity,speed_mad,gravity_mad,speed_relative_mad,gravity_relative_mad,usable_for_target_selection,quality_status,reliability:quality_status};
}
function rank(input=[],policy,context={}){
 if(!Array.isArray(input))return [];
 if(input.length>12000||Array.isArray(policy?.policies)&&policy.policies.length>2000)throw new RangeError('decision input exceeds safety limits');
 const byKind=new Map();
 (Array.isArray(input)?input:[]).forEach(m=>{if(!m||typeof m.kind!=='string'||![m.x,m.y].every(Number.isFinite)||m.x<0||m.x>1||m.y<0||m.y>1)return;let group=byKind.get(m.kind);if(group)group.push(m);else byKind.set(m.kind,[m])});
 const aspectRatio=Number.isFinite(context.aspectRatio)&&context.aspectRatio>0.1&&context.aspectRatio<10?context.aspectRatio:1;
 const empirical=new Map(),level=String(context.level||'').trim(),character=String(context.character||'').trim(),weapon=String(context.weapon||'').trim();
 if(level&&character&&Array.isArray(policy?.policies))for(const p of policy.policies){
  if(!p||p.level!==level||p.character!==character||(weapon?p.weapon!==weapon:!!p.weapon)||typeof p.action!=='string'||!p.action.trim()||p.status!=='validated_candidate'||!Number.isInteger(p.tests)||p.tests<5||!Number.isFinite(p.conservative_success_rate)||p.conservative_success_rate<0||p.conservative_success_rate>1||!Number.isFinite(p.avg_damage)||p.avg_damage<0)continue;
  const prior=empirical.get(p.action);if(!prior||p.tests>prior.tests)empirical.set(p.action,p);
 }
 const distance=(a,b)=>Math.hypot((a.x-b.x)*aspectRatio,a.y-b.y),of=kind=>byKind.get(kind)||[];
 const modelConfidence=new Map();for(const group of byKind.values())for(const m of group)if(m.source==='model'&&Number.isFinite(m.confidence)){const k=m.x+'\\0'+m.y,prior=modelConfidence.get(k);if(prior===undefined||m.confidence<prior)modelConfidence.set(k,Math.max(0,Math.min(1,m.confidence)))}const player=of('player')[0],distanceCache=new WeakMap(),best=[],seen=new Set(),keyOf=(action,p)=>action+'\\0'+(p?p.x:'')+'\\0'+(p?p.y:''),insert=(x,k=keyOf(x.action,x.target))=>{if(seen.has(k))return;let i=0;while(i<best.length&&best[i].priority<=x.priority)i++;if(i>=8)return;best.splice(i,0,x);seen.add(k);if(best.length>8){const dropped=best.pop();seen.delete(keyOf(dropped.action,dropped.target))}},emit=(x,k)=>{const c=x.target?modelConfidence.get(x.target.x+'\\0'+x.target.y):undefined;if(c!==undefined){const penalty=c<.65?2:c<.8?1:0;x={...x,priority:Math.min(10,x.priority+penalty),reason:x.reason+'；多帧模型识别置信度 '+Math.round(c*100)+'%，'+(penalty?'排序下调 '+penalty+' 级':'未额外降权')+'；请人工核验',confidence:(x.confidence||'规则推断')+'；多帧模型证据 '+Math.round(c*100)+'%'};}insert(x,k)},emitLazy=(priority,action,x,y,build)=>{let i=0;while(i<best.length&&best[i].priority<=priority)i++;if(i>=8)return;const k=action+'\\0'+x+'\\0'+y;if(seen.has(k))return;emit(build(),k)},dist=m=>{if(!player)return 1;let d=distanceCache.get(m);if(d===undefined){d=distance(m,player);distanceCache.set(m,d)}return d};
 const add=(kind,base,why)=>of(kind).forEach(m=>{const d=dist(m),ahead=!player||m.x>=player.x,urgent=kind==='danger'||kind==='projectile'||kind==='shooter';if(player&&!ahead&&!urgent)return;const proximity=urgent?Math.max(0,1-d)*3:Math.max(0,1-d)*1.5,score=base+(ahead?proximity:0)+(urgent&&!ahead?-2:0),action=names[kind]||kind,learned=empirical.get(action),adjustment=learned?Math.max(-1,Math.min(1,Math.round((learned.conservative_success_rate-.5)*2))):0,priority=Math.max(1,Math.round(10-score)-adjustment);emitLazy(priority,action,m.x,m.y,()=>({action,priority,reason:why+'；'+(player?'与角色距离 '+d.toFixed(2)+'，':'')+(ahead?'位于角色前方':'位于角色后方')+'；'+(urgent&&d<.18?'高风险近距离目标；':'')+(learned?'同关卡实战弱校正 '+learned.tests+' 次，保守成功率 '+Math.round(learned.conservative_success_rate*100)+'%；':'')+'标注坐标 x='+m.x.toFixed(3)+', y='+m.y.toFixed(3),target:{x:m.x,y:m.y},confidence:learned?'规则推断 + 同关卡实战弱校正，仍需人工确认':'规则推断，非模型识别'}))});
 [['danger',10,'环境危险优先处理'],['projectile',9,'来袭弹体优先评估拦截或规避'],['shooter',7,'持续火力来源应尽早压制'],['tnt',6,'确认爆炸范围覆盖敌人或结构后攻击'],['structure',5,'检查支撑点是否能触发连锁坍塌'],['glass',4,'评估玻璃结构的破坏收益'],['wood',3,'寻找木结构连接点，避免无效连射'],['stone',2,'避免盲打石块，寻找替代破坏路径'],['enemy',2,'可攻击目标；先确认射击窗口'],['resource',1,'仅在安全窗口收集资源'],['buddy',1,'目标密集时评估队友范围收益']].forEach(([k,b,w])=>add(k,b,w));
 if(player)for(const kind of ['danger','projectile'])for(const m of of(kind)){const d=dist(m);if(d<.18)emit({action:'紧急规避：危险接近角色',priority:0,reason:'危险标记与角色距离 '+d.toFixed(3)+'；先确认截图标注准确',target:{x:m.x,y:m.y},confidence:'人工标注坐标距离阈值'})}
 if(player)for(const kind of ['danger','projectile'])for(const m of of(kind)){const p=m.motion?.predicted,h=m.motion?.horizon_ms;if(m.source!=='model'||!Number.isFinite(m.confidence)||m.confidence<.8||m.evidence_count<3||m.motion?.status!=='experimental_estimate'||!Number.isFinite(m.motion?.reliability)||m.motion.reliability<.65||!Number.isFinite(h)||h<=0||h>150||!p||![p.x,p.y].every(Number.isFinite)||p.x<0||p.x>1||p.y<0||p.y>1||dist(m)<.18)continue;const projected=distance(p,player);if(projected<.18)emit({action:'预测危险接近：人工复核',priority:1,reason:'高置信度多帧轨迹显示危险目标可能在 '+h+'ms 内接近角色（预测距离 '+projected.toFixed(3)+'）；这是实验性位置估计，不是碰撞预测，请先核对画面。',target:{x:p.x,y:p.y},confidence:'至少三帧、高置信度模型轨迹；实验性估计'})}
 if(of('transform').length){
  const imminent=['danger','projectile'].some(k=>of(k).some(m=>dist(m)<.18));
  emit({action:imminent?'变形规避候选：先脱离近距离危险':'变形按钮已标记：保留机器人形态进行射击',priority:imminent?0:7,reason:imminent?'角色附近存在危险标记；若当前形态适合移动，可考虑短暂变形规避，脱险后恢复射击形态。':'未发现阈值内的近距离危险；变形可能影响射击，暂不建议无目的切换。',confidence:'截图标记 + 距离启发式；不是实时游戏状态判断'});
 }
 const near=(a,b,r=.12)=>{const dx=(a.x-b.x)*aspectRatio,dy=a.y-b.y;return dx*dx+dy*dy<=r*r},targets=[],hostiles=[],tnts=[];for(const [kind,items] of byKind){const visible=player?items.filter(m=>m.x>=player.x):items;if(['enemy','shooter','structure','wood','glass'].includes(kind))targets.push(...visible);if(kind==='enemy'||kind==='shooter')hostiles.push(...visible);if(kind==='tnt')tnts.push(...visible)}
 const spatial=(nodes,r)=>{
  const cells=new Map(),key=(x,y)=>x*65536+y,cell=m=>[Math.floor(m.x*aspectRatio/r),Math.floor(m.y/r)];
  for(let i=0;i<nodes.length;i++){const [x,y]=cell(nodes[i]),k=key(x,y),bucket=cells.get(k);if(bucket)bucket.push(i);else cells.set(k,[i])}
  const query=m=>{const [x,y]=cell(m),found=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const bucket=cells.get(key(x+dx,y+dy));if(bucket)for(const i of bucket)if(near(m,nodes[i],r))found.push(i)}return found};
  query.has=(m,skip=-1)=>{const [x,y]=cell(m);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const bucket=cells.get(key(x+dx,y+dy));if(bucket)for(const i of bucket)if(i!==skip&&near(m,nodes[i],r))return true}return false};
  return query
 };
 const hostileNear=spatial(hostiles,.16);
 if(of('buddy').length){
  const cluster=hostiles.find((a,i)=>hostileNear.has(a,i));
  if(cluster)emit({action:'队友攻击候选：优先检查密集目标区',priority:3,reason:'至少两个敌方目标标记相距不超过画面归一化阈值 0.16；请确认队友技能范围、冷却和遮挡后再发动。',target:{x:cluster.x,y:cluster.y},confidence:'目标点邻近启发式；未模拟技能范围'});
 }


 const blastNodes=tnts.concat(targets),blastNear=spatial(blastNodes,.14),blastLinks=tnts.map(()=>[]),blastTargets=tnts.map(()=>[]);
 const weightOf=kind=>kind==='shooter'?5:kind==='enemy'?4:kind==='structure'?3:1;
 tnts.forEach((node,i)=>blastNear(node).forEach(j=>{if(j<tnts.length){if(j>i&&near(node,blastNodes[j],.12)){blastLinks[i].push(j);blastLinks[j].push(i)}}else if(near(node,blastNodes[j],.12)&&['enemy','shooter','structure','wood','glass'].includes(blastNodes[j].kind))blastTargets[i].push(j)}));
 tnts.forEach((t,i)=>{const hits=blastTargets[i].length;if(hits)emit({action:'优先引爆 TNT（连锁收益候选）',priority:Math.max(1,2-hits),reason:'TNT 周围 '+hits+' 个关联目标标记；需人工确认爆炸范围与遮挡',target:{x:t.x,y:t.y},confidence:'坐标邻近启发式，非物理模拟'})});
 const blastSeen=new Set();tnts.forEach((start,index)=>{if(blastSeen.has(index))return;const queue=[index],component=[];let head=0;blastSeen.add(index);while(head<queue.length){const at=queue[head++];component.push(at);for(const j of blastLinks[at])if(!blastSeen.has(j)){blastSeen.add(j);queue.push(j)}}const affected=new Set();for(const at of component)for(const j of blastTargets[at])affected.add(j);if(component.length>=2&&affected.size){let originIndex=index,originScore=-1,originDirectScore=0,originHits=0,originLinks=0;for(const at of component){let directScore=0;for(const j of blastTargets[at])directScore+=weightOf(blastNodes[j].kind);const hits=blastTargets[at].length,links=blastLinks[at].length,score=directScore+links*2;if(score>originScore||(score===originScore&&hits>originHits)){originIndex=at;originScore=score;originDirectScore=directScore;originHits=hits;originLinks=links}}let hostileCount=0,structuralCount=0;for(const j of affected){if(['enemy','shooter'].includes(blastNodes[j].kind))hostileCount++;else structuralCount++}const origin=tnts[originIndex];emit({action:'TNT 连锁路径：优先检查引爆起点',priority:Math.max(1,5-Math.min(4,originScore)),reason:'TNT 连通组 '+component.length+' 个；潜在覆盖 '+hostileCount+' 个敌方目标、'+structuralCount+' 个结构目标；起点综合分 '+originScore+'（直接目标价值 '+originDirectScore+' + 相邻 TNT 连通奖励 '+originLinks*2+'），优先检查连接度较高的起点；连锁覆盖仍需核验爆炸半径、遮挡与连接关系。',target:{x:origin.x,y:origin.y},confidence:'空间连通与目标价值启发式；未进行爆炸物理模拟'})}});
 of('structure').filter(m=>!player||m.x>=player.x).forEach(p=>{if(hostileNear.has(p))emit({action:'检查敌方附近支撑结构',priority:3,reason:'支撑点靠近敌方标记，可能存在连锁机会；需核验连接关系',target:{x:p.x,y:p.y},confidence:'坐标邻近启发式，非结构力学模拟'})});

 const knowledge=context.knowledge;
 const profile=context.characterProfile;
 if(character&&profile&&Array.isArray(profile.profiles)){
  const p=profile.profiles.find(x=>x&&x.character===character&&(!weapon||x.weapon===weapon)&&x.verified===true&&Number.isInteger(x.evidence_count)&&x.evidence_count>=3&&typeof x.weapon==='string'&&x.weapon.trim()&&typeof x.preferred_target==='string'&&x.preferred_target.trim());
  if(p)emit({action:'角色专属配置：'+p.weapon+' → '+p.preferred_target,priority:7,reason:'角色 '+character+'；已验证记录 '+p.evidence_count+' 次。'+(typeof p.notes==='string'?' '+p.notes:''),confidence:'用户实战记录；仅在精确角色匹配且至少3条证据时启用'});
 }
 if(knowledge&&Array.isArray(knowledge.records)){
  const topicMap={enemy:['characters','levels'],shooter:['weapons','characters'],projectile:['weapons'],tnt:['tnt_structures'],structure:['tnt_structures'],glass:['tnt_structures'],wood:['tnt_structures'],stone:['tnt_structures'],transform:['transform_vehicle'],resource:['resources'],buddy:['characters']};
  const wanted=new Set([...byKind.keys()].flatMap(kind=>topicMap[kind]||[]));
  const safeUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')}catch{return false}},refs=knowledge.records.filter(r=>Array.isArray(r.topics)&&r.topics.some(t=>wanted.has(t))&&safeUrl(r.url)).slice(0,3);
  if(refs.length)emit({action:'查看相关知识资料（仅供核对）',priority:9,reason:'当前标注关联 '+[...wanted].join('、')+'；匹配 '+refs.length+' 条公开资料。资料不会自动改变动作优先级。',sources:refs.map(r=>({title:r.title,url:r.url,source_type:r.source_type,content_status:r.content_status})),confidence:'资料索引匹配，不是游戏状态识别'});
 }
 if(level&&character&&Array.isArray(policy?.policies)){const better=(a,b)=>(b.conservative_success_rate??b.success_rate)-(a.conservative_success_rate??a.success_rate)||a.avg_damage-b.avg_damage||(b.partial_success_rate??0)-(a.partial_success_rate??0)||b.tests-a.tests;let p=null;for(const x of policy.policies)if(x&&x.level===level&&x.character===character&&(weapon?x.weapon===weapon:!x.weapon)&&typeof x.action==='string'&&x.action.trim()&&Number.isInteger(x.tests)&&x.tests>=3&&['provisional','validated_candidate'].includes(x.status)&&Number.isFinite(x.success_rate)&&x.success_rate>=0&&x.success_rate<=1&&Number.isFinite(x.avg_damage)&&x.avg_damage>=0&&(x.conservative_success_rate===undefined||(Number.isFinite(x.conservative_success_rate)&&x.conservative_success_rate>=0&&x.conservative_success_rate<=1))&&(!p||better(x,p)<0))p=x;if(p)emit({action:'参考实测策略：'+p.action,priority:8,reason:p.tests+' 次记录；成功率 '+Math.round(p.success_rate*100)+'%；部分成功 '+Math.round((p.partial_success_rate??0)*100)+'%；保守估计 '+Math.round((p.conservative_success_rate??p.success_rate)*100)+'%；平均受伤 '+p.avg_damage+'；仅匹配关卡、角色与武器',confidence:p.tests>=10?'较多样本候选（仍未验证）':p.tests>=5?'候选策略（仍未验证）':'初步观察（样本不足）'})}
 if(level&&character&&Array.isArray(policy?.level_memory)){
  const memory=policy.level_memory.find(x=>x&&x.level===level&&x.character===character&&(weapon?x.weapon===weapon:!x.weapon)&&x.reviewed===true&&Number.isInteger(x.evidence_count)&&x.evidence_count>=3&&Array.isArray(x.recommended_actions));
  if(memory){const bmem=(a,b)=>b.success_rate-a.success_rate||a.avg_damage-b.avg_damage||(b.partial_success_rate??0)-(a.partial_success_rate??0)||b.tests-a.tests,best=memory.recommended_actions.reduce((best,a)=>{if(!a||typeof a.action!=='string'||!a.action.trim()||!Number.isFinite(a.success_rate)||a.success_rate<0||a.success_rate>1)return best;return !best||bmem(a,best)<0?a:best},null);if(best)emit({action:'关卡记忆：'+best.action,priority:6,reason:'关卡 '+level+' / 角色 '+character+(weapon?' / 武器 '+weapon:'')+'；基于 '+memory.evidence_count+' 条已审核实战记录；完全成功率 '+Math.round(best.success_rate*100)+'%；部分成功 '+Math.round((best.partial_success_rate??0)*100)+'%；平均受伤 '+(best.avg_damage??0)+'。'+(memory.failure_notes?' 常见失败：'+memory.failure_notes:''),confidence:'仅限精确关卡和角色；已审核实战记忆，不保证本次结果'});}
 }
 if(level&&character&&Array.isArray(policy?.feedback_summary)){
  let total=0,matches=0,success=0,partial=0,damage=0;const alternatives={};for(const x of policy.feedback_summary)if(x&&x.level===level&&x.character===character&&(weapon?x.weapon===weapon:!x.weapon)&&typeof x.predicted_action==='string'&&x.predicted_action.trim()&&Number.isInteger(x.tests)&&x.tests>=3&&Number.isFinite(x.match_rate)&&x.match_rate>=0&&x.match_rate<=1&&Number.isFinite(x.success_rate)&&x.success_rate>=0&&x.success_rate<=1&&Number.isFinite(x.avg_damage)&&x.avg_damage>=0){total+=x.tests;matches+=x.tests*x.match_rate;success+=x.tests*x.success_rate;partial+=x.tests*(x.partial_success_rate??0);damage+=x.tests*x.avg_damage;for(const a of Array.isArray(x.actual_actions)?x.actual_actions:[])if(a&&typeof a.action==='string'&&a.action.trim()&&Number.isInteger(a.count)&&a.count>0&&a.count<=x.tests)alternatives[a.action]=(alternatives[a.action]||0)+a.count}
  if(total){const common=Object.entries(alternatives).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];emit({action:'AI建议复盘（仅供参考）',priority:9,reason:'同关卡/角色/武器 '+total+' 次建议记录；执行一致率 '+Math.round(matches/total*100)+'%；完全成功率 '+Math.round(success/total*100)+'%；部分成功 '+Math.round(partial/total*100)+'%；平均受伤 '+(damage/total).toFixed(2)+(common?'；最常见实际动作：'+common[0]+'（'+common[1]+' 次）':'')+'。该统计只作审计，不改变战术排序。',confidence:'历史汇总；不代表因果关系或本次成功概率'});}
 }
 if(level&&character&&Array.isArray(policy?.failure_summary))policy.failure_summary.filter(g=>g&&g.level===level&&g.character===character&&(weapon?g.weapon===weapon:!g.weapon)&&Array.isArray(g.causes)).forEach(g=>g.causes.filter(c=>c&&typeof c.cause==='string'&&c.cause.trim()&&Number.isInteger(c.count)&&c.count>=2).forEach(c=>emit({action:'失败预警：'+g.action+'｜'+c.cause,priority:2,reason:'相同关卡与角色下，该动作出现 '+c.count+' 次「'+c.cause+'」；累计失败/部分成功 '+g.total+' 次。先调整执行方式并继续验证，不自动禁用动作。',confidence:'重复失败证据阈值≥2'})));
 return best;
}
function selectReachableTarget(marks=[],ranked=[],player,speed,gravity,aspectRatio=1){
 if(speed&&typeof speed==='object'){const calibration=speed;if(calibration.usable_for_target_selection!==true||calibration.outlier_count!==0||!Number.isInteger(calibration.evidence_count)||calibration.evidence_count<3||!Number.isFinite(calibration.speed_relative_mad)||calibration.speed_relative_mad>.15||!Number.isFinite(calibration.gravity_relative_mad)||calibration.gravity_relative_mad>.15)return null;gravity=calibration.gravity;speed=calibration.speed;}
 if(!player||![player.x,player.y,speed,gravity,aspectRatio].every(Number.isFinite)||speed<=0||gravity<=0||aspectRatio<=0||!Array.isArray(marks)||!Array.isArray(ranked))return null;
 const wanted=new Set();
 for(const item of ranked)if(item?.target)wanted.add(item.target.x+'|'+item.target.y);
 if(!wanted.size)return null;
 const candidates=new Map();
 for(const m of marks)if(m&&['enemy','shooter','tnt'].includes(m.kind)&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.x>=player.x){
  const key=m.x+'|'+m.y;if(!wanted.has(key))continue;
  const group=candidates.get(key);if(group)group.push(m);else candidates.set(key,[m]);
 }
 for(const item of ranked){
  if(!item?.target)continue;
  const group=candidates.get(item.target.x+'|'+item.target.y);
  if(!group)continue;
  for(const target of group){const angles=solveBallisticAngles((target.x-player.x)*aspectRatio,player.y-target.y,speed,gravity);if(angles)return {target,angles,action:item.action,priority:item.priority,reason:item.reason}}
 }
 return null;
}
if(typeof module!=='undefined'&&module.exports)module.exports={rank,solveBallisticAngles,sampleBallisticTrajectory,summarizeCalibration,selectReachableTarget};
if(typeof window!=='undefined')window.ABTDecision={rank,solveBallisticAngles,sampleBallisticTrajectory,summarizeCalibration,selectReachableTarget};
})();