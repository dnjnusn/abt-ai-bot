# ABT AI Bot Auto Pilot — 15 个总任务交付与验收矩阵

## 本轮代码交付范围

本轮在独立分支上新增设备门禁、状态契约、目标跟踪、动作建议、胜负检测、复盘和集成编排。所有输出均为本地分析或待确认建议；没有真实 iPad 设备执行适配器。

| # | 总任务 | 代码/复用点 | 自动化验收 | 当前真实状态 |
|---:|---|---|---|---|
| 01 | 仓库与设备审计 | `AUTO_PILOT_DEVICE_AUDIT.md` | 文档与能力门禁 | 已完成静态审计 |
| 02 | 统一游戏状态 | `autopilot-game-state.js` | schema、边界、来源测试 | 已实现基础契约 |
| 03 | 实时视觉输入 | `autopilot-frame-gateway.js` + 设备桥 | RGBA8/BGRA8 格式、最大像素数、像素缓冲区、尺寸、时效、限帧、背压、停止测试 | 本地像素帧网关已实现；iPad 原生实时采集源未实现 |
| 04 | 目标识别 | 网关注入本地 detector；复用 `vision-evidence.js`、`prelabel.html` | detector 输入/输出与失败路径测试 | 网关可接本地 detector；Angry Birds 实时模型与实机精度未完成 |
| 05 | 目标跟踪 | `autopilot-target-tracker.js` + `vision-evidence.fuse` | 乱序/过期/缓冲测试 | 已实现对输入帧的跟踪 |
| 06 | 威胁评估 | 复用 `threat-assessment.js` | 集成输出测试 | 已接入现有启发式评估 |
| 07 | 战术决策 | 复用 `gameplay-intelligence.js`、策略库 | 计划格式与置信度门槛 | 只提供候选建议；真实策略自动闭环未完成 |
| 08 | 阵容决策 | 复用 `gameplay-workbench.rankTeam` | 现有模块已有独立测试 | 尚未接入实时自动换阵容 |
| 09 | 动作规划 | `autopilot-action-planner.js` | 坐标/动作/置信度测试 | 已实现非执行型建议计划 |
| 10 | 设备执行桥 | `device-bridge.js` | 未授权能力拒绝测试 | 能力声明必须携带 verified 与 evidenceId；默认拒绝执行；iPad 动态触控仍未实现 |
| 11 | 执行安全 | `autopilot-engine.js`、planner | 停止/门禁测试 | 软件门禁已实现；紧急停止信号已向适配器传播；设备端物理停止链路未验证 |
| 12 | 胜负检测 | `autopilot-outcome-detector.js` | 不确定结果拒判测试 | 已实现显式状态/高置信 UI 标签检测 |
| 13 | 自动复盘 | `autopilot-review.js` + `game-battle-log.js` | 仅记录已确认结果 | 已实现本地复盘数据生成 |
| 14 | 自主策略优化 | `autopilot-review.js` + `gameplay-intelligence.js` | 样本阈值和禁止自动晋升 | 只输出学习候选；自动更新策略库未实现 |
| 15 | 集成验收 | `autopilot-orchestrator.js` + tests | Node CI / Python CI | 软件集成测试；真实 iPad 验收未完成 |

## 使用边界

- 可以把人工截图或离线提取帧输入编排器，做状态标准化、跨帧跟踪、威胁评分和建议计划。
- 不能把上传截图说成实时画面；`live_capture_verified` 默认 false。
- 不能把建议计划说成已执行；`execute=false` 且 `automatic_input_enabled=false`。
- 只有明确胜负状态或高置信 UI 标签才记录胜负；未知结果保持待复核。
- 策略学习只形成候选，不自动改写正式策略库。
- 不自动购买、消耗游戏货币或使用稀有资源。

## 本轮新增帧网关

`autopilot-frame-gateway.js` 接收已由宿主提供的 RGBA/BGRA 类四通道像素缓冲区，校验 RGBA8/BGRA8 格式、最大像素数、尺寸、行跨度、时间戳和帧时效；默认限帧，使用单槽最新帧队列避免推理积压，并记录丢帧/失败。它不采集屏幕、不内置游戏识别模型、不把导入帧认定为实时帧，也不启用设备执行。测试位于 `tests/autopilot-frame-gateway.test.js`。 编排器的 `ingestPixels()` 已把 detector 输出接入状态跟踪、威胁分析和建议决策；像素帧来源仍明确标记为未验证。

## iPad 实际操作路线

