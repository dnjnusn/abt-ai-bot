import XCTest
import CoreMedia
import CoreVideo
@testable import ABTAutoPilotCaptureHost

final class ABTPixelBufferAdapterTests: XCTestCase {
    func testCopiesBGRAIntoOwnedPayloadWithStride() throws {
        var buffer: CVPixelBuffer?
        let status = CVPixelBufferCreate(
            kCFAllocatorDefault, 16, 8, kCVPixelFormatType_32BGRA,
            [kCVPixelBufferIOSurfacePropertiesKey: [:]] as CFDictionary, &buffer
        )
        XCTAssertEqual(status, kCVReturnSuccess)
        let pixelBuffer = try XCTUnwrap(buffer)
        let frame = try ABTPixelBufferAdapter.copyBGRA(
            pixelBuffer, presentationTime: CMTime(value: 1, timescale: 30)
        )
        XCTAssertEqual(frame.width, 16)
        XCTAssertEqual(frame.height, 8)
        XCTAssertEqual(frame.pixelFormat, "bgra8")
        XCTAssertEqual(frame.data.count, frame.rowBytes * frame.height)
        XCTAssertGreaterThanOrEqual(frame.rowBytes, frame.width * 4)
        XCTAssertFalse(frame.id.isEmpty)\n        // Native frames must share the Unix-epoch millisecond clock used by JS Date.now().\n        XCTAssertGreaterThan(frame.timestampMs, 1_700_000_000_000)
    }

    func testRejectsInvalidPresentationTimestamp() throws {
        var buffer: CVPixelBuffer?
        XCTAssertEqual(CVPixelBufferCreate(
            kCFAllocatorDefault, 8, 8, kCVPixelFormatType_32BGRA, nil, &buffer
        ), kCVReturnSuccess)
        XCTAssertThrowsError(try ABTPixelBufferAdapter.copyBGRA(
            try XCTUnwrap(buffer), presentationTime: .invalid
        ))
    }

    func testRejectsUnsupportedPixelFormat() throws {
        var buffer: CVPixelBuffer?
        XCTAssertEqual(CVPixelBufferCreate(
            kCFAllocatorDefault, 8, 8, kCVPixelFormatType_420YpCbCr8BiPlanarFullRange, nil, &buffer
        ), kCVReturnSuccess)
        XCTAssertThrowsError(try ABTPixelBufferAdapter.copyBGRA(
            try XCTUnwrap(buffer), presentationTime: CMTime(value: 1, timescale: 30)
        ))
    }
}
