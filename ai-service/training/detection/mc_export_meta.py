"""Finalize FT-019 mapping, FT-021 YOLO bundle metadata/checksums, and FT-022 audit table."""
import hashlib
import json
import yaml
from pathlib import Path
from .records import version


def build_mapping(ont, classes):
    by_name = {c["name"]: c for c in ont["classes"]}
    entries = []
    for cid, cls in enumerate(classes):
        meta = by_name[cls]
        entries.append({"classId": cid, "canonicalName": cls, "displayNameVi": meta["vietnameseName"],
                        "displayNameEn": meta["englishName"], "mappingReviewed": meta["mappingReviewed"],
                        "mappingReviewEvidence": meta["mappingReviewEvidence"],
                        "targets": [{"targetId": t["id"], "slug": t["slug"],
                                     "categoryId": t["categoryId"], "active": True} for t in meta["relatedTargets"]]})
    mapping = {"schema": "fixgo.detector.mapping.v1", "ontologyVersion": ont["version"], "noFaultInference": True, "classes": entries}
    mapping["version"] = version(mapping)
    return mapping


def verify_yolo_disk(yolo_dir, manifest):
    data_cfg = yaml.safe_load((yolo_dir / "data.yaml").read_text())
    assert [data_cfg["names"][i] for i in range(len(manifest["classes"]))] == manifest["classes"]
    for sp in ("train", "val", "test", "ood"):
        expected = [r for r in manifest["records"] if r["split"] == sp]
        imgs = list((yolo_dir / "images" / sp).glob("*"))
        lbls = list((yolo_dir / "labels" / sp).glob("*.txt"))
        assert len(imgs) == len(expected) == len(lbls), f"{sp}: {len(imgs)}/{len(expected)}/{len(lbls)}"


def write_audit_md(audit, path):
    rows = ["| Class | Unique Pos | Instances | Train | Val | Test | Sources | Approved |",
            "|---|---|---|---|---|---|---|---|"]
    for cls, s in audit["perClass"].items():
        rows.append(f"| `{cls}` | {s['uniquePositiveImages']} | {s['instances']} | {s['train']} | {s['val']} | {s['test']} | {', '.join(s['sources'])} | {s['approved']} |")
    rows += ["", f"- Total unique images: {audit['uniqueImages']} | Pos: {audit['positiveImages']} | Main neg: {audit['mainNegativeImages']} | OOD: {audit['oodImages']} | Instances: {audit['instances']}",
             f"- Split counts: {audit['splitCounts']} | Rejected/excluded: {audit['rejectedOrExcluded']} | Leakage audit: {audit['leakageAudit']}"]
    path.write_text("\n".join(rows) + "\n")


def main(data_dir=Path(".detector-data/multiclass-v1"), rec_dir=Path("docs/ai-object-detection-implementation/recovery")):
    ont = json.loads((rec_dir / "multiclass-ontology.json").read_text())
    manifest = json.loads((rec_dir / "multiclass-dataset-manifest.json").read_text())
    audit = json.loads((rec_dir / "multiclass-audit.json").read_text())
    mapping = build_mapping(ont, manifest["classes"])
    (rec_dir / "multiclass-class-mapping.json").write_text(json.dumps(mapping, indent=2, ensure_ascii=False) + "\n")
    yolo_dir = data_dir / "yolo"
    verify_yolo_disk(yolo_dir, manifest)
    licenses = {"COCO 2017 / LVIS v1": "CC BY 4.0", "Open Images V7": "CC BY 2.0", "Roboflow AIR/OUTLET/Household v1": "CC BY 4.0"}
    for name, body in [("class-mapping.json", mapping), ("ontology.json", ont), ("dataset-audit.json", audit),
                       ("dataset-manifest.json", {k: v for k, v in manifest.items() if k != "records"}), ("LICENSE-SUMMARY.json", licenses)]:
        (yolo_dir / name).write_text(json.dumps(body, indent=2, ensure_ascii=False) + "\n")
    lines = [f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(yolo_dir)}" for p in sorted(yolo_dir.rglob("*")) if p.is_file() and p.name != "checksums.sha256"]
    (yolo_dir / "checksums.sha256").write_text("\n".join(lines) + "\n")
    write_audit_md(audit, rec_dir / "MULTICLASS-DATASET-AUDIT.md")
    print(json.dumps({"mappingVersion": mapping["version"], "checksumFiles": len(lines), "yoloVerified": True}, indent=2))


if __name__ == "__main__":
    main()
