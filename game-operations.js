(()=>{'use strict';
const screens={
map:['地图 / 主界面',['领取每日奖励与免费钢铁箱','检查每日任务、活动倒计时和任务门户','检查角色血量、可领取奖励与地图解锁进度']],
battle:['普通关卡 / 战斗',['角色自动向右移动，点按屏幕射击','击破敌人、建筑和金色资源块收集金币与猪','射击金属覆盖物获取能量方块，为 Energonicon 充能','坠落巨石或火力危险临近时评估变形躲避']],
live_event:['每周 Live Event',['确认主题、角色数量限制、优先目标和推荐小队','优先使用 promoted 角色与活动加成小队','检查电池数量；自然恢复约每小时一块，避免用 Gems 补充','每局后核对分数、里程碑、代币和排行榜']],
token_exchange:['Token Exchange',['核对代币余额和奖励清单','优先考虑未拥有角色及稀有奖励','活动结束后检查代币兑换窗口；不要为少量代币默认消耗 Gems']],
challenge_run:['Challenge Run',['查看 7 个联赛等级和当前奖励门槛','选择能稳定完成当前难度的角色组合','在 UTC 周日与周一交界的午夜前检查排名和奖励资格','奖励按官方说明在周日与周一之间的 UTC 午夜发放']],
spark_run:['Spark Run',['确认 Rank 20 且前五名角色已解锁','选择三名输出与耐久互补的角色接力','每日免费次数优先，尽量完成当前难度并解锁下一难度','注意该模式奖励 Spark，不是金币或猪']],
mission_portal:['任务传送门',['先看任务类型和奖励池，按情报 / 调查 / 火力选择角色','有空位时安排不同机器人并行任务','只有缩短时间的收益高于 Pig points 成本时才派猪增援','任务结束后领取所有礼物箱并核对材料']],
daily_quests:['每日任务',['检查全部目标、剩余时间和奖励','把可在同一关卡完成的目标合并执行','优先完成限时、活动代币和稀有资源任务','完成后领取奖励并复核进度']],
war_pass:['War Pass / 赛季通行证',['查看赛季剩余时间、猪收集进度和奖励节点','赛季开始选队前比较各队角色加成；确认后队伍本赛季不能更换','优先完成可顺路累计猪数量的关卡和每日任务','区分免费 War Pass 与付费 Prime Pass，不默认购买付费通行证']],
pig_lab:['Professor Pig 实验室',['查看水晶等级、库存压力和实验室配方','普通至史诗水晶可评估制作更高等级水晶、Energonicons、金币或 Gems','传奇水晶目前不能用于实验室合成，不要误投','每次操作前核对投入与预期产出']],
astrotrain:['Astrotrain 仓库 / 角色维修',['检查所有角色生命值和维修倒计时','优先维修低血量且适合当前活动的主力角色','若游戏出现免费奖励广告，比较广告恢复与等待时间','不默认消耗 Gems 立即维修，维修后复核血量']],
crates:['钢铁箱 / 黄金箱',['先领取每 24 小时一次的免费钢铁箱','核对箱子类型和奖励池','黄金箱或批量开箱可能消耗 Gems，未确认不打开']],
caves:['洞穴 / Plasma 区域',['确认洞穴入口、角色条件和专属目标','优先完成与每日任务或活动重合的目标','收集 Batpigs / Plasma 并复核进度']],
jenga:['Jenga 模式',['检查模式是否解锁和本次奖励','利用额外关卡获取金币与猪','检查每日任务是否要求进入 Jenga']],
plasma_gate:['Plasma 大门',['核对大门需求与当前 Plasma 库存','优先从每日奖励、每日任务和箱子等免费来源补充','达到需求后再确认修复，不为缺口直接购买']],
progression:['地图推进 / 新区域解锁',['优先完成地图上已机械化的关卡节点，逐步清除迷雾并发现新区域','队伍不足时先救援并解锁新角色，再挑战高风险节点','每次推进后检查新开放的地图区域、角色救援点和资源入口']],
character_select:['角色选择 / 小队准备',['先核对关卡目标、角色血量和角色是否适合当前武器需求','活动关卡优先检查 promoted 角色与推荐小队加成','检查配件稀有度与等级、Energonicon 能力及充能状态','没有足够实战数据时不宣称某角色是绝对最优']],
energonicon:['Energonicon 能量与技能',['查看当前已解锁 Energonicon 的能力和稀有度','战斗中射击金属覆盖物，收集 Energon Cubes 为能量槽充能','能量槽发亮后再手动触发对应特殊能力','每局结束记录触发时机与实际收益']],
accessories:['配件 / 稀有度 / 等级管理',['检查配件稀有度颜色：普通白、非普通蓝、稀有绿、史诗紫、传奇金','核对配件等级（Grade）和当前角色装备，不只看稀有度','传奇水晶用于传奇稀有度配件及高等级角色相关升级，不投入普通 Pig Lab 合成','升级前核对材料消耗与目标收益']],
telepod:['Telepod 扫描与角色强化',['扫描 Telepod 可在正常解锁前使用对应角色','扫描也会提升该角色各项属性；已解锁角色再次扫描仍可获得属性提升','角色升级或 Telepod 扫描也会自动补充护甲','先核对设备兼容性与扫描结果，不把扫描当作免费或必需操作']],
teammate:['队友协作 / 感谢奖励',['检查本局是否获得队友帮助','感谢队友会向对方发送消息和礼物','完成后记录礼物是否到账；不要把礼物视为必定即时到账']],
account_backup:['账号进度 / 云存档安全',['在游戏设置中确认已连接正确的 Apple ID（iOS）或 Facebook（iOS / Android）','官方说明游戏进度只连接一种备份方式；切勿随意切换账号','更换设备前确认旧设备进度已同步，再在新设备登录同一账号','不要依赖手动 iCloud 或第三方备份恢复游戏进度']],
unknown:['未知界面',['先识别界面和按钮，不执行猜测性操作','保存截图并补充界面标注，再生成操作建议']]
};
const areas={pig_city:['Pig City',['查看当前地图节点与该区域专属敌人','优先利用角色武器特性处理高价值目标','留意金属覆盖物，命中后收集能量方块为 Energonicon 充能']],cobalt_plateaus:['Cobalt Plateaus',['留意速度 / 慢动作区域及其对瞄准节奏的影响','提前观察坠落障碍和敌方火力，保留变形躲避窗口','优先选择适合当前关卡结构的角色武器']],jungle:['Jungle / Challenge Run 区域',['先确认区域是否已解锁及当前挑战入口','Challenge Run 有 7 个联赛等级，按当前等级准备组合','不为解锁或补充挑战资源默认消耗 Gems']],caves:['Caves / 洞穴',['确认洞穴入口与当前可用角色','关注 Batpigs 等洞穴相关目标与 Plasma 进度','优先合并每日任务、活动任务的目标一起完成']],beach:['Beach / Jenga 区域',['确认 Jenga 模式是否已解锁','检查 Driver、Gunner 和路线障碍','保留 Turbo 用于跨越关键缺口，不要过早耗尽']],other:['其他地图区域',['识别当前区域的特殊目标、障碍和资源','按角色武器、血量和关卡目标选择出战组合','首次遇到新机制先截图记录，验证后再加入策略库']]};
const rarities=['common','uncommon','rare','epic','legendary'];
function planMissionAssignments(missions=[],bots=[],slots=1,active=0){if(!Array.isArray(missions)||!Array.isArray(bots))throw new TypeError('missions and bots must be arrays');const limit=Math.max(0,Math.min(3,Math.floor(Number(slots)||0)-Math.max(0,Math.floor(Number(active)||0))));if(!limit)return [];const clean=(v,max=80)=>String(v??'').trim().slice(0,max),missionRows=[],botRows=[],missionIds=new Set(),botIds=new Set();for(const m of missions.slice(0,30)){const id=clean(m?.id),skill=clean(m?.required_skill,40),duration=Number(m?.duration_minutes),reward=Number(m?.reward_value);if(!id||missionIds.has(id)||!Number.isFinite(duration)||duration<=0||!Number.isFinite(reward)||reward<0||reward>100000)continue;missionIds.add(id);missionRows.push({id,skill,duration,reward,type:clean(m.type,40)})}for(const b of bots.slice(0,30)){const id=clean(b?.id),skills=Array.isArray(b?.skills)?b.skills.map(x=>clean(x,40)):[];if(!id||botIds.has(id)||b?.available===false)continue;botIds.add(id);botRows.push({id,skills})}if(!missionRows.length||!botRows.length)return [];const source=0,missionStart=1,botStart=missionStart+missionRows.length,sink=botStart+botRows.length,size=sink+1,graph=Array.from({length:size},()=>[]),addEdge=(from,to,cost,meta)=>{const forward={to,rev:graph[to].length,cap:1,cost,meta},reverse={to:from,rev:graph[from].length,cap:0,cost:-cost,meta:null};graph[from].push(forward);graph[to].push(reverse);return forward};missionRows.forEach((m,i)=>{addEdge(source,missionStart+i,0);botRows.forEach((b,j)=>{if(m.skill&&!b.skills.includes(m.skill))return;const efficiency=+(m.reward/m.duration).toFixed(4);addEdge(missionStart+i,botStart+j,-efficiency,{mission_id:m.id,mission_type:m.type,required_skill:m.skill,bot_id:b.id,efficiency,reward_value:m.reward,duration_minutes:m.duration})})});botRows.forEach((_,j)=>addEdge(botStart+j,sink,0));for(let flow=0;flow<limit;flow++){const dist=Array(size).fill(Infinity),prevNode=Array(size).fill(-1),prevEdge=Array(size).fill(-1);dist[source]=0;for(let pass=0;pass<size-1;pass++){let changed=false;for(let u=0;u<size;u++){if(!Number.isFinite(dist[u]))continue;for(let k=0;k<graph[u].length;k++){const e=graph[u][k],next=dist[u]+e.cost;if(e.cap&&next<dist[e.to]-1e-12){dist[e.to]=next;prevNode[e.to]=u;prevEdge[e.to]=k;changed=true}}}if(!changed)break}if(!Number.isFinite(dist[sink])||dist[sink]>1e-12)break;for(let v=sink;v!==source;v=prevNode[v]){const u=prevNode[v],e=graph[u][prevEdge[v]];e.cap=0;graph[v][e.rev].cap=1}}const out=[];for(let i=0;i<missionRows.length;i++)for(const e of graph[missionStart+i])if(e.meta&&e.cap===0)out.push(e.meta);out.sort((a,b)=>b.efficiency-a.efficiency||a.duration_minutes-b.duration_minutes||a.mission_id.localeCompare(b.mission_id)||a.bot_id.localeCompare(b.bot_id));return out.map((x,i)=>({...x,slot:i+1}))}
function estimateEventBatteryRecovery(input={},now=Date.now()){const current=Number(input.current_batteries),capacity=Number(input.max_batteries),target=Number(input.target_batteries),interval=Number(input.minutes_per_battery),last=Date.parse(input.last_updated_at||'');if(![current,capacity,target,interval,now].every(Number.isFinite)||!Number.isInteger(current)||!Number.isInteger(capacity)||!Number.isInteger(target)||capacity<1||capacity>100||current<0||current>capacity||target<current||target>capacity||interval<1||interval>1440||!Number.isFinite(last)||last>now)return null;const elapsed=Math.max(0,(now-last)/60000),recovered=Math.floor(elapsed/interval),available=Math.min(capacity,current+recovered),needed=Math.max(0,target-available),minutes=needed?Math.max(0,Math.ceil(needed*interval-(elapsed%interval))):0,targetAt=now+minutes*60000;return {current_batteries:current,max_batteries:capacity,target_batteries:target,available_batteries:available,recovered_batteries:available-current,batteries_needed:needed,minutes_per_battery:interval,minutes_until_target:minutes,target_at:new Date(targetAt).toISOString(),at_capacity:available===capacity,ready:needed===0}}
function rankRepairQueue(characters=[],threshold=30){if(!Array.isArray(characters)||!Number.isFinite(Number(threshold)))return [];const limit=Math.max(1,Math.min(99,Number(threshold))),seen=new Set(),rows=[];for(const c of characters.slice(0,50)){const name=String(c?.name??'').trim().slice(0,60),health=Number(c?.health_percent),importance=Number(c?.importance??0),nextUse=Number(c?.next_use_minutes??Infinity);if(!name||seen.has(name)||!Number.isFinite(health)||health<0||health>100||!Number.isFinite(importance)||importance<0||importance>5||!(Number.isFinite(nextUse)&&nextUse>=0||nextUse===Infinity))continue;seen.add(name);if(health>limit)continue;rows.push({name,health_percent:health,selected_for_event:c.selected_for_event===true,importance,next_use_minutes:Number.isFinite(nextUse)?nextUse:null,priority:health<=limit*.5?'紧急':c.selected_for_event===true?'活动优先':'普通维修'})}return rows.sort((a,b)=>a.health_percent-b.health_percent||Number(b.selected_for_event)-Number(a.selected_for_event)||b.importance-a.importance||(a.next_use_minutes??Infinity)-(b.next_use_minutes??Infinity)||a.name.localeCompare(b.name))}
function buildPlan(input={}){const s={screen:'map',healthPercent:100,repairThreshold:30,crystals:{},crystalMergeThreshold:20,crystalStoragePercent:0,dailyRewardClaimed:false,freeSteelCrateClaimed:false,freeSteelCrateClaimedAt:'',adAvailable:false,adPurpose:'',rank:0,firstFiveUnlocked:false,missionReady:false,missionPortalSlots:1,activeMissions:0,availableMissionBots:1,labAvailable:true,...input},tasks=[];
const add=(id,priority,title,reason,steps,kind='review')=>tasks.push({id,priority,title,reason,steps,kind,execute:false,requires_confirmation:true});
const health=Number(s.healthPercent),threshold=Math.max(1,Math.min(99,Number(s.repairThreshold)||30));
if(s.screen!=='astrotrain'&&Array.isArray(s.characterRoster)){const queue=rankRepairQueue(s.characterRoster,threshold);if(queue.length)add('repair-queue',1,'主力角色维修队列',queue.map(x=>x.name+' '+x.health_percent+'%（'+x.priority+'）').join('；')+'。优先处理低血量角色，活动角色仅作为同血量时的参考。',['先返回 Astrotrain 查看维修列表','优先维修生命值最低且即将出战的角色','核对免费维修、等待时间和实际资源成本','不默认使用 Gems 立即维修','维修完成后重新核对血量'],'repair')}
if(Number.isFinite(health)&&health<=threshold&&s.screen!=='astrotrain')add('repair-return',0,'血量过低：返回 Astrotrain 维修',`当前生命值 ${health}% ≤ 安全阈值 ${threshold}%，先暂停高风险关卡。`,['安全退出当前流程','返回地图右下角 Astrotrain','选择低血量主力角色并点击心形维修入口','确认维修方式和等待时间，优先免费方式'],'repair');
if(!s.dailyRewardClaimed)add('daily-reward',1,'领取每日奖励','稳定的免费资源入口。',['打开每日奖励','核对并领取基础奖励','若有双倍奖励广告，再单独评估是否值得观看'],'claim');
const crateAt=Date.parse(s.freeSteelCrateClaimedAt||''),now=Number.isFinite(s.now)?s.now:Date.now(),crateRemaining=Number.isFinite(crateAt)?Math.max(0,crateAt+86400000-now):0;
if(!s.freeSteelCrateClaimed&&(!Number.isFinite(crateAt)||crateRemaining===0))add('free-steel-crate',1,'领取免费钢铁箱','官方说明免费钢铁箱每 24 小时可领取一次。',['打开 Crates','确认钢铁箱标记为 Free','领取并核对奖励'],'claim');
else if(!s.freeSteelCrateClaimed&&crateRemaining>0)add('free-steel-crate-cooldown',3,'免费钢铁箱仍在 24 小时冷却中',`预计还需 ${Math.ceil(crateRemaining/3600000)} 小时；以游戏内 Free 标记为准。`,['先完成其他免费任务','冷却结束后重新检查 Crates','不要为提前开箱默认消耗 Gems'],'timer');
const crystal=s.crystals||{},count=rarities.slice(0,4).reduce((n,k)=>n+Math.max(0,Number(crystal[k])||0),0);
if(s.labAvailable&&count>0&&(Number(s.crystalStoragePercent)>=80||count>=Number(s.crystalMergeThreshold||20)))add('crystal-lab',2,'水晶库存偏多：前往 Pig Lab 评估合成',`普通至史诗水晶合计 ${count}。实验室可制作更高等级水晶、Energonicons、金币或 Gems；传奇水晶不能用于该合成。`,['打开 Professor Pig’s Lab','查看实际配方和投入数量','优先评估富余低等级水晶','核对目标产出后再确认合成','保留稀有及用途明确的水晶'],'craft');
if(s.adAvailable&&String(s.adPurpose||'').trim())add('rewarded-ad',3,'评估观看奖励广告',`当前广告用途：${s.adPurpose}。仅考虑明确标注奖励、时长和无付费条件的 Rewarded Ad。`,['确认是奖励广告而非购买入口','核对完成广告后的奖励','愿意观看后再手动开始','结束后核对奖励到账'],'ad');
if(s.screen==='map'&&Number(s.mapCoinsAvailable)>0)add('map-coins',1,'领取地图关卡累积金币',`地图上有 ${Math.floor(Number(s.mapCoinsAvailable))} 个可领取金币点。先领取可见金币，再检查是否被敌方 Eggbot 重新覆盖。`,['返回 Piggy Island 地图','点按已完成关卡上方的金币图标','核对金币余额是否增加','检查被重新覆盖的关卡，避免把未到账金币计入库存'],'claim');
if(['battle','map'].includes(s.screen))add('coin-farming',4,'金币收集策略','普通关卡中击破敌人、建筑和金色资源块可收集金币；优先安全收益。',['优先攻击安全可命中的金色资源块','兼顾敌人与结构破坏，不为金币承受高风险','结算时核对金币增量'],'farm');
const [title,steps]=screens[s.screen]||screens.unknown;add('screen-playbook',5,title,'当前界面的操作预案：',steps,'guide');
if(s.screen==='live_event'&&s.eventBattery){const battery=estimateEventBatteryRecovery(s.eventBattery,Number.isFinite(s.now)?s.now:Date.now());if(battery)add('event-battery-recovery',1,battery.ready?'活动电池已达到目标':'活动电池恢复时间估算',battery.ready?'当前可用 '+battery.available_batteries+'/'+battery.max_batteries+' 块，已达到目标 '+battery.target_batteries+' 块。':'预计 '+battery.minutes_until_target+' 分钟后达到 '+battery.target_batteries+' 块（约 '+battery.target_at+'）；当前估算 '+battery.available_batteries+'/'+battery.max_batteries+' 块。实际恢复速度与上限以游戏内显示为准；不为提前恢复默认消耗 Gems。',['核对游戏内当前电池数量与上限','核对最近一次电池恢复时间和每块恢复间隔','达到目标后再安排活动场次','不为提前恢复默认消耗 Gems'],'timer')}
if(s.screen==='live_event')add('event-prep',2,'活动开打前检查',`优先目标：${s.eventTarget||'以活动信息页为准'}；推荐小队：${s.promotedSquad||'以角色选择页为准'}。`,['检查活动主题、角色限制和优先目标','优先选 promoted 角色与推荐小队加成','优先使用自然恢复电池，不默认花 Gems','每局后核对分数、代币与里程碑'],'event');
if(s.screen==='spark_run'&&(!(Number(s.rank)>=20)||s.firstFiveUnlocked!==true))add('spark-eligibility',1,'Spark Run 尚未满足准入条件','官方条件：Rank 至少 20，且前五名角色已解锁。',['提升 Rank','解锁前五名角色','满足条件后再安排三名角色'],'gate');
if(s.screen==='mission_portal'&&s.missionReady)add('mission-claim',1,'领取已完成任务奖励','任务结束后领取礼物箱，避免奖励滞留。',['打开已完成任务门户','逐个打开可领取礼物箱','核对材料、金币和其他奖励'],'claim');
if(s.screen==='mission_portal'&&s.missionBoost){const roi=evaluateMissionBoost(s.missionBoost);if(roi)add('mission-boost-roi',roi.recommended?2:4,roi.recommended?'任务加速值得评估':'建议保留 Pig points',roi.reason,['核对游戏内任务剩余时间与加速后的实际时间','核对加速所需 Pig points，确保没有额外 Gems 费用','达到收益门槛且确有时间需求时，再由玩家手动确认','加速后复核任务完成时间和 Pig points 余额'],'mission');}
if(s.screen==='mission_portal'){const slots=Math.max(1,Math.min(3,Math.floor(Number(s.missionPortalSlots)||1))),active=Math.max(0,Math.min(slots,Math.floor(Number(s.activeMissions)||0))),bots=Math.max(0,Math.floor(Number(s.availableMissionBots)||0)),open=slots-active;if(open>0&&bots>0){const assignments=planMissionAssignments(s.missionCandidates||[],s.missionBots||[],slots,active),summary=assignments.length?'；匹配建议：'+assignments.map(x=>'槽位 '+x.slot+' '+x.bot_id+' → '+x.mission_id+'（'+x.efficiency+' 估值/分钟）').join('；'):'；尚无可计算的匹配，填写任务与机器人技能 JSON 后可按技能匹配和单位时间估值排序';add('mission-dispatch',2,'安排任务门户并行派遣',`当前并行槽位 ${slots}，进行中 ${active}，空闲 ${open}；可派遣机器人 ${bots}。本轮最多安排 ${Math.min(open,bots)} 个${summary}。`,['先核对任务类型、奖励估值、剩余时间与角色需求','优先参考技能匹配且单位时间估值较高的分配；每个机器人和任务只分配一次','只使用当前空闲槽位；完成任务后及时领取礼物箱','建议仅供人工核对；猪增援不默认消耗 Pig points 或 Gems'],'mission');}else add('mission-capacity',2,'检查任务门户容量与回收时机',open===0?'所有任务槽位都在使用中，先等待或领取已完成任务。':'当前没有可派遣机器人，先检查维修状态和已派遣任务。',['查看进行中任务及预计完成时间','完成后领取礼物箱并释放槽位','不为增加槽位默认消耗 Gems；先评估现有免费容量'],'mission');}
if(s.screen==='pig_lab'&&Number(crystal.legendary)>0)add('legendary-warning',0,'保护传奇水晶','官方说明传奇水晶目前不能用于 Professor Pig 实验室合成。',['不要将传奇水晶投入普通合成配方','保留给传奇配件及高等级角色相关用途'],'warning');
if(s.levelArea&&areas[s.levelArea])add('level-area-prep',3,areas[s.levelArea][0],'关卡区域预备方案：',areas[s.levelArea][1],'level');
tasks.sort((a,b)=>a.priority-b.priority);return {schema_version:'1.0',generated_at:new Date().toISOString(),screen:s.screen,health_percent:health,repair_threshold:threshold,tasks,control_mode:'manual_confirmation_required',automatic_input_enabled:false};}
function evaluateMissionBoost(input={}){if(['remaining_minutes','boosted_minutes','pig_points_cost'].some(k=>input[k]===undefined||input[k]===null||input[k]===''))return null;const remaining=Number(input.remaining_minutes),boosted=Number(input.boosted_minutes),cost=Number(input.pig_points_cost),threshold=Number(input.min_minutes_per_point??5);if(![remaining,boosted,cost,threshold].every(Number.isFinite)||remaining<0||boosted<0||cost<0||threshold<=0||boosted>remaining)return null;const saved=remaining-boosted,ratio=cost>0?saved/cost:null,recommended=saved>0&&(cost===0||ratio>=threshold);return {remaining_minutes:remaining,boosted_minutes:boosted,minutes_saved:saved,pig_points_cost:cost,minutes_saved_per_pig_point:ratio,min_minutes_per_point:threshold,recommended,reason:saved<=0?'加速后没有节省时间。':cost===0?'无需消耗 Pig points，可获得时间节省。':recommended?'每个 Pig point 可节省 '+ratio.toFixed(2)+' 分钟，达到设定门槛。':'每个 Pig point 仅节省 '+ratio.toFixed(2)+' 分钟，低于设定门槛；建议等待。'};}
function summarizeInventory(c={}){return rarities.map(r=>({rarity:r,count:Math.max(0,Number(c[r])||0),craftable:r!=='legendary'}))}
function getUtcSchedule(now=Date.now()){if(!Number.isFinite(now))throw new TypeError('invalid timestamp');const d=new Date(now),daily=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1),day=d.getUTCDay(),days=(8-day)%7||7,challenge=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+days);return {next_daily_reset:new Date(daily).toISOString(),next_challenge_settlement:new Date(challenge).toISOString(),timezone:'UTC'}}
function getCrateCooldown(lastClaimedAt,now=Date.now()){const claimed=typeof lastClaimedAt==='number'?lastClaimedAt:Date.parse(lastClaimedAt||'');if(!Number.isFinite(claimed)||!Number.isFinite(now))return null;const readyAt=claimed+86400000;return {ready:now>=readyAt,ready_at:new Date(readyAt).toISOString(),remaining_ms:Math.max(0,readyAt-now)}}

