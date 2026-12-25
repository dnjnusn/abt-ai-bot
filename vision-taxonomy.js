(()=>{'use strict';
const categories=[
 ['player','玩家角色'],['enemy','敌人 / Eggbot'],['shooter','敌方射手'],['projectile','来袭弹体'],
 ['danger','环境危险 / 坠落物'],['tnt','TNT / 爆炸物'],['structure','建筑 / 支撑结构'],
 ['wood','木结构'],['glass','玻璃结构'],['stone','石结构'],['resource','金币 / 能量资源'],
 ['transform','变形按钮'],['buddy','队友技能按钮'],['ui','其他界面元素'],['obstacle','障碍物'],['other','其他 / 待分类']
].map(([id,label],index)=>({id,label,index}));
const byId=new Map(categories.map(x=>[x.id,x]));
const aliases={pig:'enemy',eggbot:'enemy',bird:'player',rock:'stone',metal:'structure',button:'ui'};
function normalize(value){const key=String(value??'').trim().toLowerCase();return aliases[key]||key}
function isKnown(value){return byId.has(normalize(value))}
function label(value){const key=normalize(value);return byId.get(key)?.label||'未知类别：'+key}
const api={version:1,categories,normalize,isKnown,label};
if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.ABTVisionTaxonomy=api;
})();