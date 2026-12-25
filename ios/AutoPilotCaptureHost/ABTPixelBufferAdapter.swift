import Foundation
import CoreMedia
import CoreVideo

/// Owned, tightly described frame payload matching autopilot-frame-gateway.js.
/// The pixel bytes are copied before the CVPixelBuffer is unlocked, so no
/// borrowed camera/screen memory escapes the callback.
struct ABTPixelFrame {
    let id: String
    let timestampMs: Double
    let width: Int
    let height: Int
    let rowBytes: Int
    let pixelFormat: String
    let data: Data
}

enum ABTPixelBufferAdapterError: Error {
    case invalidTimestamp
    case unsupportedPixelFormat
    case lockFailed
    case missingBaseAddress
    case invalidDimensions
}

enum ABTPixelBufferAdapter {
    static func copyBGRA(_ buffer: CVPixelBuffer, presentationTime: CMTime) throws -> ABTPixelFrame {
        let seconds = CMTimeGetSeconds(presentationTime)
        guard seconds.isFinite, seconds >= 0 else { throw ABTPixelBufferAdapterError.invalidTimestamp }
        guard CVPixelBufferGetPixelFormatType(buffer) == kCVPixelFormatType_32BGRA else {
            throw ABTPixelBufferAdapterError.unsupportedPixelFormat
        }
        let width = CVPixelBufferGetWidth(buffer)
        let height = CVPixelBufferGetHeight(buffer)
        let rowBytes = CVPixelBufferGetBytesPerRow(buffer)
        let (pixelCount, pixelOverflow) = width.multipliedReportingOverflow(by: height)
        let (minimumRowBytes, rowOverflow) = width.multipliedReportingOverflow(by: 4)
        let (byteCount, byteOverflow) = rowBytes.multipliedReportingOverflow(by: height)
        guard width > 0, height > 0, rowBytes >= minimumRowBytes,
              !pixelOverflow, !rowOverflow, !byteOverflow,
              pixelCount <= 8_294_400, byteCount <= 40_000_000 else {
            throw ABTPixelBufferAdapterError.invalidDimensions
        }
        guard CVPixelBufferLockBaseAddress(buffer, .readOnly) == kCVReturnSuccess else {
            throw ABTPixelBufferAdapterError.lockFailed
        }
        defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
        guard let base = CVPixelBufferGetBaseAddress(buffer) else {
            throw ABTPixelBufferAdapterError.missingBaseAddress
        }
        let bytes = Data(bytes: base, count: byteCount)
        return ABTPixelFrame(
            id: UUID().uuidString,
            // The JS frame gateway compares timestamps with Date.now() (Unix epoch ms).
            // CMSampleBuffer PTS is a media/host clock, not Unix epoch; mixing them
            // makes every native frame look stale. Stamp arrival in wall-clock time.
            timestampMs: Date().timeIntervalSince1970 * 1_000,
            width: width,
            height: height,
            rowBytes: rowBytes,
            pixelFormat: "bgra8",
            data: bytes
        )
    }
}