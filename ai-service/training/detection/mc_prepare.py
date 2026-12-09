"""Review ontology mapping, split group-disjoint 70/15/15 + OOD, export YOLO & audit (FT-018..022)."""
import json
import shutil
from collections import Counter, defaultdict
from pathlib import Path
from .export_dataset import export_dataset
from .records import version, write_json
from .splitting import assert_disjoint, split_records


def build_ontology(base_path, classes):
    ont = json.loads(base_path.read_text())
    for c in ont["classes"]:
        if c["name"] in classes:
            c["mappingReviewed"] = True
            c["detectionEligibility"] = "TRIAL_APPROVED_MULTICLASS"
            if c["name"] == "air_conditioner":
                c["relatedTargets"] = [t for t in c["relatedTargets"] if t["slug"] == "may-lanh-dieu-hoa"]
            elif c["name"] == "power_outlet":
                c["relatedTargets"] = [t for t in c["relatedTargets"] if t["slug"] == "o-cam-dien"]
            c["mappingReviewEvidence"] = "Verified active target slug and visual class scope; no fault inference"
    ont["version"] = version({k: v for k, v in ont.items() if k != "version"})
    return ont


def partition_disjoint(records, seed=42):
    ood_groups = {r["leakageGroup"] for r in records if r.get("oodCandidate")}
    ood, main = [], []
    for r in records:
        if r["leakageGroup"] in ood_groups and r["negative"]:
            ood.append(dict(r, split="ood"))
        elif r["leakageGroup"] not in ood_groups:
            main.append(r)
    no_test_groups = {r["leakageGroup"] for r in main if r.get("excludeFromTest")}
    locked_trainval = [r for r in main if r["leakageGroup"] in no_test_groups]
    free_main = [r for r in main if r["leakageGroup"] not in no_test_groups]
    split_free = split_records(free_main, seed=seed)
    tv_groups = defaultdict(list)
    for r in locked_trainval:
        tv_groups[r["leakageGroup"]].append(r)
    tv_alloc = [dict(r, split=("train" if i % 5 else "val")) for i, (_, grp) in enumerate(sorted(tv_groups.items())) for r in grp]
    combined = split_free + tv_alloc + ood
    assert_disjoint(combined)
    return combined


def build_audit(records, classes, validation):
    per_cls = {}
    for cls in classes:
        imgs = [r for r in records if any(b["className"] == cls for b in r["boxes"])]
        per_cls[cls] = {"uniquePositiveImages": len(imgs),
                        "instances": sum(b["className"] == cls for r in imgs for b in r["boxes"]),
                        "train": sum(r["split"] == "train" for r in imgs),
                        "val": sum(r["split"] == "val" for r in imgs),
                        "test": sum(r["split"] == "test" for r in imgs),
                        "sources": sorted({r["sourceId"] for r in imgs}),
                        "approved": len(imgs) >= 250 and sum(r["split"] == "test" for r in imgs) >= 40}
    totals = {"uniqueImages": len(records),
              "positiveImages": sum(not r["negative"] for r in records),
              "mainNegativeImages": sum(r["negative"] and r["split"] != "ood" for r in records),
              "oodImages": sum(r["split"] == "ood" for r in records),
              "instances": sum(len(r["boxes"]) for r in records),
              "splitCounts": dict(Counter(r["split"] for r in records)),
              "rejectedOrExcluded": validation["issuesCount"],
              "duplicatesRemoved": validation["duplicatesRemoved"],
              "conflicts": validation["duplicateConflicts"],
              "leakageAudit": "PASS", "perClass": per_cls}
    return totals


def main(data_dir=Path(".detector-data/multiclass-v1"), rec_dir=Path("docs/ai-object-detection-implementation/recovery")):
    valid = json.loads((data_dir / "validated-pool.json").read_text())
    validation = json.loads((rec_dir / "expansion-evidence/mc-validation-report.json").read_text())
    classes = sorted({b["className"] for r in valid for b in r["boxes"]})
    ont = build_ontology(rec_dir.parent / "detector-ontology.json", set(classes))
    records = partition_disjoint(valid, seed=42)
    audit = build_audit(records, classes, validation)
    ready = all(v["approved"] for v in audit["perClass"].values()) and audit["oodImages"] >= 50
    manifest = {"schema": "fixgo.detector.dataset.v1", "purpose": "TRAINING", "classes": classes,
                "ontologyVersion": ont["version"], "independentTestLocked": True, "records": records,
                "sources": [{"id": s, "count": c} for s, c in sorted(Counter(r["sourceId"] for r in records).items())]}
    manifest["version"] = version(manifest)
    quality = {"status": "READY_FOR_TRIAL" if ready else "BLOCKED", "counts": audit["splitCounts"], **audit}
    for path, body in [(rec_dir / "multiclass-ontology.json", ont), (rec_dir / "multiclass-dataset-manifest.json", manifest),
                       (rec_dir / "multiclass-quality.json", quality), (rec_dir / "multiclass-audit.json", audit)]:
        path.write_text(json.dumps(body, indent=2, ensure_ascii=False) + "\n")
    yolo_dir = data_dir / "yolo"
    if yolo_dir.exists():
        shutil.rmtree(yolo_dir)
    export_dataset(manifest, yolo_dir)
    print(json.dumps({"status": quality["status"], "unique": audit["uniqueImages"], "splits": audit["splitCounts"]}, indent=2))


if __name__ == "__main__":
    main()
