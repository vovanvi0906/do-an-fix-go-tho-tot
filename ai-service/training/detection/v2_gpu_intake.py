"""Verify and isolate Colab GPU export archives trained on Dataset V2 (RESEARCH_ONLY)."""
import argparse, csv, json
from pathlib import Path
import yaml
from .colab_integrity import digest, safe_extract
from .gpu_checkpoint import inspect_checkpoint
from .gpu_import import verify_inventory
from .gpu_validation_contract import verify_validation_policy

REC = Path("docs/ai-object-detection-implementation/recovery")
V2_YOLO = Path(".detector-data/multiclass-v2-research/yolo")
STAGE2_BEST = Path(".detector-data/experiments/fixgo-mc10-stage2-v1/weights/best.pt")


def verify_v2_provenance(root, inventory):
    """Cross-check V2 Colab export provenance, args, epochs, and val policy against V2 pins."""
    cfg = json.loads((REC / "v2-gpu-train-config.json").read_text())
    ds = json.loads((V2_YOLO / "dataset-manifest.json").read_text())
    mp = json.loads((REC / "multiclass-class-mapping.json").read_text())
    prov = json.loads((root / "provenance.json").read_text())
    if prov != json.loads((root / "run/provenance.json").read_text()):
        raise ValueError("PROVENANCE_MISMATCH")
    if json.loads((root / "dataset-manifest.json").read_text()) != ds or json.loads((root / "class-mapping.json").read_text()) != mp:
        raise ValueError("V2_DATASET_OR_MAPPING_CHANGED")
    if json.loads((root / "gpu-config.json").read_text()) != cfg:
        raise ValueError("V2_TRAINING_CONFIG_CHANGED")
    rt = json.loads((root / "run/runtime.json").read_text())
    if not rt.get("gpu") or not rt.get("cuda") or rt.get("mode") not in ("TRUE_RESUME", "WARM_START_FROM_STAGE2; new optimizer and schedule"):
        raise ValueError("GPU_RUNTIME_REQUIRED")
    args = yaml.safe_load((root / "run/args.yaml").read_text())
    if any(args.get(k) != v for k, v in cfg.items()) or str(args.get("device")) not in ("0", "cuda:0"):
        raise ValueError("V2_TRAINING_ARGS_MISMATCH")
    with (root / "run/results.csv").open() as f:
        rows = [{k.strip(): v for k, v in r.items()} for r in csv.DictReader(f)]
    if not rows or [int(r["epoch"]) for r in rows] != list(range(1, len(rows) + 1)) or inventory["epochsRecorded"] != len(rows):
        raise ValueError("EPOCH_PROVENANCE_MISMATCH")
    policy = json.loads((root / "run/validation-policy.json").read_text())
    verify_validation_policy(policy, ds["classes"])
    if policy.get("selectionSplit") != "val" or policy["modelSha256"] != digest(root / "run/weights/best.pt"):
        raise ValueError("VALIDATION_MODEL_PIN_MISMATCH")
    if policy.get("finalEvaluationPerformed") is not False or inventory.get("finalTestPerformed") is not False:
        raise ValueError("FINAL_TEST_MUST_NOT_OPEN")
    return {"datasetVersion": ds["version"], "mappingVersion": mp["version"], "classes": ds["classes"],
            "epochsRecorded": len(rows), "valMacroAP50": policy["macroAP50"],
            "selectedThreshold": policy["selected"]["threshold"], "runtime": rt, "scope": "RESEARCH_ONLY"}


def import_v2_export(archive, destination=Path(".detector-data/gpu-imports-v2"), expected_sha=None, skip_epochs=True):
    """Verify archive checksum/inventory, selectively extract needed artifacts, inspect checkpoints."""
    checksum = digest(archive)
    if expected_sha is not None and checksum != expected_sha:
        raise ValueError("EXPORT_SHA_MISMATCH")
    inv = verify_inventory(archive)
    out = Path(destination) / checksum
    skipped = safe_extract(archive, out, checksum, exclude_prefixes=("run/weights/epoch",) if skip_epochs else ())
    prov = verify_v2_provenance(out, inv)
    models = {n: inspect_checkpoint(out / "run/weights" / n, STAGE2_BEST, prov["classes"]) for n in ("best.pt", "last.pt")}
    report = {"status": "VERIFIED_V2_EXPERIMENTAL_IMPORT", "scope": "RESEARCH_ONLY", "archiveSha256": checksum,
              "importDirectory": str(out.resolve()), "skippedEpochCheckpoints": len(skipped),
              "provenance": prov, "models": models, "activated": False, "finalEvaluationPerformed": False}
    (out / "v2-import-verification.json").write_text(json.dumps(report, indent=2) + "\n")
    return report


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("archive", type=Path)
    ap.add_argument("--sha256")
    ap.add_argument("--destination", type=Path, default=Path(".detector-data/gpu-imports-v2"))
    args = ap.parse_args()
    print(json.dumps(import_v2_export(args.archive, args.destination, args.sha256), indent=2))


if __name__ == "__main__":
    main()
