import Foundation

/// Versioned, transport-neutral OCR event. A future JS/native bridge can pass
/// this JSON envelope without inventing a second OCR schema.
struct ABTOCRBattleState: Codable, Equatable {
    let schema: String
    let frameID: String
    let timestampMs: Double
    let status: String
    let confirmed: Bool
    let evidence: [Evidence]
    let conflict: Bool

    struct Evidence: Codable, Equatable {
        let text: String
        let confidence: Double
        let label: String
    }

    static func classify(frameID: String, timestampMs: Double,
                         rows: [ABTRecognizedText], threshold: Double = 0.92) -> Self {
        let minConfidence = threshold.isFinite ? max(0.5, min(1.0, threshold)) : 0.92
        guard !frameID.isEmpty, timestampMs.isFinite, timestampMs > 0 else {
            return Self(schema: "abt-ocr-battle-state-v1", frameID: frameID,
                        timestampMs: 0, status: "unknown",
                        confirmed: false, evidence: [], conflict: false)
        }
        let accepted = rows.compactMap { row -> Evidence? in
            let confidence = Double(row.confidence)
            let maxX = row.x + row.width
            let maxY = row.y + row.height
            guard confidence.isFinite, (0.0...1.0).contains(confidence),
                  row.x.isFinite, row.y.isFinite, row.width.isFinite, row.height.isFinite,
                  row.width > 0, row.height > 0,
                  row.x >= 0, row.y >= 0, maxX <= 1, maxY <= 1,
                  confidence >= minConfidence else { return nil }
            let text = row.text.trimmingCharacters(in: .whitespacesAndNewlines)
                .uppercased().trimmingCharacters(in: CharacterSet(charactersIn: " !！。.,:：;；"))
            guard let label = terminalLabels[text] else { return nil }
            return Evidence(text: String(row.text.prefix(96)),
                            confidence: confidence, label: label)
        }
        let labels = Set(accepted.map(\.label))
        let conflict = labels.count > 1
        let status = conflict ? "unknown" : (labels.first ?? "unknown")
        return Self(schema: "abt-ocr-battle-state-v1", frameID: frameID,
                    timestampMs: timestampMs, status: status,
                    confirmed: labels.count == 1, evidence: conflict ? [] : accepted,
                    conflict: conflict)
    }

    static func isValidTerminalEvidence(_ evidence: Evidence, status: String) -> Bool {
        guard evidence.confidence.isFinite, (0.0...1.0).contains(evidence.confidence) else { return false }
        let normalized = evidence.text.trimmingCharacters(in: .whitespacesAndNewlines)
            .uppercased().trimmingCharacters(in: CharacterSet(charactersIn: " !！。.,:：;；"))
        return terminalLabels[normalized] == status && evidence.label == status
    }

    private static let terminalLabels: [String: String] = [
        "VICTORY": "win", "LEVEL COMPLETE": "win", "MISSION COMPLETE": "win",
        "胜利": "win", "关卡完成": "win", "任务完成": "win",
        "DEFEAT": "loss", "GAME OVER": "loss", "MISSION FAILED": "loss",
        "失败": "loss", "战败": "loss", "任务失败": "loss"
    ]
}
