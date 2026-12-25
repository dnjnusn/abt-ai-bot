# ABT AI Bot Auto Pilot — 100-task acceptance ledger

This ledger separates repository implementation from acceptance that requires a trained model, an iPad, Apple signing, or a supported public input API. A source file or mock fixture is not proof of real-game operation.

Status key:
- **Implemented** — source and a corresponding automated test or explicit audit exist.
- **Partial** — source scaffold exists, but integration, evidence, or validation is incomplete.
- **Blocked** — cannot be accepted without external hardware, data, platform capability, or authorization.
- **Pending CI** — latest source is committed but the matching workflow has not completed.

## A. Product and engineering foundation (01–10)
1. Define Auto Pilot scope and non-goals — **Implemented**.
2. Preserve existing ABT strategy and battle modules — **Implemented**.
3. Separate observation, decision, execution, verification, and learning — **Implemented**.
4. Establish local-first/no-paid-service architecture — **Implemented**.
5. Add repository JavaScript test workflow — **Implemented**.
6. Add Python/static integrity tests — **Implemented**.
7. Add repeatable performance benchmark workflow — **Implemented**.
8. Audit iPadOS public capture/input boundaries — **Implemented**.
9. Default-disable automatic device input — **Implemented**.
10. Document 15-task baseline and device acceptance gates — **Implemented**.

## B. Frame ingestion and data contracts (11–20)
11. Define versioned game observation schema — **Implemented**.
12. Normalize known game-object taxonomy — **Implemented**.
13. Validate numeric timestamps without string coercion — **Implemented**.
14. Validate frame dimensions and pixel-count ceiling — **Implemented**.
15. Bound detections per observation — **Implemented**.
16. Reject out-of-range detection confidence — **Implemented**.
17. Support RGBA8/BGRA8 frame gateway — **Implemented**.
18. Validate row stride and owned pixel-buffer length — **Implemented**.
19. Bound FPS and latest-frame backpressure — **Implemented**.
20. Cancel queued/in-flight frame results on stop — **Pending CI**.

## C. Detector and model quality (21–30)
21. Normalize detector classes against game taxonomy — **Implemented**.
22. Reject malformed and out-of-range confidence — **Implemented**.
23. Bound detector scan and output counts — **Implemented**.
24. Report rejected, truncated, and unscanned predictions — **Implemented**.
25. Validate evaluation report provenance and schema — **Implemented**.
26. Enforce disjoint train/validation/test identifiers — **Implemented**.
27. Fingerprint dataset labels and source images — **Implemented**.
28. Calculate test-split IoU/AP50 and mAP50 — **Implemented**.
29. Calculate test-split precision and recall — **Implemented**.
30. Train and validate a real ABT-specific detector on licensed labelled screenshots — **Blocked**.

## D. Tracking and scene interpretation (31–40)
31. Enforce strictly increasing frame timestamps — **Implemented**.
32. Reject stale and future frames — **Implemented**.
33. Bound tracker history length — **Implemented**.
34. Bound detections per tracked frame — **Implemented**.
35. Copy/project tracker detections into owned snapshots — **Implemented**.
36. Reject malformed coordinates and confidence — **Pending CI**.
37. Fuse multi-frame detections into advisory tracks — **Implemented**.
38. Reuse existing threat assessment — **Implemented**.
39. Reuse vision duplicate suppression and motion estimates — **Implemented**.
40. Validate target identity and tracking accuracy on real ABT footage — **Blocked**.

## E. Tactical intelligence and planning (41–50)
41. Reuse existing strategy/playbook library — **Implemented**.
42. Reuse threat ranking — **Implemented**.
43. Reuse character/weapon loadout ranking — **Implemented**.
44. Emit bounded top-loadout advisories — **Implemented**.
45. Generate non-executable action candidates — **Implemented**.
46. Attach evidence traces to action candidates — **Partial**.
47. Add confidence-aware action ranking — **Partial**.
48. Calibrate ballistic aim against real game shots — **Blocked**.
49. Validate tactical recommendations against held-out game sessions — **Blocked**.
50. Demonstrate repeatable improvement in real battle outcomes — **Blocked**.

## F. Control loop and device safety (51–60)
51. Create unified control-loop coordinator — **Implemented**.
52. Require current-cycle planned action identity — **Implemented**.
53. Bind human confirmation to action and cycle IDs — **Implemented**.
54. Reject forged or modified action objects — **Implemented**.
55. Limit each cycle to one execution attempt — **Pending CI**.
56. Prevent stale inference from replacing newer observations — **Pending CI**.
57. Prevent late execution results mutating a newer cycle — **Pending CI**.
58. Propagate emergency stop to the device bridge — **Implemented**.
59. Require verified capture and touch capabilities before execution — **Implemented**.
60. Prove safe dynamic cross-app input on public iPadOS APIs — **Blocked**.

