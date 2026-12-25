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
        let minConfidence = max(0.5, min(1.0, threshold))
        let accepted = rows.compactMap { row -> Evidence? in
            guard Double(row.confidence) >= minConfidence else { return nil }
            let text = row.text.trimmingCharacters(in: .whitespacesAndNewlines)
                .uppercased().trimmingCharacters(in: CharacterSet(charactersIn: " !！。.,:：;；"))
            guard let label = terminalLabels[text] else { return nil }
            return Evidence(text: String(row.text.prefix(96)),
                            confidence: Double(row.confidence), label: label)
        }
        let labels = Set(accepted.map(\.label))
        let conflict = labels.count > 1
        let status = conflict ? "unknown" : (labels.first ?? "unknown")
        return Self(schema: "abt-ocr-battle-state-v1", frameID: frameID,
                    timestampMs: timestampMs, status: status,
                    confirmed: labels.count == 1, evidence: conflict ? [] : accepted,
                    conflict: conflict)
    }

    private static let terminalLabels: [String: String] = [
        "VICTORY": "win", "LEVEL COMPLETE": "win", "MISSION COMPLETE": "win",
        "胜利": "win", "关卡完成": "win", "任务完成": "win",
        "DEFEAT": "loss", "GAME OVER": "loss", "MISSION FAILED": "loss",
        "失败": "loss", "战败": "loss", "任务失败": "loss"
    ]
}
