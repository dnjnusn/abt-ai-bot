import unittest
from urllib.request import Request
from scripts.collect_official_sources import (
    ALLOWED, ROOT, PageParser, SafeRedirectHandler, is_allowed_url, fetch, collect_page, MAX_RESPONSE_BYTES, FETCH_TIMEOUT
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


if __name__ == "__main__":
    unittest.main()
