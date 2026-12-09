"""Build non-mutating reviewed v2 dataset overlay combining Phase A annotations & Phase C rights."""
import hashlib, json
from collections import Counter
from pathlib import Path
from .oi_fresh_expand_v2 import EV, REC

OUT_V2 = Path(".detector-data/correction-proposals-v2/multiclass-v2-reviewed-overlay.json")


def apply_v2_overlay(manifest, overlay, rights_v2):
    rep = overlay["repairedAnnotations"]
    excl = set(overlay["excludedIds"])
    rmap = {r["id"]: r for r in rights_v2["v1Records"]}
    kept, excluded = [], []
    for rec in manifest["records"]:
        rid = rec["id"]
        if rid in excl:
            excluded.append({"id": rid, "split": rec["split"], "reason": "FT015_VISUAL_ADJUDICATION_EXCLUDED"})
            continue
        boxes = rep[rid] if rid in rep else rec["boxes"]
        rinfo = rmap[rid]
        kept.append({**rec, "boxes": boxes, "annotationRepaired": rid in rep,
                     "rightsClass": rinfo["rightsClass"],
                     "commercialEligible": rinfo["commercialEligible"],
                     "academicNcEligible": rinfo["academicNcEligible"]})
    return kept, excluded


def check_split_leakage(records):
    by_split = {}
    for r in records:
        by_split.setdefault(r["split"], set()).add(r.get("leakageGroup") or r["sha256"])
    splits = sorted(by_split)
    cross = sum(len(by_split[s1] & by_split[s2]) for i, s1 in enumerate(splits) for s2 in splits[i + 1:])
    return {"crossSplitOverlapCount": cross, "passed": cross == 0}


def summarize_subset(records, classes):
    by_split = dict(Counter(r["split"] for r in records))
    per_cls = {c: sum(1 for r in records if any(b["className"] == c for b in r["boxes"])) for c in classes}
    negs = sum(1 for r in records if not r["boxes"])
    return {"images": len(records), "bySplit": by_split, "perClassPositiveImages": per_cls, "negativeImages": negs}


def main():
    m_path = REC / "multiclass-dataset-manifest.json"
    manifest = json.loads(m_path.read_text())
    overlay = json.loads(Path(".detector-data/correction-proposals-v2/reviewed-v2-annotation-overlay.json").read_text())
    rights_v2 = json.loads((EV / "rights-adjudication-v2.json").read_text())
    kept, excluded = apply_v2_overlay(manifest, overlay, rights_v2)
    comm = [r for r in kept if r["commercialEligible"]]
    acad = [r for r in kept if r["academicNcEligible"]]
    classes = manifest["classes"]
    leakage = check_split_leakage(kept)
    summary = {
        "schema": "fixgo.detector.dataset_v2_overlay.v1",
        "nonMutating": True,
        "baseManifestSha256": hashlib.sha256(m_path.read_bytes()).hexdigest(),
        "exportAndTrainingReady": False,
        "ft015RepairedCount": sum(r["annotationRepaired"] for r in kept),
        "ft015ExcludedCount": len(excluded),
        "leakageAudit": leakage,
        "allAnnotationCleaned": summarize_subset(kept, classes),
        "academicNcCleared": summarize_subset(acad, classes),
        "commercialCleared": summarize_subset(comm, classes),
        "blockers": [
            "Commercial/academic rights-cleared subset loses air_conditioner training images (0 left without COCO/Roboflow attribution)",
            "COCO Flickr 429 attribution block (2,126 imgs) and Roboflow upstream gaps (399 imgs) remain unresolved",
            "Active external GPU training uses frozen v1 artifacts; do not export or retrain until fresh holdout and rights clear",
        ],
    }
    OUT_V2.write_text(json.dumps({**summary, "records": kept, "excluded": excluded}, indent=2) + "\n")
    (EV / "multiclass-v2-overlay-summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
