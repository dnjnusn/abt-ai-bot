import tempfile
import unittest
from pathlib import Path
from scripts.learn_from_videos import canonical_video_url, clean_vtt, MAX_CAPTION_ATTEMPTS, SEARCH_TIMEOUT, CAPTION_TIMEOUT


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

    def test_collection_has_a_bounded_time_budget(self):
        self.assertLessEqual(MAX_CAPTION_ATTEMPTS, 6)
        self.assertLessEqual(SEARCH_TIMEOUT, 45)
        self.assertLessEqual(CAPTION_TIMEOUT, 35)

    def test_empty_vtt_returns_empty_text(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "empty.vtt"
            path.write_text("WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n", encoding="utf-8")
            self.assertEqual(clean_vtt(path), "")


if __name__ == "__main__":
    unittest.main()

    def test_vtt_cleaner_decodes_named_and_numeric_html_entities(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "entities.vtt"
            path.write_text(
                "WEBVTT\\n\\n00:00:01.000 --> 00:00:02.000\\n"
                "Aim &amp; fire: &#39;TNT&#39; &quot;now&quot;\\n",
                encoding="utf-8",
            )
            self.assertEqual(clean_vtt(path), 'Aim & fire: \'TNT\' "now"')
