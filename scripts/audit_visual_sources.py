#!/usr/bin/env python3
"""Audit visual assets before they can enter the ABT training set."""
from __future__ import annotations
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "dataset/visual-sources.json"
REPORT = ROOT / "dataset/visual-source-audit.json"
ALLOWED_LICENSES = {"CC0-1.0", "CC-BY-4.0", "CC-BY-3.0", "CC-BY-SA-4.0", "CC-BY-SA-3.0"}


def https_url(value):
    try:
        p = urlparse(value)
        return p.scheme == "https" and bool(p.hostname) and p.port in (None, 443) and not p.username and not p.password
    except (TypeError, ValueError):
        return False


def audit(data):
    if not isinstance(data, dict) or not isinstance(data.get("assets"), list):
        raise ValueError("Manifest must contain an assets array.")
    seen, rows = set(), []
    for i, item in enumerate(data["assets"]):
        if not isinstance(item, dict):
            rows.append({"index": i, "eligible": False, "reason": "asset entry must be an object"})
            continue
        asset_id = item.get("id")
        reasons = []
        if not isinstance(asset_id, str) or not asset_id.strip() or asset_id in seen:
            reasons.append("missing or duplicate id")
        else:
            seen.add(asset_id)
        if not https_url(item.get("source_url")):
            reasons.append("source_url must be HTTPS")
        if not https_url(item.get("asset_url")):
            reasons.append("asset_url must be HTTPS")
        if item.get("game_match") != "angry-birds-transformers":
            reasons.append("not verified as exact ABT game content")
        if item.get("license") not in ALLOWED_LICENSES or item.get("license_verified") is not True:
            reasons.append("license not explicitly verified from the asset source")
        if item.get("training_allowed") is not True:
            reasons.append("training permission is not explicitly confirmed")
        if not https_url(item.get("license_url")):
            reasons.append("missing HTTPS license evidence URL")
        if not https_url(item.get("game_match_evidence_url")):
            reasons.append("missing HTTPS exact-game evidence URL")
        if not isinstance(item.get("reviewed_at"), str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", item["reviewed_at"]):
            reasons.append("missing review date (YYYY-MM-DD)")
        if not isinstance(item.get("attribution"), str) or not item["attribution"].strip():
            reasons.append("missing attribution")
        digest = item.get("sha256")
        if not isinstance(digest, str) or len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest.lower()):
            reasons.append("missing or invalid SHA-256")
        rows.append({"id": asset_id if isinstance(asset_id, str) else None,
                     "eligible": not reasons, "reason": "; ".join(reasons) if reasons else "verified candidate"})
    eligible = sum(row["eligible"] for row in rows)
    return {"asset_count": len(rows), "eligible_count": eligible,
            "rejected_count": len(rows) - eligible, "assets": rows,
            "policy": "Only exact ABT assets with individually verified license, attribution, HTTPS source, and SHA-256 may enter training."}


def main():
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    result = audit(data)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Visual source audit: {result['eligible_count']} eligible / {result['asset_count']} listed")
    if result["eligible_count"] == 0:
        print("No verified ABT visual assets yet; training input remains empty.")
    if result["rejected_count"]:
        print(f"Rejected/unverified assets: {result['rejected_count']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
