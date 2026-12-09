"""Curate visually screened fresh holdout v2, render overlay proof, and run lock check."""
import hashlib, json
from pathlib import Path
from .fresh_holdout_lock import blockers
from .fresh_holdout_screen import OUT, render_sheets
from .grouping import group_records
from .mc_sheets import draw_tile
from .mc_validate import normalize_boxes
from .oi_fresh_expand_v2 import EV, REC, build_blocklists


def to_xywh(box_specs, allowed):
    raw = [{"className": c, "xywh": [(x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1]} for c, x1, y1, x2, y2 in box_specs]
    boxes, fixed, errs = normalize_boxes(raw, allowed)
    assert not errs and not fixed and boxes, f"Invalid boxes: {errs}"
    return boxes


def make_verified(rec, boxes, neg):
    lin = rec.get("lineage") or f"src-{hashlib.sha256(str(rec.get('author') or rec['id']).encode()).hexdigest()[:12]}"
    return {**rec, "lineage": lin, "boxes": boxes, "negative": neg, "reviewStatus": "APPROVED_ALL_CLASSES",
            "rightsStatus": "VERIFIED", "independenceStatus": "VERIFIED", "modelInferencePerformed": False}


def assemble_curated(clean, spec, allowed):
    oi_pos = [r for r in clean if r.get("boxes") and not r.get("negative")]
    oi_neg = [r for r in clean if r.get("negative") and "commons" not in r.get("sourceId", "")]
    ov = [r for r in clean if r.get("candidateCohort") == "openverse"]
    cvc = [r for r in clean if r.get("visualPresenceReview") == "VISIBLE_CANONICAL_OBJECT_BOX_REVIEW_REQUIRED"]
    curated, handboxed = {}, []
    for i in spec["oiPosKeepIndices"]:
        curated[oi_pos[i]["id"]] = make_verified(oi_pos[i], oi_pos[i]["boxes"], False)
    for k, idxs in spec["oiPosRepairIndices"].items():
        r = oi_pos[int(k)]
        curated[r["id"]] = make_verified(r, [r["boxes"][j] for j in idxs], False)
    for tag, rows, bmap in [("ov", ov, spec["ovBoxesByIndex"]), ("cvc", cvc, spec["cvcBoxesByIndex"])]:
        for k, bs in bmap.items():
            r = rows[int(k)]
            rec = make_verified(r, to_xywh(bs, allowed), False)
            curated[rec["id"]] = rec
            handboxed.append(rec)
    neg_reject = set(spec["oiNegRejectIndices"])
    for i, r in enumerate(oi_neg):
        if i not in neg_reject:
            curated[r["id"]] = make_verified(r, [], True)
    for i in spec["ovCleanNegIndices"]:
        curated[ov[i]["id"]] = make_verified(ov[i], [], True)
    return list(curated.values()), handboxed


def main():
    clean = json.loads((OUT / "unified-fresh-pool.json").read_text())["cleanRecords"]
    spec = json.loads((EV / "fresh-visual-decisions-v2.json").read_text())
    classes = json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"]
    prev, _, _, _ = build_blocklists()
    curated, handboxed = assemble_curated(clean, spec, set(classes))
    render_sheets(handboxed, "verified-handboxed", lambda r: draw_tile(r, w=720, h=540), 2, 720, 540, OUT / "review-sheets")
    pos_counts = {c: sum(1 for r in curated if not r["negative"] and any(b["className"] == c for b in r["boxes"])) for c in classes}
    neg_counts = sum(1 for r in curated if r["negative"])
    bundle = {"records": curated, "modelInferencePerformed": False}
    lock_issues = blockers(bundle, prev, set(classes))
    grouped = group_records([dict(r, cohort="old") for r in prev if r.get("sha256") and r.get("dhash") is not None]
                            + [dict(r, cohort="fresh") for r in curated])
    old_g = {r["leakageGroup"] for r in grouped if r["cohort"] == "old"}
    cross_overlap = sum(1 for r in grouped if r["cohort"] == "fresh" and r["leakageGroup"] in old_g)
    report = {"status": "CURATED_V2_LOCK_BLOCKED" if lock_issues else "LOCKED", "modelInferencePerformed": False,
              "curatedImages": len(curated), "handboxedImages": len(handboxed),
              "crossCohortLeakageCount": cross_overlap,
              "positiveImagesByClass": pos_counts, "verifiedNegativeImages": neg_counts,
              "blockers": lock_issues}
    (EV / "fresh-curated-holdout-v2.json").write_text(json.dumps({**report, "records": curated}, indent=2) + "\n")
    (EV / "fresh-holdout-lock-v2.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
