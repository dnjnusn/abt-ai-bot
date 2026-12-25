const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('ONNX prelabel page saves and compares model versions on the exact same test set',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ['id="modelVersion"','id="saveEvaluation"','id="compareModels"','id="modelComparison"',"HISTORY_KEY='abt-model-evaluation-history-v1'","function datasetKey()","function renderComparison()","x.dataset_key===key","history.slice(-50)","lastMetrics.dataset_key=lastDatasetKey"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});
test('ONNX prelabel page runs a bounded sequential batch across multiple models',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ['id="batchModels"','id="batchEvaluate"',"models.length>5","files.length>50","for(const model of models)","ort.InferenceSession.create(await model.arrayBuffer()","await predict(files[i])","report.failed_files=[...failures]","localStorage.setItem(HISTORY_KEY,JSON.stringify(history.slice(-50)))","model.name.replace(/\\.onnx$/i,'')","files.map(f=>[f.name,f.size,f.lastModified])"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});
test('ONNX batch evaluation automatically selects and exports the best successful model',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ['id="downloadBestModel"','id="bestModelStatus"','let bestModelFile=null','bestScore=-1','if(results.length&&report.overall.f1>bestScore)',"download(bestModelFile.name,bestModelFile)","function download(name,data,type='application/json')","$('downloadBestModel').disabled=!bestModelFile"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});
test('ONNX prelabel page evaluates predictions against separate COCO or YOLO ground truth',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ['id="groundTruth"','id="evaluate"','id="exportMetrics"','function readGroundTruth(d)','function evaluate(gt,confidenceThreshold=0)','iou_threshold:.5','matched_images:targets.length','row.fp++','counts.get(g.kind).fn++','abt-model-evaluation.json'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});

test('main vision lab imports ONNX boxes as review-only candidates',()=>{
 const html=fs.readFileSync('index.html','utf8');
 for(const snippet of ['id="prelabelImport"',"payload.format!=='abt-prelabels-v1'","x.file_name===imageMeta.name&&x.width===image.naturalWidth&&x.height===image.naturalHeight","source:'onnx'","ONNX预测，用户人工确认","尚未进入战术分析"])assert.ok(html.includes(snippet),'missing '+snippet);
});

test('index.html inline JavaScript parses without syntax errors',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const scripts=html.split('<script>').slice(1).map(x=>x.split('</script>')[0]).filter(x=>x.trim());
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'index.html:inline-script-'+i})));
 const scene=scripts[0].match(/function analyzeScene\(\)\{[\s\S]*?\n\}/)?.[0]||'';
 assert.ok(scene.includes("const byKind={},player=marks.find(m=>m.kind==='player')"),'scene should locate the player before a single aggregation pass');
 assert.ok(!scene.includes('marks.filter'),'scene analysis must not rescan marks by category');
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'index.html:inline-script-'+i})));
});

test('experiment page recommends only exact-match tactics with minimum evidence and risk disclosure',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 for(const id of ['recLevel','recCharacter','recWeapon','recommend','recommendResult'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/l!==level\|\|ch!==character/);assert.match(html,/weapon&&w!==weapon/);
 assert.match(html,/a\.n>=3/);
 assert.match(html,/历史失败\/部分成功占比/);
 assert.match(html,/没有找到完全匹配的实战记录/);
  const scripts=[...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script-'+i})));
});
test('experiment page provides searchable evidence-graded local tactical knowledge base',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 for(const id of ['kbLevel','kbCharacter','kbWeapon','kbSummary','knowledgeResults'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/function renderKnowledge\(\)/);
 assert.match(html,/较多样本候选/);
 assert.match(html,/初步观察/);
 const scripts=[...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script-'+i})));
});
test('experiment page exports a self-contained tactical experiment report',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 const scripts=[...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
 assert.match(html,/id="exportReport"/);
 assert.match(html,/abt-experiment-report\.html/);
 assert.match(html,/Wilson 保守下界/);
 assert.match(html,/奖励字段保留原始文本/);
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script-'+i})));
});
test('experiment page compares actions only within identical level, character and weapon',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 assert.match(html,/id="tacticCompare"/);
 assert.match(html,/filter\(\(\[,a\]\)=>a\.n>=3\)/);
 assert.match(html,/const context=\[r\.level,r\.character,weapon\]\.join\('｜'\)/);
 assert.match(html,/Wilson 保守成功率下界/);
});
test('experiment page links weapon calibration with field results',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 const scripts=[...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
 assert.ok(scripts.length>0,'expected experiment inline script');
 scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script-'+i})));
 for(const id of ['weapon','calibrationStats','save','policy'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/abt-aim-calibration-v1/);
 assert.match(html,/<script src="decision-engine\.js"><\/script>/);
 assert.match(html,/window\.ABTDecision\.summarizeCalibration\(g\.samples,g\)/);
 assert.doesNotMatch(html,/const isOutlier=/);
 assert.match(html,/testGroups\[JSON\.stringify\(\[g\.level,g\.character,g\.weapon\]\)\]/);
 assert.match(html,/MAD相对波动/);
 assert.match(html,/可用于目标筛选/);
 assert.match(html,/暂不用于目标筛选，继续校准/);
});
test('weapon calibration UI exposes portable backup controls',()=>{
 const html=fs.readFileSync('index.html','utf8');
 for(const id of ['saveAimCalibration','exportAimCalibration','importAimCalibration','aimCalibrationFile','calculateAim'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/abt-aim-calibration-v1/);
 assert.match(html,/summarizeCalibration/);
});

test('best batch model exports its own predictions in main-page import format',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 assert.match(html,/id="downloadBestPrelabels"/);
 assert.match(html,/bestModelResults=results\.map/);
 assert.match(html,/format:'abt-prelabels-v1'/);
 assert.match(html,/abt-best-model-prelabels\.json/);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});

test('best model can hand predictions to the main page through local browser storage',()=>{
 const pre=fs.readFileSync('prelabel.html','utf8'),main=fs.readFileSync('index.html','utf8');
 assert.match(pre,/id="sendBestToMain"/);
 assert.match(pre,/abt-pending-best-prelabels-v1/);
 assert.match(pre,/window\.open\('\.\/index\.html','_blank'\)/);
 assert.match(main,/abt-pending-best-prelabels-v1/);
 assert.match(main,/x\.file_name===imageMeta\.name&&x\.width===img\.naturalWidth&&x\.height===img\.naturalHeight/);
 assert.match(main,/逐个人工确认/);
 for(const [file,html] of [['prelabel.html',pre],['index.html',main]]){
  const scripts=[...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
  scripts.forEach((source,i)=>assert.doesNotThrow(()=>new vm.Script(source,{filename:file+':inline-'+i})));
 }
});

test('tactical decision UI attaches calibrated aim angles to ranked targets only',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/aimCalibration=window\.ABTDecision\?\.summarizeCalibration/);
 assert.match(html,/if\(!x\.target\)return/);
 assert.match(html,/校准低弹道/);
 assert.match(html,/简化模型/);
});

test('ONNX predictions preserve confidence scores for correct evaluation ordering and handoff',()=>{const html=fs.readFileSync('prelabel.html','utf8');assert.match(html,/score:b\.score/);assert.match(html,/sort\(\(a,b\)=>\(b\.score\|\|0\)-\(a\.score\|\|0\)\)/);assert.match(html,/AI预标注 confidence=/);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));});

test('experiment review breaks AI feedback down by recommendation and actual outcomes',()=>{const html=fs.readFileSync('experiment.html','utf8');assert.ok(html.includes('byAdvice={}'));assert.ok(html.includes('g.match/g.n'));assert.ok(html.includes('常见实际动作'));assert.ok(html.includes('一致率只表示执行一致，不代表建议有效'));const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline'}));});

test('ONNX prelabel releases screenshot object URLs on both image load outcomes',()=>{const html=fs.readFileSync('prelabel.html','utf8');assert.ok(html.includes('im.onload=()=>{URL.revokeObjectURL(url);ok()}'));assert.ok(html.includes('im.onerror=()=>{URL.revokeObjectURL(url);no(new Error'));assert.ok(!html.includes('URL.revokeObjectURL(url);return{file_name:file.name'));const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline'}));});

test('mission board tracks completion, filters completed items, and autosaves edits',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 for(const snippet of ['id="progressText"','id="progressBar"','id="hideDone"',"$('progressBar').value=total?done/total:0","hideDone=$('hideDone').checked","if(hideDone&&x.done)return","addEventListener('input',scheduleSave)"])assert.ok(html.includes(snippet),'missing '+snippet);
 const render=html.match(/function render\(\)\{[\s\S]*?\n\}/)?.[0]||'';
 assert.equal((render.match(/items\.forEach/g)||[]).length,1,'mission dropdown and task list should share one item pass');
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'mission.html:inline-script'}));
});

