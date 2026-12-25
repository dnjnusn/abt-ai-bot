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
function buildPlan(input={}){const s={screen:'map',healthPercent:100,repairThreshold:30,crystals:{},crystalMergeThreshold:20,crystalStoragePercent:0,dailyRewardClaimed:false,freeSteelCrateClaimed:false,freeSteelCrateClaimedAt:'',adAvailable:false,adPurpose:'',rank:0,firstFiveUnlocked:false,missionReady:false,missionPortalSlots:1,activeMissions:0,availableMissionBots:1,labAvailable:true,...input},tasks=[];
const add=(id,priority,title,reason,steps,kind='review')=>tasks.push({id,priority,title,reason,steps,kind,execute:false,requires_confirmation:true});
const health=Number(s.healthPercent),threshold=Math.max(1,Math.min(99,Number(s.repairThreshold)||30));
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
if(s.screen==='live_event')add('event-prep',2,'活动开打前检查',`优先目标：${s.eventTarget||'以活动信息页为准'}；推荐小队：${s.promotedSquad||'以角色选择页为准'}。`,['检查活动主题、角色限制和优先目标','优先选 promoted 角色与推荐小队加成','优先使用自然恢复电池，不默认花 Gems','每局后核对分数、代币与里程碑'],'event');
if(s.screen==='spark_run'&&(!(Number(s.rank)>=20)||s.firstFiveUnlocked!==true))add('spark-eligibility',1,'Spark Run 尚未满足准入条件','官方条件：Rank 至少 20，且前五名角色已解锁。',['提升 Rank','解锁前五名角色','满足条件后再安排三名角色'],'gate');
if(s.screen==='mission_portal'&&s.missionReady)add('mission-claim',1,'领取已完成任务奖励','任务结束后领取礼物箱，避免奖励滞留。',['打开已完成任务门户','逐个打开可领取礼物箱','核对材料、金币和其他奖励'],'claim');
if(s.screen==='mission_portal'&&s.missionBoost){const roi=evaluateMissionBoost(s.missionBoost);if(roi)add('mission-boost-roi',roi.recommended?2:4,roi.recommended?'任务加速值得评估':'建议保留 Pig points',roi.reason,['核对游戏内任务剩余时间与加速后的实际时间','核对加速所需 Pig points，确保没有额外 Gems 费用','达到收益门槛且确有时间需求时，再由玩家手动确认','加速后复核任务完成时间和 Pig points 余额'],'mission');}
if(s.screen==='mission_portal'){const slots=Math.max(1,Math.min(3,Math.floor(Number(s.missionPortalSlots)||1))),active=Math.max(0,Math.min(slots,Math.floor(Number(s.activeMissions)||0))),bots=Math.max(0,Math.floor(Number(s.availableMissionBots)||0)),open=slots-active;if(open>0&&bots>0)add('mission-dispatch',2,'安排任务门户并行派遣',`当前并行槽位 ${slots}，进行中 ${active}，空闲 ${open}；可派遣机器人 ${bots}。本轮最多安排 ${Math.min(open,bots)} 个。`,['先逐个预览任务奖励池和完成条件','按任务需求选择不同机器人，避免重复占用关键主力','只使用当前空闲槽位；完成任务后及时领取礼物箱','猪增援只在节省时间确实有价值时考虑，不默认消耗 Pig points 或 Gems'],'mission');else add('mission-capacity',2,'检查任务门户容量与回收时机',open===0?'所有任务槽位都在使用中，先等待或领取已完成任务。':'当前没有可派遣机器人，先检查维修状态和已派遣任务。',['查看进行中任务及预计完成时间','完成后领取礼物箱并释放槽位','不为增加槽位默认消耗 Gems；先评估现有免费容量'],'mission');}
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
const api={buildPlan,evaluateMissionBoost,summarizeInventory,createProgress,updateProgress,summarizeProgress,getUtcSchedule,getCrateCooldown,screens,areas,rarities};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(typeof window!=='undefined')window.ABTGameOperations=api;
})();