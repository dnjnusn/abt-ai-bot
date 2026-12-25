import Foundation
import CoreGraphics
import Vision

struct ABTRecognizedText: Codable {
    let text: String
    let confidence: Float
    /// Vision normalized coordinates: origin at the lower-left.
    let x: Double
    let y: Double
    let width: Double
    let height: Double
}

/// On-device OCR for HUD/debug text. This is not a game-object detector.
/// Call it on a dedicated worker queue, never on the SCStream callback queue.
final class ABTFrameTextRecognizer {
    enum RecognitionError: Error { case invalidImage }

    func recognize(_ frame: ABTPixelFrame, maximumResults: Int = 24) throws -> [ABTRecognizedText] {
        let (minimumRowBytes, rowOverflow) = frame.width.multipliedReportingOverflow(by: 4)
        let (requiredBytes, byteOverflow) = frame.rowBytes.multipliedReportingOverflow(by: frame.height)
        let (pixelCount, pixelOverflow) = frame.width.multipliedReportingOverflow(by: frame.height)
        guard frame.width > 0, frame.height > 0, frame.rowBytes >= minimumRowBytes,
              !rowOverflow, !byteOverflow, !pixelOverflow, pixelCount <= 8_294_400,
              requiredBytes <= 40_000_000, frame.data.count >= requiredBytes,
              frame.pixelFormat == "bgra8" else {
            throw RecognitionError.invalidImage
        }
        guard let provider = CGDataProvider(data: frame.data as CFData),
              let image = CGImage(
                width: frame.width, height: frame.height,
                bitsPerComponent: 8, bitsPerPixel: 32,
                bytesPerRow: frame.rowBytes,
                space: CGColorSpaceCreateDeviceRGB(),
                bitmapInfo: CGBitmapInfo.byteOrder32Little.union(.premultipliedFirst),
                provider: provider, decode: nil,
                shouldInterpolate: false, intent: .defaultIntent
              ) else {
            throw RecognitionError.invalidImage
        }

        let request = VNRecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = false
        request.recognitionLanguages = ["en-US", "zh-Hans"]
        try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
        let limit = max(1, min(maximumResults, 64))
        return (request.results ?? []).compactMap { observation in
            guard let candidate = observation.topCandidates(1).first,
                  candidate.confidence >= 0.35 else { return nil }
            let box = observation.boundingBox
            return ABTRecognizedText(
                text: String(candidate.string.prefix(96)),
                confidence: candidate.confidence,
                x: Double(box.origin.x), y: Double(box.origin.y),
                width: Double(box.width), height: Double(box.height)
            )
        }.sorted { $0.confidence > $1.confidence }.prefix(limit).map { $0 }
    }
}