import XCTest
@testable import ABTAutoPilotCaptureHost

final class ABTOCREventJournalTests: XCTestCase {
    func testAppendsCodableEventsAsJSONLinesAndExportsFile() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let url = directory.appendingPathComponent("events.jsonl")
        let journal = ABTOCREventJournal(fileURL: url, maxBytes: 32_768)
        let event = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: "frame-1",
            timestampMs: 1_700_000_000_000, status: "win", confirmed: true,
            evidence: [.init(text: "VICTORY", confidence: 0.99, label: "win")],
            conflict: false
        )
        XCTAssertTrue(try journal.append(event))
        XCTAssertTrue(try journal.append(event))
        XCTAssertEqual(journal.exportURL(), url)
        let text = try String(contentsOf: url, encoding: .utf8)
        XCTAssertEqual(text.split(separator: "\n").count, 2)
        XCTAssertTrue(text.contains("\"schema\":\"abt-ocr-battle-state-v1\""))
        try journal.clear()
        XCTAssertNil(journal.exportURL())
        try? FileManager.default.removeItem(at: directory)
    }

    func testJournalStopsAtConfiguredSizeLimit() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let url = directory.appendingPathComponent("events.jsonl")
        let journal = ABTOCREventJournal(fileURL: url, maxBytes: 16_384)
        let event = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: "frame-2",
            timestampMs: 1_700_000_000_000, status: "unknown", confirmed: false,
            evidence: [], conflict: false
        )
        var accepted = 0
        while try journal.append(event) { accepted += 1 }
        XCTAssertGreaterThan(accepted, 0)
        XCTAssertLessThanOrEqual(try Data(contentsOf: url).count, 16_384)
        try journal.clear()
        try? FileManager.default.removeItem(at: directory)
    }
}