1. 当前纯 Safari 网页：手动截图/视频抽帧 → 导入视觉分析 → 产生战场状态与动作建议。
2. 若要真正实时：必须有经过 iPadOS 公开 API 权限验证的画面采集宿主。
3. 若要动态跨 App 触控：必须有经过验证的执行宿主/设备桥；普通网页、快捷指令或预设辅助功能手势不等于任意动态触控 API。
4. 若 iPadOS 无法提供所需能力，备选是将游戏运行在支持合法自动化接口的外部环境，并把 iPad 作为监控/控制面板；这不再是“游戏 App 直接在 iPad 上运行”的纯 iPad 方案。

## 真实全自动验收门槛

只有在真实设备上同时通过持续画面输入、动态触控执行、操作反馈、胜负确认、异常停止和连续战斗测试，才可标记 Auto Pilot 全自动完成。本轮不得标记全自动完成。

## 本轮设备安全加固

- `device-bridge.js` 默认 fail-closed：仅声明 `liveFrameInput/crossAppTouch` 不足以启用能力，必须同时提供 `verified: true` 与非空 `evidenceId`；动作坐标和滑动终点限制在归一化屏幕范围，等待时长限制在 0–5000ms。
- 设备桥紧急停止会关闭当前桥会话，并调用宿主 `emergencyStop`（若存在）；自动驾驶引擎的紧急停止会向设备桥传播停止信号。
- 新增 `tests/autopilot-device-safety.test.js` 覆盖默认拒绝、动作边界、停止传播。
- `verified/evidenceId` 是宿主适配器提供的声明字段，不是本仓库对真实 iPad 硬件能力的独立证明；实机采集与触控仍须单独验证。没有实机验证前，不得打开真实执行。


## 2026-12-25 增量验收

- **P1 detector 适配器**：新增 `autopilot-detector-adapter.js`，支持现有游戏类别白名单、归一化坐标校验、置信度阈值、最大检测数及拒绝原因计数；`modelValidated=false`，不代表已有游戏专用模型。
- **P1 像素集成**：`ingestPixels()` 已把 detector 结果经适配器门禁后送入追踪/威胁分析；新增 `tests/autopilot-detector-adapter.test.js` 与 `tests/autopilot-pixel-integration.test.js`。
- **P3 原生采集宿主原型**：新增 `ios/AutoPilotCaptureHost/ABTScreenCaptureHost.swift`，使用 ScreenCaptureKit 接收用户授权的 `SCContentFilter` 并输出带时间戳的 `CVPixelBuffer`。此为未编译原型；没有 Xcode 工程、签名、真机运行和目标游戏捕获证据。
- **动态跨 App 触控**：仍未实现。不得以 Switch Control 预设手势或适配器声明冒充 AI 动态触控。
- **自动战斗**：仍未通过实机闭环验收；执行保持关闭。


- **BGRA buffer bridge increment:** Added `ABTPixelBufferAdapter.swift`, which copies BGRA `CVPixelBuffer` memory into owned `Data` with dimensions, row stride and millisecond presentation timestamp. `ABTScreenCaptureHost` now forwards this payload to its frame handler and reports conversion errors separately. Added JS gateway tests for padded BGRA8 row strides and truncated buffers. Swift compilation and iPad execution remain unverified.


## Control-loop integration increment

Added `autopilot-control-loop.js` as the explicit observation → advisory decision → gated execution → outcome verification → review coordinator. It composes the existing orchestrator and device bridge by dependency injection, bounds its event log, rejects operations after stop, and records cycle-level execution/verification/learning state. Execution remains disabled by default (`automaticInputEnabled` must be explicitly true); even then, a matching action-bound human confirmation and a device bridge reporting `canRunAutopilot === true` are required. This is a safety gate, not evidence that iPadOS currently exposes such an input capability. Five tests cover advisory-only operation, disabled execution, missing capability, mismatched confirmation, review and stop behavior. CI run #1291 was triggered for this increment and must be checked before acceptance.


## Pixel-to-control-loop and action authorization hardening

- Added `observePixels(frame, suggestions, decisionInput)` to the unified controller so raw pixel frames enter the existing `ingestPixels` detector/tracker path and then the same tactical decision stage; it fails closed if pixel ingestion is unavailable.
- Execution authorization now requires an active decision cycle, an exact action object present in that cycle's plan, a matching action ID and matching cycle ID in the human confirmation, explicit input opt-in, and a device bridge reporting verified full autopilot capability.
- Outcome verification requires an active cycle; review requires a verified outcome. This prevents review from silently treating an unverified state as a result.
- Added tests for pixel-to-decision integration, missing pixel adapter, forged/modified action rejection, cycle-bound confirmation, and verification-before-review ordering.
- CI #1303 exposed one test expectation mismatch (the correct result for a valid planned action with mismatched confirmation is `CONFIRMATION_REQUIRED`); corrected the assertion. CI #1304 passed all JavaScript tests, same-runner performance comparison, decision/vision/data benchmarks, release-readiness audit and Python tests.