test('dataset quality check reports per-class balance and near-duplicate boxes',()=>{
 const html=fs.readFileSync('dataset.html','utf8');
 for(const snippet of ['classCounts=Object.fromEntries(cats.map(k=>[k,0]))','疑似重复框','类别分布：','const seen=new Set();all.forEach(x=>{const key=x.file_name+\'|\'+x.width+\'x\'+x.height;if(seen.has(key))issues.push(\'疑似重复截图：\'+key);else seen.add(key)})','return{all,issues,classCounts}'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'dataset.html:inline-script'}));
});
test('ONNX evaluation exports class-confusion pairs separately from localization errors',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ['confusion={}','const key=truth.boxes[wrong].kind+\' → \'+p.kind','confusion:Object.entries(confusion)','类别混淆：','lastMetrics.confusion.map(x=>x.pair'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});

test('mission review syncs actual execution into experiment database without duplicates',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 for(const snippet of ['id="actualAction"',"const key='abt-field-tests-v1'","predicted:safe(state.items[0]?.action||'',100)","write(key,[...rows,row])","相同记录已存在","backupKey=key+'-backup-v1'"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'mission.html:inline-script'}));
});

test('YOLO packer retains valid background-only images in train/validation split',()=>{
 const html=fs.readFileSync('prepare.html','utf8');
 for(const snippet of ['annotated=entries.filter(([,v])=>v.length),n=entries.length','if(!annotated.length)','Background images:','empty label files to reduce false positives'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=[...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).join('\n');
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prepare.html:inline-script'}));
});

test('ONNX evaluation sweeps confidence thresholds against fixed human labels (regression)',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
  for(const snippet of ['id="thresholdSweep"','function evaluate(gt,confidenceThreshold=0)',"source.boxes.filter(b=>(Number(b.score)||0)>=(typeof confidenceThreshold==='number'?confidenceThreshold:(confidenceThreshold[b.kind]??0)))",'class_threshold_sweep=classRows','suggested_confidence_threshold=best.threshold','当前标注集上的阈值选择'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});

test('mission review captures structured failure causes for strategy analysis',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 for(const snippet of ['id="failure"','瞄准偏差','弹道估计偏差','TNT 连锁判断错误',"state.failure=safe($('failure').value,120)","failure:state.failure","for(const id of ['actualAction','result','failure'])$(id).addEventListener('change',persist)"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'mission.html:inline-script'}));
});

test('experiment failure taxonomy matches mission review categories',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 for(const label of ['弹道估计偏差','目标识别错误','射击时机不当','武器选择不当','队友技能范围/时机不当','结构支撑判断错误'])assert.ok(html.includes('<option>'+label+'</option>'),'missing '+label);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script'}));
});

test('mission sync keeps the selected failure cause instead of overwriting it',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 const match=html.match(/row=stableId\(\{played_at:new Date\(\)\.toISOString\(\),level:state\.level,[^}]+\}/);
 assert.ok(match,'mission database row exists');
 assert.equal((match[0].match(/failure:/g)||[]).length,1,'failure key must occur once');
 assert.ok(match[0].includes('failure:state.failure'),'selected cause is persisted');
 assert.ok(!match[0].includes("failure:''"),'selected cause must not be overwritten by empty value');
});
test('experiment failure options are unique',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 const block=html.match(/<select id="failure">([\s\S]*?)<\/select>/)?.[1]||'';
 const labels=[...block.matchAll(/<option(?: value="[^"]*")?>(.*?)<\/option>/g)].map(x=>x[1]);
 assert.equal(labels.length,new Set(labels).size,'failure labels must not be duplicated');
});

test('experiment analytics shows cause share across failed and partial runs',()=>{const html=fs.readFileSync('experiment.html','utf8');assert.ok(html.includes('failureTotal=Object.values(failures).reduce'));assert.ok(html.includes("Math.round(n/failureTotal*100)"));const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script'}));});

test('ONNX evaluation reports macro F1 and per-class support to expose class imbalance',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ["support:c.tp+c.fn","predictions:c.tp+c.fp","macro:{precision:macro('precision'),recall:macro('recall'),f1:macro('f1'),supported_classes:supported.length}","macro_f1:report.macro.f1","b.macro_f1-a.macro_f1","宏 F1"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});

test('YOLO packer blocks byte-identical screenshots before train/validation split',()=>{
 const html=fs.readFileSync('prepare.html','utf8');
 for(const snippet of ['crypto.subtle.digest(\'SHA-256\'','const hashes=new Map()','prior=hashes.get(hash)','内容完全相同的重复截图','避免训练集/验证集数据泄漏'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=[...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).join('\n');
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prepare.html:inline-script'}));
});

test('model evaluation UI exposes macro F1 and class support in summaries and rankings',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ["pct(lastMetrics.macro.f1)","c.support+' 预测 '+c.predictions","pct(x.macro?.f1||0)","(b.macro?.f1||0)-(a.macro?.f1||0)"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});

test('YOLO packer reports per-class train and validation coverage and warns about missing validation classes',()=>{
 const html=fs.readFileSync('prepare.html','utf8');
 for(const snippet of ["classSplit=classes.map","classesIn[i].forEach(id=>classSplit[id][split]++)","const uncovered=classSplit.filter(x=>!x.val)","Per-class image coverage","验证集缺少类别：","All classes appear in validation."])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prepare.html:inline-script'}));
});

test('per-class confidence sweep and dataset imbalance diagnostics are wired and syntactically valid',()=>{
 const pre=fs.readFileSync('prelabel.html','utf8'),data=fs.readFileSync('dataset.html','utf8');
 for(const snippet of ["confidenceThreshold[b.kind]??0","class_threshold_sweep=classRows","逐类别独立阈值建议","其他类别阈值保持 0.0"])assert.ok(pre.includes(snippet),'missing '+snippet);
 for(const snippet of ["类别样本极少：","类别严重失衡：","populated.at(-1)[1]>=populated[0][1]*10"])assert.ok(data.includes(snippet),'missing '+snippet);
 for(const [name,html] of [["prelabel",pre],["dataset",data]])for(const source of html.split('<script').slice(1).map(x=>x.slice(x.indexOf('>')+1).split('</script>')[0]).filter(x=>x.trim()))assert.doesNotThrow(()=>new vm.Script(source,{filename:name+'.html:inline-script'}));
});

test('mission board can restore its own exported report without losing completion and review state',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 for(const snippet of ["d.schema==='abt-mission-v1'&&Array.isArray(d.items)","done:!!x.done","已恢复任务报告","d.items.filter(x=>x&&typeof x.action==='string')"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'mission.html:inline-script'}));
});
test('experiment page surfaces repeated failure patterns by exact scenario and action',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 for(const snippet of ['id="failureContexts"',"failureGroups={}", "r.level,r.character,r.weapon||'未指定武器',r.action,cause].join('｜')",'filter(([,n])=>n>=2)','重复失败模式'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script'}));
});

test('calibrated ballistic angles are visible in tactical decision results',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.ok(html.includes("(x.aim?'｜'+x.aim:'' )")||html.includes("(x.aim?'｜'+x.aim:'')"));
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'index.html:inline-script'}));
});
test('dataset prelabel import validates format, limits, boxes and reports skipped predictions',()=>{
 const html=fs.readFileSync('dataset.html','utf8');
 for(const snippet of ["payload.format!=='abt-prelabels-v1'","payload.images.length>500","im.boxes.length>5000","b.score>1","跳过无效框","所有 AI 框仍需人工核验"])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'dataset.html:inline-script'}));
});
test('experiment failure display includes the denominator and labels cause shares correctly',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 for(const snippet of ["let attempts=0;rows.forEach","failureTotal+'/'+attempts","占失败记录"])assert.ok(html.includes(snippet),'missing '+snippet);
 const knowledge=html.slice(html.indexOf('function renderKnowledge'),html.indexOf('function kbMetric'));
 assert.ok(!knowledge.includes('rows.filter'),'knowledge view must reuse draw aggregates');
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script'}));
});

test('vision lab exports a guarded normalized game action plan for controller integration',()=>{const html=fs.readFileSync('index.html','utf8');assert.match(html,/id="exportActionPlan"/);assert.match(html,/kind:'game_action_plan'/);assert.match(html,/coordinate_system:'normalized_0_to_1'/);assert.match(html,/automatic_input_enabled:false/);assert.match(html,/requires_confirmation:true/);assert.match(html,/execute:false/);assert.match(html,/stop_if_screenshot_changed:true/)});
test('decision engine validates and indexes marks in one pass',()=>{
 const source=fs.readFileSync('decision-engine.js','utf8');
 assert.match(source,/const byKind=new Map\(\)/);
 assert.match(source,/\(Array\.isArray\(input\)\?input:\[\]\)\.forEach\(m=>\{/);
 assert.match(source,/targets=\[\],hostiles=\[\],tnts=\[\]/);assert.match(source,/distanceCache=new WeakMap\(\)/);assert.match(source,/distanceCache\.get\(m\)/);
 assert.doesNotMatch(source,/const marks=\(Array\.isArray\(input\)\?input:\[\]\)\.filter/);
 assert.doesNotMatch(source,/marks\.push\(m\)/);
 assert.match(source,/for\(const \[kind,items\] of byKind\)/);
 assert.doesNotMatch(source,/\['enemy','shooter','structure','wood','glass'\]\.flatMap\(of\)/);
});
test('prelabel preview resolves source files through a name index',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 assert.match(html,/fileByName=new Map\(files\.map\(f=>\[f\.name,f\]\)\)/);
 assert.match(html,/fileByName\.get\(r\.file_name\)/);
 assert.doesNotMatch(html,/files\.find\(x=>x\.name===r\.file_name\)/);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));
});

