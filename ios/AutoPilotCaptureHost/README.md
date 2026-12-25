# iPadOS ScreenCaptureKit host prototype

This is a native integration prototype, not a built or signed iPad app.

## Platform and consent

- Target iOS/iPadOS 27+ and an Xcode SDK that exposes the current ScreenCaptureKit iOS APIs.
- The containing app must present Apple's system content-sharing picker and pass the user-selected `SCContentFilter` to `ABTScreenCaptureHost.start(filter:)`.
- The user must explicitly authorize screen sharing. The host does not silently start capture.
- Frames are copied into owned BGRA payloads with the original presentation timestamp; the host now runs generic on-device Vision OCR on a bounded sampling schedule.
- The repository includes a SwiftUI picker host and an XcodeGen project specification, but app signing, native build execution, physical-device installation, and game-specific object recognition remain unverified or unimplemented.

## Important execution boundary

ScreenCaptureKit supplies screen frames, not cross-app touch injection. The iPad app must not claim autonomous gameplay based on this capture host. Keep `automatic_input_enabled=false`. No private APIs, jailbreak, or Switch Control gesture scripting are used as a substitute for dynamic AI touch.

## Physical-device acceptance

1. Build with iOS/iPadOS 27+ SDK and run on a physical iPad.
2. Select full display through the system picker and grant permission.
3. Verify Angry Birds Transformers appears in captured frames.
4. Record frame timestamps, effective FPS, dropped frames, end-to-end latency, memory, and battery impact.
5. Switch foreground/background and verify stream behavior.
6. Stop sharing in the system UI; verify stream stops and the host releases resources.
7. Do not enable input execution; public dynamic cross-app touch support remains unverified/unavailable.

Official references:
- https://developer.apple.com/documentation/ScreenCaptureKit
- https://developer.apple.com/documentation/screencapturekit/capturing-screen-content-on-ios
- https://developer.apple.com/documentation/screencapturekit/scstream


## Frame payload adapter

`ABTPixelBufferAdapter.copyBGRA` copies a ScreenCaptureKit `CVPixelBuffer` into owned `Data` while the pixel buffer is read-locked. It emits `bgra8`, row stride, dimensions, UUID, and Unix-epoch arrival timestamp in milliseconds, matching the JavaScript frame-gateway input contract. The media presentation timestamp is validated but deliberately not forwarded because its clock domain is not Unix epoch. Padded row strides are preserved. Unsupported pixel formats, invalid timestamps, oversized frames, and buffer access errors are rejected. The host forwards conversion errors to its error callback. This Swift source is still uncompiled/unverified on hardware.

## iPadOS app shell and consent picker

The directory now includes an XcodeGen project specification (`ios/project.yml`), a minimal SwiftUI app entry point (`ABTAutoPilotApp.swift`), and `ABTScreenCapturePicker.swift`. The app presents Apple's shared `SCContentSharingPicker`; it registers as an observer before presentation and only starts `SCStream` after receiving the user's selected `SCContentFilter`. Cancel and explicit stop both stop the stream. No capture begins automatically.

The app Info.plist declares `NSScreenCaptureUsageDescription` and the documented `screen-capture` background mode so a full-display stream can continue when the capture host is no longer frontmost. The user must still grant sharing in Apple's system UI, and the app must keep a clear capture status visible. Background continuation and actual target-game visibility require physical iPad validation.

Generate the project on a Mac with XcodeGen:

```sh
cd ios
xcodegen generate --spec project.yml
xcodebuild build-for-testing \
  -project ABTAutoPilotCaptureHost.xcodeproj \
  -scheme ABTAutoPilotCaptureHost \
  -destination "generic/platform=iOS Simulator" \
  CODE_SIGNING_ALLOWED=NO
```

A GitHub Actions workflow runs this build gate on macOS for iOS-source changes. The XCTest target covers BGRA buffer copying, timestamp rejection and pixel-format rejection. A successful simulator build is not evidence that an actual iPad can capture the game; the hardware checklist above remains mandatory. No dynamic touch executor is included and `automatic_input_enabled` remains false.

## Local OCR stage

`ABTFrameTextRecognizer.swift` uses Apple's Vision `VNRecognizeTextRequest` on-device to extract up to 24 HUD/debug text candidates from a copied BGRA frame. The capture host runs OCR on a dedicated serial worker queue once every six frames (nominally about 2 Hz at the configured 12 FPS), keeping Vision work off the ScreenCaptureKit callback queue. The UI displays a short text preview. This is generic OCR only: it does not identify pigs, vehicles, transformers, weapons, projectiles, health bars, or win/loss state, and must not be represented as the trained game detector. Two XCTest cases reject wrong-format and truncated payloads.

## Native OCR event handoff (JSONL)

The capture host now appends each sampled OCR battle-state envelope to a bounded local JSONL journal in the app Documents directory. The UI exposes an explicit ShareLink export action once events exist. The journal is capped at 2 MB by default and refuses further appends instead of growing without bound. The JavaScript OCR adapter provides `normalizeJSONL` to validate and import exported envelopes in bounded batches (2 MB / 2,000 events by default).

This is a real, user-mediated offline handoff from the native capture app to the JS project. It is **not** a live socket, embedded JS runtime, automatic file synchronization, or unattended gameplay loop. The user must export the file and pass its contents to the JS ingestion adapter. Physical device export/import and native compilation remain pending.
