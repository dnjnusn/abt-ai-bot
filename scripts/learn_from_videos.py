#!/usr/bin/env python3
"""Collect public ABT tutorial metadata and accessible captions; no video downloads."""
from __future__ import annotations
import html, json, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs"
VIDEO_QUERIES = [
    "Angry Birds Transformers gameplay walkthrough",
    "Angry Birds Transformers tips strategy characters",
    "Angry Birds Transformers boss level guide",
]
MAX_PER_QUERY = 8
MAX_TOTAL = 20
MAX_CAPTION_ATTEMPTS = 6
MAX_CAPTION_WORKERS = 3
SEARCH_TIMEOUT = 45
CAPTION_TIMEOUT = 35
CAPTION_RETRY_COOLDOWN_DAYS = 7
VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")


def canonical_video_url(video_id: str) -> str | None:
    if not isinstance(video_id, str) or not VIDEO_ID_RE.fullmatch(video_id):
        return None
    return f"https://www.youtube.com/watch?v={video_id}"


def run_ytdlp(args: list[str], timeout: int = CAPTION_TIMEOUT) -> tuple[str, str, int]:
    p = subprocess.run([sys.executable, "-m", "yt_dlp", *args], capture_output=True, text=True, timeout=timeout)
    if p.returncode:
        print((p.stderr or p.stdout)[-1200:], file=sys.stderr)
    return p.stdout, p.stderr, p.returncode


def clean_vtt(path: Path) -> str:
    text = path.read_text(encoding="utf-8", errors="ignore")
    lines, seen = [], set()
    for raw in text.splitlines():
        line = raw.strip()
        if not line or "-->" in line or line.isdigit() or line.startswith(("WEBVTT", "Kind:", "Language:")):
            continue
        line = html.unescape(re.sub(r"<[^>]+>", "", line))
        line = re.sub(r"\s+", " ", line).strip()
        if line and line not in seen:
            lines.append(line)
            seen.add(line)
    return " ".join(lines)


def search_query(query: str) -> list[dict]:
    try:
        raw, _err, _code = run_ytdlp(
            ["--flat-playlist", "--dump-single-json", "--no-warnings",
             f"ytsearch{MAX_PER_QUERY}:{query}"],
            timeout=SEARCH_TIMEOUT,
        )
        data = json.loads(raw)
    except (subprocess.TimeoutExpired, subprocess.SubprocessError, OSError, json.JSONDecodeError):
        print(f"Search unavailable: {query}", file=sys.stderr)
        return []
    return [item for item in data.get("entries", []) if isinstance(item, dict)] if isinstance(data, dict) else []


def apply_cached_caption(video: dict, cached: dict | None) -> bool:
    if not isinstance(cached, dict) or not cached.get('captions_available'): return False
    transcript = cached.get('transcript_excerpt')
    if not isinstance(transcript, str) or not transcript.strip(): return False
    video.update(captions_available=True, transcript_excerpt=transcript[:5000], learning_status='caption_reused', extractor_error='')
    return True


def caption_retry_due(cached: dict | None, now: datetime | None = None) -> bool:
    if not isinstance(cached, dict) or cached.get("captions_available"):
        return True
    if cached.get("learning_status") not in ("caption_unavailable", "blocked_by_youtube", "retry_deferred"):
        return True
    checked = cached.get("caption_checked_at")
    if not isinstance(checked, str):
        return True
    try:
        checked_at = datetime.fromisoformat(checked.replace("Z", "+00:00"))
        if checked_at.tzinfo is None:
            checked_at = checked_at.replace(tzinfo=timezone.utc)
    except ValueError:
        return True
    now = now or datetime.now(timezone.utc)
    return now - checked_at >= timedelta(days=CAPTION_RETRY_COOLDOWN_DAYS)


def write_if_changed(path: Path, content: str) -> bool:
    if path.is_file() and path.read_text(encoding="utf-8") == content:
        return False
    path.write_text(content, encoding="utf-8")
    return True


def build_payload(videos: list[dict], previous: dict | None = None) -> dict:
    previous = previous if isinstance(previous, dict) else {}
    generated_at = previous.get("generated_at") if previous.get("videos") == videos else None
    return {
        "project": "ABT AI Bot",
        "generated_at": generated_at or datetime.now(timezone.utc).isoformat(),
        "method": "YouTube search metadata plus available public subtitles; no paid AI API",
        "count": len(videos),
        "caption_count": sum(v["captions_available"] for v in videos),
        "failed_caption_count": sum(v["learning_status"] in ("caption_unavailable", "blocked_by_youtube", "skipped_efficiency_limit", "retry_deferred") for v in videos),
        "videos": videos,
    }


