#!/usr/bin/env python3
"""Validate ABT iPad/COCO exports and write YOLO labels using only stdlib."""
from __future__ import annotations
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = ROOT / "dataset/abt-object-dataset.json"
DEFAULT_BASE = ROOT / "dataset"


def safe_filename(value):
    if not isinstance(value, str) or not value or value in {".", ".."}:
        return False
    return Path(value).name == value and "/" not in value and "\\" not in value


def finite_box(values):
    try:
        box = [float(v) for v in values]
    except (TypeError, ValueError):
        return None
    if len(box) != 4 or not all(math.isfinite(v) for v in box):
        return None
    x, y, w, h = box
    if w <= 0 or h <= 0 or min(box) < 0 or x + w > 1.001 or y + h > 1.001:
        return None
    return box


def finite_yolo_box(values):
    """Validate YOLO center-x/center-y/width/height coordinates."""
    try:
        box = [float(v) for v in values]
    except (TypeError, ValueError):
        return None
    if len(box) != 4 or not all(math.isfinite(v) for v in box):
        return None
    cx, cy, w, h = box
    if w <= 0 or h <= 0 or min(box) < 0:
        return None
    if cx - w / 2 < 0 or cy - h / 2 < 0 or cx + w / 2 > 1.001 or cy + h / 2 > 1.001:
        return None
    return box


def write_if_changed(path: Path, content: str) -> bool:
    """Avoid rewriting deterministic outputs when a dataset has not changed."""
    path = Path(path)
    if path.is_file() and path.read_text(encoding="utf-8") == content:
        return False
    path.write_text(content, encoding="utf-8")
    return True


