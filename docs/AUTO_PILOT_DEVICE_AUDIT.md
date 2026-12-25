# ABT AI Bot Auto Pilot：iPadOS 设备能力审计

审计基线：ABT AI Bot 静态网页项目；目标为 iPadOS 上运行 Angry Birds Transformers。

## 结论

画面采集与跨 App 输入是两个独立问题，必须分别验证。

- **画面采集：有公开 API 路线，但需满足系统版本。** Apple 的当前 ScreenCaptureKit 框架文档列出 iOS/iPadOS 支持；官方 iOS 捕获示例要求 iOS 27 或更新版本，通过系统内容共享选择器由用户选择整屏或应用内容，再由 SCStream 输出 CMSampleBuffer。可据此开发原生 iPadOS Capture Host。目标游戏是否可被完整捕获、前后台持续性、帧率、延迟、保护内容和设备负载仍须在真实 iPad/目标系统版本上实测。
- **动态跨 App 触控：没有确认普通第三方 iPadOS App 可调用的公开任意触控注入 API。** UIKit 文档描述的是应用接收、分发其自身 responder chain 中的 UIEvent/UITouch，不是向另一个 App 注入 AI 生成的触摸。Switch Control/自定义手势属于用户配置的辅助控制，不是动态 AI 输入接口。
- 因此，ScreenCaptureKit 只能解决授权画面输入，不能解决自动操作游戏。执行能力必须继续默认关闭。

## 官方依据

- ScreenCaptureKit 总览（含 iOS/iPadOS）：https://developer.apple.com/documentation/ScreenCaptureKit
- Apple 官方 iOS 屏幕采集示例（iOS 27+、系统选择器、SCStream）：https://developer.apple.com/documentation/screencapturekit/capturing-screen-content-on-ios
- SCStream API：https://developer.apple.com/documentation/screencapturekit/scstream
- UIKit 触摸与事件处理范围：https://developer.apple.com/documentation/uikit/touches-presses-and-gestures
- Switch Control 用户指南：https://support.apple.com/en-euro/guide/ipad/ipad93dce3d5/27/ipados/27

## 现有模块复用

- `gameplay-workbench.js`：战斗记录、策略匹配、阵容排序、证据评分和综合报告。
- `gameplay-intelligence.js`、`gameplay-advanced.js`：本地规则决策和进度分析。
- `vision-evidence.js`、`vision-taxonomy.js`、`threat-assessment.js`、`ballistic-calibration.js`：视觉证据融合、标注分类、风险和弹道分析。
- `prelabel.html`：用户导入图像后的本地 ONNX 预标注；不是实时视频捕获，也不保证模型存在或准确。
- `game-battle-log.js`、`backup-center.js`：战斗记录与本地数据备份。

## 新增模块

- `device-bridge.js`：设备能力描述与执行适配器边界，默认拒绝。
- `autopilot-engine.js`：会话状态、暂停、紧急停止、时间戳校验和非执行计划。
- `autopilot-orchestrator.js`：状态、跟踪、威胁、决策、计划、结果和复盘编排。
- `autopilot-frame-gateway.js`：本地像素帧入口、尺寸/时间校验、限帧、单槽最新帧队列、推理失败日志。它只处理调用方提供的像素帧，不负责从 iPadOS 捕获，也不会把帧标记为已验证实时采集。
- `autopilot-lab.html`：离线 JSON 观察实验台，不读取其他 App 实时画面，也不控制游戏。

## 阶段验收

| 阶段 | 当前结果 | 证据 |
|---|---|---|
| P0 仓库/架构审计 | 已完成静态代码审计 | 本文、README |
| P0 iPadOS 画面采集路线 | 已确认 iOS 27+ ScreenCaptureKit 官方路径；原生宿主与真实游戏实测未完成 | Apple 官方示例；设备 capability 默认 false |
| P0 iPadOS 动态触控 | 未找到普通第三方 App 可用的公开任意跨 App 注入接口 | UIKit API 范围；Switch Control 是辅助操作 |
| P1 实时帧入口 | 已实现本地像素帧网关；无原生实时采集源 | `autopilot-frame-gateway.js` 与 Node 测试 |
| P1 实时视觉识别 | 部分完成：可接入本地 detector；尚无针对游戏实时流的模型与实测 | 网关要求注入本地 detector；现有 ONNX 预标注针对导入图像 |
| P2 自动战术决策 | 部分完成：输入观察可生成战术建议 | 复用现有策略/威胁模块；无实时闭环 |
| P3 设备执行桥 | 未完成 | 桥接接口默认拒绝执行 |
| P4 自动战斗与复盘 | 部分完成：离线结果检测与复盘基础已实现 | 无真实设备执行，不可验收自动战斗 |

## 推荐设备架构