def collect_caption(video: dict, out_dir: Path = OUT) -> dict:
    vid = video['id']
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=f'.{vid}-', dir=out_dir) as temp_dir:
        opts = ['--ignore-errors','--no-abort-on-error','--skip-download','--write-subs','--write-auto-subs','--sub-langs','en.*,zh.*,zh-Hans.*,zh-CN.*','--sub-format','vtt/best','--output',str(Path(temp_dir) / '%(id)s.%(ext)s'),'--retries','1','--extractor-retries','1','--socket-timeout','10','--no-warnings',video['url']]
        try: _stdout, stderr, code = run_ytdlp(opts, timeout=CAPTION_TIMEOUT)
        except subprocess.TimeoutExpired: stderr, code = 'Timed out while extracting captions', 124
        except (subprocess.SubprocessError, OSError) as exc: stderr, code = f'Caption extraction unavailable: {exc}', 1
        error = (stderr or '')[-500:] if code else ''
        captions = sorted(Path(temp_dir).glob('*.vtt'))
        transcript = clean_vtt(captions[0])[:5000] if captions else ''
    message = stderr or ''
    return {'id':vid,'error':error,'blocked':'Sign in to confirm' in message or 'not a bot' in message.lower(),'transcript':transcript,'checked_at':datetime.now(timezone.utc).isoformat()}

def collect_captions(videos: list[dict], cached_videos: list[dict] = (), out_dir: Path = OUT) -> None:
    cached = {v.get('id'):v for v in cached_videos if isinstance(v,dict) and v.get('id')}
    pending = []
    for video in videos:
        previous = cached.get(video['id'])
        if apply_cached_caption(video, previous):
            video['caption_checked_at'] = previous.get('caption_checked_at', '')
            continue
        if previous and not caption_retry_due(previous):
            video.update(learning_status='retry_deferred', extractor_error=previous.get('extractor_error', 'Retry cooldown active.'), caption_checked_at=previous.get('caption_checked_at', ''))
            continue
        if len(pending) < MAX_CAPTION_ATTEMPTS: pending.append(video)
        else: video.update(learning_status='skipped_efficiency_limit', extractor_error='Caption attempt budget reached; metadata retained.')
    with ThreadPoolExecutor(max_workers=MAX_CAPTION_WORKERS) as pool:
        for video, result in zip(pending, pool.map(lambda item: collect_caption(item, out_dir), pending)):
            video['extractor_error'] = result['error']
            video['caption_checked_at'] = result['checked_at']
            if result['transcript']: video.update(captions_available=True, transcript_excerpt=result['transcript'], learning_status='caption_collected')
            else: video['learning_status'] = 'blocked_by_youtube' if result['blocked'] else 'caption_unavailable'

def load_cached_videos(path: Path = OUT / 'learning-library.json') -> list[dict]:
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
        rows = data.get('videos', []) if isinstance(data, dict) else []
        return rows if isinstance(rows, list) else []
    except (OSError, json.JSONDecodeError): return []

def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    seen, videos = set(), []
    with ThreadPoolExecutor(max_workers=len(VIDEO_QUERIES)) as pool:
        for query, entries in zip(VIDEO_QUERIES, pool.map(search_query, VIDEO_QUERIES)):
            for item in entries:
                vid = item.get("id")
                url = canonical_video_url(vid)
                if not url or vid in seen:
                    continue
                seen.add(vid)
                videos.append({
                    "id": vid, "title": item.get("title") or "Untitled",
                    "channel": item.get("channel") or item.get("uploader") or "Unknown",
                    "url": url,
                    "duration_seconds": item.get("duration"),
                    "description": (item.get("description") or "")[:700],
                    "query": query, "captions_available": False, "transcript_excerpt": "",
                    "learning_status": "metadata_only",
                })
                if len(videos) >= MAX_TOTAL:
                    break
            if len(videos) >= MAX_TOTAL:
                break

    cached_videos = load_cached_videos()
    collect_captions(videos, cached_videos)

    previous_payload = {}
    try:
        previous_payload = json.loads((OUT / "learning-library.json").read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        pass
    payload = build_payload(videos, previous_payload)
    write_if_changed(OUT / "learning-library.json", json.dumps(payload, ensure_ascii=False, indent=2))
    lines = [
        "# ABT AI Bot · 自主学习资料库", "",
        f"- 更新时间：{payload['generated_at']}",
        f"- 收录视频：{len(videos)} 条",
        f"- 成功收集字幕：{payload['caption_count']} 条；字幕不可用/提取失败：{payload['failed_caption_count']} 条",
        "- 获取方式：公开视频搜索结果 + 可访问的英文/中文字幕；没有字幕的视频只保存基本资料。",
        "- 单条视频提取失败会跳过并记录，不会中断整批任务。",
        "- 注意：收录不代表已理解或验证视频内容；自动字幕可能有错误，游戏策略必须用真实截图/实测验证。", "",
        "## 视频目录", "",
    ]
    for i, v in enumerate(videos, 1):
        lines += [
            f"### {i}. {v['title']}", "",
            f"- 频道：{v['channel']}",
            f"- 视频：[打开观看]({v['url']})",
            f"- 时长（秒）：{v['duration_seconds'] if v['duration_seconds'] is not None else '未知'}",
            f"- 字幕状态：{'已收集字幕' if v['captions_available'] else '未取得字幕/提取失败'}",
            f"- 搜索主题：{v['query']}", "",
        ]
        if v["transcript_excerpt"]:
            lines += ["**字幕摘录：**", "", v["transcript_excerpt"][:1400], ""]
    write_if_changed(OUT / "learning-library.md", "\n".join(lines))
    print(f"Collected {len(videos)} videos; captions: {payload['caption_count']}; unavailable: {payload['failed_caption_count']}")

if __name__ == "__main__":
    main()
