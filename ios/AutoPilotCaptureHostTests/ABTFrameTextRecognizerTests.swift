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