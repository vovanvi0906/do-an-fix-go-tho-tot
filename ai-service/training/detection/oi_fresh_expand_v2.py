"""Expand fresh holdout from remaining non-overlapping OI S3 & Openverse metadata check."""
import json
from collections import Counter
from pathlib import Path
from .fresh_inventory import load_references
from .grouping import group_records
from .mc_holdout_candidates import acquire
from .mc_sources_oi import load_oi_data, make_oi_row

REC = Path("docs/ai-object-detection-implementation/recovery")
EV = REC / "codex-evidence"


def build_blocklists():
    prev, _ = load_references(REC)
    dl_pool = Path(".detector-data/multiclass-v1/downloaded-pool.json")
    if dl_pool.exists():
        prev.extend(json.loads(dl_pool.read_text()))
    ids = {v for r in prev if (v := str(r.get("imageId") or r.get("id") or "").removeprefix("coco-"))}
    author_urls = {r.get("authorUrl") for r in prev if r.get("authorUrl")}
    author_names = {str(r.get("author", "")).strip().lower() for r in prev if r.get("author")}
    return prev, ids, author_urls, author_names


def select_unused_oi(ids, author_urls, author_names):
    creators, negs, boxes, invalid = load_oi_data()
    ok = lambda k: (k in creators and k[1] not in ids and creators[k][0] not in author_urls
                    and creators[k][1].strip().lower() not in author_names)
    quotas = {"power_outlet": 35, "microwave": 20, "washing_machine": 10, "blender": 10, "ceiling_fan": 10}
    picked, cnt = {}, Counter()
    for cls, lim in quotas.items():
        for k, bxs in boxes.items():
            if cnt[cls] >= lim or k in picked or not ok(k):
                continue
            if not any(b["className"] == cls and b["xywh"][2] * b["xywh"][3] >= 0.005 for b in bxs):
                continue
            if any(b["className"] == "sink" for b in bxs) and not (any(b["className"] == "faucet" for b in bxs) or "faucet" in negs.get(k, set())):
                continue
            picked[k] = make_oi_row(*k, creators[k], bxs, False, False)
            for c in {b["className"] for b in bxs}:
                cnt[c] += 1
    neg_rows = []
    for k, ab in sorted(negs.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        if len(neg_rows) >= 15:
            break
        if k not in boxes and k not in invalid and ok(k) and len(ab) >= 4:
            neg_rows.append(dict(make_oi_row(*k, creators[k], [], True, False), publisherAbsentClasses=sorted(ab)))
    return list(picked.values()) + neg_rows


def main():
    prev, ids, a_urls, a_names = build_blocklists()
    rows = select_unused_oi(ids, a_urls, a_names)
    out = Path(".detector-data/fresh-holdout-v2-candidates/openimages-expansion-v2")
    out.mkdir(parents=True, exist_ok=True)
    classes = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    valid, failed = acquire(rows, out, classes)
    grouped = group_records([dict(r, cohort="old") for r in prev if r.get("sha256") and r.get("dhash") is not None]
                            + [dict(r, cohort="new") for r in valid])
    old_g = {r["leakageGroup"] for r in grouped if r["cohort"] == "old"}
    clean = [r for r in grouped if r["cohort"] == "new" and r["leakageGroup"] not in old_g]
    summary = {"requested": len(rows), "downloadedValid": len(valid), "failed": len(failed),
               "cleanNonOverlapping": len(clean),
               "perClass": dict(Counter(c for r in clean for c in {b["className"] for b in r["boxes"]})),
               "negatives": sum(r["negative"] for r in clean)}
    (EV / "openimages-holdout-expansion-v2.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
