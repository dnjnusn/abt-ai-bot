(()=>{'use strict';
const names={danger:'变形躲避危险',projectile:'拦截或躲避来袭弹体',shooter:'压制敌方射手',tnt:'攻击 TNT',structure:'攻击关键支撑点',glass:'评估玻璃结构',wood:'评估木结构',stone:'寻找石结构薄弱点',enemy:'攻击敌方目标',resource:'收集资源',buddy:'发动队友',transform:'准备变形'};
const rank=(marks=[],policy)=>{
 const player=marks.find(m=>m.kind==='player'),out=[];
 const dist=m=>player?Math.hypot(m.x-player.x,m.y-player.y):1;
 const add=(kind,base,why)=>marks.filter(m=>m.kind===kind).forEach(m=>{
  const d=dist(m),ahead=!player||m.x>=player.x,urgent=['danger','projectile','shooter'].includes(kind);
  const score=base+(urgent&&ahead?Math.max(0,1-d)*3:0)+(urgent&&!ahead?-2:0);
  out.push({action:names[kind]||kind,priority:Math.max(1,Math.round(10-score)),reason:why+'；'+(player?'与角色距离 '+d.toFixed(2)+'，':'')+(ahead?'位于角色前方':'位于角色后方')+'；标注坐标 x='+m.x.toFixed(3)+', y='+m.y.toFixed(3),target:{x:m.x,y:m.y},confidence:'规则推断，非模型识别'});
 });
 add('danger',10,'环境危险优先处理；接近角色时考虑短暂变形');
 add('projectile',9,'来袭弹体优先评估拦截或规避');
 add('shooter',7,'持续火力来源应尽早压制');
 add('tnt',6,'确认爆炸范围覆盖敌人或结构后攻击');
 add('structure',5,'检查支撑点是否能触发连锁坍塌');
 add('glass',4,'评估玻璃结构的破坏收益');
 add('wood',3,'寻找木结构连接点，避免无效连射');
 add('stone',2,'避免盲打石块，寻找替代破坏路径');
 add('enemy',2,'可攻击目标；先确认射击窗口');
 add('resource',1,'仅在安全窗口收集资源');
 add('buddy',1,'目标密集时评估队友范围收益');
 if(player){
  marks.filter(m=>['danger','projectile'].includes(m.kind)&&dist(m)<.18).forEach(m=>out.push({action:'紧急规避：危险接近角色',priority:1,reason:'危险标记与角色距离 '+dist(m).toFixed(3)+'；建议优先考虑变形或规避，先确认截图标注准确',target:{x:m.x,y:m.y},confidence:'基于人工标注坐标的距离阈值'}));
 }
 const near=(a,b,r=.12)=>Math.hypot(a.x-b.x,a.y-b.y)<=r;
 marks.filter(m=>m.kind==='tnt').forEach(t=>{
  const hits=marks.filter(m=>['enemy','shooter','structure','wood','glass'].includes(m.kind)&&near(t,m)).length;
  if(hits)out.push({action:'优先引爆 TNT（连锁收益候选）',priority:Math.max(1,2-hits),reason:'TNT 周围 '+hits+' 个可关联目标标记；需人工确认爆炸范围与遮挡',target:{x:t.x,y:t.y},confidence:'坐标邻近启发式，非物理模拟'});
 });
 marks.filter(m=>m.kind==='structure').forEach(p=>{
  const nearEnemy=marks.some(e=>['enemy','shooter'].includes(e.kind)&&near(p,e,.16));
  if(nearEnemy)out.push({action:'检查敌方附近支撑结构',priority:3,reason:'支撑点与敌方标记接近，可能存在连锁坍塌机会；需核验结构连接关系',target:{x:p.x,y:p.y},confidence:'坐标邻近启发式，非结构力学模拟'});
 });
 if(policy?.policies?.length){const p=policy.policies.filter(x=>x.tests>=3&&['provisional','validated_candidate'].includes(x.status)).sort((a,b)=>(b.conservative_score??b.success_rate*100)-(a.conservative_score??a.success_rate*100)||a.avg_damage-b.avg_damage)[0];if(p)out.push({action:'参考实测策略：'+p.action,priority:8,reason:p.tests+' 次记录；实际成功率 '+Math.round(p.success_rate*100)+'%；保守估计 '+Math.round((p.conservative_success_rate??p.success_rate)*100)+'%；平均受伤 '+p.avg_damage+'；仅在相同关卡与角色下参考',confidence:p.status==='validated_candidate'?'至少5次样本的候选策略，仍需复测':'小样本候选策略'})}
 const unique=out.filter((x,i,a)=>a.findIndex(y=>y.action===x.action&&y.target?.x===x.target?.x&&y.target?.y===x.target?.y)===i);
 return unique.sort((a,b)=>a.priority-b.priority).slice(0,8);
};
window.ABTDecision={rank};
})();