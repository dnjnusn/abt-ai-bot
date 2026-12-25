'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTThreatAssessment=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const TYPES=new Set(['shooter','projectile','danger','enemy']);
const BASE={shooter:4,projectile:5,danger:5,enemy:2};
const point=x=>x&&Number.isFinite(x.x)&&Number.isFinite(x.y)&&x.x>=0&&x.x<=1&&x.y>=0&&x.y<=1;
const clamp=n=>Math.max(0,Math.min(1,n));
function assess(marks=[],context={}){
 if(!Array.isArray(marks)||marks.length>12000||!context||typeof context!=='object'||Array.isArray(context))throw new TypeError('invalid threat assessment input');
 const player=marks.find(x=>x?.kind==='player'&&point(x));
 const ratio=Number.isFinite(context.aspect_ratio)&&context.aspect_ratio>0&&context.aspect_ratio<=10?context.aspect_ratio:1;
 const health=context.health,max=context.max_health;
 const lowHealth=Number.isFinite(health)&&Number.isFinite(max)&&max>0?clamp(1-health/max):null;
 const threats=marks.filter(x=>x&&TYPES.has(x.kind)&&point(x)).map(x=>{
  const distance=player?Math.hypot((x.x-player.x)*ratio,x.y-player.y):null;
  const confidence=Number.isFinite(x.confidence)?clamp(x.confidence):null;
  const motion=Number.isFinite(x.motion?.reliability)?clamp(x.motion.reliability):null;
  const proximity=distance===null?0:Math.max(0,1-distance)*3;
  const urgency=x.kind==='projectile'||x.kind==='danger'?2:0;
  const healthFactor=lowHealth===null?0:lowHealth*2;
  const score=BASE[x.kind]+proximity+urgency+healthFactor;
  const reasons=[];
  if(urgency)reasons.push('即时危险类别');
  if(proximity>=2)reasons.push('与玩家标注位置接近');
  if(healthFactor>=1)reasons.push('玩家血量偏低');
  if(x.source==='model')reasons.push('模型候选，必须人工核验');
  return {kind:x.kind,x:x.x,y:x.y,distance:distance===null?null:+distance.toFixed(4),
   score:+score.toFixed(2),confidence,motion_reliability:motion,
   evidence:x.source==='model'?'模型候选，需人工核验':'人工标注',
   risk_level:score>=9?'高':score>=6?'中':'低',reasons};
 }).sort((a,b)=>b.score-a.score);
 const risk=threats.some(x=>x.risk_level==='高')?'高':threats.some(x=>x.risk_level==='中')?'中':'低';
 return {risk_level:risk,low_health_ratio:lowHealth,threats,top_threat:threats[0]||null,
  recommendation:risk==='高'?'暂停进攻性建议，优先人工检查危险、弹体和角色血量':risk==='中'?'先处理射手/危险，再评估进攻目标':'可继续评估常规目标，但需核验截图时效',
  limitations:['静态截图无法确认真实速度、碰撞轨迹或攻击意图','坐标距离是启发式，不是游戏物理单位','血量仅在提供有效当前/最大血量时参与评分','模型置信度仅展示，不等于真实命中概率','不会自动触发变形、射击或其他游戏输入']};
}
return {assess};
});