## Native iPadOS capture app scaffold increment (2026-12-25)

- Added an XcodeGen app/test project specification, SwiftUI host, explicit system picker consent flow, SCStream startup from the OS-provided filter, cancel/stop handling, privacy usage text, and screen-capture background mode.
- Added XCTest cases for the BGRA pixel adapter and a macOS build-for-testing CI job.
- This is a source-level scaffold only. Native generation/compilation/test execution, signing, iPad installation, target-game capture, frame-to-detector forwarding, and physical performance acceptance remain unverified.
- The frame heartbeat is not game recognition. Dynamic cross-app touch is still unavailable/unimplemented; no unattended game execution is accepted.
- Detailed checklist: `docs/IOS_CAPTURE_HOST_BUILD_AND_DEVICE_ACCEPTANCE.md`.


## Native OCR subtask (2026-12-25)

- Implemented local Vision OCR for captured BGRA frames, sampled every six frames on a dedicated worker queue, with bounded output and confidence filtering.
- Added tests for invalid frame formats/truncated buffers and static wiring checks.
- This is text recognition only; target objects and game states are not recognized. Native build, XCTest execution, and iPad accuracy/performance remain unverified.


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

- 评估器现在还强制要求每张图像提供 SHA-256，并将图像摘要与标注、split 一起纳入数据集指纹，避免只哈希标注文本却忽略源图像变更。

## P3/P4 native OCR offline handoff increment

- Native iPad capture host writes sampled, versioned OCR battle-state envelopes to a bounded 2 MB JSONL journal and exposes an explicit ShareLink export action.
- JavaScript `normalizeJSONL` imports and validates exported envelopes with byte/event caps, schema checks and per-line error reporting.
- XCTest covers append/export/clear and journal size limits; Node tests cover valid batch import, malformed lines, oversized files and event-count limits.
- This closes a user-mediated native-to-JS offline data handoff. It does not implement a live socket, automatic synchronization, or embedded JS runtime. Manual export/import remains necessary.
- Native build and physical iPad verification remain pending; automatic touch execution remains disabled.

## P4 OCR replay and operator lab integration (2026-12-25)

- Added exact-text and confidence validation for imported native terminal evidence; harmless whitespace/punctuation is normalized, but unrelated HUD text cannot claim victory/defeat.
- Added deterministic `autopilot-ocr-replay.js` with duplicate-frame and non-monotonic timestamp rejection. Replay is offline and has no device or persistence side effects.
- Exposed `replayOCRBatch()` through the orchestrator and added a JSONL import/replay panel to `autopilot-lab.html`. The page loads both OCR modules before the orchestrator and enforces a 2 MB file limit.
- Added Node tests for replay outcomes, invalid batches, duplicate IDs, time ordering, forged labels, and UI script wiring.
- Latest head at this note: `901933f56808e689e43c81fc2e28818096f898f5`. Current workflow #1472 has passed the JavaScript test step; full Linux job is still running and macOS iOS build remains queued. Previous head workflow #1468 completed the Linux test job successfully.
- This provides a working offline export → import → replay path, not live native-to-JS synchronization or unattended gameplay.

## Offline OCR replay closure — 2026-12-25

- The offline lab now exposes native JSONL file selection, paste input, a 2 MB file cap, and an explicit replay action wired through the orchestrator.
- Replay validates the versioned native OCR envelope, rejects malformed batches, duplicate frame IDs, and non-monotonic timestamps, and re-runs the existing outcome detector. Results explicitly declare `executionEnabled:false` and `sideEffects:false`.
- Envelope validation now rejects invalid confidence values, unrelated text forged with a terminal label, and mixed valid/invalid evidence rows. Harmless punctuation and whitespace around exact terminal phrases are normalized.
- Node coverage includes file-lab wiring, exact phrase matching, confidence bounds, mixed evidence rejection, batch size/event limits, deterministic replay, duplicate IDs, timestamp ordering, and orchestrator wiring.
- Latest head test workflow has been queued; do not count it as passed until GitHub reports success. Native macOS compile and physical iPad acceptance remain separate gates.

## Safety and bounded-inference hardening (2026-12-25)

- Outcome detector now returns `unknown` when high-confidence UI evidence simultaneously claims win/loss or active/terminal states. It no longer accepts out-of-range confidence values above 1.
- Detector adapter rejects confidence outside [0,1], bounds per-call scanning to at most 4× the configured output limit (hard cap 2,000), and reports unscanned predictions instead of processing arbitrarily large model outputs.
- Added tests for contradictory battle labels, invalid confidence, bounded scans and explicit-state precedence.
- These changes improve fail-closed behavior and bound CPU work; they do not establish model accuracy or live gameplay acceptance.
