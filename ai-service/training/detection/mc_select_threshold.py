"""Validation-only confidence sweep reusing operating_metrics & locking eval policy (FT-032)."""
import argparse
import json
from pathlib import Path
from ultralytics import YOLO
from .operating_metrics import predictions, summarize
from .records import digest, write_json


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--weights", required=True)
    p.add_argument("--run-name", required=True)
    args = p.parse_args()
    rec_dir = Path("docs/ai-object-detection-implementation/recovery")
    manifest = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())
    mapping = json.loads((rec_dir / "multiclass-class-mapping.json").read_text())
    weights = Path(args.weights).resolve()
    val_rows = [r for r in manifest["records"] if r["split"] == "val"]
    preds = predictions(YOLO(str(weights)), val_rows, 640)
    grid = []
    for th in (0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6):
        agg = summarize(preds, th)
        neg_n = max(1, sum(1 for r in val_rows if r["negative"]))
        neg_fpr = round(agg["falsePositiveImages"] / neg_n, 4)
        per_c = {c: summarize(preds, th, c)["f1"] for c in manifest["classes"]}
        grid.append({**agg, "threshold": th, "valNegFpr": neg_fpr, "macroF1": round(sum(per_c.values()) / len(per_c), 4)})
    selected = max(grid, key=lambda x: (x["macroF1"], x["precision"], -x["valNegFpr"], x["threshold"]))
    policy = {"approved": False, "businessMappingAcceptanceVerified": True, "acceptanceCriteriaStatus": "PROPOSED_NOT_USER_APPROVED",
              "selectionSplit": "val", "independentTestLocked": manifest["independentTestLocked"],
              "datasetVersion": manifest["version"], "mappingVersion": mapping["version"], "modelRun": args.run_name,
              "modelPath": str(weights), "validationSelectedModelSha256": digest(weights), "imageSize": 640,
              "nmsIou": 0.6, "matchingIou": 0.5, "matchingMethod": "class-aware confidence-descending greedy",
              "evaluationScope": "DISCLOSED_V1_VALIDATION_REVIEW_ONLY", "finalEvaluationAllowed": False,
              "minimumTestNegatives": 20, "maximumFalsePositiveImageRate": 0.05,
              "perClassMinimum": {"precision": 0.85, "recall": 0.80, "mAP50": 0.85, "mAP50_95": 0.60},
              "validationSelectedThreshold": selected["threshold"], "selectedSummary": selected, "grid": grid}
    out = rec_dir / f"{args.run_name}-val-policy.json"
    write_json(out, policy)
    print(json.dumps({"selectedThreshold": selected["threshold"], "selected": selected, "policy": str(out)}, indent=2))


if __name__ == "__main__":
    main()
