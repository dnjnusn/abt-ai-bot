import Foundation
import ScreenCaptureKit

/// Owns the system picker observer and starts capture only after the user
/// selects a source in Apple's picker. No custom or silent capture path exists.
@available(iOS 27.0, *)
final class ABTScreenCapturePicker: NSObject, SCContentSharingPickerObserver {
    typealias StatusHandler = (String) -> Void
    private let host: ABTScreenCaptureHost
    private let picker: SCContentSharingPicker
    private let onStatus: StatusHandler
    private var isObserving = false

    init(host: ABTScreenCaptureHost, onStatus: @escaping StatusHandler) {
        self.host = host
        self.picker = SCContentSharingPicker.shared
        self.onStatus = onStatus
        super.init()
    }

    func presentFullDisplayPicker() {
        guard picker.isAvailable else {
            onStatus("系统屏幕共享选择器当前不可用")
            return
        }
        if !isObserving {
            picker.add(self)
            isObserving = true
        }
        var configuration = SCContentSharingPickerConfiguration()
        configuration.showsMicrophoneControl = false
        configuration.showsCameraControl = false
        picker.defaultConfiguration = configuration
        onStatus("等待用户在系统界面选择并授权屏幕画面")
        picker.present()
    }

    func stopCapture() {
        Task { [host, onStatus] in
            await host.stop()
            onStatus("采集已停止")
        }
    }

    func contentSharingPicker(_ picker: SCContentSharingPicker,
                              didUpdateWith filter: SCContentFilter,
                              for stream: SCStream?) {
        Task { [host, onStatus] in
            await host.stop()
            do {
                try await host.start(filter: filter)
                onStatus("系统授权的屏幕采集已启动；尚未验证目标游戏画面")
            } catch {
                onStatus("启动采集失败：\\(error.localizedDescription)")
            }
        }
    }

    func contentSharingPicker(_ picker: SCContentSharingPicker,
                              didCancelFor stream: SCStream?) {
        stopCapture()
        onStatus("用户取消了屏幕共享选择")
    }

    func contentSharingPickerStartDidFailWithError(_ error: Error) {
        onStatus("系统选择器启动失败：\\(error.localizedDescription)")
    }

    deinit {
        if isObserving { picker.remove(self) }
    }
}
