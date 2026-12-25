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
    private let selectionLock = NSLock()
    private var selectionGeneration = 0
    private var isObserving = false

    init(host: ABTScreenCaptureHost, onStatus: @escaping StatusHandler) {
        self.host = host
        self.picker = SCContentSharingPicker.shared
        self.onStatus = onStatus
        super.init()
    }

    private func advanceSelection() -> Int {
        selectionLock.lock()
        defer { selectionLock.unlock() }
        selectionGeneration += 1
        return selectionGeneration
    }

    private func isCurrentSelection(_ token: Int) -> Bool {
        selectionLock.lock()
        defer { selectionLock.unlock() }
        return selectionGeneration == token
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
        _ = advanceSelection()
        Task { [host, onStatus] in
            await host.stop()
            onStatus("采集已停止")
        }
    }

    func contentSharingPicker(_ picker: SCContentSharingPicker,
                              didUpdateWith filter: SCContentFilter,
                              for stream: SCStream?) {
        let token = advanceSelection()
        Task { [host, onStatus, weak self] in
            await host.stop()
            guard self?.isCurrentSelection(token) == true else { return }
            do {
                try await host.start(filter: filter)
                guard self?.isCurrentSelection(token) == true else {
                    await host.stop()
                    return
                }
                onStatus("系统授权的屏幕采集已启动；尚未验证目标游戏画面")
            } catch {
                if self?.isCurrentSelection(token) == true {
                    onStatus("启动采集失败：\\(error.localizedDescription)")
                }
            }
        }
    }

    func contentSharingPicker(_ picker: SCContentSharingPicker,
                              didCancelFor stream: SCStream?) {
        _ = advanceSelection()
        Task { [host, onStatus] in
            await host.stop()
            onStatus("用户取消了屏幕共享选择")
        }
    }

    func contentSharingPickerStartDidFailWithError(_ error: Error) {
        onStatus("系统选择器启动失败：\\(error.localizedDescription)")
    }

    deinit {
        if isObserving { picker.remove(self) }
    }
}