1. **原生 iPadOS Capture Host（iOS 27+）**：ScreenCaptureKit + 系统内容选择器 + 用户授权；SCStream 输出帧，经过像素格式/方向转换后送到本地推理网关。先验证目标游戏捕获、前后台行为、帧率、端到端延迟、丢帧、内存和电量。
2. **本地视觉分析**：帧网关做尺寸/时效校验、限帧和背压；注入本地 detector，输出带时间戳、置信度和来源的检测结果。禁止在采集回调线程执行重模型推理。
3. **决策核心**：复用策略库、威胁评估、角色/武器排名与战斗记录。
4. **执行层**：当前 iPadOS 普通 App 不启用动态跨 App 触控。Switch Control 仅作为用户配置的辅助控制，不接入 AI 自动执行。
5. **替代架构**：若必须无人值守动态控制，把游戏运行在具有合法自动化输入接口的外部测试环境/平台，iPad 作为监控终端；这不是 iPad 本机游戏自动触控。

## 安全边界与启用条件

- 默认关闭执行；不购买或消耗游戏货币；不使用越狱、私有 API 或未授权注入。
- 屏幕采集必须由用户通过系统界面授权。
- 识别置信度不足、帧过期、状态冲突、推理超时或设备能力未验证时，停止并请求人工复核。
- 真实全自动验收必须在真实 iPad 上通过：持续游戏帧输入、合规动态触控（若存在公开接口）、动作反馈、胜负确认、异常停止和连续战斗。
- 在执行接口未解决前，只能称为“本地视觉分析与战术建议系统”，不得标记为全自动游戏机器人。
## 本轮新增实现（2026-12-25）

- 新增 `autopilot-detector-adapter.js`：将本地 detector 的原始预测统一映射到现有游戏类别；校验归一化坐标和置信度；限制输出数量；记录未知类别、低置信度和无效预测的拒绝计数。模型元数据固定标记 `modelValidated:false`，不伪称已经训练或实机验证。
- `autopilot-orchestrator.ingestPixels()` 已接入 detector adapter，经过类别/坐标/置信度门禁后才进入目标跟踪和威胁分析。
- 新增 `ios/AutoPilotCaptureHost/ABTScreenCaptureHost.swift`：iOS/iPadOS 27+ ScreenCaptureKit 帧接收宿主原型，接收由系统内容共享选择器授权后产生的 `SCContentFilter`，输出 `CVPixelBuffer` 与 presentation timestamp。它不包含 picker UI、签名工程或触控注入。
- 新增 `ios/AutoPilotCaptureHost/README.md`，列出原生宿主集成要求和实机验收步骤。
- 新增 detector adapter 与像素集成 Node 测试。

## 原生宿主状态

Swift 文件是源代码原型，当前仓库没有可确认的 iOS Xcode 工程/签名配置；GitHub CI 的 Node/Python runner 不会编译或在 iPad 上运行该文件。因此不能声称 ScreenCaptureKit 宿主已经构建、安装或实际捕获到 Angry Birds Transformers。需在 iOS/iPadOS 27+ SDK 和真实 iPad 上完成构建、授权、游戏画面可见性、帧率、延迟、后台行为、内存/电量及停止释放测试。

- **BGRA buffer bridge increment:** Added `ABTPixelBufferAdapter.swift`, which copies BGRA `CVPixelBuffer` memory into owned `Data` with dimensions, row stride and millisecond presentation timestamp. `ABTScreenCaptureHost` now forwards this payload to its frame handler and reports conversion errors separately. Added JS gateway tests for padded BGRA8 row strides and truncated buffers. Swift compilation and iPad execution remain unverified.


## Unified control-loop safety gate

The new `autopilot-control-loop.js` composes observation, advisory decision, action authorization, outcome verification and review. It does not enable input by default. A future execution path requires an explicit configuration opt-in, action-bound human confirmation and verified live-frame plus dynamic-touch device capability. This software gate does not establish that iPadOS provides public cross-app dynamic touch. Tests are in `tests/autopilot-control-loop.test.js`.


## iPadOS 27 native capture app scaffold (2026-12-25)

- Added `ios/project.yml` (XcodeGen), SwiftUI capture host, system `SCContentSharingPicker` observer, explicit stop/cancel handling, `NSScreenCaptureUsageDescription`, and `screen-capture` background mode.
- The picker observer starts `SCStream` only after the OS returns a user-selected `SCContentFilter`; the app displays capture status and received-frame count/dimensions.
- Added an XCTest target for BGRA adapter ownership/stride, invalid timestamp and unsupported pixel format.
- Added a macOS build-for-testing job to the existing PR workflow, including an iOS 27 SDK availability gate.
- **Not accepted yet:** no XcodeGen generation/build result, no Swift test execution, no signing/install, no physical iPad capture, no target-game frame visibility/latency/FPS/power measurements. The native app currently reports a frame heartbeat; it does not yet forward frames into the JavaScript detector/inference pipeline.
- Dynamic cross-app touch remains unimplemented and `automatic_input_enabled=false`. The native capture scaffold is not a full Auto Pilot app and does not demonstrate autonomous gameplay.
- See `docs/IOS_CAPTURE_HOST_BUILD_AND_DEVICE_ACCEPTANCE.md` for exact acceptance steps and outstanding checks.


