"""Validation-only per-class, confusion, scale & source error analysis (FT-037)."""
import argparse
import json
from collections import defaultdict
from pathlib import Path
from ultralytics import YOLO
from .mc_sources_coco_lvis import iou_xywh
from .records import write_json


def analyze_val(weights, data_yaml, manifest, conf=0.25):
    det = YOLO(str(weights))
    res = det.val(data=str(data_yaml), split="val", imgsz=640, conf=0.001, iou=0.6, device="cpu", plots=False, verbose=False)
    classes = manifest["classes"]
    val_recs = [r for r in manifest["records"] if r["split"] == "val"]
    scale_stats = defaultdict(lambda: {"gt": 0, "hit": 0})
    src_stats = defaultdict(lambda: {"imgs": 0, "fpNeg": 0, "gtBoxes": 0, "hitBoxes": 0})
    per_cls = {c: {"precision": round(float(res.box.p[i]), 4), "recall": round(float(res.box.r[i]), 4),
                   "mAP50": round(float(res.box.ap50[i]), 4), "mAP5095": round(float(res.box.ap[i]), 4)}
               for i, c in enumerate(classes)}
    for rec in val_recs:
        pred = det.predict(rec["path"], conf=conf, iou=0.6, imgsz=640, device="cpu", verbose=False)[0]
        src = rec["sourceId"]
        src_stats[src]["imgs"] += 1
        p_boxes = [(classes[int(b.cls[0])], b.xywhn[0].tolist()) for b in pred.boxes]
        if rec["negative"] and p_boxes:
            src_stats[src]["fpNeg"] += 1
        for gt in rec["boxes"]:
            area = gt["xywh"][2] * gt["xywh"][3]
            bucket = "small(<0.02)" if area < 0.02 else ("medium(<0.1)" if area < 0.1 else "large(>=0.1)")
            hit = any(pc == gt["className"] and iou_xywh(pb, gt["xywh"]) >= 0.5 for pc, pb in p_boxes)
            scale_stats[bucket]["gt"] += 1
            scale_stats[bucket]["hit"] += int(hit)
            src_stats[src]["gtBoxes"] += 1
            src_stats[src]["hitBoxes"] += int(hit)
    return {"conf": conf, "aggregate": {"precision": round(float(res.box.mp), 4), "recall": round(float(res.box.mr), 4),
            "mAP50": round(float(res.box.map50), 4), "mAP5095": round(float(res.box.map), 4)},
            "perClass": per_cls, "byScale": dict(scale_stats), "bySource": dict(src_stats)}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--weights", required=True)
    p.add_argument("--conf", type=float, default=0.25)
    p.add_argument("--out", required=True)
    args = p.parse_args()
    rec_dir = Path("docs/ai-object-detection-implementation/recovery")
    manifest = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())
    report = analyze_val(Path(args.weights), Path(".detector-data/multiclass-v1/yolo/data.yaml"), manifest, args.conf)
    write_json(Path(args.out), report)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
