"""Expand fresh holdout v3 from remaining unused Open Images S3 photos."""
import json
from collections import Counter
from pathlib import Path
from .fresh_holdout_screen import render_sheets
from .grouping import group_records
from .holdout_overlap_audit import photo_ids
from .mc_holdout_candidates import acquire
from .mc_sheets import draw_tile
from .mc_sources_oi import load_oi_data, make_oi_row
from .oi_fresh_expand_v2 import EV, REC
from .oi_fresh_expand_v3 import expanded_blocklists

OUT = Path(".detector-data/fresh-holdout-v3-candidates")
V2_DIR = Path(".detector-data/fresh-holdout-v2-candidates")


def filter_new_clean(prev, new_recs):
    grouped = group_records(
        [dict(r, cohort="old") for r in prev if r.get("sha256") and r.get("dhash") is not None]
        + [dict(r, cohort="new") for r in new_recs]
    )
    old_g = {r["leakageGroup"] for r in grouped if r["cohort"] == "old"}
    return [r for r in grouped if r["cohort"] == "new" and r["leakageGroup"] not in old_g]


def fresh_v3_blocklists():
    prev, ids, a_urls, a_names = expanded_blocklists()
    extra = [EV / "openimages-holdout-expansion-v3.json", EV / "openverse-holdout-candidates.json",
             OUT / "oi-v4-manifest.json", OUT / "openverse-v2-manifest.json", OUT / "lvis-v3-manifest.json",
             OUT / "oi-v5-manifest.json", OUT / "ov-v3-manifest.json", OUT / "ov-v4-manifest.json",
             OUT / "ov-v5-manifest.json", OUT / "ov-v6-manifest.json", OUT / "ov-v7-manifest.json",
             OUT / "oi-v6-manifest.json", OUT / "ov-v8-manifest.json",
             OUT / "oi-v7-manifest.json", OUT / "ov-v9-manifest.json", OUT / "lvis-v4-manifest.json",
             OUT / "ov-v10-manifest.json"]
    for p in extra:
        if p.exists():
            prev.extend(json.loads(p.read_text()).get("records", []))
    if (up := V2_DIR / "unified-fresh-pool.json").exists():
        data = json.loads(up.read_text())
        prev.extend(data.get("cleanRecords", []) + data.get("quarantined", []))
    for r in prev:
        for k in ("id", "imageId"):
            if v := str(r.get(k) or "").removeprefix("coco-"):
                ids.add(v)
        ids.update(photo_ids(r))
        if u := r.get("authorUrl"):
            a_urls.add(u)
        if a := str(r.get("author", "")).strip().lower():
            a_names.add(a)
    return prev, ids, a_urls, a_names


def select_v4_oi(ids, a_urls, a_names):
    creators, negs, boxes, _ = load_oi_data()
    quotas = {"microwave": 65, "toilet": 44, "sink": 44, "refrigerator": 40, "faucet": 28}
    picked, cnt = {}, Counter()
    for cls, lim in quotas.items():
        for k, bxs in sorted(boxes.items()):
            if cnt[cls] >= lim or k in picked or k not in creators:
                continue
            au, an = creators[k][0], creators[k][1].strip().lower()
            if k[1] in ids or au in a_urls or (an and an in a_names):
                continue
            if not any(b["className"] == cls and b["xywh"][2] * b["xywh"][3] >= 0.004 for b in bxs):
                continue
            if any(b["className"] == "sink" for b in bxs) and not (
                any(b["className"] == "faucet" for b in bxs) or "faucet" in negs.get(k, set())
            ):
                continue
            picked[k] = make_oi_row(*k, creators[k], bxs, False, False)
            ids.add(k[1])
            a_urls.add(au)
            if an:
                a_names.add(an)
            cnt.update({b["className"] for b in bxs})
    return list(picked.values())


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    rows = select_v4_oi(ids, a_urls, a_names)
    oi_dir = OUT / "openimages-v4"
    oi_dir.mkdir(parents=True, exist_ok=True)
    classes = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    valid, failed = acquire(rows, oi_dir, classes)
    clean = filter_new_clean(prev, valid)
    (OUT / "sheets").mkdir(parents=True, exist_ok=True)
    render_sheets(clean, "oi-v4", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, OUT / "sheets")
    summary = {"requested": len(rows), "valid": len(valid), "failed": len(failed),
               "clean": len(clean), "perClass": dict(Counter(c for r in clean for c in {b["className"] for b in r["boxes"]}))}
    (OUT / "oi-v4-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
