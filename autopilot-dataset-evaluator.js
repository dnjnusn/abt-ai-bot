'use strict';
const crypto=require('node:crypto');
const Validation=require('./autopilot-model-validation');
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
function boxIoU(a,b){
 const ax2=a.x+a.width,ay2=a.y+a.height,bx2=b.x+b.width,by2=b.y+b.height;
 const w=Math.max(0,Math.min(ax2,bx2)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(ay2,by2)-Math.max(a.y,b.y));
 const intersection=w*h,union=a.width*a.height+b.width*b.height-intersection;
 return union>0?Math.max(0,Math.min(1,intersection/union)):0;
}
function validBox(b){
 return b&&typeof b.kind==='string'&&b.kind.trim()&&[b.x,b.y,b.width,b.height].every(finite)&&b.x>=0&&b.y>=0&&b.width>0&&b.height>0&&b.x+b.width<=1.000001&&b.y+b.height<=1.000001;
}
function averagePrecision(tpFlags,total){
 if(!total)return 0;
 let tp=0,fp=0;const points=[];
 for(const hit of tpFlags){if(hit)tp++;else fp++;points.push({r:tp/total,p:tp/(tp+fp)})}
 let ap=0;
 for(let i=0;i<=100;i++){const recall=i/100;let best=0;for(const p of points)if(p.r>=recall)best=Math.max(best,p.p);ap+=best}
 return Math.max(0,Math.min(1,ap/101));
}
function evaluate(input,policy={}){
 const errors=[];
 if(!input||typeof input!=='object')return {valid:false,errors:['input_required']};
 if(typeof input.modelId!=='string'||!input.modelId.trim())errors.push('model_id_required');
 if(typeof input.modelSha256!=='string'||!/^[a-f0-9]{64}$/i.test(input.modelSha256))errors.push('model_sha256_invalid');
 if(!Array.isArray(input.images)||!input.images.length)errors.push('images_required');
 if(errors.length)return {valid:false,errors};
 const images=input.images,ids=new Set(),splits={train:[],validation:[],test:[]},classes=new Set();
 for(const image of images){
  if(!image||typeof image.id!=='string'||!image.id.trim()||ids.has(image.id)||!Object.hasOwn(splits,image.split)||typeof image.imageSha256!=='string'||!/^[a-f0-9]{64}$/i.test(image.imageSha256)||!Array.isArray(image.groundTruth)||!Array.isArray(image.predictions)){errors.push('invalid_or_duplicate_image_record');continue}
  ids.add(image.id);splits[image.split].push(image.id);
  if(image.groundTruth.some(x=>!validBox(x))||image.predictions.some(x=>!validBox(x)||!finite(x.confidence)||x.confidence<0||x.confidence>1))errors.push('invalid_box_or_confidence:'+image.id);
  for(const box of image.groundTruth)classes.add(box.kind);
 }
 if(errors.length)return {valid:false,errors};
 if(!classes.size)return {valid:false,errors:['ground_truth_classes_required']};
 const test=images.filter(x=>x.split==='test'),threshold=finite(policy.confidenceThreshold)?Math.max(0,Math.min(1,policy.confidenceThreshold)):.25;
 const perClass=[];let totalTP=0,totalFP=0,totalGT=0;
 for(const kind of [...classes].sort()){
  const gtByImage=new Map(),predictions=[];let samples=0,gtCount=0;
  for(const image of test){
   const rows=image.groundTruth.filter(x=>x.kind===kind);if(rows.length)samples++;
   gtCount+=rows.length;gtByImage.set(image.id,rows.map(()=>false));
   for(const p of image.predictions)if(p.kind===kind&&p.confidence>=threshold)predictions.push({...p,imageId:image.id});
  }
  predictions.sort((a,b)=>b.confidence-a.confidence);
  const flags=[];
  for(const p of predictions){
   const rows=test.find(x=>x.id===p.imageId)?.groundTruth.filter(x=>x.kind===kind)||[];
   const matched=gtByImage.get(p.imageId)||[];
   let best=-1,bestIoU=0;
   rows.forEach((g,i)=>{const overlap=boxIoU(p,g);if(!matched[i]&&overlap>=.5&&overlap>bestIoU){best=i;bestIoU=overlap}});
   if(best>=0){matched[best]=true;flags.push(true)}else flags.push(false);
  }
  const tp=flags.filter(Boolean).length,fp=flags.length-tp,fn=gtCount-tp;
  const precision=tp+fp?tp/(tp+fp):0,recall=gtCount?tp/gtCount:0;
  const ap50=averagePrecision(flags,gtCount);
  perClass.push({kind,samples,map50:+ap50.toFixed(5),precision:+precision.toFixed(5),recall:+recall.toFixed(5),groundTruth:gtCount,truePositive:tp,falsePositive:fp,falseNegative:fn});
  totalTP+=tp;totalFP+=fp;totalGT+=gtCount;
 }
 const metrics={map50:+(perClass.reduce((n,x)=>n+x.map50,0)/perClass.length).toFixed(5),precision:+(totalTP+totalFP?totalTP/(totalTP+totalFP):0).toFixed(5),recall:+(totalGT?totalTP/totalGT:0).toFixed(5),iouThreshold:.5,confidenceThreshold:threshold};
 const canonical=JSON.stringify(images.map(x=>({id:x.id,split:x.split,imageSha256:x.imageSha256.toLowerCase(),groundTruth:x.groundTruth})).sort((a,b)=>a.id.localeCompare(b.id)));
 const report={schema:'abt-detector-evaluation-v1',modelId:input.modelId,modelSha256:input.modelSha256.toLowerCase(),datasetFingerprint:sha(canonical),evaluator:'abt-local-eval-runner',evaluationRunId:input.evaluationRunId||('local-'+sha(canonical+input.modelSha256).slice(0,16)),splits,metrics,perClass};
 const qualification=Validation.validate(report,policy);
 return {valid:true,report,qualification,executionEligible:false};
}
module.exports={evaluate,boxIoU,averagePrecision};
