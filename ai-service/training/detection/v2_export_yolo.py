"""Export isolated RESEARCH_ONLY YOLO Dataset V2 with per-image rights and SHA inventory."""
import json, shutil
from collections import Counter
from pathlib import Path
from .export_dataset import export_dataset
from .records import digest, resources

REC = Path("docs/ai-object-detection-implementation/recovery")
EV = REC / "codex-evidence"
OUT_V2 = Path(".detector-data/multiclass-v2-research")


def export_v2_yolo():
    """Materialize isolated V2 YOLO directory with rights, mapping, license, and checksums."""
    summary = json.loads((EV / "v2-final-acceptance-summary.json").read_text())
    acc_p = Path(summary["acceptedManifest"])
    acc = json.loads(acc_p.read_text())
    rights_p = Path(summary["rightsManifest"])
    resources(Path("."), planned_bytes=450 * 1024**2)

    OUT_V2.mkdir(parents=True, exist_ok=True)
    yolo_dir = OUT_V2 / "yolo"
    if yolo_dir.exists():
        shutil.rmtree(yolo_dir)
    export_dataset(acc, yolo_dir)

    mapping = json.loads((REC / "multiclass-class-mapping.json").read_text())
    assert [c["canonicalName"] for c in mapping["classes"]] == acc["classes"]
    (yolo_dir / "class-mapping.json").write_text(json.dumps(mapping, indent=2, ensure_ascii=False) + "\n")
    shutil.copy2(rights_p, yolo_dir / "PER-IMAGE-RIGHTS.json")

    ds_meta = {
        "schema": "fixgo.detector.dataset.v2", "scope": "RESEARCH_ONLY", "researchOnly": True,
        "version": acc["version"], "reviewManifestVersion": acc["reviewManifestVersion"],
        "ontologyVersion": acc["ontologyVersion"], "mappingVersion": mapping["version"],
        "classes": acc["classes"], "splitCounts": summary["splitCounts"],
        "approvedPositiveImagesPerClass": summary["approvedPositiveImagesPerClass"],
        "approvedInstancesPerClass": summary["approvedInstancesPerClass"],
        "approvedNegativeImages": summary["approvedNegativeImages"],
        "independentTestLocked": True,
    }
    (yolo_dir / "dataset-manifest.json").write_text(json.dumps(ds_meta, indent=2) + "\n")

    lic_counts = dict(Counter(r.get("license") for r in acc["records"]))
    lic_sum = {
        "scope": "RESEARCH_ONLY",
        "notice": "Academic / graduation-project research dataset; per-image Creative Commons attribution and NC restrictions apply where tagged.",
        "totalApprovedImages": len(acc["records"]), "commercialEligibleImages": sum(1 for r in acc["records"] if r.get("commercialEligible")),
        "researchOnlyRestrictedImages": sum(1 for r in acc["records"] if not r.get("commercialEligible")),
        "licensesBreakdown": lic_counts,
    }
    (yolo_dir / "LICENSE-SUMMARY.json").write_text(json.dumps(lic_sum, indent=2) + "\n")
    (yolo_dir / "README_RESEARCH_ONLY.md").write_text(
        "# FixGo Multi-Class Object Detection Dataset V2 (RESEARCH_ONLY)\n\n"
        f"- Approved images: {len(acc['records'])} (`train={summary['splitCounts']['train']}`, `val={summary['splitCounts']['val']}`, `test={summary['splitCounts']['test']}`)\n"
        "- All images verified for per-image attribution, zero V3/V4 holdout overlap, zero cross-split leakage.\n"
        "- STRICT POLICY: RESEARCH_ONLY; preserve per-image attribution in PER-IMAGE-RIGHTS.json.\n"
    )
    lines = [f"{digest(p)}  {p.relative_to(yolo_dir).as_posix()}"
             for p in sorted(yolo_dir.rglob("*")) if p.is_file() and p.name != "checksums.sha256"]
    (yolo_dir / "checksums.sha256").write_text("\n".join(lines) + "\n")
    print(f"Exported V2 YOLO: files={len(lines)} dir={yolo_dir}")
    return yolo_dir, ds_meta, mapping


def v2_gpu_config():
    """Return bounded YOLO GPU fine-tuning hyperparameters for Dataset V2."""
    return {
        "epochs": 60, "patience": 20, "imgsz": 640, "batch": 16, "seed": 42, "deterministic": True,
        "freeze": 0, "optimizer": "AdamW", "lr0": 0.0005, "lrf": 0.05, "cos_lr": True,
        "warmup_epochs": 2.0, "warmup_bias_lr": 0.0005, "mosaic": 0.3, "mixup": 0.0,
        "scale": 0.25, "fliplr": 0.5, "save": True, "save_period": 1, "workers": 2, "cache": False, "amp": True,
    }


if __name__ == "__main__":
    export_v2_yolo()
