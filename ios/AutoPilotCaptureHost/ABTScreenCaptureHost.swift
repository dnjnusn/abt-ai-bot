import Foundation
import ScreenCaptureKit
import CoreMedia
import CoreVideo

/// iOS/iPadOS 27+ capture sink. The app must obtain SCContentFilter
/// through Apple's system content-sharing picker after explicit user consent.
/// This type captures frames only; it does not inject touches into other apps.
@available(iOS 27.0, *)
final class ABTScreenCaptureHost: NSObject, SCStreamOutput, SCStreamDelegate {
    typealias FrameHandler = (ABTPixelFrame) -> Void
    typealias ErrorHandler = (Error) -> Void
    private let queue = DispatchQueue(label: "abt.capture.frames", qos: .userInitiated)
    private let onFrame: FrameHandler
    private let onFrameError: ErrorHandler
    private var stream: SCStream?
    private var sampleCounter = 0
    private(set) var isRunning = false

    init(onFrame: @escaping FrameHandler, onFrameError: @escaping ErrorHandler = { _ in }) {
        self.onFrame = onFrame
        self.onFrameError = onFrameError
    }

    func start(filter: SCContentFilter, width: Int = 1280, height: Int = 720) async throws {
        guard stream == nil else { return }
        sampleCounter = 0
        let config = SCStreamConfiguration()
        config.width = max(320, min(width, 1920))
        config.height = max(240, min(height, 1080))
        config.pixelFormat = kCVPixelFormatType_32BGRA
        config.minimumFrameInterval = CMTime(value: 1, timescale: 12)
        config.queueDepth = 3
        let candidate = SCStream(filter: filter, configuration: config, delegate: self)
        try candidate.addStreamOutput(self, type: .screen, sampleHandlerQueue: queue)
        try await candidate.startCapture()
        stream = candidate
        isRunning = true
    }

    func stop() async {
        guard let current = stream else { return }
        stream = nil
        isRunning = false
        try? await current.stopCapture()
    }

    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer,
                of outputType: SCStreamOutputType) {
        guard outputType == .screen, CMSampleBufferIsValid(sampleBuffer) else { return }
        sampleCounter += 1
        // Skip five of every six frames before allocating an owned pixel copy.
        guard sampleCounter.isMultiple(of: 6),
              let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        do {
            let frame = try ABTPixelBufferAdapter.copyBGRA(
                pixelBuffer, presentationTime: CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
            )
            onFrame(frame)
        } catch {
            onFrameError(error)
        }
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        isRunning = false
        self.stream = nil
        onFrameError(error)
    }
}