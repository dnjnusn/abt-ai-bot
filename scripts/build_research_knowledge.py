#!/usr/bin/env python3
"""Build a transparent ABT topic index from collected public research metadata."""
from __future__ import annotations
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
TOPICS = {
    "characters": ["character", "teammate", "bird", "pig", "角色", "队友", "小鸟"],
    "weapons": ["weapon", "gun", "laser", "missile", "rocket", "weapon", "武器", "导弹", "火箭"],
    "levels": ["level", "stage", "boss", "jenga", "关卡", "首领", "模式"],
    "tnt_structures": ["tnt", "explosion", "building", "structure", "wood", "glass", "stone", "爆炸", "建筑", "木头", "玻璃", "石头"],
    "transform_vehicle": ["transform", "vehicle", "drive", "变形", "载具"],
    "resources": ["energon", "coin", "crate", "resource", "能量", "金币", "箱子", "资源"],
    "gameplay_controls": ["control", "gameplay", "aim", "shoot", "progress", "操作", "瞄准", "射击", "玩法"],
    "account_support": ["account", "progress", "backup", "icloud", "facebook", "账号", "存档", "备份"],
}
LABELS = {
    "characters": "角色与队友", "weapons": "武器与弹药", "levels": "关卡与模式",
    "tnt_structures": "TNT与建筑结构", "transform_vehicle": "变形与载具",
    "resources": "能量与资源", "gameplay_controls": "玩法与操作",
    "account_support": "账号与存档",
}

def topics_for(text):
    value = (text or "").lower()
    return [key for key, words in TOPICS.items() if any(w in value for w in words)]

def add_record(out, title, url, source_type, text, status):
    parsed = urlparse(url if isinstance(url, str) else "")
    try:
        port = parsed.port
    except ValueError:
        return
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or port not in (None, 443):
        return
    host = parsed.hostname.lower()
    if ":" in host:
        host = f"[{host}]"
    url = parsed._replace(netloc=host, path=parsed.path.rstrip("/") or "/", fragment="").geturl()
    title = str(title or "").strip()
    if not title:
        return
    combined = f"{title} {text}"
    topics = topics_for(combined)
    if not topics:
        return
    out.append({
        "title": str(title)[:240], "url": url, "source_type": source_type,
        "topics": topics, "topic_labels": [LABELS[t] for t in topics],
        "content_status": status,
        "evidence_excerpt": re.sub(r"\s+", " ", str(text))[:500],
        "training_data": False,
        "note": "关键词索引仅用于资料检索，不代表视频已被理解，也不构成视觉训练标签。"
    })

def deduplicate_records(records):
    """Merge repeated URLs once while preserving all discovered topic tags."""
    unique = {}
    for row in records:
        current = unique.get(row["url"])
        if current is None:
            unique[row["url"]] = {**row, "topics": list(row["topics"])}
            continue
        topics = set(current["topics"]) | set(row["topics"])
        current["topics"] = [key for key in TOPICS if key in topics]
        current["topic_labels"] = [LABELS[key] for key in current["topics"]]
        if row["content_status"] == "article_text_collected":
            current["content_status"] = row["content_status"]
        if row["source_type"] != current["source_type"]:
            current["also_from"] = sorted(set(current.get("also_from", [])) | {row["source_type"]})
    return list(unique.values())


def build():
    records = []
    official = DOCS / "official-learning-library.json"
    if official.exists():
        data = json.loads(official.read_text(encoding="utf-8"))
        for row in data.get("articles", []):
            if row.get("status") == "collected":
                add_record(records, row.get("title", "Rovio support"), row.get("url", ""),
                           "official_support", row.get("text", ""), "article_text_collected")
    videos = DOCS / "learning-library.json"
    if videos.exists():
        data = json.loads(videos.read_text(encoding="utf-8"))
        for row in data.get("videos", []):
            text = " ".join([row.get("title", ""), row.get("description", ""), row.get("transcript_excerpt", "")])
            add_record(records, row.get("title", "ABT video"), row.get("url", ""),
                       "youtube_metadata", text,
                       "caption_collected" if row.get("captions_available") else "metadata_only")
    refs = ROOT / "dataset/visual-sources.json"
    if refs.exists():
        data = json.loads(refs.read_text(encoding="utf-8"))
        for row in data.get("research_references", []):
            add_record(records, row.get("title", "Research reference"), row.get("url", ""),
                       "research_reference", row.get("scope", ""), "reference_only")
    records = deduplicate_records(records)
    records.sort(key=lambda x: (x["topics"][0], x["title"].lower()))
    grouped = {key: [r for r in records if key in r["topics"]] for key in TOPICS}
    payload = {
        "project": "ABT AI Bot", "schema_version": 1,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "method": "transparent keyword taxonomy over public metadata and collected official support text",
        "record_count": len(records),
        "training_asset_count": 0,
        "topics": [{"id": k, "label": LABELS[k], "record_count": len(v)} for k, v in grouped.items()],
        "records": records,
        "limitations": [
            "This is a searchable topic index, not a trained model or semantic video understanding.",
            "YouTube metadata-only entries are not treated as watched or understood.",
            "Research references and support text are not visual training data.",
            "Training asset count is controlled by the separate per-asset license audit."
        ]
    }
    (DOCS / "research-knowledge.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2) + chr(10), encoding="utf-8")
    lines = ["# ABT 研究知识索引", "", f"- 更新时间：{payload['generated_at']}",
             f"- 索引记录：{len(records)}", "- 可训练视觉素材：0（以独立授权审核报告为准）",
             "- 方法：公开资料关键词分类；不是AI模型推理或视频内容理解。", ""]
    for key, rows in grouped.items():
        lines += [f"## {LABELS[key]}（{len(rows)}）", ""]
        for row in rows:
            lines += [f"- [{row['title']}]({row['url']}) — {row['source_type']} / {row['content_status']}"]
        if not rows:
            lines += ["- 暂无匹配资料"]
        lines += [""]
    (DOCS / "research-knowledge.md").write_text(chr(10).join(lines), encoding="utf-8")
    print(f"Research knowledge index: {len(records)} records across {len(TOPICS)} topics")
    return payload

if __name__ == "__main__":
    build()
