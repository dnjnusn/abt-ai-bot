'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Evaluator=require('../autopilot-dataset-evaluator');
const box=(kind,x=.1)=>({kind,x,y:.1,width:.2,height:.2});
function dataset(){
 const images=[];
 for(let i=0;i<10;i++)images.push({id:'train-'+i,split:'train',imageSha256:(i+1).toString(16).padStart(64,'0'),groundTruth:[box('enemy')],predictions:[{...box('enemy'),confidence:.99}]});
 for(let i=0;i<10;i++)images.push({id:'val-'+i,split:'validation',imageSha256:(i+11).toString(16).padStart(64,'0'),groundTruth:[box('enemy')],predictions:[{...box('enemy'),confidence:.99}]});
 for(let i=0;i<120;i++)images.push({id:'test-'+i,split:'test',imageSha256:(i+21).toString(16).padStart(64,'0'),groundTruth:[box('enemy')],predictions:i===119?[]:[{...box('enemy'),confidence:.95}]});
 images[20].predictions.push({...box('enemy',.7),confidence:.7});
 return images;
}
test('local evaluator computes mAP50, precision and recall from labelled test images',()=>{
 const result=Evaluator.evaluate({modelId:'abt-local',modelSha256:'c'.repeat(64),images:dataset()});
 assert.equal(result.valid,true);
 assert.equal(result.report.metrics.iouThreshold,.5);
 assert.equal(result.report.metrics.precision,Number((119/120).toFixed(5)));
 assert.equal(result.report.metrics.recall,Number((119/120).toFixed(5)));
 assert.ok(result.report.metrics.map50>.65);
 assert.equal(result.report.splits.test.length,120);
 assert.equal(result.qualification.qualifiedForAdvisory,true);
 assert.equal(result.executionEligible,false);
});
test('local evaluator rejects malformed boxes and duplicate image IDs',()=>{
 const rows=dataset();rows[1].id=rows[0].id;
 assert.ok(Evaluator.evaluate({modelId:'m',modelSha256:'d'.repeat(64),images:rows}).errors.includes('invalid_or_duplicate_image_record'));
 const broken=dataset();broken[0].groundTruth[0].width=2;
 assert.ok(Evaluator.evaluate({modelId:'m',modelSha256:'d'.repeat(64),images:broken}).errors.includes('invalid_box_or_confidence:train-0'));
});
test('local evaluator rejects records without a source image digest',()=>{\n const rows=dataset();delete rows[0].imageSha256;\n assert.ok(Evaluator.evaluate({modelId:'m',modelSha256:'d'.repeat(64),images:rows}).errors.includes('invalid_or_duplicate_image_record'));\n});\ntest('local evaluator requires a model digest and valid image split records',()=>{
 assert.deepEqual(Evaluator.evaluate({modelId:'m',modelSha256:'bad',images:dataset()}).errors,['model_sha256_invalid']);
});
test('IoU and AP helpers are bounded and deterministic',()=>{
 assert.equal(Evaluator.boxIoU(box('enemy'),box('enemy')),1);
 assert.equal(Evaluator.averagePrecision([true,false],1),1);
 assert.ok(Evaluator.averagePrecision([false,true],1)<1);
});
