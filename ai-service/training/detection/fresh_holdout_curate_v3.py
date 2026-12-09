"""Merge v2 curated holdout + visually curated v3 cohorts, render proof sheets, and lock when >=50/class."""
import argparse, json
from pathlib import Path
from .fresh_holdout_curate import make_verified, to_xywh
from .fresh_holdout_lock import blockers, lock_holdout
from .fresh_holdout_screen import render_sheets
from .fresh_inventory import load_references
from .grouping import group_records
from .mc_sheets import draw_tile
from .oi_fresh_expand_v2 import EV, REC
from .oi_fresh_expand_v4 import OUT


def load_v3_curated(spec_path, allowed):
    v2 = json.loads((EV / "fresh-curated-holdout-v2.json").read_text())["records"]
    curated = {r["id"]: dict(r, modelInferencePerformed=False) for r in v2}
    spec = json.loads(Path(spec_path).read_text())
    handboxed = []
    for name, keep_key in [("oi-v4-manifest.json", "oiV4KeepIndices"), ("oi-v5-manifest.json", "oiV5KeepIndices"),
                           ("oi-v6-manifest.json", "oiV6KeepIndices"), ("oi-v7-manifest.json", "oiV7KeepIndices"),
                           ("lvis-v3-manifest.json", "lvisBoxedKeepIndices"), ("lvis-v4-manifest.json", "lvisV4KeepIndices")]:
        p = OUT / name
        if p.exists() and keep_key in spec:
            rows = [r for r in json.loads(p.read_text())["records"] if r.get("boxes")]
            for i in spec[keep_key]:
                curated[rows[i]["id"]] = make_verified(rows[i], rows[i]["boxes"], False)
    for name, box_key in [("openverse-v2-manifest.json", "ov2BoxesByIndex"), ("ov-v3-manifest.json", "ov3BoxesByIndex"),
                          ("ov-v4-manifest.json", "ov4BoxesByIndex"), ("ov-v5-manifest.json", "ov5BoxesByIndex"),
                          ("ov-v6-manifest.json", "ov6BoxesByIndex"), ("ov-v7-manifest.json", "ov7BoxesByIndex"),
                          ("ov-v8-manifest.json", "ov8BoxesByIndex"), ("ov-v9-manifest.json", "ov9BoxesByIndex"),
                          ("ov-v10-manifest.json", "ov10BoxesByIndex"), ("lvis-v3-manifest.json", "lvisFanBoxesByIndex"),
                          ("lvis-v3-manifest.json", "lvis3BoxesByIndex"), ("lvis-v4-manifest.json", "lvis4BoxesByIndex")]:
        p = OUT / name
        if p.exists() and box_key in spec:
            rows = json.loads(p.read_text())["records"]
            if box_key == "lvisFanBoxesByIndex":
                rows = [r for r in rows if not r.get("boxes")]
            elif box_key == "lvis3BoxesByIndex":
                rows = [r for r in rows if r.get("boxes")]
            for k, bs in spec[box_key].items():
                rec = make_verified(rows[int(k)], to_xywh(bs, allowed), False)
                curated[rec["id"]] = rec
                handboxed.append(rec)
    return list(curated.values()), handboxed


def summarize_and_maybe_lock(curated, handboxed, classes, do_lock=False):
    prev, _ = load_references(REC)
    render_sheets(handboxed, "verified-handboxed-v3", lambda r: draw_tile(r, w=720, h=540), 2, 720, 540, OUT / "sheets")
    pos = {c: sum(1 for r in curated if not r["negative"] and any(b["className"] == c for b in r["boxes"])) for c in classes}
    neg = sum(1 for r in curated if r["negative"])
    issues = blockers({"records": curated, "modelInferencePerformed": False}, prev, set(classes))
    grouped = group_records([dict(r, cohort="old") for r in prev if r.get("sha256") and r.get("dhash") is not None]
                            + [dict(r, cohort="fresh") for r in curated])
    old_g = {r["leakageGroup"] for r in grouped if r["cohort"] == "old"}
    cross = sum(1 for r in grouped if r["cohort"] == "fresh" and r["leakageGroup"] in old_g)
    summary = {"status": "LOCKED" if (do_lock and not issues) else ("CURATED_V3_READY" if not issues else "CURATED_V3_BLOCKED"),
               "modelInferencePerformed": False, "curatedImages": len(curated), "handboxedV3Added": len(handboxed),
               "crossCohortLeakageCount": cross, "positiveImagesByClass": pos, "verifiedNegativeImages": neg, "blockers": issues}
    (EV / "fresh-curated-holdout-v3.json").write_text(json.dumps({**summary, "records": curated}, indent=2) + "\n")
    if do_lock and not issues:
        sources = ["https://storage.googleapis.com/openimages/web/download_v7.html", "https://api.openverse.org/v1/", "https://www.lvisdataset.org/dataset"]
        lock_holdout({"records": curated, "sources": sources, "modelInferencePerformed": False}, prev, classes, Path(".detector-data/fresh-independent-v3-locked.json"))
    return summary


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", default=str(OUT / "decisions-v3.json"))
    ap.add_argument("--lock", action="store_true")
    args = ap.parse_args()
    classes = json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"]
    curated, handboxed = load_v3_curated(args.spec, set(classes))
    print(json.dumps(summarize_and_maybe_lock(curated, handboxed, classes, args.lock), indent=2))


if __name__ == "__main__":
    main()
