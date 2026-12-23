#!/usr/bin/env python3
"""Collect public ABT tutorial videos and available captions into a local learning library."""
from __future__ import annotations
import json, re, subprocess, sys
from datetime import datetime, timezone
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

def run_ytdlp(args: list[str]) -> str:
    p = subprocess.run([sys.executable, "-m", "yt_dlp", *args], capture_output=True, text=True)
    if p.returncode:
        print((p.stderr or p.stdout)[-1800:], file=sys.stderr)
    return p.stdout

def clean_vtt(path: Path) -> str:
    text = path.read_text(encoding="utf-8", errors="ignore")
    lines, seen = [], set()
    for raw in text.splitlines():
        line = raw.strip()
        if not line or "-->" in line or line.isdigit() or line.startswith(("WEBVTT", "Kind:", "Language:")):
            continue
        line = re.sub(r"<[^>]+>", "", line)
        line = re.sub(r"&amp;", "&", line)
        line = re.sub(r"\s+", " ", line).strip()
        if line and line not in seen:
            lines.append(line)
            seen.add(line)
    return " ".join(lines)

def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    seen, videos = set(), []
    for query in VIDEO_QUERIES:
        raw = run_ytdlp(["--flat-playlist", "--dump-single-json", f"ytsearch{MAX_PER_QUERY}:{query}"])
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            continue
        for item in data.get("entries") or []:
            vid = item.get("id")
            if not vid or vid in seen:
                continue
            seen.add(vid)
            videos.append({
                "id": vid, "title": item.get("title") or "Untitled",
                "channel": item.get("channel") or item.get("uploader") or "Unknown",
                "url": item.get("url") if str(item.get("url", "")).startswith("http") else f"https://www.youtube.com/watch?v={vid}",
                "duration_seconds": item.get("duration"),
                "description": (item.get("description") or "")[:700],
                "query": query, "captions_available": False, "transcript_excerpt": "",
                "learning_status": "metadata_only",
            })
            if len(videos) >= MAX_TOTAL:
                break
        if len(videos) >= MAX_TOTAL:
            break

    for video in videos:
        vid = video["id"]
        opts = [
            "--skip-download", "--write-subs", "--write-auto-subs",
            "--sub-langs", "en.*,zh.*,zh-Hans.*,zh-CN.*",
            "--sub-format", "vtt/best", "--output", str(OUT / f"{vid}.%(ext)s"),
            "--no-warnings", video["url"],
        ]
        run_ytdlp(opts)
        captions = sorted(OUT.glob(f"{vid}*.vtt"))
        if captions:
            transcript = clean_vtt(captions[0])
            if transcript:
                video["captions_available"] = True
                video["transcript_excerpt"] = transcript[:5000]
                video["learning_status"] = "caption_collected"

    payload = {
        "project": "ABT AI Bot",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "method": "YouTube search metadata plus available public subtitles; no paid AI API",
        "count": len(videos),
        "videos": videos,
    }
    (OUT / "learning-library.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = [
        "# ABT AI Bot · 自主学习资料库", "",
        f"- 更新时间：{payload['generated_at']}",
        f"- 收录视频：{len(videos)} 条",
        "- 获取方式：公开视频搜索结果 + 可访问的英文/中文字幕；没有字幕的视频只保存基本资料。",
        "- 注意：收录不代表已理解或验证视频内容；自动字幕可能有错误，游戏策略必须用真实截图/实测验证。", "",
        "## 视频目录", "",
    ]
    for i, v in enumerate(videos, 1):
        lines += [
            f"### {i}. {v['title']}", "",
            f"- 频道：{v['channel']}",
            f"- 视频：[打开观看]({v['url']})",
            f"- 时长（秒）：{v['duration_seconds'] if v['duration_seconds'] is not None else '未知'}",
            f"- 字幕状态：{'已收集字幕' if v['captions_available'] else '未取得字幕'}",
            f"- 搜索主题：{v['query']}", "",
        ]
        if v["transcript_excerpt"]:
            lines += ["**字幕摘录：**", "", v["transcript_excerpt"][:1400], ""]
    (OUT / "learning-library.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"Collected {len(videos)} videos; captions: {sum(v['captions_available'] for v in videos)}")

if __name__ == "__main__":
    main()
