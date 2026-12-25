import XCTest
@testable import ABTAutoPilotCaptureHost

final class ABTOCRBattleStateTests: XCTestCase {
    private func row(_ text: String, confidence: Float = 0.99,
                     x: Double = 0.1, y: Double = 0.2,
                     width: Double = 0.3, height: Double = 0.1) -> ABTRecognizedText {
        ABTRecognizedText(text: text, confidence: confidence,
                          x: x, y: y, width: width, height: height)
    }

    func testExactHighConfidenceVictoryPhraseProducesConfirmedWin() {
        let state = ABTOCRBattleState.classify(frameID: "f1", timestampMs: 1000,
                                               rows: [row("LEVEL COMPLETE", confidence: 0.98)])
        XCTAssertEqual(state.schema, "abt-ocr-battle-state-v1")
        XCTAssertEqual(state.status, "win")
        XCTAssertTrue(state.confirmed)
        XCTAssertFalse(state.conflict)
    }

    func testWeakAndOrdinaryHudTextRemainUnknown() {
        let state = ABTOCRBattleState.classify(frameID: "f2", timestampMs: 2000,
            rows: [row("DEFEAT", confidence: 0.7), row("ENERGY 100")])
        XCTAssertEqual(state.status, "unknown")
        XCTAssertFalse(state.confirmed)
    }

    func testConflictingWinAndLossSignalsAreNotGuessed() {
        let state = ABTOCRBattleState.classify(frameID: "f3", timestampMs: 3000,
                                               rows: [row("VICTORY"), row("DEFEAT")])
        XCTAssertEqual(state.status, "unknown")
        XCTAssertTrue(state.conflict)
        XCTAssertTrue(state.evidence.isEmpty)
    }

    func testChineseTerminalPhraseAndJSONEnvelope() throws {
        let state = ABTOCRBattleState.classify(frameID: "f4", timestampMs: 4000,
                                               rows: [row("关卡完成", confidence: 0.96)])
        let data = try JSONEncoder().encode(state)
        let decoded = try JSONDecoder().decode(ABTOCRBattleState.self, from: data)
        XCTAssertEqual(decoded, state)
        XCTAssertEqual(decoded.status, "win")
    }

    func testRejectsNonFiniteConfidenceAndInvalidNormalizedGeometry() {
        let rows = [
            row("VICTORY", confidence: .nan),
            row("VICTORY", x: -0.1),
            row("VICTORY", x: 0.8, width: 0.4),
            row("VICTORY", y: 0.2, height: .infinity),
            row("DEFEAT", confidence: 1.1)
        ]
        let state = ABTOCRBattleState.classify(frameID: "f5", timestampMs: 5000, rows: rows)
        XCTAssertEqual(state.status, "unknown")
        XCTAssertFalse(state.confirmed)
        XCTAssertTrue(state.evidence.isEmpty)
    }

    func testInvalidFrameIdentityOrTimestampCannotConfirmOutcome() {
        let rows = [row("VICTORY")]
        for (frameID, timestamp) in [("", 6000.0), ("f6", 0.0), ("f7", Double.nan), ("f8", .infinity)] {
            let state = ABTOCRBattleState.classify(frameID: frameID, timestampMs: timestamp, rows: rows)
            XCTAssertEqual(state.status, "unknown")
            XCTAssertEqual(state.timestampMs, 0)
            XCTAssertNoThrow(try JSONEncoder().encode(state))
            XCTAssertFalse(state.confirmed)
            XCTAssertTrue(state.evidence.isEmpty)
        }
    }

    func testInvalidThresholdFallsBackToConservativeDefault() {
        let state = ABTOCRBattleState.classify(frameID: "f9", timestampMs: 9000,
                                               rows: [row("VICTORY", confidence: 0.8)],
                                               threshold: .nan)
        XCTAssertEqual(state.status, "unknown")
    }
}
