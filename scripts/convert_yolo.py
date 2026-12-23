#!/usr/bin/env python3
"""Convert ABT COCO-compatible annotations to YOLO labels; standard library only."""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dataset/abt-object-dataset.json"
OUT = ROOT / "dataset/labels"
def main():
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    images = {x["id"]: x for x in data.get("images", [])}
    cats = {x["id"]: x["name"] for x in data.get("categories", [])}
    ids = {cid: i for i, cid in enumerate(sorted(cats))}
    labels = {iid: [] for iid in images}
    errors = []
    for a in data.get("annotations", []):
        iid, cid = a.get("image_id"), a.get("category_id")
        if iid not in images or cid not in ids:
            errors.append(f"Invalid image/category reference: annotation {a.get('id')}")
            continue
        box = a.get("bbox_normalized")
        if not box:
            x, y, w, h = a.get("bbox", [0, 0, 0, 0])
            im = images[iid]; box = [x/im["width"], y/im["height"], w/im["width"], h/im["height"]]
        x, y, w, h = map(float, box)
        if not all(map(lambda v: 0 <= v <= 1, (x, y, w, h))) or w <= 0 or h <= 0 or x+w > 1.001 or y+h > 1.001:
            errors.append(f"Out-of-range box: annotation {a.get('id')}")
            continue
        labels[iid].append((ids[cid], x+w/2, y+h/2, w, h))
    OUT.mkdir(parents=True, exist_ok=True)
    missing = []
    for iid, im in images.items():
        file_name = Path(im["file_name"]).name
        name = Path(file_name).stem + ".txt"
        (OUT / name).write_text("".join(f"{c} {x:.6f} {y:.6f} {w:.6f} {h:.6f}\n" for c,x,y,w,h in labels[iid]), encoding="utf-8")
        if not (ROOT / "dataset/images" / file_name).is_file():
            missing.append(im["file_name"])
    yaml = ["path: .", "train: images", "val: images", "names:"]
    yaml += [f"  {i}: {cats[cid]}" for cid, i in ids.items()]
    (ROOT / "dataset/data.yaml").write_text("\n".join(yaml)+"\n", encoding="utf-8")
    report = {"images":len(images),"boxes":sum(map(len,labels.values())),"classes":cats,"invalid_annotations":errors,"missing_images":missing,"labels_dir":"dataset/labels"}
    (ROOT / "dataset/validation-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))
    if errors: raise SystemExit("Dataset validation failed; fix invalid annotations.")
if __name__ == "__main__": main()