## Local Vision OCR increment (2026-12-25)

- Added on-device `VNRecognizeTextRequest` over owned BGRA frames; OCR runs off the capture callback queue, sampled every six frames, with bounded results and confidence threshold.
- UI displays a small OCR preview. This proves only source-level OCR wiring, not target-game object recognition, game-state detection, or actual OCR accuracy.
- Added Swift XCTest source and Python static wiring checks. Native compilation and physical iPad performance/accuracy remain unverified.


## 角色—武器组合决策复用增量 (2026-12-25)

- `autopilot-decision-adapter.js` now reuses the existing `gameplay-advanced.rankLoadouts()` scorer alongside existing character and weapon rankings. It returns a bounded top-8 combined loadout advisory and evidence status; it does not auto-select or read the live game roster.
- Added `tests/autopilot-loadout-integration.test.js` for target-fit/evidence ranking and missing-catalog behavior.
- This closes a software integration gap for task 08, not live-game roster recognition or battle-tested loadout optimization.


## OCR 胜负信号闭环与 iPadOS 输入边界（2026-12-25）

- 新增 `autopilot-ocr-state-adapter.js`：仅接受高置信度精确终局词，矛盾信号、普通 HUD 和低置信度文本均保持 unknown。
- `autopilot-orchestrator.detectOutcome({ocr})` 将 OCR 信号送入现有胜负检测器；新增 `tests/autopilot-ocr-state-adapter.test.js` 覆盖正向、低置信度、非精确文本、矛盾信号和集成路径。
- Apple ScreenCaptureKit 文档支持用户授权的 iPadOS 画面流；Apple 将 XCUIAutomation 定义为 Xcode UI 测试工具，而不是普通上架 App 对其他 App 动态注入触控的通用 API。当前审计未找到可用于本产品的公开动态跨 App 触控 API。
- 当前原生 Swift OCR 结果仍只显示在 Capture Host UI，尚未直接传输到 JS orchestrator；该跨运行时数据桥仍未完成。动态触控仍未实现，`automatic_input_enabled=false`。


## Native OCR terminal-state envelope increment (2026-12-25)

- The iPad capture host now classifies only exact, high-confidence terminal phrases in English and Simplified Chinese using `ABTOCRBattleState`. Conflicting win/loss phrases remain unknown.
- Each sampled OCR result is encoded as versioned JSON (`abt-ocr-battle-state-v1`) containing frame ID, presentation timestamp, status, confidence evidence, and conflict flag; the Capture Host UI exposes the JSON for inspection/copying.
- The JavaScript adapter validates the same envelope schema via `normalizeEnvelope`, and `autopilot-orchestrator.detectOutcome({ocrEnvelope})` routes valid evidence through the existing outcome verifier. JS tests cover valid and contradictory envelopes; Swift XCTest covers classification, Chinese phrases, conflict handling, and Codable round-trip.
- **Remaining integration boundary:** this is a defined native-to-JS data contract, not a live transport. The standalone SwiftUI host currently displays the JSON; it does not yet send it to a running JavaScript engine. Do not claim a fully connected real-time native-to-JS closed loop.
- Native Swift code and XCTest are not yet confirmed compiled or run on an iPad. Keep dynamic cross-app input disabled.


## P1 detector evaluation qualification gate (2026-12-25)

- Added `autopilot-model-validation.js` to validate a local detector evaluation report against explicit minimum test-set size, precision, recall, mAP50, per-class sample counts, per-class mAP50, SHA-256 identifiers, evaluation provenance, and disjoint train/validation/test image IDs.
- The detector adapter reports `evaluationQualified` and structured rejection reasons when a report is supplied. It deliberately keeps `modelValidated:false` and `executionEligible:false`: a JSON report is not independent proof of model quality or real-game accuracy.
- Added `tests/autopilot-model-validation.test.js` for qualified reports, data leakage/duplicate IDs, weak metrics/missing provenance, and detector-adapter integration.
- This closes a software acceptance gap for model evaluation; it does not supply a trained Angry Birds Transformers model, real gameplay dataset, or measured precision/recall. Real model qualification requires running the evaluator against a separately labelled, licensed, representative dataset.


## P1 本地标注数据集评估器（2026-12-25）

- 新增 `autopilot-dataset-evaluator.js`：直接从本地标注图像记录和模型预测计算 IoU=0.5 的类别 AP、mAP50、Precision、Recall；不接受调用方直接填写指标作为评估结果。
- 评估仅使用 test split 计算指标；生成训练/验证/测试 ID 列表、模型 SHA-256、数据集指纹和评估运行标识，再交给现有质量门禁。
- 新增测试覆盖：119/120 命中、漏检、重复误检、数据切分、非法边界框、模型摘要和 AP/IoU 确定性。
- 评估器不包含 ABT 训练模型或标注截图。必须由用户提供本地模型输出和有许可、代表真实游戏场景的标注数据，才会产生有意义的实际指标。
- 即使评估达标，也只允许标记为候选 advisory 模型；`executionEligible=false`，不会开启设备自动输入。
