# ABT AI Bot Auto Pilot：iPad 设备能力审计

审计基线：仓库当前 `main` 的静态网页架构；目标设备为 iPad 上的 Safari，游戏在独立 App 中运行。

## 结论

当前普通 Safari 网页没有经验证的公开接口，可以同时持续读取另一个 App 的实时画面并向该 App 注入任意动态触控。因此，当前部署形态不能直接实现无人值守全自动游戏。

本仓库 README 已明确：网页不能读取其他 App 实时画面或注入触摸。此审计将该限制落实为代码中的 fail-closed 能力门禁，而不是用预设手势或演示动画伪装执行能力。

## 现有模块复用

- `gameplay-workbench.js`：战斗记录、策略匹配、阵容排序、证据评分和综合报告。
- `gameplay-intelligence.js`、`gameplay-advanced.js`：现有规则决策和进度分析。
- `vision-evidence.js`、`vision-taxonomy.js`、`threat-assessment.js`、`ballistic-calibration.js`：人工标注后的证据与风险分析。
- `prelabel.html`：用户导入图像后进行本地 ONNX 预标注；不是实时视频识别，也不保证模型存在或准确。
- `game-battle-log.js`、`backup-center.js`：战斗记录与本地数据备份。

## 新增基础模块

- `device-bridge.js`：设备能力描述与执行适配器边界。默认不提供执行能力；未验证时明确拒绝执行。
- `autopilot-engine.js`：会话状态、安全暂停、紧急停止、观察时间戳校验和非执行计划。
- `tests/autopilot-foundation.test.js`：覆盖平台能力门禁、停止、时间戳和不可执行计划。

## 阶段验收

| 阶段 | 当前结果 | 证据 |
|---|---|---|
| P0 仓库/架构审计 | 已完成静态代码审计 | 本文及 README |
| P0 iPad 实时画面输入 | 未验证 / 当前网页不支持跨 App 实时读取 | 默认 capability=false |
| P0 iPad 动态触控 | 未验证 / 当前网页不支持跨 App 触控注入 | 默认 capability=false |
| P1 实时视觉识别 | 未完成 | 当前 ONNX 仅支持用户提供图像 |
| P2 自动战术决策 | 未完成闭环 | 现有规则分析需人工提供场景/标注 |
| P3 设备执行桥 | 未完成 | 桥接接口默认拒绝执行 |
| P4 自动战斗与复盘 | 未完成 | 需要 P1–P3 的真实输入输出 |

## 继续推进所需条件

1. 找到并实测 iPadOS 公开支持的实时画面输入路径。
2. 找到并实测能对目标游戏 App 执行动态触控的公开接口或外部执行设备。
3. 在真实设备上测量帧率、延迟、触控成功率、前后台切换和故障恢复。
4. 只有两种设备能力均通过真实测试，才能启用全自动状态。

## 安全边界

默认关闭执行；不购买或消耗游戏货币；不使用越狱、私有 API 或未授权注入；识别置信度不足时不执行；紧急停止必须优先于所有任务。