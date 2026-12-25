import tempfile
import unittest
from pathlib import Path
from scripts.learn_from_videos import (canonical_video_url, clean_vtt, MAX_CAPTION_ATTEMPTS, MAX_CAPTION_WORKERS, SEARCH_TIMEOUT, CAPTION_TIMEOUT, apply_cached_caption, load_cached_videos)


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



    def test_vtt_cleaner_decodes_named_and_numeric_html_entities(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "entities.vtt"
            path.write_text(
                "WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n"
                "Aim &amp; fire: &#39;TNT&#39; &quot;now&quot;\n",
                encoding="utf-8",
            )
            self.assertEqual(clean_vtt(path), 'Aim & fire: \'TNT\' "now"')

    def test_reuses_successful_transcripts_without_network_requests(self):
        video = {'id':'dQw4w9WgXcQ','captions_available':False,'transcript_excerpt':''}
        cached = {'id':'dQw4w9WgXcQ','captions_available':True,'transcript_excerpt':'Aim, then fire.'}
        self.assertTrue(apply_cached_caption(video, cached))
        self.assertEqual(video['transcript_excerpt'], 'Aim, then fire.')
        self.assertEqual(video['learning_status'], 'caption_reused')
        self.assertFalse(apply_cached_caption(video, {'captions_available':True,'transcript_excerpt':''}))

    def test_caption_extraction_is_parallel_but_bounded(self):
        self.assertGreater(MAX_CAPTION_WORKERS, 1)
        self.assertLessEqual(MAX_CAPTION_WORKERS, MAX_CAPTION_ATTEMPTS)

    def test_missing_or_invalid_cache_is_a_safe_empty_result(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(load_cached_videos(Path(tmp) / 'missing.json'), [])
            path = Path(tmp) / 'invalid.json'
            path.write_text('{broken', encoding='utf-8')
            self.assertEqual(load_cached_videos(path), [])

if __name__ == "__main__":
    unittest.main()