test('experiment policy export aggregates failure and recommendation feedback in one pass',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 assert.ok(html.includes("const failureGroups={},feedbackGroups={};rows.forEach(r=>{"));
 assert.ok(!html.includes("const feedbackGroups={};rows.filter(r=>r.level&&r.character&&r.predicted"));
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script'}));
});

test('ONNX evaluation aggregates per-class metrics through a keyed index',()=>{const html=fs.readFileSync('prelabel.html','utf8');assert.match(html,/rowByKind=new Map\(\)/);assert.match(html,/rowByKind\.get\(kind\)/);assert.doesNotMatch(html,/rows\.find\(x=>x\.kind===kind\)/);});
test('experiment calibration grouping validates and aggregates in one pass',()=>{const html=fs.readFileSync('experiment.html','utf8');assert.match(html,/samples\.forEach\(x=>\{if\(!x\|\|typeof x\.character/);assert.doesNotMatch(html,/samples\.filter\(x=>x&&typeof x\.character/);});

test('vision lab finds nearest enemy and resource without sorting full lists',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/if\(m\.kind==='enemy'\|\|m\.kind==='shooter'\)\{const d=dist\(player,m\);if\(!nearest\|\|d<nearest\.d\)nearest=/);
 assert.match(html,/if\(m\.kind==='resource'\)\{const d=dist\(player,m\);if\(!resource\|\|d<resource\.d\)resource=/);
 assert.doesNotMatch(html,/enemies\.map\(\(e,i\)=>\(\{e,i,d:dist\(player,e\)\}\)\)\.sort/);
});
test('mission progress count is accumulated during task rendering',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 assert.match(html,/hasPrevious=false,done=0/);
 assert.match(html,/done\+=!!x\.done/);
 assert.doesNotMatch(html,/items\.reduce\(\(n,x\)=>n\+!!x\.done,0\)/);
});
test('prelabel per-image evaluation only initializes classes present in that image',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 assert.match(html,/imageClasses=new Set\(\)/);
 assert.match(html,/imageClasses\.forEach\(kind=>counts\.set/);
 assert.doesNotMatch(html,/classes=new Set\(\)/);
});

test('prelabel inference progress counts boxes incrementally instead of rescanning results',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 assert.match(html,/let totalBoxes=0/);assert.match(html,/totalBoxes\+=result\.boxes\.length/);
 assert.doesNotMatch(html,/results\.reduce\(\(n,x\)=>n\+x\.boxes\.length,0\)/);
});
test('dataset refresh renders entries and totals boxes in one pass',()=>{
 const html=fs.readFileSync('dataset.html','utf8');
 assert.match(html,/let total=0;\$\('list'\)\.replaceChildren\(\);all\.forEach\(x=>\{total\+=x\.boxes\.length/);
 const refresh=html.slice(html.indexOf('function refresh()'),html.indexOf('function pos('));assert.equal(refresh.includes('all.reduce('),false);
 assert.match(html,/cells=Array\.from\(\{length:400\}/);
});
test('experiment aggregates AI feedback during the primary records pass',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 assert.match(html,/feedback=\{total:0,match:0,success:0,partial:0,fail:0\}/);
 assert.match(html,/if\(r\.predicted\)\{feedback\.total\+\+/);
 assert.doesNotMatch(html,/feedbackRows\.reduce/);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline'}));
});

test('aim calibration persistence catches quota errors and reports failure before claiming save',()=>{const html=fs.readFileSync('index.html','utf8');assert.match(html,/const saveAimSamples=rows=>\{try\{localStorage\.setItem\(aimCalibrationKey,JSON\.stringify\(rows\.slice\(-1000\)\)\);return true\}catch\{return false\}\}/);assert.match(html,/if\(!saveAimSamples\(rows\.slice\(-500\)\)\)\{\$\('aimCalibrationStatus'\)\.textContent='浏览器存储空间不足，校准记录未保存/);assert.match(html,/if\(!saveAimSamples\(rows\)\)throw Error\('浏览器存储空间不足，导入未保存；原有记录未更改'\)/)});
test('aim target selection is linear and does not sort target arrays',()=>{
 const html=fs.readFileSync('index.html','utf8'),start=html.indexOf("$('calculateAim').onclick"),end=html.indexOf("$('decide').onclick",start),block=html.slice(start,end);
 assert.match(block,/window\.ABTDecision\?\.rank\(marks,policy/);assert.match(block,/calibrationUsable=calibrated\?\.usable_for_target_selection===true/);assert.match(block,/selectReachableTarget\(marks,ranked,player,calibrationUsable\?calibrated:speed/);assert.match(html,/aimCalibration\?\.usable_for_target_selection===true/);assert.doesNotMatch(block,/targets\.sort/);
});
test('decision feedback metrics share one aggregation pass',()=>{
 const html=fs.readFileSync('decision-engine.js','utf8'),start=html.indexOf('if(level&&character&&Array.isArray(policy?.feedback_summary))'),end=html.indexOf("action:'AI建议复盘",start),block=html.slice(start,end);
 assert.match(block,/let total=0,matches=0,success=0,partial=0,damage=0/);assert.match(block,/for\(const x of policy\.feedback_summary\)/);assert.doesNotMatch(block,/feedback\.reduce|feedback_summary\.filter/);
});
test('experiment level memory groups use indexed context lookup',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 assert.match(html,/memoryByContext=new Map\(\)/);assert.match(html,/memoryByContext\.get\(key\)/);
 assert.doesNotMatch(html,/acc\.find\(x=>x\.level===g\.level/);
});


test('prelabel preview releases each thumbnail object URL after load or failure',()=>{const html=fs.readFileSync('prelabel.html','utf8');const render=html.slice(html.indexOf('function render()'),html.indexOf('let lastMetrics'));assert.match(render,/const url=URL\.createObjectURL\(f\)/);assert.match(render,/im\.onload=\(\)=>\{URL\.revokeObjectURL\(url\)/);assert.match(render,/im\.onerror=\(\)=>URL\.revokeObjectURL\(url\)/);assert.doesNotMatch(html,/id="view"|\.grid img/);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline-script'}));});


test('vision candidate flood fill reuses the grown mask as its visited map',()=>{
 const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('function scanCandidates()'),end=html.indexOf('function analyzeScene()',start),block=html.slice(start,end);
 assert.match(block,/grown\[p\]!==1/);assert.match(block,/grown\[n\]===1/);assert.doesNotMatch(block,/seen=new Uint8Array/);
});
test('dataset duplicate-box validation uses spatial cells instead of all-pairs scanning',()=>{const html=fs.readFileSync('dataset.html','utf8'),start=html.indexOf('function checkData()'),end=html.indexOf("$('yolo').onclick",start),block=html.slice(start,end);assert.match(block,/length:400/);assert.match(block,/range=b=>/);assert.match(block,/cells\[y\*20\+x\]/);assert.match(block,/new Set/);assert.match(block,/const item=\{b,i:j\}/);assert.doesNotMatch(block,/for\(let k=j\+1;k<im\.boxes\.length;k\+\+\)/);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'dataset.html:inline'}));});
test('dataset duplicate-box validation skips disjoint boxes before IoU math',()=>{
 const html=fs.readFileSync('dataset.html','utf8'),start=html.indexOf('function checkData()'),end=html.indexOf("$('yolo').onclick",start),block=html.slice(start,end);
 assert.match(block,/q\.b\.x>=b\.x\+b\.w\|\|q\.b\.x\+q\.b\.w<=b\.x\|\|q\.b\.y>=b\.y\+b\.h\|\|q\.b\.y\+q\.b\.h<=b\.y/);
 assert.match(block,/inter=ix\*iy/);
});
test('experiment newest-first logs avoid allocating a reversed copy',()=>{
 const html=fs.readFileSync('experiment.html','utf8');
 assert.match(html,/for\(let i=rows\.length-1;i>=0;i--\)/);assert.doesNotMatch(html,/rows\.slice\(\)\.reverse\(\)/);
 const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline'}));
});


test('prelabel NMS rejects non-overlapping boxes before IoU calculation',()=>{const html=fs.readFileSync('prelabel.html','utf8');const nms=html.slice(html.indexOf('function nms('),html.indexOf('async function predict'));assert.match(nms,/x\.x<b\.x\+b\.w&&x\.x\+x\.w>b\.x&&x\.y<b\.y\+b\.h&&x\.y\+x\.h>b\.y&&iou\(x,b\)>limit/);});
test('experiment recommendation scans records once without allocating matched rows',()=>{const html=fs.readFileSync('experiment.html','utf8'),start=html.indexOf("$('recommend').onclick"),end=html.indexOf("$('save').onclick",start),block=html.slice(start,end);assert.match(block,/let matched=0;const actions=\{\};Object\.entries\(contexts\)\.forEach/);assert.match(block,/g\.causes\|\|\{\}/);assert.doesNotMatch(block,/rows\.forEach/);assert.doesNotMatch(block,/rows\.filter/);assert.doesNotMatch(block,/matched\.length/);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script'}));});


test('experiment recommendation reuses draw aggregates and failure causes',()=>{const html=fs.readFileSync('experiment.html','utf8');assert.match(html,/a\.causes\|\|\(a\.causes=\{\}\)/);assert.match(html,/Object\.entries\(contexts\)\.forEach/);const start=html.indexOf("$('recommend').onclick"),end=html.indexOf("$('save').onclick",start),block=html.slice(start,end);assert.doesNotMatch(block,/rows\.forEach/);assert.doesNotMatch(block,/rows\.filter/);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline'}));});
test('prelabel NMS partitions classes and spatially indexes dense candidates',()=>{const html=fs.readFileSync('prelabel.html','utf8'),nms=html.slice(html.indexOf('function nms('),html.indexOf('async function predict'));assert.match(nms,/groups=new Map\(\)/);assert.match(nms,/groups\.get\(b\.kind\)/);assert.match(nms,/cell=\.05,side=21/);assert.match(nms,/g\.boxes\.length===64/);assert.match(nms,/seen=new Set/);assert.match(nms,/seen\.clear\(\)/);assert.doesNotMatch(nms,/const seen=new Set/);});
test('scene analysis avoids duplicate enemy and resource arrays',()=>{const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('function analyzeScene()'),end=html.indexOf("file.addEventListener",start),block=html.slice(start,end);assert.match(block,/player=marks\.find\(m=>m\.kind==='player'\)/);assert.match(block,/enemyIndex\+\+/);assert.match(block,/if\(m\.kind==='resource'\)/);assert.doesNotMatch(block,/enemies=\[\]/);assert.doesNotMatch(block,/\.reduce\(\(best/);});


test('prelabel filters invalid geometry before spatial-grid NMS',()=>{const html=fs.readFileSync('prelabel.html','utf8'),start=html.indexOf('return{file_name:file.name'),end=html.indexOf("$('run').onclick",start),block=html.slice(start,end);assert.match(block,/nms\(boxes\.filter\(b=>b\.w>0&&b\.h>0\),iouLimit\)/);assert.doesNotMatch(block,/nms\(boxes,iouLimit\)\.filter/);});
test('prelabel NMS switches dense classes to spatial-grid candidates',()=>{const html=fs.readFileSync('prelabel.html','utf8'),nms=html.slice(html.indexOf('function nms('),html.indexOf('async function predict'));assert.match(nms,/cell=\.05,side=21/);assert.match(nms,/g\.boxes\.length===64/);assert.match(nms,/g\.grid\[y\*side\+x\]/);assert.match(nms,/new Set/);});
test('vision candidate deduplication uses spatial cells instead of scanning every candidate',()=>{const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('function scanCandidates()'),end=html.indexOf('function analyzeScene()',start),block=html.slice(start,end);assert.match(block,/length:100/);assert.match(block,/cellRange=b=>/);assert.match(block,/cells\[y\*10\+x\]/);assert.match(block,/seen\.clear\(\)/);assert.doesNotMatch(block,/candidates\.some\(a=>/);});
test('vision grayscale scratch buffer uses byte rather than float storage',()=>{const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('function scanCandidates()'),end=html.indexOf('function analyzeScene()',start),block=html.slice(start,end);assert.match(block,/lum=new Uint8Array\(w\*h\)/);assert.doesNotMatch(block,/lum=new Float32Array/);assert.match(block,/edge>19/);});

test('mission renders task lists through fragments and caches hide-done state',()=>{const html=fs.readFileSync('mission.html','utf8'),start=html.indexOf('function render()'),end=html.indexOf('function sync()',start),block=html.slice(start,end);assert.match(block,/hideDone=\$\('hideDone'\)\.checked/);assert.match(block,/options=document\.createDocumentFragment\(\),cards=document\.createDocumentFragment\(\)/);assert.match(block,/action\.append\(options\);tasks\.append\(cards\)/);assert.doesNotMatch(block,/\$\('hideDone'\)\.checked&&x\.done/);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'mission.html:inline'}));});
test('dataset YOLO export uses a cached class index',()=>{const html=fs.readFileSync('dataset.html','utf8'),start=html.indexOf("$('yolo').onclick"),end=html.indexOf("$('export').onclick",start),block=html.slice(start,end);assert.ok(block.includes('classIndex=new Map(cats.map((k,i)=>[k,i]))'));assert.ok(block.includes('classIndex.get(b.kind)'));assert.ok(!block.includes('cats.indexOf(b.kind)'));});
test('decision engine indexes marks with one Map write per category and avoids urgent temp arrays',()=>{const source=fs.readFileSync('decision-engine.js','utf8');assert.match(source,/let group=byKind\.get\(m\.kind\);if\(group\)group\.push\(m\);else byKind\.set\(m\.kind,\[m\]\)/);assert.match(source,/if\(player\)for\(const kind of \['danger','projectile'\]\)for\(const m of of\(kind\)\)/);assert.doesNotMatch(source,/\['danger','projectile'\]\.flatMap\(of\)/);});

test('dataset COCO export caches category ids instead of searching per box',()=>{const html=fs.readFileSync('dataset.html','utf8'),start=html.indexOf("$('export').onclick"),end=html.indexOf("$('prelabelFile').onchange",start),block=html.slice(start,end);assert.ok(block.includes('classIndex=new Map(cats.map((name,i)=>[name,i+1]))'));assert.ok(block.includes('classIndex.get(b.kind)||0'));assert.ok(!block.includes('cats.indexOf(b.kind)'));});

test('decision policy selection uses linear best-candidate scans without filter-sort allocations',()=>{const source=fs.readFileSync('decision-engine.js','utf8');assert.match(source,/for\(const x of policy\.policies\)/);assert.match(source,/recommended_actions\.reduce\(\(best,a\)=>/);assert.match(source,/for\(const x of policy\.feedback_summary\)/);assert.doesNotMatch(source,/policy\.policies\.filter\([\s\S]*?\.sort\(/);assert.doesNotMatch(source,/recommended_actions\.filter\([\s\S]*?\.sort\(/);assert.doesNotMatch(source,/feedback_summary\.filter\(/);});

test('prelabel evaluation indexes ground-truth boxes spatially before IoU matching',()=>{const html=fs.readFileSync('prelabel.html','utf8'),start=html.indexOf('function evaluate(gt,confidenceThreshold=0){'),end=html.indexOf('function datasetKey()',start),block=html.slice(start,end);assert.match(block,/length:400/);assert.match(block,/range=b=>/);assert.match(block,/grid\[y\*20\+x\]\.push\(i\)/);assert.match(block,/seen\.clear\(\)/);assert.match(block,/if\(v>wrongIou\)\{wrongIou=v;wrong=i\}/);assert.match(block,/if\(g\.kind===p\.kind&&v>score\)/);assert.doesNotMatch(block,/truth\.boxes\.forEach\(\(g,i\)=>\{if\(used\.has\(i\)\)return/);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inline'}));});

test('decision spatial index exposes allocation-free boolean proximity checks',()=>{
 const source=fs.readFileSync('decision-engine.js','utf8');
 assert.match(source,/query\.has=\(m,skip=-1\)/);
 assert.match(source,/hostileNear\.has\(a,i\)/);
 assert.match(source,/hostileNear\.has\(p\)/);
});

test('Vision Lab draws a calibrated low-arc trajectory over the screenshot',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/aimPath=window\.ABTDecision\.sampleBallisticTrajectory/);
 assert.match(html,/截图已叠加低弹道轨迹/);
 assert.match(html,/if\(aimPath\?\.length>1\)/);
});

test('mission board handles local storage quota failures without breaking the UI',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 assert.match(html,/保存失败：浏览器存储空间不足或权限受限/);
 assert.match(html,/自动保存失败：请导出报告后清理浏览器存储/);
 assert.match(html,/const save=\(\)=>\{try\{write\(KEY,state\)/);
});

test('aim solver selects the highest-ranked reachable tactical target instead of the nearest mark',()=>{
 const html=fs.readFileSync('index.html','utf8'),start=html.indexOf("$('calculateAim').onclick"),end=html.indexOf("$('decide').onclick",start),block=html.slice(start,end);
 assert.match(block,/window\.ABTDecision\?\.rank\(marks,policy/);
 assert.match(block,/selectReachableTarget\(marks,ranked,player,calibrationUsable\?calibrated:speed/);
 assert.match(block,/if\(ranked\[0\]\?\.priority===0\)/);
 assert.match(block,/战术优先目标/);
 assert.doesNotMatch(block,/marks\.reduce\(\(best,m\)/);
 const source=html.split('<script>')[1].split('</script>')[0];
 assert.doesNotThrow(()=>new vm.Script(source,{filename:'index.html:inline-script'}));
});
test('ballistic overlay is cleared when screenshot or marks are reset',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/image=img;marks=\[\];candidates=\[\];aimPath=null/);
 assert.match(html,/\$\('clear'\)\.onclick=\(\)=>\{marks=\[\];aimPath=null/);
 assert.match(html,/\$\('undo'\)\.onclick=\(\)=>\{marks\.pop\(\);aimPath=null/);
});

test('dataset import deduplicates boxes through a spatial hash, not a full-array scan',()=>{
 const html=fs.readFileSync('dataset.html','utf8');
 assert.match(html,/const cell=\.002,index=new Map\(\)/);
 assert.match(html,/for\(let y=cy-1;y<=cy\+1&&!exists;y\+\+\)for\(let x=cx-1;x<=cx\+1&&!exists;x\+\+\)/);
 assert.match(html,/Math\.abs\(prior\.x-b\.x\)<cell&&Math\.abs\(prior\.y-b\.y\)<cell/);
 assert.doesNotMatch(html,/target\.boxes\.some\(x=>x\.kind===b\.kind/);
});

test('adding or importing a mark invalidates the previous ballistic overlay',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/aimPath=null;marks\.push\(\{kind:\$\('kind'\)/);
 assert.match(html,/aimPath=null;marks=data\.marks\.filter/);
});
test('dataset spatial index is initialized once before iterating imported boxes',()=>{
 const html=fs.readFileSync('dataset.html','utf8');
 const init=html.indexOf('const cell=.002,index=new Map()'),loop=html.indexOf('for(const b of im.boxes)',init);
 assert.ok(init>=0&&loop>init);
 assert.equal(html.indexOf('const cell=.002,index=new Map()',loop),-1);
});

test('Vision Lab delegates ranked reachable target selection to the shared decision engine',()=>{
 const html=fs.readFileSync('index.html','utf8'),start=html.indexOf("$('calculateAim').onclick"),end=html.indexOf("$('decide').onclick",start),block=html.slice(start,end);
 assert.match(block,/selectReachableTarget\(marks,ranked,player,calibrationUsable\?calibrated:speed/);
 assert.doesNotMatch(block,/marks\.find\(m=>\['enemy','shooter','tnt'\]/);
 const engine=fs.readFileSync('decision-engine.js','utf8');
 assert.match(engine,/function selectReachableTarget/);
 assert.match(engine,/module\.exports=.*selectReachableTarget/);
});

test('mission decision imports merge tasks without overwriting completed work',()=>{
 const html=fs.readFileSync('mission.html','utf8'),start=html.indexOf('function mergeItems('),end=html.indexOf('function render()',start);
 assert.ok(start>=0&&end>start);
 const source=html.slice(start,end).replace(/function mergeItems\([\s\S]*?\n\}/,'');
 const safe=(v,max=300)=>String(v??'').slice(0,max);
 const mergeSource=html.slice(start,end);
 const merge=vm.runInNewContext(mergeSource+'; mergeItems',{safe,stableId:(record,prefix)=>({...record,id:record.id||prefix+'-test-'+Math.random()})});
 const existing=[{action:'攻击射手',reason:'优先压制',done:true}],incoming=[{action:'攻击射手',reason:'优先压制'},{action:'检查 TNT',reason:'确认爆炸范围'}];
 const result=merge(existing,incoming);
 assert.equal(result.added,1);
 assert.equal(result.items.length,2);
 assert.equal(result.items[0].done,true);
 assert.equal(result.items[1].action,'检查 TNT');
});

test('action plan validates coordinates and never enables automatic input',()=>{
 const api=require('../action-plan');
 const plan=api.create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',control_mode:'manual_confirmation_required',screen:{coordinate_system:'normalized_0_to_1'},safety:{automatic_input_enabled:false},actions:[{sequence:1,type:'tap_target',label:'攻击射手',priority:1,target:{x:.4,y:.6},requires_confirmation:true,execute:false}]});
 assert.equal(api.validate(plan).actions.length,1);
 assert.deepEqual(api.toViewport(plan.actions[0],{left:10,top:20,width:200,height:100}),{x:90,y:80});
 assert.throws(()=>api.toViewport(plan.actions[0],{left:0,top:0,width:0,height:100}),/viewport/);
 assert.throws(()=>api.validate({...plan,actions:[{...plan.actions[0],target:{x:1.2,y:.5}}]}),/coordinates/);
 assert.throws(()=>api.validate({...plan,safety:{automatic_input_enabled:true}}),/automatic input/);
});

test('controller adapter compiles only fresh, validated manual actions',()=>{
 const api=require('../action-plan');
 const plan=api.create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:'2026-12-25T00:00:00.000Z',control_mode:'manual_confirmation_required',screen:{coordinate_system:'normalized_0_to_1'},safety:{automatic_input_enabled:false},actions:[{sequence:1,type:'tap_target',label:'攻击射手',priority:1,target:{x:.4,y:.6},requires_confirmation:true,execute:false}]});
 const steps=api.compile(plan,{left:10,top:20,width:200,height:100},Date.parse('2026-12-25T00:00:05.000Z'));
 assert.deepEqual(steps[0].point,{x:90,y:80});
 assert.equal(steps[0].requires_confirmation,true);
 assert.equal(steps[0].execute,false);
 assert.throws(()=>api.compile(plan,{left:0,top:0,width:100,height:100},Date.parse('2026-12-25T00:01:00.000Z')),/stale/);
 assert.throws(()=>api.compile(plan,{left:0,top:0,width:0,height:100},Date.parse('2026-12-25T00:00:05.000Z')),/viewport/);
});

test('mission accepts action plans as manual checklist items only',()=>{
 const html=fs.readFileSync('mission.html','utf8');
 assert.match(html,/d\.kind==='game_action_plan'/);
 assert.match(html,/没有执行任何游戏操作/);
 assert.match(html,/window\.ABTActionPlan\.validate\(d\)/);
});

test('decision engine applies only exact-context validated empirical priority evidence',()=>{
 const engine=fs.readFileSync('decision-engine.js','utf8');
 assert.match(engine,/p\.status!=='validated_candidate'/);
 assert.match(engine,/p\.tests<5/);
 assert.match(engine,/p\.conservative_success_rate/);
 assert.match(engine,/p\.level!==level/);
});

test('controller session requires fresh frames and explicit per-action confirmation',()=>{
 const api=require('../controller-session');
 const plan=require('../action-plan').create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:'2026-12-25T00:00:00.000Z',control_mode:'manual_confirmation_required',screen:{coordinate_system:'normalized_0_to_1'},safety:{automatic_input_enabled:false},actions:[{sequence:1,type:'tap_target',label:'攻击目标',priority:1,target:{x:.5,y:.5},requires_confirmation:true,execute:false}]});
 const now=Date.parse('2026-12-25T00:00:05.000Z'),s=api.create(plan,{left:0,top:0,width:200,height:100},now);
 assert.throws(()=>api.propose(s,now-2000,now),/stale/);
 const p=api.propose(s,now,now,1500,'frame-a');assert.equal(p.point.x,100);assert.equal(p.execute,false);
 assert.throws(()=>api.confirm(s,1,false,'frame-a',now),/confirmation/);
 assert.equal(api.confirm(s,1,true,'frame-a',now).execute,false);
 assert.equal(api.report(s,1,'succeeded').status,'completed');
});
test('controller session pauses after uncertain outcomes and supports safe abort',()=>{
 const api=require('../controller-session');
 const plan=require('../action-plan').create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:'2026-12-25T00:00:00.000Z',control_mode:'manual_confirmation_required',screen:{coordinate_system:'normalized_0_to_1'},safety:{automatic_input_enabled:false},actions:[{sequence:1,type:'tap_target',label:'攻击目标',priority:1,target:{x:.5,y:.5},requires_confirmation:true,execute:false},{sequence:2,type:'tap_target',label:'第二目标',priority:2,target:{x:.7,y:.5},requires_confirmation:true,execute:false}]});
 const now=Date.parse('2026-12-25T00:00:05.000Z'),s=api.create(plan,{left:0,top:0,width:200,height:100},now);
 api.propose(s,now,now,1500,'frame-a');api.confirm(s,1,true,'frame-a',now);assert.equal(api.report(s,1,'failed').status,'paused');
 assert.throws(()=>api.propose(s,now,now),/ready/);
 api.resume(s);assert.equal(api.propose(s,now,now,1500,'frame-b').sequence,2);
 assert.equal(api.abort(s).status,'aborted');assert.equal(s.pending,null);
});

test('controller session invalidates confirmation when the game frame changes',()=>{
 const api=require('../controller-session');
 const plan=require('../action-plan').create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:'2026-12-25T00:00:00.000Z',control_mode:'manual_confirmation_required',screen:{coordinate_system:'normalized_0_to_1'},safety:{automatic_input_enabled:false},actions:[{sequence:1,type:'tap_target',label:'攻击目标',priority:1,target:{x:.5,y:.5},requires_confirmation:true,execute:false}]});
 const now=Date.parse('2026-12-25T00:00:05.000Z'),s=api.create(plan,{left:0,top:0,width:200,height:100},now);
 api.propose(s,now,now,1500,'scene-1');
 assert.throws(()=>api.confirm(s,1,true,'scene-2',now),/frame changed/);
 assert.equal(api.status(s).status,'paused');
 assert.equal(api.status(s).pending_sequence,null);
});

test('vision evidence keeps manual marks and filters low-confidence model proposals',()=>{
 const api=require('../vision-evidence');
 const result=api.prepare([{kind:'enemy',x:.5,y:.5},{kind:'enemy',x:.6,y:.5,source:'onnx',confidence:.4},{kind:'tnt',x:.7,y:.5,source:'onnx',confidence:.9},{kind:'enemy',x:2,y:.5,source:'model',confidence:.99}]);
 assert.equal(result.length,2);assert.equal(result[0].evidence,'manual_or_imported');assert.equal(result[1].kind,'tnt');
});
test('vision fusion requires independent fresh frames and spatial agreement',()=>{
 const api=require('../vision-evidence'),now=10000;
 const frames=[
  {id:'a',timestamp:9900,detections:[{kind:'enemy',x:.5,y:.5,source:'onnx',confidence:.9}]},
  {id:'b',timestamp:9950,detections:[{kind:'enemy',x:.51,y:.5,source:'onnx',confidence:.8}]},
  {id:'c',timestamp:9960,detections:[{kind:'tnt',x:.8,y:.5,source:'onnx',confidence:.95}]},
  {id:'old',timestamp:1000,detections:[{kind:'enemy',x:.5,y:.5,source:'onnx',confidence:.99}]}
 ];
 const result=api.fuse(frames,{now,minFrames:2});
 assert.equal(result.length,1);assert.equal(result[0].kind,'enemy');assert.equal(result[0].evidence_count,2);assert.ok(result[0].x>.5&&result[0].x<.51);
});
test('vision fusion rejects duplicate frame IDs and weak detections',()=>{
 const api=require('../vision-evidence'),frame={id:'same',timestamp:9900,detections:[{kind:'enemy',x:.5,y:.5,source:'model',confidence:.9}]};
 assert.deepEqual(api.fuse([frame,frame],{now:10000}),[]);
 assert.deepEqual(api.fuse([{...frame,detections:[{...frame.detections[0],confidence:.2}]}],{now:10000,minFrames:1}),[]);
});

test('vision association preserves inside and outside gate behavior with squared distance',()=>{
 const api=require('../vision-evidence'),now=10000;
 const atLimit=[{id:'a',timestamp:9900,detections:[{kind:'enemy',x:.5,y:.5,source:'onnx',confidence:.9}]},{id:'b',timestamp:9950,detections:[{kind:'enemy',x:.544,y:.5,source:'onnx',confidence:.9}]}];
 const outside=[atLimit[0],{...atLimit[1],detections:[{kind:'enemy',x:.546,y:.5,source:'onnx',confidence:.9}]}];
 assert.equal(api.fuse(atLimit,{now,minFrames:1,radius:.045}).length,1);
 assert.equal(api.fuse(outside,{now,minFrames:1,radius:.045}).length,2);
});
test('vision fusion uses weighted centroids when matching a third frame',()=>{
 const api=require('../vision-evidence'),now=10000;
 const scores=[.8,.9,1],frames=['a','b','c'].map((id,i)=>({id,timestamp:9900+i*20,detections:[{kind:'enemy',x:.5+i*.01,y:.5,source:'onnx',confidence:scores[i]}]}));
 const result=api.fuse(frames,{now,minFrames:3,radius:.05});
 assert.equal(result.length,1);assert.equal(result[0].evidence_count,3);assert.ok(result[0].x>.5&&result[0].x<.52);assert.equal(result[0].confidence,.9074);
});

test('vision fusion uses spatial indexing and keeps separate nearby targets',()=>{
 const api=require('../vision-evidence'),now=20000;
 const frames=[0,1].map(i=>({id:'f'+i,timestamp:now-20+i,detections:Array.from({length:300},(_,n)=>({kind:'enemy',x:.05+(n%20)*.045+(i*.001),y:.05+Math.floor(n/20)*.06,source:'onnx',confidence:.9}))}));
 const result=api.fuse(frames,{now,minFrames:2,radius:.02});
 assert.equal(result.length,300);assert.ok(result.every(x=>x.evidence_count===2));
});
test('vision analysis feeds stable detections into tactical ranking without enabling input',()=>{
 const api=require('../vision-evidence'),now=30000;
 const frames=[0,1].map(i=>({id:'scene'+i,timestamp:now-10+i,detections:[{kind:'enemy',x:.8,y:.5,source:'onnx',confidence:.95},{kind:'player',x:.2,y:.5,source:'onnx',confidence:.99}]}));
 const result=api.analyze(frames,null,{}, {now,minFrames:2});
 assert.equal(result.summary.stable_targets,2);assert.ok(result.decisions.some(x=>x.action==='攻击敌方目标'));
 assert.equal(result.summary.automatic_input_enabled,false);assert.equal(result.summary.manual_confirmation_required,true);
});

test('vision tracks follow gradual movement across spatial hash cells',()=>{
 const api=require('../vision-evidence'),now=40000;
 const frames=Array.from({length:6},(_,i)=>({id:'move'+i,timestamp:now-20+i,detections:[{kind:'enemy',x:.2+i*.025,y:.5,source:'onnx',confidence:.9}]}));
 const result=api.fuse(frames,{now,minFrames:6,radius:.04});
 assert.equal(result.length,1);assert.equal(result[0].evidence_count,6);assert.ok(result[0].x>.25);
});

test('vision evidence compiles ranked multi-frame targets into a safe action plan',()=>{
 const vision=require('../vision-evidence'),planEngine=require('../action-plan'),now=50000;
 const frames=[0,1].map(i=>({id:'plan'+i,timestamp:now-5+i,detections:[
  {kind:'player',x:.2,y:.5,source:'onnx',confidence:.99},
  {kind:'enemy',x:.8,y:.5,source:'onnx',confidence:.95}
 ]}));
 const plan=vision.toActionPlan(frames,null,{}, {now,minFrames:2});
 assert.equal(plan.kind,'game_action_plan');assert.equal(plan.safety.automatic_input_enabled,false);
 assert.ok(plan.actions.some(a=>a.label==='攻击敌方目标'));
 assert.ok(plan.actions.every(a=>a.execute===false&&a.requires_confirmation===true));
 const compiled=planEngine.compile(plan,{left:0,top:0,width:1000,height:500},now);
 assert.ok(compiled.every(a=>a.execute===false&&a.point.x>=0&&a.point.x<=1000));
});
test('vision action-plan bridge excludes untargeted knowledge and audit advice',()=>{
 const vision=require('../vision-evidence'),now=60000;
 const frames=[0,1].map(i=>({id:'audit'+i,timestamp:now-2+i,detections:[{kind:'enemy',x:.7,y:.4,source:'onnx',confidence:.9}]}));
 const plan=vision.toActionPlan(frames,null,{knowledge:{records:[{title:'guide',url:'https://example.org',topics:['characters'] }]}},{now,minFrames:2});
 assert.ok(plan.actions.every(a=>a.target&&Number.isFinite(a.target.x)));
 assert.ok(!plan.actions.some(a=>a.label.includes('查看相关知识资料')));
});

test('controller rejects invalid freshness windows instead of bypassing frame expiry',()=>{
 const controller=require('../controller-session'),now=70000;
 const plan=require('../action-plan').create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:new Date(now).toISOString(),control_mode:'manual_confirmation_required',safety:{automatic_input_enabled:false},screen:{coordinate_system:'normalized_0_to_1'},actions:[{sequence:1,type:'tap_candidate',label:'测试动作',priority:1,target:{x:.5,y:.5},execute:false,requires_confirmation:true}]});
 const session=controller.create(plan,{left:0,top:0,width:100,height:100},now);
 controller.propose(session,now,now,1000,'frame-a');
 controller.confirm(session,1,true,'frame-a',now,1000);
 const second=controller.create(plan,{left:0,top:0,width:100,height:100},now);
 controller.propose(second,now,now,1000,'frame-b');
 assert.throws(()=>controller.confirm(second,1,true,'frame-b',now,NaN),/frame changed or expired/);
 assert.equal(second.status,'paused');
});

test('bounded vision pipeline turns incoming frames into plans without replaying history',()=>{
 const vision=require('../vision-evidence'),now=80000,pipeline=vision.createPipeline({maxFrames:3,minFrames:2,maxAgeMs:1000});
 const make=i=>({id:'live-'+i,timestamp:now+i,detections:[{kind:'enemy',x:.75+i*.001,y:.5,source:'onnx',confidence:.95},{kind:'player',x:.2,y:.5,source:'onnx',confidence:.99}]});
 assert.equal(pipeline.push(make(0),null,{},now).summary.stable_targets,0);
 assert.equal(pipeline.push(make(1),null,{},now+1).summary.stable_targets,2);
 const plan=pipeline.plan(null,{},now+1);
 assert.ok(plan.actions.some(a=>a.label==='攻击敌方目标'));
 assert.ok(plan.actions.every(a=>a.execute===false&&a.requires_confirmation===true));
 pipeline.push(make(2),null,{},now+2);pipeline.push(make(3),null,{},now+3);
 assert.deepEqual(pipeline.status().frame_ids,['live-1','live-2','live-3']);
 assert.equal(pipeline.status().buffered_frames,3);
 assert.throws(()=>pipeline.push(make(3),null,{},now+4),/duplicate pipeline frame/);
 assert.throws(()=>pipeline.push({...make(4),timestamp:now-2000},null,{},now+4),/stale pipeline frame/);
 assert.equal(pipeline.reset().buffered_frames,0);
});
test('vision fusion is invariant to detection ordering within each frame',()=>{
 const {fuse}=require('../vision-evidence'),now=91000;
 const frames=Array.from({length:3},(_,i)=>({id:'perm-'+i,timestamp:now-20+i,detections:[
  {kind:'enemy',x:.31+i*.002,y:.5,source:'onnx',confidence:.91},
  {kind:'enemy',x:.72+i*.002,y:.5,source:'onnx',confidence:.95},
  {kind:'shooter',x:.55+i*.002,y:.3,source:'onnx',confidence:.88},
  {kind:'player',x:.08,y:.8,source:'onnx',confidence:.99}
 ]}));
 const expected=fuse(frames,{now,minFrames:3,radius:.04});
 const reversed=fuse(frames.map(f=>({...f,detections:f.detections.slice().reverse()})),{now,minFrames:3,radius:.04});
 assert.deepEqual(reversed,expected);
 assert.equal(expected.length,4);
});

test('vision fusion partitions spatial buckets by detection kind',()=>{
 const api=require('../vision-evidence'),now=130000;
 const frames=[0,1].map(i=>({id:'mixed-'+i,timestamp:now+i,detections:[
  {kind:'enemy',x:.5+i*.002,y:.5,source:'onnx',confidence:.9},
  {kind:'shooter',x:.5+i*.002,y:.5,source:'onnx',confidence:.9},
  {kind:'tnt',x:.5+i*.002,y:.5,source:'onnx',confidence:.9}
 ]}));
 const result=api.fuse(frames,{now:now+1,minFrames:2,radius:.03});
 assert.deepEqual(result.map(x=>x.kind).sort(),['enemy','shooter','tnt']);
 assert.ok(result.every(x=>x.evidence_count===2));
});


test('vision fusion keeps numeric per-kind grid keys collision-free across cells',()=>{
 const api=require('../vision-evidence'),now=131000;
 const frames=[0,1].map(i=>({id:'grid-'+i,timestamp:now+i,detections:[
  {kind:'enemy',x:.08+i*.001,y:.12,source:'onnx',confidence:.9},
  {kind:'enemy',x:.88+i*.001,y:.92,source:'onnx',confidence:.9},
  {kind:'shooter',x:.08+i*.001,y:.12,source:'onnx',confidence:.9}
 ]}));
 const result=api.fuse(frames,{now:now+1,minFrames:2,radius:.04});
 assert.equal(result.length,3);
 assert.deepEqual(result.map(x=>x.kind).sort(),['enemy','enemy','shooter']);
 assert.ok(result.every(x=>x.evidence_count===2));
});

test('vision preparation filters and normalizes marks in one stable pass',()=>{
 const {prepare}=require('../vision-evidence');
 const input=[null,{kind:'enemy',x:.2,y:.3,source:'manual'},{kind:'enemy',x:1.1,y:.3,source:'onnx',confidence:.99},{kind:'enemy',x:.4,y:.5,source:'onnx',confidence:.2},{kind:'enemy',x:.6,y:.7,source:'onnx',confidence:1.2}];
 const result=prepare(input,{minConfidence:.6});
 assert.equal(result.length,2);
 assert.equal(result[0].evidence,'manual_or_imported');
 assert.equal(result[0].confidence,1);
 assert.equal(result[1].confidence,1);
 assert.equal(result[1].evidence,'model_candidate');
});
test('pausing a controller session cancels an unconfirmed proposal and allows safe resume',()=>{
 const controller=require('../controller-session'),now=99000,plan=require('../action-plan').create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:new Date(now).toISOString(),control_mode:'manual_confirmation_required',safety:{automatic_input_enabled:false},screen:{coordinate_system:'normalized_0_to_1'},actions:[{sequence:1,type:'tap_candidate',label:'检查目标',priority:1,target:{x:.5,y:.5},execute:false,requires_confirmation:true}]});
 const session=controller.create(plan,{left:0,top:0,width:100,height:100},now);
 controller.propose(session,now,now,1000,'frame-before-pause');
 assert.equal(controller.pause(session).pending_sequence,null);
 assert.equal(session.pending,null);
 assert.equal(controller.resume(session).status,'ready');
 const next=controller.propose(session,now,now,1000,'fresh-frame');
 assert.equal(next.frame_id,'fresh-frame');
 assert.equal(next.requires_confirmation,true);
 assert.equal(next.execute,false);
});
test('vision pipeline rejects invalid configuration at construction time',()=>{
 const {createPipeline}=require('../vision-evidence');
 for(const options of [{minFrames:0},{minFrames:6,maxFrames:5},{radius:0},{minConfidence:1.1},{maxFrames:31},{maxAgeMs:0}])assert.throws(()=>createPipeline(options),/invalid pipeline limits/);
 assert.equal(createPipeline({maxFrames:4,minFrames:4,radius:.03,minConfidence:.8}).status().max_frames,4);
});

test('vision tracking indexes fast-moving tracks at their predicted position',()=>{
 const api=require('../vision-evidence'),now=125000;
 const frames=[
  {id:'dash-a',timestamp:now,detections:[{kind:'enemy',x:.2,y:.5,source:'onnx',confidence:.9}]},
  {id:'dash-b',timestamp:now+16,detections:[{kind:'enemy',x:.225,y:.5,source:'onnx',confidence:.9}]},
  {id:'dash-c',timestamp:now+64,detections:[{kind:'enemy',x:.34,y:.5,source:'onnx',confidence:.9}]}
 ];
 const tracks=api.fuse(frames,{now:now+64,minFrames:3,radius:.03});
 assert.equal(tracks.length,1);assert.equal(tracks[0].evidence_count,3);
});
test('vision tracking predicts short-term motion across a missed spatial gate',()=>{
 const api=require('../vision-evidence'),now=120000;
 const frames=[
  {id:'fast-a',timestamp:now,detections:[{kind:'enemy',x:.2,y:.5,source:'onnx',confidence:.9}]},
  {id:'fast-b',timestamp:now+16,detections:[{kind:'enemy',x:.22,y:.5,source:'onnx',confidence:.9}]},
  {id:'fast-c',timestamp:now+48,detections:[{kind:'enemy',x:.28,y:.5,source:'onnx',confidence:.9}]}
 ];
 const tracks=api.fuse(frames,{now:now+48,minFrames:3,radius:.03});
 assert.equal(tracks.length,1);
 assert.equal(tracks[0].evidence_count,3);
 assert.ok(tracks[0].x>.23&&tracks[0].x<.25);
});

test('action plan rejects invalid viewports even when a plan has no actions',()=>{
 const api=require('../action-plan');
 const now=Date.now();
 const plan=api.create({project:'ABT AI Bot',schema_version:'1.0',kind:'game_action_plan',created_at:new Date(now).toISOString(),control_mode:'manual_confirmation_required',screen:{coordinate_system:'normalized_0_to_1'},safety:{automatic_input_enabled:false},actions:[]});
 for(const viewport of [{left:NaN,top:0,width:100,height:100},{left:0,top:0,width:Infinity,height:100},{left:0,top:0,width:0,height:100},{left:0,top:0,width:100,height:-1}])assert.throws(()=>api.compile(plan,viewport,now),/viewport/);
 assert.deepEqual(api.compile(plan,{left:0,top:0,width:100,height:100},now),[]);
});

test('experiment save and import use shared typed validators and bounded JSON parsing',()=>{const html=fs.readFileSync('experiment.html','utf8');assert.ok(html.includes('validateForm(row'));assert.ok(html.includes('validateFile(file'));assert.ok(html.includes('parseJson(await file.text()'));assert.ok(html.includes('5*1024*1024'));const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'experiment.html:inline-script'}))});
test('gameplay command center bounds and validates JSON object input before analysis',()=>{const html=fs.readFileSync('gameplay-command-center.html','utf8');for(const snippet of ["parseJson($('state').value,{maxBytes:2*1024*1024})",'游戏状态必须是 JSON 对象','<script src="./data-contracts.js"></script>'])assert.ok(html.includes(snippet),'missing '+snippet);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'gameplay-command-center.html:inline-script'}))});

test('vision archive and advanced lab validate bounded JSON and reject unsafe imports',()=>{const archive=fs.readFileSync('vision-archive.html','utf8'),lab=fs.readFileSync('gameplay-advanced-lab.html','utf8');assert.ok(archive.includes("validateFile(f,{maxBytes:200*1024*1024,extensions:['json']})"));assert.ok(archive.includes("parseJson(await f.text(),{maxBytes:200*1024*1024})"));assert.ok(archive.includes('data-contracts.js'));assert.ok(lab.includes("parseJson($('data').value,{maxBytes:2*1024*1024})"));assert.ok(lab.includes('ABTAdvancedPlay.validateBattle(row)'));for(const [name,html] of [['vision-archive',archive],['gameplay-advanced-lab',lab]]){const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:name+':inline-script'}))}});
test('backup center enforces its documented 10MB JSON file limit through shared contracts',()=>{const html=fs.readFileSync('backup.html','utf8');assert.ok(html.includes("validateFile(file,{maxBytes:10*1024*1024,extensions:['json']})"));assert.ok(html.includes('parseJson(selected,{maxBytes:10*1024*1024})'))});

test('tactical, combat, strategy, packaging and ONNX imports use bounded shared validation',()=>{for(const name of ['tactical-analysis.html','combat-knowledge.html','strategy-lab.html','prepare.html','prelabel.html'])assert.ok(fs.readFileSync(name,'utf8').includes('data-contracts.js'),name);assert.ok(fs.readFileSync('tactical-analysis.html','utf8').includes("parse('marks','array')"));assert.ok(fs.readFileSync('strategy-lab.html','utf8').includes('parseObject'));assert.ok(fs.readFileSync('prepare.html','utf8').includes('20*1024*1024'));assert.ok(fs.readFileSync('prelabel.html','utf8').includes('readJsonFile'))});

test('Vision Lab user JSON file imports share a bounded file reader',()=>{const html=fs.readFileSync('index.html','utf8');assert.ok(html.includes('readJsonFile=async f'));assert.ok(html.includes('validateFile(f,{maxBytes:10*1024*1024,extensions:[\'json\']})'));for(const source of ['JSON.parse(await f.text())','JSON.parse(await file.text())'])assert.ok(!html.includes(source),source)});

test('main page loads tactical synthesis and battle learning modules after their dependencies',()=>{
 const html=fs.readFileSync('index.html','utf8'),ordered=['vision-evidence.js','vision-sequence.js','structure-analysis.js','target-priority.js','tactical-synthesis.js','game-operations.js','game-battle-log.js','strategy-planner.js','battle-learning-loop.js'];
 const positions=ordered.map(name=>html.indexOf('src="./'+name+'"'));
 assert.ok(positions.every(x=>x>=0),'all integration modules must be loaded');
 assert.deepEqual(positions,[...positions].slice().sort((a,b)=>a-b),'integration scripts must preserve dependency order');
});

test('tactical synthesis workbench is iPad responsive, bounded and manual-confirmation only',()=>{
 const html=fs.readFileSync('tactical-synthesis.html','utf8');
 for(const snippet of ['name="viewport"','@media(max-width:680px)','id="frames"','id="nodes"','id="explosions"','parseJson(raw,{maxBytes:MAX})','window.ABTTacticalSynthesis.synthesize','所有动作都需要人工确认','不会自动点击或控制游戏','URL.revokeObjectURL(url)','id="download"'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'tactical-synthesis.html:inline'}));
 const order=['data-contracts.js','vision-taxonomy.js','decision-engine.js','action-plan.js','vision-evidence.js','vision-sequence.js','vision-prelabel-adapter.js','structure-analysis.js','target-priority.js','tactical-synthesis.js'].map(x=>html.indexOf('src="./'+x+'"'));
 assert.ok(order.every(x=>x>=0));assert.deepEqual(order,order.slice().sort((a,b)=>a-b));
});
test('main dashboard links to the multi-source tactical synthesis workbench',()=>{
 const html=fs.readFileSync('index.html','utf8');assert.ok(html.includes('href="./tactical-synthesis.html"'));
});

test('gameplay workbench supports bounded JSON file import and waits for catalog',()=>{const html=fs.readFileSync('gameplay-workbench.html','utf8');for(const x of ['id="snapshot-file"','file.size>2*1024*1024','await file.text()','ABTGameplayWorkbench.parseAndValidate(raw)','await catalogReady','endsWith(\'.json\')'])assert.ok(html.includes(x),x);const source=html.split('<script>')[1].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'gameplay-workbench.html:inline'}));});

test('ONNX prelabel bounds decoded screenshot dimensions and inference output workload',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ['w>12000','h>12000','w*h>40000000','size>2048','size<64','t.data.length>2000000','shape[1]>100000','count>100000','!Number.isFinite(score)'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>').slice(-1)[0].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:inference'}));
});

test('vision archive retains export object URL briefly for mobile download handoff',()=>{
 const html=fs.readFileSync('vision-archive.html','utf8');assert.ok(html.includes('setTimeout(()=>URL.revokeObjectURL(a.href),1500)'));assert.ok(!html.includes('a.click();URL.revokeObjectURL(a.href)'));
});

test('tactical workbench loads sequence tracker and accepts bounded annotation frames',()=>{
 const html=fs.readFileSync('tactical-synthesis.html','utf8');
 for(const x of ['vision-sequence.js','id="annotationFrames"','prelabels,structureNodes','身份轨迹','所有输入合计不超过 2 MB'])assert.ok(html.includes(x),x);
 const sw=fs.readFileSync('service-worker.js','utf8');assert.ok(sw.includes("'./vision-sequence.js'"));assert.ok(sw.includes('abt-ai-bot-static-v16'));
});

test('batch model comparison previews and exports the best-scoring model rather than the last model',()=>{
 const html=fs.readFileSync('prelabel.html','utf8');
 for(const snippet of ['bestModelFailures=[]','bestModelFailures=[...failures]','results=bestModelResults.map','failures=[...bestModelFailures]','当前预览已切换为最佳模型'])assert.ok(html.includes(snippet),'missing '+snippet);
 const source=html.split('<script>').slice(-1)[0].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'prelabel.html:batch-evaluation'}));
});

