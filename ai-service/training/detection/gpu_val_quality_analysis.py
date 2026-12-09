"""Analyze Stage 1/2/GPU 45ep Validation progression, loss gaps, scales, domains, and weak-class errors."""
import csv, json
from collections import Counter
from pathlib import Path
from ultralytics import YOLO
from .operating_metrics import iou, predictions
from .oi_fresh_expand_v2 import EV, REC

LOCK = Path(".detector-data/gpu-selection/selection-lock.json")


def scale_bucket(xywh):
    a = xywh[2] * xywh[3]
    return "small" if a < 0.02 else ("medium" if a < 0.10 else "large")


def classify_fn(t_xyxy, t_cls, preds_all, thr):
    best_same = max((iou(t_xyxy, p["box"]) for p in preds_all if p["cls"] == t_cls and p["score"] >= thr), default=0.0)
    if best_same >= 0.1:
        return "localization_iou_lt_05"
    best_low = max((iou(t_xyxy, p["box"]) for p in preds_all if p["cls"] == t_cls and p["score"] < thr), default=0.0)
    if best_low >= 0.5:
        return "below_threshold_confidence"
    conf_cls = [p["cls"] for p in preds_all if p["cls"] != t_cls and p["score"] >= thr and iou(t_xyxy, p["box"]) >= 0.3]
    return f"confused_with:{conf_cls[0]}" if conf_cls else "completely_missed"


def analyze_errors(rows, by_id, thr):
    scale_hits, scale_tot, src_stats, fn_causes = Counter(), Counter(), Counter(), Counter()
    weak_cls = {"power_outlet", "faucet", "sink", "refrigerator"}
    for row in rows:
        src = by_id[row["id"]]["sourceId"].split("-")[0]
        preds_all = sorted(({"box": b, "score": s, "cls": c} for b, s, c in zip(row["boxes"], row["scores"], row["classes"])), key=lambda x: -x["score"])
        used = set()
        for t in row["truth"]:
            c, (x, y, w, h) = t["className"], t["xywh"]
            tx = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
            sb = scale_bucket(t["xywh"])
            scale_tot[(c, sb)] += 1
            src_stats[(c, src, "tot")] += 1
            matches = [(iou(tx, p["box"]), i) for i, p in enumerate(preds_all) if i not in used and p["cls"] == c and p["score"] >= thr]
            ov, pi = max(matches, default=(0.0, -1))
            if ov >= 0.5:
                used.add(pi)
                scale_hits[(c, sb)] += 1
                src_stats[(c, src, "tp")] += 1
            elif c in weak_cls:
                fn_causes[(c, classify_fn(tx, c, preds_all, thr))] += 1
    return {
        "scaleRecall": {f"{c}:{b}": f"{scale_hits[(c,b)]}/{n} ({scale_hits[(c,b)]/max(1,n):.1%})" for (c, b), n in sorted(scale_tot.items()) if c in weak_cls},
        "overallScaleRecall": {b: f"{sum(v for (c,sb),v in scale_hits.items() if sb==b)}/{sum(v for (c,sb),v in scale_tot.items() if sb==b)}" for b in ("small", "medium", "large")},
        "weakBySourceRecall": {f"{c}:{s}": f"{src_stats[(c,s,'tp')]}/{n} ({src_stats[(c,s,'tp')]/max(1,n):.1%})" for (c, s, k), n in sorted(src_stats.items()) if k == "tot" and c in weak_cls},
        "weakFnRootCauses": {f"{c}:{cause}": n for (c, cause), n in sorted(fn_causes.items(), key=lambda kv: (-kv[1], kv[0]))},
    }


def summarize_training_csv(csv_path):
    rows = list(csv.DictReader(csv_path.open()))
    pick = lambda i: {k: float(rows[i][k]) for k in ("epoch", "train/box_loss", "train/cls_loss", "train/dfl_loss", "val/box_loss", "val/cls_loss", "val/dfl_loss", "metrics/mAP50(B)", "metrics/mAP50-95(B)")}
    return {"epochsCompleted": len(rows), "durationHours": round(float(rows[-1]["time"]) / 3600, 4),
            "milestones": [pick(0), pick(14), pick(29), pick(-1)]}


def main():
    lock = json.loads(LOCK.read_text())
    manifest = json.loads((REC / "multiclass-dataset-manifest.json").read_text())
    by_id = {r["id"]: r for r in manifest["records"] if r["split"] == "val"}
    run_dir = Path(lock["weights"]).parents[1]
    val_rows = predictions(YOLO(lock["weights"]), list(by_id.values()), 640)
    train_inst = Counter(b["className"] for r in manifest["records"] if r["split"] == "train" for b in r["boxes"])
    train_imgs = {c: sum(1 for r in manifest["records"] if r["split"] == "train" and any(b["className"] == c for b in r["boxes"])) for c in manifest["classes"]}
    comp = [{"run": r["run"], "macroAP50": round(r["macroAP50"], 4), "macroAP5095": round(r["macroAP5095"], 4),
             "thr": r["selected"]["threshold"], "microP": round(r["selected"]["micro"]["precision"], 4),
             "microR": round(r["selected"]["micro"]["recall"], 4), "macroF1": round(r["selected"]["macroF1"], 4),
             "valNegFPI": r["selected"]["micro"]["falsePositiveImages"]} for r in lock["validationReports"]]
    out = {"selectedRun": lock["selectedRun"], "validationComparison": comp, "trainingLossCurve": summarize_training_csv(run_dir / "results.csv"),
           "trainImagesPerClass": train_imgs, "trainInstancesPerClass": dict(train_inst), **analyze_errors(val_rows, by_id, lock["confidence"])}
    (EV / "gpu-val-quality-analysis.json").write_text(json.dumps(out, indent=2) + "\n")
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
