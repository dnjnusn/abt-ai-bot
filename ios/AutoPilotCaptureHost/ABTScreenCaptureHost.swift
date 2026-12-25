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
    private let lifecycleLock = NSLock()
    private let onFrame: FrameHandler
    private let onFrameError: ErrorHandler
    private var stream: SCStream?
    private var isStarting = false
    private var generation = 0
    private var running = false
    private var sampleCounter = 0

    init(onFrame: @escaping FrameHandler, onFrameError: @escaping ErrorHandler = { _ in }) {
        self.onFrame = onFrame
        self.onFrameError = onFrameError
    }

    var isRunning: Bool {
        lifecycleLock.lock()
        defer { lifecycleLock.unlock() }
        return running
    }

    private func reserveStart() -> Int? {
        lifecycleLock.lock()
        defer { lifecycleLock.unlock() }
        guard stream == nil, !isStarting else { return nil }
        generation += 1
        isStarting = true
        return generation
    }

    private func install(_ candidate: SCStream, generation token: Int) -> Bool {
        lifecycleLock.lock()
        defer { lifecycleLock.unlock() }
        guard generation == token, isStarting else { return false }
        stream = candidate
        isStarting = false
        running = true
        return true
    }

    private func failStart(generation token: Int) {
        lifecycleLock.lock()
        defer { lifecycleLock.unlock() }
        if generation == token { isStarting = false }
    }

    private func detachStream() -> SCStream? {
        lifecycleLock.lock()
        defer { lifecycleLock.unlock() }
        generation += 1
        isStarting = false
        running = false
        let current = stream
        stream = nil
        return current
    }

    private func markStopped(_ stoppedStream: SCStream) {
        lifecycleLock.lock()
        defer { lifecycleLock.unlock() }
        guard stream === stoppedStream else { return }
        stream = nil
        generation += 1
        running = false
        isStarting = false
    }

    func start(filter: SCContentFilter, width: Int = 1280, height: Int = 720) async throws {
        guard let token = reserveStart() else { return }
        sampleCounter = 0
        let config = SCStreamConfiguration()
        config.width = max(320, min(width, 1920))
        config.height = max(240, min(height, 1080))
        config.pixelFormat = kCVPixelFormatType_32BGRA
        config.minimumFrameInterval = CMTime(value: 1, timescale: 12)
        config.queueDepth = 3
        let candidate = SCStream(filter: filter, configuration: config, delegate: self)
        do {
            try candidate.addStreamOutput(self, type: .screen, sampleHandlerQueue: queue)
            try await candidate.startCapture()
            if !install(candidate, generation: token) {
                try? await candidate.stopCapture()
            }
        } catch {
            failStart(generation: token)
            throw error
        }
    }

    func stop() async {
        guard let current = detachStream() else { return }
        try? await current.stopCapture()
    }

    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer,
                of outputType: SCStreamOutputType) {
        guard outputType == .screen, CMSampleBufferIsValid(sampleBuffer), isRunning else { return }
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
        markStopped(stream)
        onFrameError(error)
    }
}
