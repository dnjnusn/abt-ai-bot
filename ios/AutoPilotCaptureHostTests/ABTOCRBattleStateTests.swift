import XCTest
@testable import ABTAutoPilotCaptureHost

final class ABTOCRBattleStateTests: XCTestCase {
    func testExactHighConfidenceVictoryPhraseProducesConfirmedWin() {
        let row = ABTRecognizedText(text: "LEVEL COMPLETE", confidence: 0.98,
                                    x: 0.1, y: 0.2, width: 0.3, height: 0.1)
        let state = ABTOCRBattleState.classify(frameID: "f1", timestampMs: 1000, rows: [row])
        XCTAssertEqual(state.schema, "abt-ocr-battle-state-v1")
        XCTAssertEqual(state.status, "win")
        XCTAssertTrue(state.confirmed)
        XCTAssertFalse(state.conflict)
    }

    func testWeakAndOrdinaryHudTextRemainUnknown() {
        let rows = [
            ABTRecognizedText(text: "DEFEAT", confidence: 0.7, x: 0, y: 0, width: 0.2, height: 0.1),
            ABTRecognizedText(text: "ENERGY 100", confidence: 0.99, x: 0, y: 0, width: 0.2, height: 0.1)
        ]
        let state = ABTOCRBattleState.classify(frameID: "f2", timestampMs: 2000, rows: rows)
        XCTAssertEqual(state.status, "unknown")
        XCTAssertFalse(state.confirmed)
    }

    func testConflictingWinAndLossSignalsAreNotGuessed() {
        let rows = [
            ABTRecognizedText(text: "VICTORY", confidence: 0.99, x: 0, y: 0, width: 0.2, height: 0.1),
            ABTRecognizedText(text: "DEFEAT", confidence: 0.99, x: 0, y: 0, width: 0.2, height: 0.1)
        ]
        let state = ABTOCRBattleState.classify(frameID: "f3", timestampMs: 3000, rows: rows)
        XCTAssertEqual(state.status, "unknown")
        XCTAssertTrue(state.conflict)
        XCTAssertTrue(state.evidence.isEmpty)
    }

    func testChineseTerminalPhraseAndJSONEnvelope() throws {
        let row = ABTRecognizedText(text: "关卡完成", confidence: 0.96,
                                    x: 0, y: 0, width: 0.2, height: 0.1)
        let state = ABTOCRBattleState.classify(frameID: "f4", timestampMs: 4000, rows: [row])
        let data = try JSONEncoder().encode(state)
        let decoded = try JSONDecoder().decode(ABTOCRBattleState.self, from: data)
        XCTAssertEqual(decoded, state)
        XCTAssertEqual(decoded.status, "win")
    }
}
