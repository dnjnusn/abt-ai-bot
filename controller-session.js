(()=>{'use strict';
const fail=m=>{throw new Error(m)};
function create(plan,viewport,now=Date.now(),maxAgeMs=15000){
 const engine=typeof module!=='undefined'&&module.exports?require('./action-plan'):window.ABTActionPlan;
 const steps=engine.compile(plan,viewport,now,maxAgeMs);
 return {status:'ready',steps,at:0,pending:null,history:[]};
}
function propose(session,frameAt,now=Date.now(),maxFrameAgeMs=1500,frameId){
 if(!session||session.status!=='ready'||session.pending)fail('session is not ready');
 if(!Number.isFinite(frameAt)||!Number.isFinite(now)||!Number.isFinite(maxFrameAgeMs)||maxFrameAgeMs<=0||frameAt>now+100||now-frameAt>maxFrameAgeMs||typeof frameId!=='string'||!frameId.trim())fail('stale or invalid frame');
 if(session.at>=session.steps.length){session.status='completed';return null}
 const step=session.steps[session.at];
 session.pending={...step,frame_at:frameAt,frame_id:frameId,status:'awaiting_confirmation'};
 return {...session.pending,execute:false,requires_confirmation:true};
}
function confirm(session,sequence,confirmed,currentFrameId,now=Date.now(),maxFrameAgeMs=1500){
 if(!session?.pending||session.status!=='ready'||session.pending.sequence!==sequence)fail('no matching pending action');
 if(confirmed!==true)fail('explicit confirmation required');
 if(typeof currentFrameId!=='string'||currentFrameId!==session.pending.frame_id||!Number.isFinite(now)||!Number.isFinite(maxFrameAgeMs)||maxFrameAgeMs<=0||!Number.isFinite(session.pending.frame_at)||now-session.pending.frame_at>maxFrameAgeMs||now<session.pending.frame_at-100){session.pending=null;session.status='paused';fail('frame changed or expired; session paused')} 
 session.pending.status='confirmed';
 return {...session.pending,execute:false,requires_confirmation:true};
}
function report(session,sequence,outcome){
 if(!session?.pending||session.pending.sequence!==sequence||session.pending.status!=='confirmed')fail('action is not confirmed');
 if(!['succeeded','failed','skipped'].includes(outcome))fail('invalid controller outcome');
 session.history.push({sequence,outcome});
 session.pending=null;
 session.at++;
 if(outcome!=='succeeded')session.status='paused';
 else if(session.at===session.steps.length)session.status='completed';
 return status(session);
}
function pause(session){if(!session||session.status!=='ready')fail('session cannot be paused');session.pending=null;session.status='paused';return status(session)}
function resume(session){if(!session||session.status!=='paused'||session.pending)fail('session cannot be resumed');session.status='ready';return status(session)}
function abort(session){if(!session||session.status==='completed'||session.status==='aborted')fail('session cannot be aborted');session.status='aborted';session.pending=null;return status(session)}
function status(session){return {status:session.status,completed:session.at, total:session.steps.length,pending_sequence:session.pending?.sequence??null,history:session.history.slice()}}
const api={create,propose,confirm,report,pause,resume,abort,status};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.ABTControllerSession=api;
})();