## G. Outcome verification and learning (61–70)
61. Detect explicit terminal game phases — **Implemented**.
62. Reject contradictory terminal evidence — **Implemented**.
63. Require high-confidence UI evidence — **Implemented**.
64. Normalize native OCR evidence envelopes — **Implemented**.
65. Reject OCR text/label mismatch and forged claims — **Implemented**.
66. Classify English and Simplified Chinese terminal phrases in native OCR — **Partial**.
67. Import bounded OCR JSONL exports — **Implemented**.
68. Replay OCR events deterministically offline — **Implemented**.
69. Gate review on a verified outcome — **Implemented**.
70. Validate win/loss classification against a labelled real-game corpus — **Blocked**.

## H. Native iPadOS capture host (71–80)
71. Define XcodeGen iPadOS project scaffold — **Partial**.
72. Present system screen-sharing picker — **Partial**.
73. Start ScreenCaptureKit only after user selection — **Partial**.
74. Request BGRA capture format — **Partial**.
75. Copy CVPixelBuffer rows with stride validation — **Partial**.
76. Convert capture arrival time to Unix-epoch milliseconds — **Partial**.
77. Run on-device Vision OCR on sampled frames — **Partial**.
78. Journal OCR events locally and export by explicit ShareLink — **Partial**.
79. Compile and run Swift XCTest on macOS CI — **Blocked / CI pending**.
80. Sign, install, and test capture on a physical iPad while ABT is visible — **Blocked**.

## I. End-to-end integration and operations (81–90)
81. Connect pixel gateway to local detector adapter — **Implemented**.
82. Connect detector output to target tracker — **Implemented**.
83. Connect tracks to threat and tactical analysis — **Implemented**.
84. Connect tactical plan to safety-gated control loop — **Implemented**.
85. Connect terminal-state evidence to review — **Implemented**.
86. Forward native OCR JSONL into the offline Lab replay — **Implemented**.
87. Stream native OCR live into the JavaScript runtime — **Blocked**.
88. Measure capture-to-decision end-to-end latency on iPad — **Blocked**.
89. Measure sustained FPS, thermal load, memory, and battery on iPad — **Blocked**.
90. Exercise recovery across app interruption, capture loss, and detector failure on device — **Blocked**.

## J. Release and field acceptance (91–100)
91. Keep automatic input disabled by default — **Implemented**.
92. Keep purchases/currency spending outside the automation scope — **Implemented**.
93. Exclude jailbreak, private APIs, and unauthorized injection — **Implemented**.
94. Require explicit user consent for screen capture — **Partial**.
95. Add a physical emergency-stop acceptance test — **Blocked**.
96. Run complete JavaScript/Python CI on the latest exact HEAD — **Pending CI**.
97. Complete macOS XcodeGen generation and Swift build — **Blocked / CI pending**.
98. Complete signed iPad installation and smoke test — **Blocked**.
99. Complete supervised end-to-end battle acceptance with real footage and approved input — **Blocked**.
100. Publish release readiness report with measured performance and task evidence — **Blocked**.

## Current increment — 2026-12-25
- Hardened observation validation: strict numeric timestamps, bounded image dimensions/pixels/detections, and invalid confidence rejection.
- Hardened target tracking: bounded history and detections, stale/future/time-order checks, and owned/projected detection snapshots.
- Hardened frame gateway: requires byte-array pixel data, copies incoming pixels, and cancels in-flight output when stopped.
- Added regression tests for observation bounds, tracker ownership/limits, and frame-gateway stop cancellation.
- Preserved single-frame advisory evidence in push() while keeping multi-frame fusion for snapshots; this repairs a CI-discovered regression.
- Latest relevant workflows must pass on the exact latest commit before this increment is marked green. No 100× speedup or 50% code reduction is claimed; no code deletions are included in this increment.


## Current increment — control-loop snapshot integrity (2026-12-25)
- Control-loop cycle plans and observations are recursively frozen before being retained internally.
- Public cycle snapshots and event snapshots are detached copies and recursively immutable; nested review state and event details cannot be modified by callers to corrupt internal state or audit records.
- Added regression tests for top-level and nested mutation attempts. Exact-head CI for this increment is pending; do not mark tasks accepted until it passes.
- No speedup ratio or code-size reduction is claimed from this hardening change.


## Current increment — frame identity and event snapshot integrity (2026-12-25)
- Frame gateway event snapshots are detached immutable copies, preventing callers from mutating the retained event log through diagnostics.
- Target tracker rejects duplicate frame IDs within its bounded history and rejects detections outside the shared game-state taxonomy before fusion.
- Tracker snapshots now include the latest accepted timestamp for explicit freshness diagnostics.
- Added regression tests for event snapshot immutability, duplicate frame identity, unknown target classes, and retained frame count.
- Exact-head CI is pending. These are source-level safeguards; they do not establish detector accuracy or live iPad performance.


