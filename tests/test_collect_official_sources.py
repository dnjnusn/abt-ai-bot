import unittest
from urllib.request import Request
from tempfile import TemporaryDirectory
from pathlib import Path
from scripts.collect_official_sources import (
    ALLOWED, ROOT, PageParser, SafeRedirectHandler, is_allowed_url, fetch, collect_page,
    MAX_RESPONSE_BYTES, FETCH_TIMEOUT, SEED_URLS, build_payload, write_if_changed,
)


class OfficialSourceSecurityTests(unittest.TestCase):
    def test_only_exact_official_https_host_is_allowed(self):
        self.assertTrue(is_allowed_url(ROOT))
        self.assertTrue(is_allowed_url("https://" + ALLOWED + ":443/article"))
        for url in (
            "http://" + ALLOWED + "/article",
            "https://evil.example/article",
            "https://sub." + ALLOWED + "/article",
            "https://user@" + ALLOWED + "/article",
            "https://" + ALLOWED + ".evil.example/article",
            "javascript:alert(1)",
        ):
            self.assertFalse(is_allowed_url(url), url)

    def test_seed_urls_are_official_and_cover_management_topics(self):
        self.assertGreaterEqual(len(SEED_URLS), 10)
        self.assertTrue(all(is_allowed_url(url) for url in SEED_URLS))
        joined = " ".join(SEED_URLS)
        for topic in ("replenish-my-bots-life", "mission-portals", "professor-pig-s-lab",
                      "war-pass", "challenge-run", "live-events", "legendary-crystal"):
            self.assertIn(topic, joined)

    def test_parser_discards_non_official_links(self):
        parser = PageParser()
        parser.feed(
            '<a href="/hc/en/article">Official gameplay</a>'
            '<a href="https://evil.example/steal">Fake control</a>'
            '<a href="http://roviosupport.helpshift.com/insecure">HTTP link</a>'
        )
        self.assertEqual(len(parser.links), 1)
        self.assertEqual(parser.links[0][1], "https://" + ALLOWED + "/hc/en/article")

    def test_redirect_cannot_leave_official_host(self):
        handler = SafeRedirectHandler()
        request = Request(ROOT)
        with self.assertRaises(ValueError):
            handler.redirect_request(
                request, None, 302, "Found", {}, "https://evil.example/redirect"
            )

    def test_collect_page_parses_article_and_links(self):
        from unittest.mock import patch
        html = '<a href="/hc/en/19-angry-birds-transformers/article">Gameplay guide</a><p>Tap to aim</p>'
        with patch("scripts.collect_official_sources.fetch", return_value=html):
            article, links = collect_page("https://" + ALLOWED + "/hc/en/19-angry-birds-transformers/article")
        self.assertEqual(article["status"], "collected")
        self.assertIn("Tap to aim", article["text"])
        self.assertEqual(len(links), 1)

    def test_parser_extracts_article_heading_and_page_title(self):
        parser = PageParser()
        parser.feed('<html><head><title>Article title — Angry Birds Transformers Help Center</title></head><body><h1>Real article heading</h1></body></html>')
        self.assertEqual(parser.article_title, "Real article heading")

    def test_collect_page_prefers_heading_and_falls_back_to_page_title(self):
        from unittest.mock import patch
        url = "https://" + ALLOWED + "/hc/en/article"
        for html, expected in (
            ("<title>Page title</title><h1>Article heading</h1><p>Body</p>", "Article heading"),
            ("<title>Page title — Angry Birds Transformers Help Center</title><p>Body</p>", "Page title"),
        ):
            with patch("scripts.collect_official_sources.fetch", return_value=html):
                article, _ = collect_page(url)
            self.assertEqual(article["title"], expected)

    def test_fetch_has_bounded_timeout_and_response_size(self):
        self.assertEqual(FETCH_TIMEOUT, 15)
        self.assertEqual(MAX_RESPONSE_BYTES, 2_000_000)
        from unittest.mock import patch
        class Response:
            def read(self, limit):
                return b"x" * limit
            def __enter__(self):
                return self
            def __exit__(self, *args):
                return False
        class Opener:
            def open(self, request, timeout):
                self.timeout = timeout
                return Response()
        opener = Opener()
        with patch("scripts.collect_official_sources.build_opener", return_value=opener):
            with self.assertRaises(ValueError):
                fetch(ROOT)
        self.assertEqual(opener.timeout, FETCH_TIMEOUT)

    def test_fetch_rejects_external_url_before_network_access(self):
        with self.assertRaises(ValueError):
            fetch("https://evil.example/")


    def test_unchanged_articles_keep_collection_timestamp(self):
        articles = [{"status":"collected","title":"Guide","url":ROOT,"text":"Aim and fire"}]
        first = build_payload(articles)
        second = build_payload(articles, {**first, "generated_at":"earlier"})
        self.assertEqual(second["generated_at"], "earlier")
        changed = build_payload(articles + [{"status":"fetch_failed","url":ROOT} ], second)
        self.assertNotEqual(changed["generated_at"], "earlier")

    def test_unchanged_library_file_is_not_rewritten(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "library.md"
            self.assertTrue(write_if_changed(path, "same"))
            before = path.stat().st_mtime_ns
            self.assertFalse(write_if_changed(path, "same"))
            self.assertEqual(path.stat().st_mtime_ns, before)


if __name__ == "__main__":
    unittest.main()
