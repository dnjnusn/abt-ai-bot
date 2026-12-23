import tempfile
import unittest
from pathlib import Path
from scripts.learn_from_videos import canonical_video_url, clean_vtt


class VideoLearningTests(unittest.TestCase):
    def test_video_ids_are_validated_and_urls_are_canonical(self):
        self.assertEqual(
            canonical_video_url("dQw4w9WgXcQ"),
            "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        )
        for value in ("", "../secret", "https://evil.example/x", "short", "abcdefghijk!"):
            self.assertIsNone(canonical_video_url(value))

    def test_vtt_cleaner_removes_timing_tags_and_duplicate_lines(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "sample.vtt"
            path.write_text(
                "WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n"
                "<c>Transform!</c>\n\n00:00:02.000 --> 00:00:03.000\n"
                "Transform!\n\n00:00:03.000 --> 00:00:04.000\n"
                "Collect &amp; upgrade\n",
                encoding="utf-8",
            )
            self.assertEqual(clean_vtt(path), "Transform! Collect & upgrade")

    def test_empty_vtt_returns_empty_text(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "empty.vtt"
            path.write_text("WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n", encoding="utf-8")
            self.assertEqual(clean_vtt(path), "")


if __name__ == "__main__":
    unittest.main()
