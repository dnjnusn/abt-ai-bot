'use strict';
const {performance}=require('node:perf_hooks');
const {fuse}=require('../vision-evidence');
const now=Date.now();
function frames(size){return Array.from({length:3},(_,f)=>({id:'frame-'+f,timestamp:now-f*16,detections:Array.from({length:size},(_,i)=>({kind:i%5?'enemy':'shooter',x:.02+(i%100)*.009+(f*.0005),y:.02+Math.floor(i/100)*.018,source:'onnx',confidence:.85+(i%10)*.01}))}))}
function run(size){const input=frames(size),times=[];for(let i=0;i<5;i++){const start=performance.now(),out=fuse(input,{now,minFrames:2,radius:.012});times.push(performance.now()-start);if(!out.length)throw Error('fusion returned no tracks')}times.sort((a,b)=>a-b);return {detections_per_frame:size,frames:3,stable_tracks:fuse(input,{now,minFrames:2,radius:.012}).length,p50_ms:+times[2].toFixed(3),p95_ms:+times[4].toFixed(3)}}
console.log('ABT_VISION_FUSION_BENCHMARK '+JSON.stringify({node:process.version,report:[250,500,1000,2000].map(run)}));
