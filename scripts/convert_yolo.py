#!/usr/bin/env python3
"""Convert either ABT COCO JSON or the iPad YOLO export into a YOLO dataset."""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dataset/abt-object-dataset.json"
BASE, LABELS = ROOT / "dataset", ROOT / "dataset/labels"

def main():
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    images = data.get("images", [])
    names = [Path(x["file_name"]).name for x in images]
    labels, errors = {n: [] for n in names}, []
    classes = data.get("class_names") or [c["name"] for c in sorted(data.get("categories", []), key=lambda c:c["id"])]
    if data.get("labels_by_image") is not None:  # Native iPad export
        for name, content in data["labels_by_image"].items():
            key = Path(name).name
            if key not in labels:
                errors.append(f"Unknown image in labels_by_image: {name}"); continue
            for line in content.splitlines():
                try:
                    parts = line.split(); cid, box = int(parts[0]), list(map(float, parts[1:]))
                    if len(box)!=4 or cid<0 or cid>=len(classes): raise ValueError()
                    x,y,w,h=box
                    if w<=0 or h<=0 or min(box)<0 or max(box)>1 or x-w/2<-.001 or y-h/2<-.001 or x+w/2>1.001 or y+h/2>1.001: raise ValueError()
                    labels[key].append((cid,*box))
                except (ValueError, IndexError):
                    errors.append(f"Invalid YOLO label for {name}: {line[:100]}")
    else:  # COCO export
        cats = {c["id"]:i for i,c in enumerate(sorted(data.get("categories",[]),key=lambda c:c["id"]))}
        by_id = {x["id"]:Path(x["file_name"]).name for x in images}
        for a in data.get("annotations",[]):
            name=by_id.get(a.get("image_id")); cid=a.get("category_id")
            if name not in labels or cid not in cats:
                errors.append(f"Invalid annotation reference: {a.get('id')}"); continue
            if a.get("bbox_normalized"):
                x,y,w,h=map(float,a["bbox_normalized"])
            else:
                x,y,w,h=map(float,a["bbox"]); im=next(x for x in images if x["id"]==a["image_id"])
                x,y,w,h=x/im["width"],y/im["height"],w/im["width"],h/im["height"]
            if w<=0 or h<=0 or min(x,y,w,h)<0 or x+w>1.001 or y+h>1.001:
                errors.append(f"Out-of-range box: {a.get('id')}"); continue
            labels[name].append((cats[cid],x+w/2,y+h/2,w,h))
    LABELS.mkdir(parents=True,exist_ok=True)
    missing=[]
    for name, rows in labels.items():
        (LABELS/(Path(name).stem+".txt")).write_text("".join(f"{c} {x:.6f} {y:.6f} {w:.6f} {h:.6f}\n" for c,x,y,w,h in rows),encoding="utf-8")
        if not (BASE/"images"/name).is_file(): missing.append(name)
    yaml=["path: .","train: images","val: images","names:"]+[f"  {i}: {n}" for i,n in enumerate(classes)]
    (BASE/"data.yaml").write_text("\n".join(yaml)+"\n",encoding="utf-8")
    report={"images":len(images),"boxes":sum(map(len,labels.values())),"classes":classes,"invalid_annotations":errors,"missing_images":missing,"labels_dir":"dataset/labels"}
    (BASE/"validation-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))
    if errors or missing: raise SystemExit("Dataset incomplete or invalid; see validation-report.json.")
if __name__=="__main__": main()
