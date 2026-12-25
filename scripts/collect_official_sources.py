#!/usr/bin/env python3
"""Collect public Rovio support articles; never downloads or republishes video."""
from __future__ import annotations
import json, re
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/"
ALLOWED = "roviosupport.helpshift.com"
MAX_WORKERS = 4
MAX_ARTICLES = 30
SEED_URLS = (
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2129-how-do-i-replenish-my-bots-life/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2137-what-are-the-mission-portals-and-how-do-i-use-them-what-are-the-materials-for-1716885235/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2138-what-are-the-energonicons-and-how-do-i-use-them-1725357631/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2141-what-can-i-do-in-professor-pig-s-lab/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2147-what-is-war-pass/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2148-what-are-rarities/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2150-what-is-a-challenge-run/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2153-plasma-explained/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2154-what-are-crates/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2155-live-events-explained/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2157-what-is-the-spark-run-feature-all-about/",
    "https://roviosupport.helpshift.com/hc/en/19-angry-birds-transformers/faq/2740-legendary-crystal/",
)
MAX_RESPONSE_BYTES = 2_000_000
FETCH_TIMEOUT = 15
OUT = Path(__file__).resolve().parents[1] / "docs"


def is_allowed_url(url):
    try:
        parsed = urlparse(url)
        return (
            parsed.scheme == "https"
            and parsed.hostname == ALLOWED
            and parsed.port in (None, 443)
            and parsed.username is None
            and parsed.password is None
        )
    except ValueError:
        return False


class SafeRedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urljoin(req.full_url, newurl)
        if not is_allowed_url(target):
            raise ValueError("Blocked redirect outside the official HTTPS source.")
        return super().redirect_request(req, fp, code, msg, headers, target)


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.text = [], []
        self.in_link = False
        self.link_text = []
        self.skip = 0
        self.in_title = False
        self.in_heading = False
        self.page_title = []
        self.heading_title = []

    @property
    def article_title(self):
        return " ".join(self.heading_title or self.page_title).strip()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("script", "style", "noscript"):
            self.skip += 1
        if tag == "title":
            self.in_title = True
        elif tag in ("h1", "h2") and not self.heading_title:
            self.in_heading = True
        if tag == "a" and attrs.get("href"):
            self.in_link = True
            self.link_href = attrs["href"]
            self.link_text = []

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript") and self.skip:
            self.skip -= 1
        if tag == "title":
            self.in_title = False
        elif tag in ("h1", "h2"):
            self.in_heading = False
        if tag == "a" and self.in_link:
            title = " ".join(" ".join(self.link_text).split())
            url = urljoin(ROOT, self.link_href)
            if title and is_allowed_url(url):
                self.links.append((title, url))
            self.in_link = False

    def handle_data(self, data):
        if self.skip:
            return
        value = " ".join(data.split())
        if value:
            self.text.append(value)
            if self.in_title:
                self.page_title.append(value)
            if self.in_heading:
                self.heading_title.append(value)
            if self.in_link:
                self.link_text.append(value)


def fetch(url):
    if not is_allowed_url(url):
        raise ValueError("Blocked non-official or non-HTTPS source URL.")
    req = Request(url, headers={"User-Agent": "ABT-AI-Bot-Research/1.0"})
    with build_opener(SafeRedirectHandler()).open(req, timeout=FETCH_TIMEOUT) as response:
        body = response.read(MAX_RESPONSE_BYTES + 1)
    if len(body) > MAX_RESPONSE_BYTES:
        raise ValueError("Official source page exceeded the 2 MB safety limit.")
    return body.decode("utf-8", "replace")


def collect_page(url):
    try:
        html = fetch(url)
    except Exception as exc:
        return {"url": url, "status": "fetch_failed", "error": str(exc)[:240]}, []
    parser = PageParser()
    parser.feed(html)
    title = parser.article_title or next((t for t, link in parser.links if link == url), "")
    title = re.sub(r"\\s*[—|]\\s*(?:Angry Birds Transformers )?Help Center$", "", title, flags=re.I).strip()
    body = re.sub(r"\s+", " ", " ".join(parser.text)).strip()
    return {
        "title": title or ("Rovio ABT Support Home" if url == ROOT else "Rovio support article"),
        "url": url, "status": "collected", "text": body[:12000],
    }, parser.links



def build_payload(articles, previous=None):
    previous = previous if isinstance(previous, dict) else {}
    generated_at = previous.get("generated_at") if previous.get("articles") == articles else None
    return {
        "project": "ABT AI Bot",
        "source_policy": "Official Rovio support pages only; source text is reference material, not visual training labels.",
        "generated_at": generated_at or datetime.now(timezone.utc).isoformat(),
        "source_root": ROOT,
        "article_count": sum(a["status"] == "collected" for a in articles),
        "articles": articles,
    }


def write_if_changed(path, content):
    path = Path(path)
    if path.is_file() and path.read_text(encoding="utf-8") == content:
        return False
    path.write_text(content, encoding="utf-8")
    return True


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    urls = deque([ROOT, *SEED_URLS])
    seen, queued, articles = set(), set(urls), []
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        while urls and len(articles) < MAX_ARTICLES:
            batch = []
            while urls and len(batch) < min(MAX_WORKERS, MAX_ARTICLES - len(articles)):
                url = urls.popleft()
                queued.discard(url)
                if url not in seen:
                    seen.add(url)
                    batch.append(url)
            for url, (article, links) in zip(batch, pool.map(collect_page, batch)):
                articles.append(article)
                for label, link in links:
                    low = (label + " " + link).lower()
                    relevant = any(k in low for k in ("gameplay", "control", "progress", "spark-run", "jenga", "teammate", "crate", "mission", "pig-s-lab", "energonicon", "war-pass", "rarit", "challenge-run", "plasma", "life", "crystal"))
                    if relevant and link not in seen and link not in queued:
                        urls.append(link)
                        queued.add(link)
    previous = {}
    try:
        previous = json.loads((OUT / "official-learning-library.json").read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        pass
    payload = build_payload(articles, previous)
    write_if_changed(OUT / "official-learning-library.json", json.dumps(payload, ensure_ascii=False, indent=2))
    lines = ["# ABT 官方资料学习库", "", f"- 更新时间：{payload['generated_at']}", f"- 成功读取页面：{payload['article_count']}", "- 来源限定：Rovio 官方帮助中心。", "- 注意：官方文字资料用于学习规则，不会自动生成目标检测框或视觉训练标签。", ""]
    for item in articles:
        lines += [f"## {item['title']}", "", f"- 来源：{item['url']}", f"- 状态：{item['status']}", "", item.get("text", item.get("error", ""))[:4000], ""]
    write_if_changed(OUT / "official-learning-library.md", "\n".join(lines))
    print(f"Official support pages collected: {payload['article_count']}; failed: {len(articles)-payload['article_count']}")


if __name__ == "__main__":
    main()