## Current increment — sparse detector input rejection (2026-12-25)
- Target tracker now validates every detection index explicitly and rejects sparse arrays and array-shaped detection records instead of silently skipping holes.
- Added regression tests proving malformed arrays do not enter retained tracking history.
- This closes an input-shape ambiguity at the tracker boundary; exact-head CI is pending.


## Current increment — detector/tracker malformed-input and lifecycle coverage (2026-12-25)
- Both detector adapter and target tracker now reject sparse arrays and array-shaped records at their input boundaries.
- Added tracker tests for exact stale/future timestamp boundaries, reset semantics, bounded frame history and snapshot ownership.
- Added detector tests ensuring malformed rows are counted as invalid rather than silently accepted or misclassified as unknown game classes.
- Exact-head CI must pass before treating these checks as accepted. No model accuracy, real-time iPad performance or dynamic input claim is made.


## Current increment — shared observation boundary hardening (2026-12-25)
- `createObservation()` now rejects sparse detection arrays rather than silently treating holes as absent detections.
- `normalizeDetection()` rejects array-shaped objects; detector adapter and tracker apply the same malformed-row policy.
- Added tests across the game-state, detector and tracker boundaries for sparse arrays and array-shaped rows.
- Latest code CI is pending; acceptance remains conditional on the exact-head run. These checks validate input structure, not game-specific recognition accuracy.


## Current increment — strict vision evidence admission (2026-12-25)
- The shared vision fusion boundary now rejects unknown taxonomy classes, array-shaped marks and supplied confidence values outside [0,1]; it no longer clamps invalid manual confidence into a perfect score.
- Model-derived marks still require an explicit confidence at or above the configured threshold; manual marks may omit confidence and receive the existing neutral default.
- Added regression tests for unknown classes, forged confidence, sparse arrays and array-shaped marks.
- Exact-head CI pending; this hardens evidence admission and does not establish model accuracy.


## Current increment — annotation audit complexity reduction (2026-12-25)
- Replaced the annotation audit's all-pairs collision scan with a 2D spatial hash using the same 0.006 normalized-distance threshold.
- Collision pairs are sorted back into deterministic original index order, preserving actionable review output.
- Sparse annotation arrays are now explicitly invalid and cannot be reported as ready.
- Added regression coverage for sparse input, collision ordering and 4,000 separated marks. Exact-head CI is pending.


## Current increment — bounded decision and OCR evidence pipelines (2026-12-25)
- Terminal outcome detection scans at most 1,000 evidence rows, rejects sparse/array-shaped records and reports scanned/rejected/unscanned counts.
- OCR terminal normalization rejects confidence outside [0,1], sparse/array-shaped records, and reports its bounded scan coverage; native envelopes reject malformed evidence rows.
- Advisory planning scans at most 2,000 suggestions and 1,000 threat rows, rejects malformed records and forged confidence, bounds text fields and priority values, and keeps every output action non-executable pending human confirmation.
- Added dedicated planner tests and outcome/OCR boundary regression tests. Exact-head CI remains the acceptance gate.


## Current increment — native OCR persistence and frame hardening (2026-12-25)
- Replaced full-history file reads on each OCR journal append with a serialized file-size check and append-only FileHandle write; per-file capacity remains bounded.
- Added concurrent append, exact capacity, and oversized single-event tests. The journal is explicitly lock-protected and safe to share with the OCR worker queue.
- Repaired the SwiftUI capture host's journal integration and added explicit JSONL ShareLink export plus clear-log action. This remains file-based export, not live JS transport.
- Added overflow-checked pixel-count, row-byte, and payload-size arithmetic before native frame copies and Vision OCR; added integer-overflow regression tests.
- Source and static checks are updated; macOS XcodeGen/Swift build remains the required compiler gate.

- Added a single-slot OCR worker permit: when Vision falls behind, sampled frames are skipped rather than queued as unbounded full-resolution buffers; skipped work is surfaced in the host UI.

- Native capture now samples one of every six 12-FPS stream callbacks before copying BGRA bytes, targeting approximately 2 OCR frames/second; a single-slot worker permit drops backlogged samples instead of accumulating full-frame buffers.
- Native pixel-copy and Vision input paths now enforce both an 8,294,400-pixel ceiling and a 40 MB payload ceiling, with overflow-safe dimension/stride multiplication.

- Serialized native capture lifecycle with a generation token: a stop during asynchronous stream startup invalidates that pending start, and frames are ignored until the selected stream is installed. This prevents a late startup from silently reviving capture after a stop request.

- Serialized picker selection changes with a generation token: a stale asynchronous selection cannot replace a newer selection or restart capture after cancellation/stop. Cancellation now reports its final status after the stop completes.