test('tactical workbench imports bounded ONNX predictions with explicit battle identity',()=>{
 const html=fs.readFileSync('tactical-synthesis.html','utf8');
 for(const x of ['vision-prelabel-adapter.js','id="prelabels"','parseObject(\'prelabels\')','prelabels,structureNodes','未人工复核','level_id','battle_id'])assert.ok(html.includes(x),x);
 const source=html.split('<script>').slice(-1)[0].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:'tactical-synthesis.html:prelabels'}));
 const sw=fs.readFileSync('service-worker.js','utf8');assert.ok(sw.includes("'./vision-prelabel-adapter.js'"));assert.ok(sw.includes('abt-ai-bot-static-v16'));
 const audit=fs.readFileSync('scripts/release-audit.js','utf8');assert.ok(audit.includes("'vision-prelabel-adapter.js'"));assert.ok(audit.includes("'tactical-synthesis.html'"));
});

test('best ONNX model can be handed directly to tactical synthesis with explicit scene IDs',()=>{
 const pre=fs.readFileSync('prelabel.html','utf8'),workbench=fs.readFileSync('tactical-synthesis.html','utf8');
 for(const snippet of ['id="tacticalLevelId"','id="tacticalBattleId"','id="sendBestToTactical"','abt-pending-tactical-prelabels-v1','bestModelResults.length>30','boxCount>12000',"window.open('./tactical-synthesis.html','_blank')"])assert.ok(pre.includes(snippet),snippet);
 for(const snippet of ['abt-pending-tactical-prelabels-v1','parseJson(raw,{maxBytes:MAX})','已载入来自 ONNX 实验室'])assert.ok(workbench.includes(snippet),snippet);
 for(const [name,html] of [['prelabel',pre],['tactical-synthesis',workbench]]){const source=html.split('<script>').slice(-1)[0].split('</script>')[0];assert.doesNotThrow(()=>new vm.Script(source,{filename:name+':handoff'}));}
});

test('batch completion replaces last-model predictions with the best-model preview',()=>{
 const html=fs.readFileSync('prelabel.html','utf8'),start=html.indexOf("$('batchEvaluate').onclick"),end=html.indexOf("$('evaluate').onclick",start),batch=html.slice(start,end);
 assert.ok(start>=0&&end>start);assert.ok(batch.includes('results=bestModelResults.map'));assert.ok(batch.includes('failures=[...bestModelFailures]'));assert.ok(batch.includes('当前预览已切换为最佳模型'));
});

test('release audit requires hardened archive and battle learning modules',()=>{
 const audit=fs.readFileSync('scripts/release-audit.js','utf8'),sw=fs.readFileSync('service-worker.js','utf8');
 for(const asset of ["'vision-archive.js'","'battle-learning-loop.js'"])assert.ok(audit.includes(asset),asset);
 for(const asset of ["'./vision-archive.js'","'./battle-learning-loop.js'"])assert.ok(sw.includes(asset),asset);
});
