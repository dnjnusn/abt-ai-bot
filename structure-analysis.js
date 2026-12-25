'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTStructureAnalysis=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const MATERIALS=new Set(['wood','glass','stone','structure']);
const clamp=n=>Math.max(0,Math.min(1,n));
function analyze(nodes,{limit=30}={}){
 if(!Array.isArray(nodes)||nodes.length>300||!Number.isInteger(limit)||limit<1||limit>100)throw new TypeError('invalid structure analysis input');
 const ids=new Map(),valid=[],rejected=[];
 nodes.forEach((n,index)=>{const bad=!n||typeof n.id!=='string'||!n.id.trim()||ids.has(n.id)||!MATERIALS.has(n.kind)||![n.x,n.y,n.load,n.resistance].every(Number.isFinite)||n.x<0||n.x>1||n.y<0||n.y>1||n.load<0||n.load>1||n.resistance<0||n.resistance>1||!Array.isArray(n.support_links??[])||(n.support_links??[]).some(x=>typeof x!=='string'||!x.trim())||['player_risk','enemy_proximity'].some(k=>n[k]!==undefined&&(!Number.isFinite(n[k])||n[k]<0||n[k]>1));if(bad){rejected.push({index,reason:'字段无效、ID 重复或评分超出 0–1'});return}ids.set(n.id,n);valid.push(n)});
 const adjacency=new Map(valid.map(n=>[n.id,new Set()])),warnings=[];
 for(const n of valid)for(const id of n.support_links||[]){if(!ids.has(id)){warnings.push({id:n.id,missing_support:id});continue}if(id===n.id)continue;adjacency.get(n.id).add(id);adjacency.get(id).add(n.id)}
 const componentSize=new Map(),visited=new Set();
 for(const n of valid){if(visited.has(n.id))continue;const queue=[n.id],group=[];visited.add(n.id);for(let i=0;i<queue.length;i++){const id=queue[i];group.push(id);for(const next of adjacency.get(id))if(!visited.has(next)){visited.add(next);queue.push(next)}}for(const id of group)componentSize.set(id,group.length)}
 const items=valid.map(n=>{const degree=adjacency.get(n.id).size,load=n.load,resistance=n.resistance,risk=n.player_risk??0,enemy=n.enemy_proximity??0,connectivity=Math.min(1,degree/3),score=clamp(load*.3+(1-resistance)*.25+connectivity*.2+enemy*.15-risk*.25)*100;return {id:n.id,kind:n.kind,score:+score.toFixed(2),degree,component_size:componentSize.get(n.id)||1,load,resistance,enemy_proximity:enemy,player_risk:risk,reason:'基于人工输入的承载压力、材料阻力、显式支撑连接、敌方邻近度与玩家风险排序；分数不是结构力学或游戏物理预测。'}}).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
 return {items,accepted:valid.length,rejected,warnings,edge_count:[...adjacency.values()].reduce((n,x)=>n+x.size,0)/2,limitation:'支撑连接必须由用户标注；未建模重力、爆炸半径、碰撞、材料游戏参数或真实受力。建议仅用于候选点排序，执行前人工核对截图。'};
}
return {MATERIALS:[...MATERIALS],analyze};
});