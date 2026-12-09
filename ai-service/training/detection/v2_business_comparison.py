"""Prepared V2 validation-only YOLO vs CLIP vs Hybrid comparison runner (RESEARCH_ONLY)."""
import argparse, json, time
from pathlib import Path
from PIL import Image
import torch
from .business_metrics import business_summary
from .comparison_retrieval import detection_targets, retrieval_row
from .hybrid_crop_review import verify_crops
from .records import digest
from .recovery_baseline import load_catalog, score_image

REC = Path("docs/ai-object-detection-implementation/recovery")
EV = REC / "codex-evidence"


def validation_v2_rows(records, classes, per_cls=8):
    """Select deterministic V2 val sample covering all 10 classes + all val negatives."""
    chosen = {}
    val_rows = [r for r in records if r["split"] == "val"]
    for cls in classes:
        pool = sorted((r for r in val_rows if not r["negative"] and any(b["className"] == cls for b in r["boxes"])),
                      key=lambda r: r["sha256"])
        chosen.update({r["id"]: r for r in pool[:per_cls]})
    chosen.update({r["id"]: r for r in val_rows if r["negative"]})
    return list(chosen.values())


def compare_v2_models(rows, mapping, weights, threshold=0.35):
    """Measure CLIP, YOLO, and Crop-Verify Hybrid on identical V2 val rows with fixed thresholds."""
    from ultralytics import YOLO
    clip, targets, embeddings, negatives = load_catalog(REC)
    tmap = {c["canonicalName"]: {t["targetId"] for t in c["targets"]} for c in mapping["classes"]}
    allowed = set().union(*tmap.values())
    idx = [i for i, t in enumerate(targets) if t["id"] in allowed]
    targets, embeddings = [targets[i] for i in idx], embeddings[idx]
    det = YOLO(str(weights))
    if det.task != "detect" or list(det.names.values()) != list(tmap):
        raise ValueError("DETECTOR_MAPPING_MISMATCH")
    out = {k: [] for k in ("clip", "yolo", "hybrid_crop_verify")}
    for r in rows:
        exp = set().union(*(tmap[b["className"]] for b in r["boxes"]))
        t0 = time.monotonic()
        with Image.open(r["path"]) as raw:
            im = raw.convert("RGB")
        dec_ms = (time.monotonic() - t0) * 1000
        t1 = time.monotonic()
        cs = score_image(clip, targets, embeddings, negatives, im, exp)
        out["clip"].append(retrieval_row(r, cs["top3Targets"] if cs["recognized"] else [], exp, dec_ms + (time.monotonic() - t1) * 1000))
        t2 = time.monotonic()
        res = det.predict(im, conf=threshold, iou=0.6, imgsz=640, device="cpu", verbose=False)[0]
        y_ms = (time.monotonic() - t2) * 1000
        out["yolo"].append(retrieval_row(r, detection_targets(res, det.names, tmap), exp, dec_ms + y_ms))
        t3 = time.monotonic()
        hyb = verify_crops(res, im, det.names, tmap, clip, targets, embeddings, negatives)
        out["hybrid_crop_verify"].append(retrieval_row(r, hyb, exp, dec_ms + y_ms + (time.monotonic() - t3) * 1000))
    return out


def run_benchmark(weights, threshold, out_path):
    """Execute validation-only V2 comparison without touching V2 test or V4 holdout."""
    torch.set_num_threads(2)
    acc_p = json.loads((EV / "v2-final-acceptance-summary.json").read_text())["acceptedManifest"]
    acc = json.loads(Path(acc_p).read_text())
    mp = json.loads((REC / "multiclass-class-mapping.json").read_text())
    svc_map = {r["targetId"]: [s for s in r["services"] if s["isActive"]]
               for r in json.loads((EV / "target-services-readonly.json").read_text())}
    rows = validation_v2_rows(acc["records"], acc["classes"])
    res = compare_v2_models(rows, mp, weights, threshold)
    rep = {
        "scope": "V2_VALIDATION_BENCHMARK_RESEARCH_ONLY", "datasetVersion": acc["version"],
        "modelSha256": digest(weights), "valImages": len(rows), "valNegatives": sum(r["negative"] for r in rows),
        "threshold": threshold, "summary": {k: business_summary(v, svc_map) for k, v in res.items()},
    }
    Path(out_path).write_text(json.dumps(rep, indent=2) + "\n")
    print(json.dumps(rep["summary"], indent=2))
    return rep


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--weights", type=Path, required=True)
    ap.add_argument("--threshold", type=float, default=0.35)
    ap.add_argument("--out", type=Path, default=EV / "v2-val-business-hybrid.json")
    a = ap.parse_args()
    run_benchmark(a.weights, a.threshold, a.out)