def convert(source: Path = DEFAULT_SOURCE, base: Path = DEFAULT_BASE):
    data = json.loads(Path(source).read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError("Dataset root must be a JSON object.")
    images = data.get("images")
    if not isinstance(images, list) or not images:
        raise ValueError("Dataset must contain a non-empty images array.")

    native = isinstance(data.get("labels_by_image"), dict)
    categories = data.get("categories") or []
    if not isinstance(categories, list):
        raise ValueError("categories must be an array.")
    category_ids = [c.get("id") for c in categories if isinstance(c, dict)]
    if (len(category_ids) != len(categories)
            or any(type(cid) is not int or cid < 0 for cid in category_ids)
            or len(set(category_ids)) != len(category_ids)):
        raise ValueError("COCO categories must have unique non-negative integer ids.")
    try:
        classes = data.get("class_names") or [
            c["name"] for c in sorted(categories, key=lambda c: c["id"])
        ]
    except (KeyError, TypeError):
        raise ValueError("Invalid category definitions.") from None
    if not isinstance(classes, list) or not classes or any(
        not isinstance(n, str) or not n.strip() for n in classes
    ):
        raise ValueError("Dataset must define non-empty class names.")
    if len(set(classes)) != len(classes):
        raise ValueError("Class names must be unique.")

    by_id, labels, seen_names, seen_stems, errors = {}, {}, set(), set(), []
    for index, image in enumerate(images):
        if not isinstance(image, dict) or not safe_filename(image.get("file_name")):
            errors.append(f"Invalid or unsafe image filename at index {index}")
            continue
        name = image["file_name"]
        stem = Path(name).stem
        if name in seen_names or stem in seen_stems:
            errors.append(f"Duplicate image filename or label stem: {name}")
            continue
        seen_names.add(name)
        seen_stems.add(stem)
        labels[name] = []
        # The browser's native YOLO export identifies labels by file_name;
        # COCO exports instead require unique numeric image IDs.
        if not native:
            image_id = image.get("id")
            if type(image_id) is not int or image_id < 0 or image_id in by_id:
                errors.append(f"Missing, invalid, or duplicate image id: {image_id}")
            else:
                by_id[image_id] = image
        try:
            if int(image["width"]) <= 0 or int(image["height"]) <= 0:
                raise ValueError()
        except (KeyError, TypeError, ValueError):
            errors.append(f"Invalid image dimensions: {name}")

    if native:
        for raw_name, rows in data["labels_by_image"].items():
            if not safe_filename(raw_name) or raw_name not in labels:
                errors.append(f"Unknown or unsafe image in labels_by_image: {raw_name}")
                continue
            if not isinstance(rows, str):
                errors.append(f"Labels must be text for image: {raw_name}")
                continue
            for line in rows.splitlines():
                if not line.strip():
                    continue
                try:
                    parts = line.split()
                    if len(parts) != 5:
                        raise ValueError()
                    cid, box = int(parts[0]), finite_yolo_box(parts[1:])
                    if cid < 0 or cid >= len(classes) or box is None:
                        raise ValueError()
                    labels[raw_name].append((cid, box[0], box[1], box[2], box[3]))
                except (ValueError, TypeError):
                    errors.append(f"Invalid YOLO label for {raw_name}: {line[:100]}")
    else:
        cat_map = {cid: i for i, cid in enumerate(sorted(category_ids))}
        annotations = data.get("annotations", [])
        if not isinstance(annotations, list):
            errors.append("annotations must be an array")
            annotations = []
        for annotation in annotations:
            if not isinstance(annotation, dict):
                errors.append("Invalid annotation record")
                continue
            image_id = annotation.get("image_id")
            cid = annotation.get("category_id")
            if type(image_id) not in (int, str) or type(cid) is not int:
                errors.append(f"Invalid annotation reference: {annotation.get('id')}")
                continue
            image = by_id.get(image_id)
            name = image.get("file_name") if isinstance(image, dict) else None
            if name not in labels or cid not in cat_map:
                errors.append(f"Invalid annotation reference: {annotation.get('id')}")
                continue
            try:
                if annotation.get("bbox_normalized") is not None:
                    box = finite_box(annotation["bbox_normalized"])
                else:
                    if image is None:
                        raise ValueError()
                    pixel = annotation.get("bbox", [])
                    width, height = float(image["width"]), float(image["height"])
                    if len(pixel) != 4 or width <= 0 or height <= 0:
                        raise ValueError()
                    x, y, w, h = map(float, pixel)
                    box = finite_box((x / width, y / height, w / width, h / height))
                if box is None:
                    raise ValueError()
                x, y, w, h = box
                labels[name].append((cat_map[cid], x + w / 2, y + h / 2, w, h))
            except (KeyError, TypeError, ValueError):
                errors.append(f"Invalid bounding box: {annotation.get('id')}")

    base = Path(base)
    image_dir, label_dir = base / "images", base / "labels"
    missing = sorted(name for name in labels if not (image_dir / name).is_file())
    label_dir.mkdir(parents=True, exist_ok=True)
    for name, rows in labels.items():
        write_if_changed(
            label_dir / (Path(name).stem + ".txt"),
            "".join(f"{c} {x:.6f} {y:.6f} {w:.6f} {h:.6f}\n" for c, x, y, w, h in rows),
        )
    yaml = ["path: .", "train: images", "val: images", "names:"]
    yaml += [f"  {i}: {json.dumps(name, ensure_ascii=False)}" for i, name in enumerate(classes)]
    write_if_changed(base / "data.yaml", "\n".join(yaml) + "\n")
    report = {
        "images": len(labels), "boxes": sum(map(len, labels.values())),
        "classes": classes, "invalid_annotations": errors,
        "missing_images": missing, "labels_dir": str(label_dir),
        "valid": not errors and not missing,
    }
    write_if_changed(base / "validation-report.json", json.dumps(report, ensure_ascii=False, indent=2))
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if errors or missing:
        raise ValueError("Dataset incomplete or invalid; see validation-report.json.")
    return report


if __name__ == "__main__":
    try:
        convert(Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SOURCE)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        raise SystemExit(str(exc))
