'use strict';
const {performance}=require('node:perf_hooks');
const {rank,selectReachableTarget}=require('../decision-engine');

function scene(size){
 const marks=[{kind:'player',x:.04,y:.52}];
 const kinds=['enemy','shooter','wood','glass','stone','structure','tnt'];
 for(let i=0;i<size;i++){
  const kind=kinds[i%kinds.length];
  marks.push({kind,x:.08+(i%900)/1000,y:.03+((i*37)%930)/1000});
 }
 return marks;
}
function percentile(sorted,p){return sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*p))]}
function measure(fn,iterations=35){
 for(let i=0;i<8;i++)fn();
 const times=[];
 for(let i=0;i<iterations;i++){const start=performance.now();fn();times.push(performance.now()-start)}
 times.sort((a,b)=>a-b);
 return {p50_ms:+percentile(times,.5).toFixed(3),p95_ms:+percentile(times,.95).toFixed(3),iterations};
}
const report=[];
for(const size of [500,2000,5000,10000]){
 const marks=scene(size),ranked=rank(marks,{}, {aspectRatio:16/9});
 const ranking=measure(()=>rank(marks,{}, {aspectRatio:16/9}));
 const aiming=measure(()=>selectReachableTarget(marks,ranked,marks[0],1.4,1.1,16/9));
 if(!ranked.length)throw Error('benchmark scene returned no tactical candidates');
 report.push({marks:size,rank:ranking,selectReachable:aiming,rankedCandidates:ranked.length});
}
console.log('ABT_DECISION_ENGINE_BENCHMARK '+JSON.stringify({node:process.version,report}));
