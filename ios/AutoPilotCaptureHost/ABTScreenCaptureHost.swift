import Foundation
import ScreenCaptureKit
import CoreMedia
import CoreVideo

/// iOS/iPadOS 27+ capture sink. The app must obtain SCContentFilter
/// through Apple's system content-sharing picker after explicit user consent.
/// This type captures frames only; it does not inject touches into other apps.
@available(iOS 27.0, *)
final class ABTScreenCaptureHost: NSObject, SCStreamOutput, SCStreamDelegate {
    typealias FrameHandler = (CVPixelBuffer, CMTime) -> Void
    private let queue = DispatchQueue(label: "abt.capture.frames", qos: .userInitiated)
    private let onFrame: FrameHandler
    private var stream: SCStream?
    private(set) var isRunning = false

    init(onFrame: @escaping FrameHandler) { self.onFrame = onFrame }

    func start(filter: SCContentFilter, width: Int = 1280, height: Int = 720) async throws {
        guard stream == nil else { return }
        let config = SCStreamConfiguration()
        config.width = max(320, min(width, 1920))
        config.height = max(240, min(height, 1080))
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
        guard outputType == .screen,
              CMSampleBufferIsValid(sampleBuffer),
              let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        onFrame(pixelBuffer, CMSampleBufferGetPresentationTimeStamp(sampleBuffer))
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        isRunning = false
        self.stream = nil
    }
}