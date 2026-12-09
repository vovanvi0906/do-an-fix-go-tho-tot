"""Recover Dataset V2 rights attribution and non-holdout weak-class/hard-negative additions."""
import hashlib, json
from pathlib import Path
from .fresh_holdout_screen import render_sheets
from .grouping import group_records
from .mc_holdout_candidates import acquire
from .mc_sheets import draw_tile
from .mc_sources_oi import make_oi_row
from .mc_v2_overlay_build import OUT_V2, apply_v2_overlay, check_split_leakage, summarize_subset
from .oi_fresh_expand_v2 import EV, REC
from .v2_recover_helpers import resolve_v1_flickr_rights, select_oi_train_additions
from .v2_recover_sources import acquire_lvis_v2_additions, locked_v3_blocklists, target_v1_resolution_order

ADD_DIR = Path(".detector-data/correction-proposals-v2/v2-additions")


def assign_group_safe_splits(kept, new_add):
    """Assign splits to new additions matching any existing group and avoiding v1 test leakage."""
    all_recs = [dict(r, cohort="base") for r in kept] + [dict(r, cohort="add") for r in new_add]
    grouped = group_records([r for r in all_recs if r.get("sha256") and r.get("dhash") is not None])
    base_split = {r["leakageGroup"]: r["split"] for r in grouped if r["cohort"] == "base"}
    out = []
    for r in grouped:
        if r["cohort"] != "add":
            continue
        sp = base_split.get(r["leakageGroup"])
        if sp == "test":
            continue
        r["split"] = sp or ("val" if int(hashlib.sha256(r["leakageGroup"].encode()).hexdigest()[:8], 16) % 6 == 0 else "train")
        r.update({"commercialEligible": True, "academicNcEligible": True})
        out.append(r)
    return out


def write_v2_outputs(m_path, classes, oe_res, rv2, kept, excluded, oi_valid, lvis_add, new_add, v2_clean, comb):
    comm, acad = [r for r in kept if r["commercialEligible"]], [r for r in kept if r["academicNcEligible"]]
    summary = {
        "schema": "fixgo.detector.dataset_v2_overlay.v1", "nonMutating": True, "exportAndTrainingReady": False,
        "baseManifestSha256": hashlib.sha256(m_path.read_bytes()).hexdigest(),
        "ft015RepairedCount": sum(r["annotationRepaired"] for r in kept), "ft015ExcludedCount": len(excluded),
        "leakageAudit": check_split_leakage(v2_clean), "allAnnotationCleaned": summarize_subset(kept, classes),
        "academicNcCleared": summarize_subset(acad, classes), "commercialCleared": summarize_subset(comm, classes),
        "flickrOembed": oe_res, "newOiAdditions": len(oi_valid), "newLvisAdditions": len(lvis_add),
        "newHardNegatives": sum(r["negative"] for r in new_add), "freshHoldoutOverlap": len(comb) - len(v2_clean),
        "v2CombinedCommercial": summarize_subset([r for r in v2_clean if r["commercialEligible"]], classes),
        "blockers": ["Remaining unresolved COCO Flickr / Roboflow rows stay quarantined; do not retrain yet."],
    }
    (ADD_DIR / "v2-recovery-additions.json").write_text(json.dumps({**summary, "additions": new_add}, indent=2) + "\n")
    (EV / "v2-dataset-recovery-summary.json").write_text(json.dumps(summary, indent=2) + "\n")
    rv2["multiclassV1CommercialEligible"] = sum(r["commercialEligible"] for r in rv2["v1Records"])
    rv2["multiclassV1AcademicNcEligible"] = sum(r["academicNcEligible"] for r in rv2["v1Records"])
    (EV / "rights-adjudication-v2.json").write_text(json.dumps(rv2, indent=2) + "\n")
    OUT_V2.write_text(json.dumps({**summary, "records": kept, "excluded": excluded}, indent=2) + "\n")
    return summary


def main():
    locked_p = Path(".detector-data/fresh-independent-v3-locked.json")
    assert locked_p.exists(), "FRESH_HOLDOUT_MUST_BE_LOCKED_FIRST"
    locked = json.loads(locked_p.read_text())["records"]
    _, ids, a_urls, a_names = locked_v3_blocklists(locked)
    v1 = json.loads((m_path := REC / "multiclass-dataset-manifest.json").read_text())
    rv2 = json.loads((EV / "rights-adjudication-v2.json").read_text())
    lic_idx = json.loads(Path(".detector-data/lvis/image-license-index.json").read_text())["images"]
    oe_res = resolve_v1_flickr_rights(v1, rv2, lic_idx, target_v1_resolution_order(v1, rv2), max_calls=135)
    print("FLICKR_OEMBED:", oe_res, flush=True)
    (ADD_DIR / "oi").mkdir(parents=True, exist_ok=True)
    (ADD_DIR / "sheets").mkdir(parents=True, exist_ok=True)
    overlay = json.loads(Path(".detector-data/correction-proposals-v2/reviewed-v2-annotation-overlay.json").read_text())
    kept, excluded = apply_v2_overlay(v1, overlay, rv2)
    pos_rows, neg_rows = select_oi_train_additions(ids, a_urls, a_names)
    oi_reqs = [dict(make_oi_row("train", iid, (im["AuthorProfileURL"], im["Author"], "creativecommons.org/licenses/by/2.0"), bxs, neg, False), hardNegTag=tag)
               for iid, im, bxs, neg, tag in pos_rows + neg_rows]
    oi_valid, _ = acquire(oi_reqs, ADD_DIR / "oi", set(v1["classes"]))
    lvis_add = [] if oe_res["stopReason"] else acquire_lvis_v2_additions(ids, a_urls, a_names, set(v1["classes"]), ADD_DIR, max_calls=35)
    new_add = assign_group_safe_splits(kept, [dict(r) for r in oi_valid] + lvis_add)
    render_sheets([r for r in new_add if r["negative"]], "v2-hard-neg", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, ADD_DIR / "sheets")
    comb = kept + new_add
    grouped = group_records([dict(r, cohort="old") for r in locked if r.get("sha256") and r.get("dhash") is not None]
                            + [dict(r, cohort="v2") for r in comb if r.get("sha256") and r.get("dhash") is not None])
    old_g = {r["leakageGroup"] for r in grouped if r["cohort"] == "old"}
    v2_clean = [r for r in grouped if r["cohort"] == "v2" and r["leakageGroup"] not in old_g]
    print(json.dumps(write_v2_outputs(m_path, v1["classes"], oe_res, rv2, kept, excluded, oi_valid, lvis_add, new_add, v2_clean, comb), indent=2))


if __name__ == "__main__":
    main()
