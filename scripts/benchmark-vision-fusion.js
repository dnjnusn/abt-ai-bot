'use strict';
const {performance}=require('node:perf_hooks');
const {fuse}=require('../vision-evidence');
const now=Date.now();
const sizes=[250,500,1000,2000],warmup=10,iterations=31;
function frames(size){return Array.from({length:3},(_,f)=>({id:'frame-'+f,timestamp:now-f*16,detections:Array.from({length:size},(_,i)=>({kind:i%5?'enemy':'shooter',x:.02+(i%100)*.009+(f*.0005),y:.02+Math.floor(i/100)*.018,source:'onnx',confidence:.85+(i%10)*.01}))}))}
function percentile(sorted,p){return sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*p))]}
function run(size){
 const input=frames(size),options={now,minFrames:2,radius:.012},measure=()=>fuse(input,options);
 for(let i=0;i<warmup;i++)measure();
 const times=[];
 for(let i=0;i<iterations;i++){const start=performance.now(),out=measure();times.push(performance.now()-start);if(!out.length)throw Error('fusion returned no tracks')}
 times.sort((a,b)=>a-b);
 return {detections_per_frame:size,frames:3,stable_tracks:measure().length,warmup,iterations,p50_ms:+percentile(times,.5).toFixed(3),p95_ms:+percentile(times,.95).toFixed(3),min_ms:+times[0].toFixed(3),max_ms:+times[times.length-1].toFixed(3)};
}
console.log('ABT_VISION_FUSION_BENCHMARK '+JSON.stringify({node:process.version,report:sizes.map(run)}));
