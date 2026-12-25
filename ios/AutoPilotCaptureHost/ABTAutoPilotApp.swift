import SwiftUI

@available(iOS 27.0, *)
@main
struct ABTAutoPilotApp: App {
    var body: some Scene {
        WindowGroup { CaptureHostView() }
    }
}

@available(iOS 27.0, *)
struct CaptureHostView: View {
    @State private var status = "尚未授权采集"
    @State private var capture: ABTScreenCapturePicker?

    var body: some View {
        VStack(spacing: 18) {
            Text("ABT Auto Pilot · Capture Host").font(.title2.bold())
            Text(status).font(.body).multilineTextAlignment(.center)
            Button("选择并授权整屏采集") { presentPicker() }
                .buttonStyle(.borderedProminent)
            Button("停止采集") { capture?.stopCapture() }
                .buttonStyle(.bordered)
            Text("安全状态：动态跨 App 触控关闭")
                .font(.footnote).foregroundStyle(.secondary)
            Text("本程序只采集用户授权的画面，不会自动操作游戏。")
                .font(.footnote).multilineTextAlignment(.center)
        }
        .padding()
    }

    private func presentPicker() {
        guard capture == nil else {
            capture?.presentFullDisplayPicker()
            return
        }
        let host = ABTScreenCaptureHost(onFrame: { _ in
            // Frame delivery is intentionally non-blocking; inference is a separate stage.
        }, onFrameError: { error in
            DispatchQueue.main.async { status = "帧转换失败：\\(error.localizedDescription)" }
        })
        let picker = ABTScreenCapturePicker(host: host) { message in
            DispatchQueue.main.async { status = message }
        }
        capture = picker
        picker.presentFullDisplayPicker()
    }
}
