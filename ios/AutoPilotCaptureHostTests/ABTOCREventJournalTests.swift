import XCTest
@testable import ABTAutoPilotCaptureHost

private final class ABTJournalTestCounter {
    private let lock = NSLock()
    private var storage = 0

    func increment() {
        lock.lock()
        storage += 1
        lock.unlock()
    }

    var value: Int {
        lock.lock()
        defer { lock.unlock() }
        return storage
    }
}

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

    func testConcurrentAppendsRemainCompleteAndWithinLimit() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let url = directory.appendingPathComponent("events.jsonl")
        let journal = ABTOCREventJournal(fileURL: url, maxBytes: 65_536)
        let event = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: "concurrent",
            timestampMs: 1_700_000_000_000, status: "unknown", confirmed: false,
            evidence: [], conflict: false
        )
        let queue = DispatchQueue(label: "abt.journal.concurrent", attributes: .concurrent)
        let group = DispatchGroup()
        let count = ABTJournalTestCounter()
        for _ in 0..<100 {
            group.enter()
            queue.async {
                if (try? journal.append(event)) == true { count.increment() }
                group.leave()
            }
        }
        group.wait()
        let data = try Data(contentsOf: url)
        let lines = String(data: data, encoding: .utf8)!.split(separator: "\n")
        XCTAssertEqual(lines.count, count.value)
        XCTAssertGreaterThan(count.value, 0)
        XCTAssertLessThanOrEqual(data.count, 65_536)
        for line in lines {
            let decoded = try JSONDecoder().decode(ABTOCRBattleState.self, from: Data(line.utf8))
            XCTAssertEqual(decoded.frameID, "concurrent")
        }
        try journal.clear()
        try? FileManager.default.removeItem(at: directory)
    }

    func testSingleOversizedEventIsRejectedWithoutCreatingFile() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let url = directory.appendingPathComponent("events.jsonl")
        let journal = ABTOCREventJournal(fileURL: url, maxBytes: 16_384)
        let event = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: String(repeating: "x", count: 20_000),
            timestampMs: 1_700_000_000_000, status: "unknown", confirmed: false,
            evidence: [], conflict: false
        )
        XCTAssertFalse(try journal.append(event))
        XCTAssertNil(journal.exportURL())
        try? FileManager.default.removeItem(at: directory)
    }
    func testRejectsMalformedTerminalEventsBeforeCreatingFile() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let url = directory.appendingPathComponent("events.jsonl")
        let journal = ABTOCREventJournal(fileURL: url, maxBytes: 32_768)
        let forged = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: "forged",
            timestampMs: 1_700_000_000_000, status: "win", confirmed: false,
            evidence: [], conflict: false
        )
        XCTAssertFalse(try journal.append(forged))
        XCTAssertNil(journal.exportURL())
        try? FileManager.default.removeItem(at: directory)
    }

    func testRejectsNonFiniteTimestampAndEvidenceConfidence() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let url = directory.appendingPathComponent("events.jsonl")
        let journal = ABTOCREventJournal(fileURL: url, maxBytes: 32_768)
        let invalidTimestamp = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: "bad-time",
            timestampMs: .nan, status: "unknown", confirmed: false,
            evidence: [], conflict: false
        )
        let invalidEvidence = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: "bad-confidence",
            timestampMs: 1_700_000_000_000, status: "win", confirmed: true,
            evidence: [.init(text: "VICTORY", confidence: .infinity, label: "win")],
            conflict: false
        )
        XCTAssertFalse(try journal.append(invalidTimestamp))
        XCTAssertFalse(try journal.append(invalidEvidence))
        XCTAssertNil(journal.exportURL())
        try? FileManager.default.removeItem(at: directory)
    }

    func testRejectsForgedVictoryLabelWithUnrecognizedText() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let url = directory.appendingPathComponent("events.jsonl")
        let journal = ABTOCREventJournal(fileURL: url, maxBytes: 32_768)
        let forged = ABTOCRBattleState(
            schema: "abt-ocr-battle-state-v1", frameID: "forged-text",
            timestampMs: 1_700_000_000_000, status: "win", confirmed: true,
            evidence: [.init(text: "NOT VICTORY", confidence: 0.99, label: "win")],
            conflict: false
        )
        XCTAssertFalse(try journal.append(forged))
        XCTAssertNil(journal.exportURL())
        try? FileManager.default.removeItem(at: directory)
    }

}
