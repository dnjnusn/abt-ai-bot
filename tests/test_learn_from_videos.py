import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch
from scripts.learn_from_videos import (canonical_video_url, clean_vtt, MAX_CAPTION_ATTEMPTS, MAX_CAPTION_WORKERS, SEARCH_TIMEOUT, CAPTION_TIMEOUT, apply_cached_caption, load_cached_videos, caption_retry_due, build_payload, write_if_changed, collect_caption, search_query, CAPTION_RETRY_COOLDOWN_DAYS)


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


    def test_recent_caption_failures_are_not_retried_repeatedly(self):
        now = datetime(2026, 12, 25, tzinfo=timezone.utc)
        cached = {"learning_status":"caption_unavailable","caption_checked_at":(now-timedelta(days=2)).isoformat()}
        self.assertFalse(caption_retry_due(cached, now))
        deferred = {**cached, "learning_status":"retry_deferred"}
        self.assertFalse(caption_retry_due(deferred, now))
        old = {**cached, "caption_checked_at":(now-timedelta(days=CAPTION_RETRY_COOLDOWN_DAYS-1)).isoformat()}
        self.assertFalse(caption_retry_due(old, now))
        expired = {**cached, "caption_checked_at":(now-timedelta(days=CAPTION_RETRY_COOLDOWN_DAYS+1)).isoformat()}
        self.assertTrue(caption_retry_due(expired, now))
        self.assertTrue(caption_retry_due({"learning_status":"blocked_by_youtube"}, now))

    def test_successful_cached_captions_never_need_retry(self):
        self.assertTrue(caption_retry_due({"captions_available":True,"learning_status":"caption_collected"}))

    def test_learning_payload_timestamp_is_stable_when_videos_are_unchanged(self):
        videos = [{"id":"dQw4w9WgXcQ","captions_available":True,"learning_status":"caption_collected"}]
        first = build_payload(videos)
        second = build_payload(videos, {**first, "generated_at":"previous"})
        self.assertEqual(second["generated_at"], "previous")
        changed = build_payload(videos + [{"id":"abcdefghijk","captions_available":False,"learning_status":"metadata_only"}], second)
        self.assertNotEqual(changed["generated_at"], "previous")

    def test_stale_caption_files_are_not_reused_after_failed_extraction(self):
        with tempfile.TemporaryDirectory() as tmp:
            stale = Path(tmp) / 'dQw4w9WgXcQ.en.vtt'
            stale.write_text('WEBVTT\\n\\nOld transcript\\n', encoding='utf-8')
            video = {'id':'dQw4w9WgXcQ','url':'https://www.youtube.com/watch?v=dQw4w9WgXcQ'}
            with patch('scripts.learn_from_videos.run_ytdlp', return_value=('', 'temporary failure', 1)):
                result = collect_caption(video, Path(tmp))
            self.assertEqual(result['transcript'], '')
            self.assertTrue(stale.exists())

    def test_search_unavailability_does_not_abort_the_batch(self):
        with patch("scripts.learn_from_videos.run_ytdlp", side_effect=FileNotFoundError("yt-dlp missing")):
            self.assertEqual(search_query("test query"), [])

    def test_caption_extraction_os_error_is_recorded_as_a_per_video_failure(self):
        video = {"id":"dQw4w9WgXcQ","url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}
        with patch("scripts.learn_from_videos.run_ytdlp", side_effect=FileNotFoundError("yt-dlp missing")):
            result = collect_caption(video, Path("."))
        self.assertFalse(result["transcript"])
        self.assertIn("unavailable", result["error"])

    def test_learning_artifacts_skip_identical_writes(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "learning.md"
            self.assertTrue(write_if_changed(path, "same"))
            before = path.stat().st_mtime_ns
            self.assertFalse(write_if_changed(path, "same"))
            self.assertEqual(path.stat().st_mtime_ns, before)

if __name__ == "__main__":
    unittest.main()
