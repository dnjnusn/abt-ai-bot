(()=>{'use strict';
const fail=message=>{throw new Error(message)};
function validate(plan){
 if(!plan||plan.project!=='ABT AI Bot'||plan.schema_version!=='1.0'||plan.kind!=='game_action_plan')fail('invalid ABT action plan');
 if(plan.control_mode!=='manual_confirmation_required'||plan.safety?.automatic_input_enabled!==false)fail('automatic input is forbidden');
 if(plan.screen?.coordinate_system!=='normalized_0_to_1'||!Array.isArray(plan.actions)||plan.actions.length>100)fail('invalid action plan schema');
 const actions=plan.actions.map((a,i)=>{
  if(!a||a.sequence!==i+1||typeof a.label!=='string'||!a.label.trim()||!a.target||!Number.isFinite(a.target.x)||!Number.isFinite(a.target.y)||a.target.x<0||a.target.x>1||a.target.y<0||a.target.y>1)fail('invalid action coordinates');
  if(a.execute!==false||a.requires_confirmation!==true)fail('automatic input is forbidden');
  return {...a,target:{x:a.target.x,y:a.target.y}};
 });
 return {...plan,actions};
}
function create(plan){return validate(plan)}
function toViewport(action,viewport){
 if(!action?.target||!viewport||![viewport.left,viewport.top,viewport.width,viewport.height].every(Number.isFinite)||viewport.width<=0||viewport.height<=0)fail('invalid viewport');
 const {x,y}=action.target;
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1)fail('invalid action coordinates');
 return {x:Math.round(viewport.left+x*viewport.width),y:Math.round(viewport.top+y*viewport.height)};
}
function compile(plan,viewport,now=Date.now(),maxAgeMs=15000){
 const clean=validate(plan),created=Date.parse(clean.created_at);
 if(!Number.isFinite(created)||!Number.isFinite(now)||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||created>now+1000||now-created>maxAgeMs)fail('stale action plan');
 if(!viewport||viewport.width<=0||viewport.height<=0)fail('invalid viewport');
 return clean.actions.map(a=>({sequence:a.sequence,type:a.type,label:a.label,priority:a.priority,point:toViewport(a,viewport),requires_confirmation:true,execute:false}));
}
const api={create,validate,toViewport,compile};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.ABTActionPlan=api;
})();
