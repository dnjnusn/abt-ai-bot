const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('index.html inline JavaScript parses without syntax errors',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const scripts=[...html.matchAll(/<script\\b(?![^>]*\\bsrc=)[^>]*>([\\s\\S]*?)<\\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
 assert.ok(scripts.length>0,'expected at least one inline script');
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'index.html:inline-script-'+i})));
});

test('weapon calibration UI exposes portable backup controls',()=>{
 const html=fs.readFileSync('index.html','utf8');
 for(const id of ['saveAimCalibration','exportAimCalibration','importAimCalibration','aimCalibrationFile','calculateAim'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/abt-aim-calibration-v1/);
 assert.match(html,/summarizeCalibration/);
});
