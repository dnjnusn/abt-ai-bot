import XCTest
@testable import ABTAutoPilotCaptureHost

final class ABTFrameTextRecognizerTests: XCTestCase {
    func testRejectsNonBGRAFrameBeforeRunningVision() {
        let frame = ABTPixelFrame(
            id: "test", timestampMs: 1, width: 2, height: 2,
            rowBytes: 8, pixelFormat: "rgba8", data: Data(repeating: 0, count: 16)
        )
        XCTAssertThrowsError(try ABTFrameTextRecognizer().recognize(frame))
    }

    func testRejectsTruncatedPixelPayload() {
        let frame = ABTPixelFrame(
            id: "test", timestampMs: 1, width: 4, height: 4,
            rowBytes: 16, pixelFormat: "bgra8", data: Data(repeating: 0, count: 16)
        )
        XCTAssertThrowsError(try ABTFrameTextRecognizer().recognize(frame))
    }
}
    func testRejectsIntegerOverflowInFrameDimensionsAndByteCount() {
        let recognizer = ABTFrameTextRecognizer()
        let overflowingRow = ABTPixelFrame(
            id: "overflow-row", timestampMs: 1, width: Int.max, height: 2,
            rowBytes: Int.max, pixelFormat: "bgra8", data: Data()
        )
        XCTAssertThrowsError(try recognizer.recognize(overflowingRow))
        let overflowingBytes = ABTPixelFrame(
            id: "overflow-bytes", timestampMs: 1, width: 1, height: Int.max,
            rowBytes: 8, pixelFormat: "bgra8", data: Data()
        )
        XCTAssertThrowsError(try recognizer.recognize(overflowingBytes))
    }
