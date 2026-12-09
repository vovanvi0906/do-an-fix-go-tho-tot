"""Register Stage 2 as EXPERIMENTAL only and prove fail-closed candidate guard (FT-040, FT-041)."""
import json
import shutil
from pathlib import Path
from recommendation.detector.manifest import validate_manifest
from .promotion import candidate
from .records import digest, write_json
from .registry import register


def main():
    rec = Path("docs/ai-object-detection-implementation/recovery")
    manifest = json.loads((rec / "multiclass-dataset-manifest.json").read_text())
    ont = json.loads((rec / "multiclass-ontology.json").read_text())
    eval_path = rec / "mc10-stage2-test-v1/evaluation-report.json"
    eval_report = json.loads(eval_path.read_text())
    ood_gate = json.loads((rec / "mc10-stage2-test-v1/ood-and-gate-summary.json").read_text())
    run_dir = Path(".detector-data/experiments/fixgo-mc10-stage2-v1")
    out = Path(".detector-data/models/fixgo-mc10-stage2-v1-experimental")
    if out.exists():
        shutil.rmtree(out)
    reg = register(run_dir, manifest, ont, out, "fixgo-mc10-stage2-v1-experimental")
    shutil.copy2(eval_path, out / "independent-evaluation.json")
    reg["evaluation"] = {"path": "independent-evaluation.json", "sha256": digest(out / "independent-evaluation.json")}
    reg["metrics"] = ood_gate["aggregateMacro"]
    (out / "model-manifest.json").write_text(json.dumps(reg, indent=2) + "\n")
    (rec / "mc10-model-manifest.json").write_text(json.dumps(reg, indent=2) + "\n")
    promo_err = runtime_err = None
    try:
        candidate(out, eval_path, {"selectionSplit": "val", "modelSha256": reg["sha256"], "byClass": {}}, out / "cand-try")
    except Exception as exc:
        promo_err = str(exc)
    try:
        validate_manifest(out / "model-manifest.json", "development")
    except Exception as exc:
        runtime_err = str(exc)
    assert promo_err and runtime_err, "FAIL_CLOSED_GUARD_FAILED"
    assess = {"modelVersion": reg["modelVersion"], "releaseStatus": "EXPERIMENTAL", "activated": False,
              "objectDetectorEnabled": False, "activeServingModels": ["CLIP ViT-B/32", "YOLOv8n-cls FixGo"],
              "acceptancePassed": eval_report["acceptancePassed"], "releaseBlocker": eval_report["releaseBlocker"],
              "promotionGuardError": promo_err, "runtimeGuardError": runtime_err, "sha256": reg["sha256"],
              "macroMetrics": ood_gate["aggregateMacro"], "oodOnlyFpr": ood_gate["oodOnlyEvaluation"]["falsePositiveImageRate"]}
    write_json(rec / "mc10-release-assessment.json", assess)
    print(json.dumps(assess, indent=2))


if __name__ == "__main__":
    main()
