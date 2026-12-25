import Foundation

/// Bounded JSONL handoff for native OCR events. This is an explicit export
/// bridge, not a live socket or a claim that JavaScript is embedded in the host.
final class ABTOCREventJournal: @unchecked Sendable {
    private let lock = NSLock()
    private let fileURL: URL
    private let maxBytes: Int

    init(fileURL: URL? = nil, maxBytes: Int = 2_000_000) {
        let root = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first
            ?? FileManager.default.temporaryDirectory
        self.fileURL = fileURL ?? root.appendingPathComponent("abt-ocr-events.jsonl")
        self.maxBytes = max(16_384, maxBytes)
    }

    @discardableResult
    func append(_ event: ABTOCRBattleState) throws -> Bool {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        var line = try encoder.encode(event)
        line.append(0x0A)
        guard line.count <= maxBytes else { return false }

        lock.lock()
        defer { lock.unlock() }
        try FileManager.default.createDirectory(
            at: fileURL.deletingLastPathComponent(),
            withIntermediateDirectories: true
        )

        let manager = FileManager.default
        let exists = manager.fileExists(atPath: fileURL.path)
        let currentSize: Int
        if exists {
            let attributes = try manager.attributesOfItem(atPath: fileURL.path)
            guard let size = attributes[.size] as? NSNumber else {
                throw CocoaError(.fileReadUnknown)
            }
            currentSize = size.intValue
        } else {
            currentSize = 0
        }
        guard currentSize >= 0, currentSize <= maxBytes - line.count else { return false }

        if exists {
            let handle = try FileHandle(forWritingTo: fileURL)
            defer { try? handle.close() }
            try handle.seekToEnd()
            try handle.write(contentsOf: line)
        } else {
            try line.write(to: fileURL, options: .atomic)
        }
        return true
    }

    func exportURL() -> URL? {
        lock.lock()
        defer { lock.unlock() }
        return FileManager.default.fileExists(atPath: fileURL.path) ? fileURL : nil
    }

    func clear() throws {
        lock.lock()
        defer { lock.unlock() }
        if FileManager.default.fileExists(atPath: fileURL.path) {
            try FileManager.default.removeItem(at: fileURL)
        }
    }
}