function createProgress(tasks=[],saved={}){const out={};for(const task of tasks){if(!task||typeof task.id!=='string'||!task.id.trim())continue;const value=saved&&saved[task.id];out[task.id]={done:value===true||value?.done===true,updated_at:Number.isFinite(value?.updated_at)?value.updated_at:null}}return out}
function updateProgress(progress={},taskId,done,now=Date.now()){if(typeof taskId!=='string'||!taskId.trim()||typeof done!=='boolean'||!Number.isFinite(now))throw new TypeError('invalid task progress');return {...progress,[taskId]:{done,updated_at:now}}}
function summarizeProgress(tasks=[],progress={}){const total=Array.isArray(tasks)?tasks.length:0,completed=Array.isArray(tasks)?tasks.reduce((n,t)=>n+(progress?.[t.id]?.done===true?1:0),0):0;return {total,completed,remaining:total-completed,percent:total?Math.round(completed/total*100):0}}

function planMissionWindows(missions=[],{now=Date.now(),offline_until=null}={}){
 if(!Array.isArray(missions))throw new TypeError('missions must be an array');if(!Number.isFinite(now))throw new TypeError('invalid mission window time');
 const offline=offline_until===null?null:Date.parse(offline_until);
 if(offline!==null&&(!Number.isFinite(offline)||offline<now))throw new TypeError('invalid offline window');
 const seen=new Set(),results=[];
 for(const m of missions.slice(0,100)){
  const id=String(m?.id??'').trim().slice(0,80),remaining=Number(m?.remaining_minutes),deadline=m?.deadline_at?Date.parse(m.deadline_at):null;
  const accelerationMinutes=Number(m?.acceleration_minutes??0),accelerationCost=Number(m?.acceleration_cost??0),finishValue=Number(m?.finish_value??0);
  if(!id||seen.has(id)||![remaining,accelerationMinutes,accelerationCost,finishValue].every(Number.isFinite)||remaining<0||accelerationMinutes<0||accelerationCost<0||finishValue<0||(deadline!==null&&!Number.isFinite(deadline)))continue;
  seen.add(id);const finishAt=now+remaining*60000,deadlineMinutes=deadline===null?null:(deadline-now)/60000,overrun=deadlineMinutes===null?0:Math.max(0,remaining-deadlineMinutes),steps=overrun&&accelerationMinutes>0?Math.ceil(overrun/accelerationMinutes):0,requiredCost=steps*accelerationCost,canMeetDeadline=deadlineMinutes===null||remaining<=deadlineMinutes||steps>0&&steps*accelerationMinutes>=overrun,recommendAcceleration=overrun>0&&canMeetDeadline&&finishValue>requiredCost&&requiredCost>0;
  const offlineConflict=offline!==null&&finishAt>offline;
  results.push({id,title:String(m.title||id).slice(0,100),remaining_minutes:remaining,natural_finish_at:new Date(finishAt).toISOString(),deadline_at:deadline===null?null:new Date(deadline).toISOString(),deadline_margin_minutes:deadlineMinutes===null?null:+(deadlineMinutes-remaining).toFixed(2),offline_window_conflict:offlineConflict,acceleration_steps:steps,estimated_acceleration_cost:+requiredCost.toFixed(4),user_supplied_finish_value:finishValue,acceleration_recommendation:recommendAcceleration?'可评估加速：用户输入的完成价值高于估算成本':overrun>0&&!canMeetDeadline?'即使按输入加速幅度也无法赶上截止时间':overrun>0?'优先自然完成；加速成本不低于输入价值':'无需加速，按自然完成时间安排',priority:overrun>0&&canMeetDeadline?1:offlineConflict?2:3});
 }
 results.sort((a,b)=>a.priority-b.priority||((a.deadline_margin_minutes??Infinity)-(b.deadline_margin_minutes??Infinity))||a.id.localeCompare(b.id));
 return {evaluated:results.length,offline_until:offline===null?null:new Date(offline).toISOString(),results,assumptions:'时间、截止时间、加速幅度、加速成本和完成价值均由用户输入；不代表游戏内固定加速规则。'};
}
function evaluateMissionEconomics(missions=[]){
 if(!Array.isArray(missions))throw new TypeError('missions must be an array');
 const seen=new Set(),rows=[];
 for(const m of missions.slice(0,100)){
  const id=String(m?.id??'').trim().slice(0,80),duration=Number(m?.duration_minutes),reward=Number(m?.reward_value),resourceCost=Number(m?.resource_cost_value??0),opportunity=Number(m?.opportunity_cost_value??0);
  if(!id||seen.has(id)||![duration,reward,resourceCost,opportunity].every(Number.isFinite)||duration<=0||reward<0||resourceCost<0||opportunity<0)continue;
  seen.add(id);const net=reward-resourceCost-opportunity;
  rows.push({id,title:String(m.title||id).slice(0,100),duration_minutes:duration,gross_reward_value:reward,resource_cost_value:resourceCost,opportunity_cost_value:opportunity,net_reward_value:+net.toFixed(4),gross_value_per_hour:+(reward*60/duration).toFixed(4),net_value_per_hour:+(net*60/duration).toFixed(4),recommendation:net>0?'正净收益候选':net===0?'收支平衡':'负净收益候选'});
 }
 rows.sort((a,b)=>b.net_value_per_hour-a.net_value_per_hour||a.id.localeCompare(b.id));
 return {evaluated:rows.length,results:rows,assumptions:'奖励估值、资源成本估值和机会成本均由用户输入；不代表游戏内真实掉落或固定兑换比例。'};
}
function rankEventStrategies(candidates=[],objective='balanced'){
 const allowed=new Set(['score','clear','resource_efficiency','low_risk','balanced']);
 if(!Array.isArray(candidates)||!allowed.has(objective))throw new TypeError('invalid event strategy input');
 const seen=new Set(),rows=[];
 for(const x of candidates.slice(0,100)){
  const id=String(x?.id??'').trim().slice(0,80),duration=Number(x?.duration_minutes),score=Number(x?.score),clearRate=Number(x?.clear_rate),reward=Number(x?.reward_value??0),cost=Number(x?.resource_cost??0),risk=Number(x?.risk_score??0);
  if(!id||seen.has(id)||![duration,score,clearRate,reward,cost,risk].every(Number.isFinite)||duration<=0||score<0||clearRate<0||clearRate>1||reward<0||cost<0||risk<0||risk>100)continue;
  seen.add(id);const net=reward-cost,scoreRate=score/duration,netRate=net*60/duration;
  rows.push({id,title:String(x.title||id).slice(0,100),duration_minutes:duration,score,score_per_minute:+scoreRate.toFixed(4),clear_rate:+clearRate.toFixed(4),reward_value:reward,resource_cost:cost,net_value:net,net_value_per_hour:+netRate.toFixed(4),risk_score:risk});
 }
 const compare={score:(a,b)=>b.score_per_minute-a.score_per_minute||b.clear_rate-a.clear_rate||a.risk_score-b.risk_score,clear:(a,b)=>b.clear_rate-a.clear_rate||b.score_per_minute-a.score_per_minute||a.risk_score-b.risk_score,resource_efficiency:(a,b)=>b.net_value_per_hour-a.net_value_per_hour||b.clear_rate-a.clear_rate,low_risk:(a,b)=>a.risk_score-b.risk_score||b.clear_rate-a.clear_rate||b.score_per_minute-a.score_per_minute,balanced:(a,b)=>b.clear_rate-a.clear_rate||b.score_per_minute-a.score_per_minute||a.risk_score-b.risk_score||b.net_value_per_hour-a.net_value_per_hour};
 rows.sort(compare[objective]||compare.balanced);
 return {objective,evaluated:rows.length,results:rows,assumptions:'所有分数、通关率、奖励、成本、风险和耗时均来自玩家输入或实测；通关率使用 0–1，风险分使用 0–100。排序是目标偏好，不代表未经验证的游戏机制。'};
}
function detectOperationConflicts(items=[],limits={}){
 if(!Array.isArray(items))throw new TypeError('operations must be an array');
 const rows=[],seen=new Set();
 for(const x of items.slice(0,100)){
  const id=String(x?.id??'').trim().slice(0,80),start=Date.parse(x?.start_at||''),end=Date.parse(x?.end_at||'');
  if(!id||seen.has(id)||!Number.isFinite(start)||!Number.isFinite(end)||end<=start)continue;
  seen.add(id);const resources=[...new Set((Array.isArray(x.resource_ids)?x.resource_ids:[]).map(v=>String(v??'').trim()).filter(Boolean))].slice(0,30);
  const costs={};for(const [key,value] of Object.entries(x.resource_costs||{}).slice(0,30)){const n=Number(value);if(key&&Number.isFinite(n)&&n>0)costs[key]=n}
  rows.push({id,title:String(x.title||id).slice(0,100),start,end,resources,costs});
 }
 const conflicts=[],add=(type,ids,resource,details)=>conflicts.push({type,operation_ids:[...new Set(ids)].sort(),resource:resource||null,...details});
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j],start=Math.max(a.start,b.start),end=Math.min(a.end,b.end);if(start>=end)continue;
  const shared=a.resources.filter(r=>b.resources.includes(r));
  for(const resource of shared)add('resource_overlap',[a.id,b.id],resource,{overlap_start:new Date(start).toISOString(),overlap_end:new Date(end).toISOString(),message:'同一角色或资源被安排在重叠时间段。'});
 }
 const keys=new Set(rows.flatMap(x=>Object.keys(x.costs)));
 for(const key of keys){
  const limit=Number(limits?.[key]);if(!Number.isFinite(limit)||limit<0)continue;
  const points=rows.filter(x=>x.costs[key]>0).flatMap(x=>[{time:x.start,delta:x.costs[key],id:x.id,order:1},{time:x.end,delta:-x.costs[key],id:x.id,order:0}]).sort((a,b)=>a.time-b.time||a.order-b.order);
  let used=0,active=new Set();
  for(const p of points){used+=p.delta;if(p.delta>0)active.add(p.id);else active.delete(p.id);if(used>limit+1e-9)add('resource_budget',[...active],key,{used:+used.toFixed(4),limit,at:new Date(p.time).toISOString(),message:'重叠计划的资源需求超过输入预算。'})}
 }
 conflicts.sort((a,b)=>a.type.localeCompare(b.type)||String(a.resource).localeCompare(String(b.resource))||a.operation_ids.join('|').localeCompare(b.operation_ids.join('|')));
 return {checked_operations:rows.length,conflict_count:conflicts.length,conflicts,valid:conflicts.length===0};
}
const api={buildPlan,rankEventStrategies,planMissionWindows,evaluateMissionEconomics,detectOperationConflicts,planMissionAssignments,evaluateMissionBoost,estimateEventBatteryRecovery,rankRepairQueue,summarizeInventory,createProgress,updateProgress,summarizeProgress,getUtcSchedule,getCrateCooldown,screens,areas,rarities};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(typeof window!=='undefined')window.ABTGameOperations=api;
})();