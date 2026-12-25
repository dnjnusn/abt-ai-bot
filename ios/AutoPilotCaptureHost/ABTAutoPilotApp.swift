import SwiftUI

@available(iOS 27.0, *)
@MainActor
final class CaptureHostModel: ObservableObject {
    @Published private(set) var status = "尚未授权采集"
    private var picker: ABTScreenCapturePicker?

    func presentPicker() {
        if let picker {
            picker.presentFullDisplayPicker()
            return
        }
        let host = ABTScreenCaptureHost(onFrame: { _ in
            // Keep capture callback bounded; inference runs in a separate local stage.
        }, onFrameError: { [weak self] error in
            Task { @MainActor [weak self] in
                self?.status = "帧转换失败：\\(error.localizedDescription)"
            }
        })
        let picker = ABTScreenCapturePicker(host: host) { [weak self] message in
            Task { @MainActor [weak self] in self?.status = message }
        }
        self.picker = picker
        picker.presentFullDisplayPicker()
    }

    func stopCapture() {
        picker?.stopCapture()
    }
}

@available(iOS 27.0, *)
@main
struct ABTAutoPilotApp: App {
    var body: some Scene {
        WindowGroup { CaptureHostView() }
    }
}

@available(iOS 27.0, *)
struct CaptureHostView: View {
    @StateObject private var model = CaptureHostModel()

    var body: some View {
        VStack(spacing: 18) {
            Text("ABT Auto Pilot · Capture Host").font(.title2.bold())
            Text(model.status).font(.body).multilineTextAlignment(.center)
            Button("选择并授权整屏采集") { model.presentPicker() }
                .buttonStyle(.borderedProminent)
            Button("停止采集") { model.stopCapture() }
                .buttonStyle(.bordered)
            Text("安全状态：动态跨 App 触控关闭")
                .font(.footnote).foregroundStyle(.secondary)
            Text("本程序只采集用户授权的画面，不会自动操作游戏。")
                .font(.footnote).multilineTextAlignment(.center)
        }
        .padding()
    }
}
