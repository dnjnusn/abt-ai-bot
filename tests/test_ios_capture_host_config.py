import plistlib
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class IOSCaptureHostConfigTests(unittest.TestCase):
    def test_info_plist_declares_user_notice_and_screen_capture_mode(self):
        info_path = ROOT / 'ios/AutoPilotCaptureHost/Info.plist'
        with info_path.open('rb') as stream:
            info = plistlib.load(stream)
        self.assertIn('授权', info['NSScreenCaptureUsageDescription'])
        self.assertIn('screen-capture', info['UIBackgroundModes'])

    def test_xcodegen_spec_contains_app_and_unit_test_targets(self):
        spec = (ROOT / 'ios/project.yml').read_text(encoding='utf-8')
        self.assertIn('iOS: "27.0"', spec)
        self.assertIn('ABTAutoPilotCaptureHostTests:', spec)
        self.assertIn('ABTAutoPilotCaptureHost:', spec)
        self.assertIn('ABTAutoPilotCaptureHostTests', spec)

    def test_capture_picker_requires_system_filter_callback(self):
        source = (ROOT / 'ios/AutoPilotCaptureHost/ABTScreenCapturePicker.swift').read_text(encoding='utf-8')
        self.assertIn('picker.add(self)', source)
        self.assertIn('picker.present()', source)
        self.assertIn('didUpdateWith filter: SCContentFilter', source)
        self.assertIn('host.start(filter: filter)', source)\n        self.assertIn('selectionGeneration', source)\n        self.assertIn('isCurrentSelection(token)', source)\n        self.assertIn('guard self?.isCurrentSelection(token) == true else { return }', source)\n        self.assertIn('_ = advanceSelection()', source)
        host = (ROOT / 'ios/AutoPilotCaptureHost/ABTScreenCaptureHost.swift').read_text(encoding='utf-8')
        self.assertIn('config.pixelFormat = kCVPixelFormatType_32BGRA', host)

    def test_local_vision_ocr_is_wired_without_claiming_object_detection(self):
        recognizer = (ROOT / 'ios/AutoPilotCaptureHost/ABTFrameTextRecognizer.swift').read_text(encoding='utf-8')
        app = (ROOT / 'ios/AutoPilotCaptureHost/ABTAutoPilotApp.swift').read_text(encoding='utf-8')
        self.assertIn('VNRecognizeTextRequest', recognizer)
        self.assertIn('recognizer.recognize(frame)', app)
        host = (ROOT / 'ios/AutoPilotCaptureHost/ABTScreenCaptureHost.swift').read_text(encoding='utf-8')
        self.assertIn('sampleCounter.isMultiple(of: 6)', host)
        self.assertIn('reserveStart()', host)
        self.assertIn('generation == token', host)
        self.assertIn('detachStream()', host)
        self.assertIn('if !install(candidate, generation: token)', host)
        self.assertNotIn('receivedFrames % 6 == 0', app)
        self.assertIn('DispatchSemaphore(value: 1)', app)
        self.assertIn('ocrPermit.wait(timeout: .now())', app)
        self.assertIn('defer { ocrPermit.signal() }', app)
        self.assertIn('not a game-object detector', recognizer)

    def test_native_ocr_emits_versioned_terminal_state_json(self):
        state = (ROOT / 'ios/AutoPilotCaptureHost/ABTOCRBattleState.swift').read_text(encoding='utf-8')
        app = (ROOT / 'ios/AutoPilotCaptureHost/ABTAutoPilotApp.swift').read_text(encoding='utf-8')
        recognizer = (ROOT / 'ios/AutoPilotCaptureHost/ABTFrameTextRecognizer.swift').read_text(encoding='utf-8')
        self.assertIn('abt-ocr-battle-state-v1', state)
        self.assertIn('ABTOCRBattleState.classify', app)
        self.assertIn('JSONEncoder().encode(outcome)', app)
        self.assertIn('journal.append(outcome)', app)
        self.assertIn('ShareLink(item: url)', app)
        self.assertIn('ABTOCREventJournal', app)
        self.assertIn('zh-Hans', recognizer)\n        state = (ROOT / 'ios/AutoPilotCaptureHost/ABTOCRBattleState.swift').read_text(encoding='utf-8')\n        self.assertIn('confidence.isFinite', state)\n        self.assertIn('timestampMs.isFinite', state)\n        self.assertIn('maxX <= 1', state)
        journal = (ROOT / 'ios/AutoPilotCaptureHost/ABTOCREventJournal.swift').read_text(encoding='utf-8')
        self.assertIn('guard isValid(event) else { return false }', journal)
        self.assertIn('event.evidence.allSatisfy', journal)
        self.assertIn('isValidTerminalEvidence', journal)
        self.assertIn('terminalLabels[normalized] == status', state)
        self.assertIn('en-US', recognizer)

    def test_capture_host_does_not_enable_dynamic_input(self):
        app = (ROOT / 'ios/AutoPilotCaptureHost/ABTAutoPilotApp.swift').read_text(encoding='utf-8')
        loop = (ROOT / 'autopilot-control-loop.js').read_text(encoding='utf-8')
        self.assertIn('动态跨 App 触控关闭', app)
        self.assertIn('automaticInputEnabled!==true', loop)
        self.assertNotIn('automatic_input_enabled=true', app)

    def test_pr_workflow_has_macos_native_build_gate(self):
        workflow = (ROOT / '.github/workflows/abt-tests.yml').read_text(encoding='utf-8')
        self.assertIn('ios-capture-host:', workflow)
        self.assertIn('runs-on: macos-latest', workflow)
        self.assertIn('xcodebuild build-for-testing', workflow)
        self.assertIn('iOS 27', workflow)


    def test_ocr_journal_uses_bounded_append_without_reading_entire_history(self):
        journal = (ROOT / 'ios/AutoPilotCaptureHost/ABTOCREventJournal.swift').read_text(encoding='utf-8')
        self.assertIn('attributesOfItem', journal)
        self.assertIn('FileHandle(forWritingTo:', journal)
        self.assertIn('maxBytes - line.count', journal)
        self.assertNotIn('Data(contentsOf: fileURL)', journal)

    def test_native_frame_arithmetic_is_overflow_checked(self):
        adapter = (ROOT / 'ios/AutoPilotCaptureHost/ABTPixelBufferAdapter.swift').read_text(encoding='utf-8')
        recognizer = (ROOT / 'ios/AutoPilotCaptureHost/ABTFrameTextRecognizer.swift').read_text(encoding='utf-8')
        self.assertIn('multipliedReportingOverflow', adapter)
        self.assertIn('multipliedReportingOverflow', recognizer)
        self.assertIn('testRejectsIntegerOverflowInFrameDimensionsAndByteCount', (ROOT / 'ios/AutoPilotCaptureHostTests/ABTFrameTextRecognizerTests.swift').read_text(encoding='utf-8'))


if __name__ == '__main__':
    unittest.main()


