'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ABTVisionPrelabelAdapter=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
const MAX_FRAMES=30,MAX_MARKS=12000,MAX_PER_FRAME=500,MAX_PIXELS=40000000,MAX_ID=120;
const text=x=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=MAX_ID;
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
function toTrackingFrames(bundle,{levelId,battleId}={}){
 if(!text(levelId)||!text(battleId))throw new TypeError('必须明确填写 level_id 和 battle_id，禁止跨场景猜测目标身份');
 if(!bundle||bundle.format!=='abt-prelabels-v1'||!Array.isArray(bundle.images)||!bundle.images.length||bundle.images.length>MAX_FRAMES)throw new TypeError('预标注格式无效；最多支持30张图片');
 const seen=new Set();let total=0;
 const frames=bundle.images.map((image,index)=>{
  if(!image||!text(image.file_name)||seen.has(image.file_name)||!Number.isInteger(image.width)||image.width<1||image.width>12000||!Number.isInteger(image.height)||image.height<1||image.height>12000||image.width*image.height>MAX_PIXELS||!Array.isArray(image.boxes)||image.boxes.length>MAX_PER_FRAME)throw new TypeError('第 '+(index+1)+' 张图片的元数据无效或文件名重复');
  seen.add(image.file_name);if(image.time_seconds!=null&&!finite(image.time_seconds,0,86400*365*100))throw new TypeError('视频时间戳无效：'+image.file_name);
  total+=image.boxes.length;if(total>MAX_MARKS)throw new RangeError('预标注框总数超过12000');
  const marks=image.boxes.map((box,j)=>{
   if(!box||!text(box.kind)||!finite(box.x,0,1)||!finite(box.y,0,1)||!finite(box.w,0,1)||!finite(box.h,0,1)||box.w<=0||box.h<=0||box.x+box.w>1.000001||box.y+box.h>1.000001||!finite(box.score,0,1))throw new TypeError('图片 '+image.file_name+' 的第 '+(j+1)+' 个预测框无效');
   return {kind:box.kind,x:Math.min(1,box.x+box.w/2),y:Math.min(1,box.y+box.h/2),score:box.score,source:'onnx_unreviewed_prediction'};
  });
  return {id:'prelabel-'+index+'-'+image.file_name,name:image.file_name,width:image.width,height:image.height,level_id:levelId.trim(),battle_id:battleId.trim(),...(image.time_seconds==null?{}:{timestamp:image.time_seconds}),marks};
 });
 return {frames,source:{kind:'onnx_unreviewed_prediction',model:text(bundle.model)?bundle.model:'unknown',image_count:frames.length,annotation_count:total,truth_eligible:false,requires_human_review:true},limitations:['预测框中心点仅用于生成候选轨迹；框尺寸不参与身份匹配。','模型预测未经过人工复核，不是真值标签，不得直接进入训练真值集。','必须由用户明确提供关卡与战斗标识；缺少时间戳时保留文件输入顺序。','临时 track_id 仅表示本次相邻帧几何关联，不证明是真实同一角色。']};
}
return {MAX_FRAMES,MAX_MARKS,MAX_PER_FRAME,MAX_PIXELS,toTrackingFrames};
});
