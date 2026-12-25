'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),adapter=require('../vision-prelabel-adapter');
const bundle=(images)=>({format:'abt-prelabels-v1',model:'detector-v2',images});
const image=(name,x=.2,time=1)=>({file_name:name,time_seconds:time,width:1280,height:720,boxes:[{x,y:.3,w:.2,h:.2,kind:'enemy',score:.91}]});
test('ONNX prelabels convert normalized boxes into bounded center-point tracking frames',()=>{
 const out=adapter.toTrackingFrames(bundle([image('f1.png',.2,1),image('f2.png',.22,2)]),{levelId:'L1',battleId:'B1'});
 assert.equal(out.frames.length,2);assert.ok(Math.abs(out.frames[0].marks[0].x-.3)<1e-12);assert.ok(Math.abs(out.frames[0].marks[0].y-.4)<1e-12);assert.equal(out.frames[0].marks[0].score,.91);assert.equal(out.frames[1].timestamp,2);assert.equal(out.source.truth_eligible,false);assert.equal(out.source.requires_human_review,true);
});
test('ONNX adapter requires explicit scene identity and rejects malformed predictions',()=>{
 assert.throws(()=>adapter.toTrackingFrames(bundle([image('a.png')]),{levelId:'L1'}),/level_id 和 battle_id/);
 assert.throws(()=>adapter.toTrackingFrames(bundle([]),{levelId:'L1',battleId:'B1'}),/最多支持30张图片/);
 const bad=image('bad.png');bad.boxes[0].x=.9;bad.boxes[0].w=.2;
 assert.throws(()=>adapter.toTrackingFrames(bundle([bad]),{levelId:'L1',battleId:'B1'}),/预测框无效/);
});
test('ONNX adapter rejects duplicate names, too many frames and excessive annotations',()=>{
 const a=image('same.png'),b=image('same.png');
 assert.throws(()=>adapter.toTrackingFrames(bundle([a,b]),{levelId:'L1',battleId:'B1'}),/文件名重复/);
 assert.throws(()=>adapter.toTrackingFrames(bundle(Array(31).fill(image('x.png'))),{levelId:'L1',battleId:'B1'}),/最多支持30张/);
 const perFrame=image('per-frame.png');perFrame.boxes=Array(501).fill({x:.1,y:.1,w:.1,h:.1,kind:'enemy',score:.5});assert.throws(()=>adapter.toTrackingFrames(bundle([perFrame]),{levelId:'L1',battleId:'B1'}),/元数据无效/);\n const dense=Array.from({length:25},(_,i)=>({file_name:'dense-'+i+'.png',width:100,height:100,boxes:Array(500).fill({x:.1,y:.1,w:.1,h:.1,kind:'enemy',score:.5})}));assert.throws(()=>adapter.toTrackingFrames(bundle(dense),{levelId:'L1',battleId:'B1'}),/超过12000/);
});

test('adapter clamps floating-point center drift at the normalized edge',()=>{
 const edge={file_name:'edge.png',width:100,height:100,boxes:[{x:1,y:.5,w:.0000005,h:.2,kind:'enemy',score:1}]};
 const result=adapter.toTrackingFrames(bundle([edge]),{levelId:'L',battleId:'B'});
 assert.equal(result.frames[0].marks[0].x,1);
});
