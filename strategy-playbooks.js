'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTPlaybooks=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const str=(v,n=180)=>String(v??'').trim().slice(0,n);
function validateCatalog(input){
 if(!input||input.schema_version!==1||!Array.isArray(input.playbooks)||!input.playbooks.length||input.playbooks.length>2000)throw new TypeError('invalid playbook catalog');
 const ids=new Set();
 for(const p of input.playbooks){
  if(!p||!str(p.id,100)||!str(p.name,120)||ids.has(p.id))throw new TypeError('missing or duplicate playbook ID');
  ids.add(p.id);
  for(const key of ['scope','when','steps','measure','stop'])if(!Array.isArray(p[key])||!p[key].length)throw new TypeError(p.id+' missing '+key);
  if(p.steps.some(x=>!str(x,240)))throw new TypeError(p.id+' has invalid step');
 }
 return {valid:true,count:ids.size,ids:[...ids]};
}
function search(catalog,query='',scope=''){
 validateCatalog(catalog);
 const q=str(query,160).toLocaleLowerCase();
 return catalog.playbooks.map(p=>{
  const hay=[p.name,...p.scope,...p.when,...p.steps,...p.measure].join(' ').toLocaleLowerCase();
  const terms=q?q.split(/\s+/).filter(Boolean):[],score=terms.reduce((n,t)=>n+(hay.includes(t)?1:0),0),title_score=terms.reduce((n,t)=>n+(p.name.toLocaleLowerCase().includes(t)?1:0),0);
  return {playbook:p,score,title_score};
 }).filter(x=>(!q||x.score>0)&&(!scope||x.playbook.scope.includes(scope)))
 .sort((a,b)=>b.title_score-a.title_score||b.score-a.score||a.playbook.name.localeCompare(b.playbook.name,'zh-CN'));
}
function scopes(catalog){validateCatalog(catalog);return [...new Set(catalog.playbooks.flatMap(p=>p.scope))].sort((a,b)=>a.localeCompare(b,'zh-CN'))}
function coverage(catalog){validateCatalog(catalog);return {total:catalog.playbooks.length,scopes:scopes(catalog).length,withStopConditions:catalog.playbooks.filter(p=>p.stop?.length).length,unverifiedNotice:catalog.policy||''}}
return {validateCatalog,search,scopes,coverage};
});
