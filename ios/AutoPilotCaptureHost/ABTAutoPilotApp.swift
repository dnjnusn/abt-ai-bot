import SwiftUI

@available(iOS 27.0, *)
@MainActor
final class CaptureHostModel: ObservableObject {
    @Published private(set) var status = "尚未授权采集"
    @Published private(set) var frameCount = 0
    @Published private(set) var skippedOCRFrames = 0
    @Published private(set) var latestText = "等待本地文字识别"
    @Published private(set) var latestOutcomeJSON = "等待终局证据"
    @Published private(set) var journalURL: URL?
    private let journal = ABTOCREventJournal()
    private var picker: ABTScreenCapturePicker?

    func presentPicker() {
        if let picker {
            picker.presentFullDisplayPicker()
            return
        }
        let recognitionQueue = DispatchQueue(label: "abt.local.vision.ocr", qos: .userInitiated)
        let recognizer = ABTFrameTextRecognizer()
        let journal = self.journal
        let ocrPermit = DispatchSemaphore(value: 1)
        let host = ABTScreenCaptureHost(onFrame: { [weak self] frame in
            let width = frame.width, height = frame.height
            Task { @MainActor [weak self] in
                self?.frameCount += 1
                self?.status = "已收到授权画面帧：\(width)×\(height)；OCR 抽样约 2 FPS"
            }
            guard ocrPermit.wait(timeout: .now()) == .success else {
                Task { @MainActor [weak self] in self?.skippedOCRFrames += 1 }
                return
            }
            recognitionQueue.async { [weak self] in
                defer { ocrPermit.signal() }
                do {
                    let results = try recognizer.recognize(frame)
                    let summary = results.prefix(8).map(\.text).joined(separator: " · ")
                    let outcome = ABTOCRBattleState.classify(
                        frameID: frame.id, timestampMs: frame.timestampMs, rows: results
                    )
                    let payload = (try? JSONEncoder().encode(outcome))
                        .flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
                    let journaled: Bool
                    do {
                        journaled = try journal.append(outcome)
                    } catch {
                        journaled = false
                    }
                    let exportURL = journal.exportURL()
                    Task { @MainActor [weak self] in
                        self?.latestText = summary.isEmpty ? "当前帧未识别到清晰文字" : summary
                        self?.latestOutcomeJSON = payload
                        self?.journalURL = exportURL
                        if !journaled {
                            self?.status = "OCR 事件日志达到容量上限或写入失败；请导出/清理日志"
                        }
                    }
                } catch {
                    Task { @MainActor [weak self] in
                        self?.latestText = "OCR 分析失败：\(error.localizedDescription)"
                    }
                }
            }
        }, onFrameError: { [weak self] error in
            Task { @MainActor [weak self] in
                self?.status = "帧转换失败：\(error.localizedDescription)"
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

    func clearJournal() {
        do {
            try journal.clear()
            journalURL = nil
            status = "OCR 事件日志已清空"
        } catch {
            status = "清空 OCR 日志失败：\(error.localizedDescription)"
        }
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
            Text("已分析帧数：\(model.frameCount)").font(.footnote).monospacedDigit()
            Text("本地 OCR：\(model.latestText)").font(.footnote).multilineTextAlignment(.center)
            Text("终局证据 JSON：\(model.latestOutcomeJSON)")
                .font(.caption2).textSelection(.enabled).multilineTextAlignment(.leading)
            Button("选择并授权整屏采集") { model.presentPicker() }
                .buttonStyle(.borderedProminent)
            Button("停止采集") { model.stopCapture() }
                .buttonStyle(.bordered)
            if let url = model.journalURL {
                ShareLink(item: url) {
                    Label("导出 OCR JSONL", systemImage: "square.and.arrow.up")
                }
                Button("清空 OCR 日志", role: .destructive) { model.clearJournal() }
            } else {
                Text("尚无可导出的 OCR 日志").font(.footnote).foregroundStyle(.secondary)
            }
            Text("安全状态：动态跨 App 触控关闭")
                .font(.footnote).foregroundStyle(.secondary)
            Text("本程序只采集用户授权的画面，不会自动操作游戏。")
                .font(.footnote).multilineTextAlignment(.center)
        }
        .padding()
    }
}
