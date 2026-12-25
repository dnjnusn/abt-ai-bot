# ABT AI Bot Auto Pilot：iPadOS 设备能力审计

审计基线：ABT AI Bot 当前静态网页架构；目标为 iPadOS 上独立运行的 Angry Birds Transformers。

## 结论

必须把画面采集与跨 App 操作拆开评估，不能把“能录屏”误称为“能自动操控游戏”。

- **画面采集：存在公开 API 路线。** Apple 当前 ScreenCaptureKit 文档列出 iOS/iPadOS 支持，可通过系统内容选择器选择内容源，并要求用户授权屏幕录制。可研制一个原生 iPadOS 宿主/采集组件，把授权后的帧流送入本地视觉管线。是否能稳定捕获目标游戏、后台持续性、帧率、延迟及游戏画面限制，仍须在目标 iPadOS 版本和实际游戏上实测。
- **动态跨 App 触控：未找到面向普通第三方 App 的公开任意触控注入 API。** UIKit 的触摸事件 API 是供应用接收自身界面输入，不是向另一个 App 注入触摸。Switch Control/自定义手势可作为用户配置的辅助操作，但不能冒充由 AI 实时生成坐标并注入游戏的 API。
- 因此，当前网页项目和仅有 ScreenCaptureKit 的原生宿主都不能单独构成真正的无人值守 Auto Pilot。执行能力仍必须保持关闭。

## 官方依据

- Apple ScreenCaptureKit：iOS/iPadOS 支持屏幕内容流、系统内容选择器及用户屏幕录制授权。https://developer.apple.com/documentation/ScreenCaptureKit
- Apple ReplayKit：录屏/广播能力及相关框架说明。https://developer.apple.com/documentation/replaykit
- Apple Switch Control：辅助功能可通过开关选择项目、点击/拖动，并允许保存自定义手势；这些是系统辅助操作，不等同于任意动态触控注入 API。https://support.apple.com/en-euro/guide/ipad/ipad93dce3d5/27/ipados/27
- UIKit 触摸事件：用于处理应用自身收到的触摸事件。https://developer.apple.com/documentation/uikit/touches-presses-and-gestures

## 现有模块复用

- `gameplay-workbench.js`：战斗记录、策略匹配、阵容排序、证据评分和综合报告。
- `gameplay-intelligence.js`、`gameplay-advanced.js`：现有规则决策和进度分析。
- `vision-evidence.js`、`vision-taxonomy.js`、`threat-assessment.js`、`ballistic-calibration.js`：人工标注后的证据与风险分析。
- `prelabel.html`：用户导入图像后进行本地 ONNX 预标注；不是实时视频捕获，也不保证模型存在或准确。
- `game-battle-log.js`、`backup-center.js`：战斗记录与本地数据备份。

## 新增基础模块

- `device-bridge.js`：设备能力描述与执行适配器边界。默认不提供执行能力；未验证时明确拒绝执行。
- `autopilot-engine.js`：会话状态、安全暂停、紧急停止、观察时间戳校验和非执行计划。
- `autopilot-orchestrator.js`：状态、跟踪、威胁、决策、计划、结果和复盘的本地编排。
- `autopilot-lab.html`：离线 JSON 观察实验台，不读取其他 App 实时画面，也不控制游戏。
- `tests/autopilot-foundation.test.js`、`tests/autopilot-pipeline.test.js`、`tests/autopilot-decision.test.js`：覆盖软件门禁、状态管线和决策行为。

## 阶段验收

| 阶段 | 当前结果 | 证据 |
|---|---|---|
| P0 仓库/架构审计 | 已完成静态代码审计 | 本文及 README |
| P0 iPadOS 画面采集路线 | 已确认公开 API 方向；原生适配器及真实游戏实测未完成 | ScreenCaptureKit 文档；当前 capability 默认 false |
| P0 iPadOS 动态触控 | 未找到普通第三方 App 可用的任意跨 App 注入接口 | UIKit API 范围；Switch Control 属辅助操作 |
| P1 实时视觉识别 | 未完成 | 当前 ONNX 仅支持用户提供图像；尚无实时帧输入 |
| P2 自动战术决策 | 部分完成：可对输入观察生成战术建议 | 现有策略/威胁模块接入；无实时闭环 |
| P3 设备执行桥 | 未完成 | 桥接接口默认拒绝执行 |
| P4 自动战斗与复盘 | 部分完成：离线结果检测与复盘基础已实现 | 无真实设备执行，不能完成自动战斗验收 |

## 推荐设备架构

1. **原生 iPadOS Capture Host**：采用 ScreenCaptureKit + 系统内容选择器 + 用户授权；把帧流在本机交给视觉分析模块。先验证捕获目标、前后台行为、帧率、端到端延迟及内存/电量。
2. **本地分析核心**：复用当前 JavaScript 业务模块；按需将帧转为轻量检测结果，保留时间戳、来源和置信度。
3. **执行层**：当前 iPadOS 普通 App 不启用动态跨 App 触控。Switch Control 仅可作为用户配置的辅助控制方案，不能接入为 AI 自动执行器。
4. **可行替代**：若必须无人值守动态控制，需将游戏运行在提供合法自动化输入接口的外部平台/测试环境；iPad 可作为监控终端。这不等于 iPad 本机运行游戏并由第三方 App 自动触控。

## 安全边界与启用条件

- 默认关闭执行；不购买或消耗游戏货币；不使用越狱、私有 API 或未授权注入。
- 屏幕采集必须由用户通过系统界面授权；不能静默启动。
- 识别置信度不足、帧过期、状态冲突或设备能力未验证时，停止执行并请求人工复核。
- 真实全自动验收必须在真实 iPad 上通过：持续游戏帧输入、动态触控执行（若存在合规公开接口）、动作反馈、胜负确认、异常停止和连续战斗测试。
- 在动态触控接口未解决前，只能标记为“本地视觉分析与战术建议系统”，不得标记为全自动游戏机器人。
