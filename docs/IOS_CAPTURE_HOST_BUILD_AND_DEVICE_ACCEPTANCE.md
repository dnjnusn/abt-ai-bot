# iPadOS Capture Host — build and device acceptance report

Date: 2026-12-25  
Scope: source-level native capture app scaffold; not a device acceptance certificate.

## Implemented in this increment

- `ios/project.yml`: XcodeGen specification for an iPad-only iOS 27 app and XCTest target.
- `ios/AutoPilotCaptureHost/ABTAutoPilotApp.swift`: minimal SwiftUI host with explicit start-picker and stop controls, status and received-frame counter.
- `ios/AutoPilotCaptureHost/ABTScreenCapturePicker.swift`: registers an observer with Apple's shared `SCContentSharingPicker`; starts/restarts the stream only after the OS returns a user-selected `SCContentFilter`; handles cancellation and picker errors.
- `ios/AutoPilotCaptureHost/Info.plist`: screen-capture usage description and `screen-capture` background mode, matching Apple's documented full-display capture sample requirements.
- `ios/AutoPilotCaptureHostTests/ABTPixelBufferAdapterTests.swift`: XCTest coverage for BGRA payload ownership/stride, invalid timestamp rejection and unsupported pixel format rejection.
- Existing `ABTScreenCaptureHost` and `ABTPixelBufferAdapter` remain the capture and pixel-copy layer.
- Existing PR CI workflow now has a macOS/iOS SDK build job and iOS path triggers.

## Acceptance state

| Check | Status | Evidence / limitation |
|---|---|---|
| XcodeGen project spec | Implemented | `ios/project.yml` |
| System picker observer | Implemented in source | User must select and authorize in system UI |
| Stream start after consent | Implemented in source | `SCContentFilter` callback starts `SCStream` |
| Explicit stop/cancel | Implemented in source | Host stop path |
| Frame heartbeat UI | Implemented in source | Shows received frame count and dimensions |
| BGRA adapter tests | Written, not run | Requires macOS/Xcode/iOS 27 SDK |
| Native project generation | Not verified | XcodeGen not run in this environment |
| Swift compilation | Not verified | No successful Xcode build result yet |
| iPad install/signing | Not done | Requires developer signing and physical device |
| Target game visibility | Not tested | Must verify Angry Birds Transformers appears in captured frames |
| FPS/latency/drop rate/power/memory | Not measured | Physical-device performance test required |
| Frame-to-JS detector integration | Not implemented in native app | Frame callback currently reports heartbeat; it does not invoke JS detector or inference |
| Dynamic cross-app touch | Not implemented | No public third-party dynamic touch API verified |
| Autonomous gameplay | Not accepted | Input remains disabled; no real device action path |

## Build command

On a Mac with Xcode containing the iOS 27 SDK and XcodeGen installed:

```sh
cd ios
xcodegen generate --spec project.yml
xcodebuild build-for-testing \
  -project ABTAutoPilotCaptureHost.xcodeproj \
  -scheme ABTAutoPilotCaptureHost \
  -destination "generic/platform=iOS Simulator" \
  CODE_SIGNING_ALLOWED=NO
```

The `ios-capture-host` job in `.github/workflows/abt-tests.yml` is configured to run this build gate on PRs. No successful run for the new native target is currently recorded. Do not interpret the existing JavaScript/Python CI pass as Swift compilation.

## iPad physical acceptance procedure

1. Build and sign the app with an iOS/iPadOS 27+ Xcode SDK.
2. Install on a physical iPad and launch the capture host.
3. Tap the system picker button; choose full-display sharing and grant consent.
4. Switch to Angry Birds Transformers and confirm the capture counter advances and frames show the actual game.
5. Record effective FPS, dropped frames, frame age, end-to-end inference latency, memory and battery impact for at least a 10-minute run.
6. Background/foreground the host, revoke sharing from system UI, and confirm stream termination and resource release.
7. Repeat with orientation changes and app interruptions.
8. Keep dynamic input disabled. Do not mark full automation accepted until a separate, documented, public and permitted dynamic input route is proven and end-to-end action feedback passes.

## Alternative if iPad input remains unavailable

Keep the iPad as the authorized capture/monitor/control surface, but run the game in a separate environment that provides a legitimate automation input API. Connect the local decision engine to that environment's documented API. This is a separate-host architecture, not direct automation of the iPad game app.

## Repository-level configuration tests

`tests/test_ios_capture_host_config.py` adds five standard-library Python checks for plist syntax/privacy/background declarations, XcodeGen app/test target wiring, consent-gated picker flow, default-off input safety, and the macOS native build job. These run under the existing Python unittest discovery command; the native XCTest target remains separate and still requires Xcode.


## Local OCR increment (source added; native execution unverified)

- Added `ABTFrameTextRecognizer.swift` using on-device Vision OCR with confidence filtering, normalized bounding boxes and a hard result cap.
- Connected OCR to the authorized capture callback on a separate serial worker queue, sampled once every six frames to bound load; the host UI shows a text preview.
- Added XCTest source for wrong pixel format and truncated frame rejection, plus Python static wiring checks.
- OCR is generic HUD/text extraction, not object recognition or game-state classification. No native build/test or iPad OCR accuracy/performance result is available yet.
