"""Locked test + dedicated OOD evaluation reusing evaluate.py (FT-033, FT-034, FT-036)."""
import argparse
import json
from pathlib import Path
from ultralytics import YOLO
from .evaluate import evaluate
from .ood_evaluation import evaluate_negatives
from .records import write_json


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--policy", required=True)
    p.add_argument("--out", required=True)
    args = p.parse_args()
    policy = json.loads(Path(args.policy).read_text())
    rec_dir = Path("docs/ai-object-detection-implementation/recovery")
    manifest = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())
    weights = Path(policy["modelPath"]).resolve()
    out_dir = Path(args.out)
    report_path = out_dir / "evaluation-report.json"
    report = json.loads(report_path.read_text()) if report_path.exists() else evaluate(weights, Path(".detector-data/multiclass-v1/yolo"), manifest, policy, out_dir)
    det = YOLO(str(weights))
    ood_only = {"records": [r for r in manifest["records"] if r["split"] == "ood"]}
    test_negs = {"records": [r for r in manifest["records"] if r["split"] == "test" and r["negative"]]}
    ood_sep = evaluate_negatives(det, ood_only, policy["validationSelectedThreshold"], policy["imageSize"])
    neg_sep = evaluate_negatives(det, test_negs, policy["validationSelectedThreshold"], policy["imageSize"])
    agg = {"precision": round(sum(r["precision"] for r in report["perClass"]) / len(report["perClass"]), 4),
           "recall": round(sum(r["recall"] for r in report["perClass"]) / len(report["perClass"]), 4),
           "f1": round(sum(r["f1"] for r in report["perClass"]) / len(report["perClass"]), 4),
           "mAP50": round(sum(r["mAP50"] for r in report["perClass"]) / len(report["perClass"]), 4),
           "mAP50_95": round(sum(r["mAP50_95"] for r in report["perClass"]) / len(report["perClass"]), 4)}
    extra = {"aggregateMacro": agg, "oodOnlyEvaluation": ood_sep, "testNegativesOnly": neg_sep,
             "modelSizeMB": round(weights.stat().st_size / 1e6, 2),
             "perClassGates": {r["className"]: [k for k, v in policy["perClassMinimum"].items() if r[k] < v] for r in report["perClass"]}}
    write_json(out_dir / "ood-and-gate-summary.json", extra)
    print(json.dumps({**{k: report[k] for k in ("metricTargetsPassed", "acceptancePassed", "releaseBlocker", "oodEvaluation")}, **extra}, indent=2))


if __name__ == "__main__":
    main()
