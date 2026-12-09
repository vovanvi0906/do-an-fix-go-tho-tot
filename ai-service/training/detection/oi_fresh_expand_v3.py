"""Acquire remaining non-overlapping OI candidates for toilet/refrigerator/faucet/sink."""
import json
from collections import Counter
from pathlib import Path
from .grouping import group_records
from .mc_holdout_candidates import acquire
from .mc_sources_oi import load_oi_data, make_oi_row
from .oi_fresh_expand_v2 import EV, REC, build_blocklists


def expanded_blocklists():
    prev, ids, a_urls, a_names = build_blocklists()
    for name in ("fresh-inventory-audit.json", "openimages-holdout-expansion-v2.json"):
        p = EV / name
        if not p.exists():
            continue
        rows = json.loads(p.read_text()).get("records", [])
        prev.extend(rows)
        ids.update(r.get("imageId") or "" for r in rows if r.get("imageId"))
        a_urls.update(r["authorUrl"] for r in rows if r.get("authorUrl"))
        a_names.update(str(r.get("author", "")).strip().lower() for r in rows if r.get("author"))
    return prev, ids, a_urls, a_names


def select_more_oi(ids, a_urls, a_names):
    creators, negs, boxes, _ = load_oi_data()
    ok = lambda k: (k in creators and k[1] not in ids and creators[k][0] not in a_urls
                    and creators[k][1].strip().lower() not in a_names)
    quotas = {"power_outlet": 5, "toilet": 30, "refrigerator": 12, "faucet": 10, "sink": 10}
    picked, cnt = {}, Counter()
    for cls, lim in quotas.items():
        for k, bxs in sorted(boxes.items()):
            if cnt[cls] >= lim or k in picked or not ok(k):
                continue
            if not any(b["className"] == cls and b["xywh"][2] * b["xywh"][3] >= 0.008 for b in bxs):
                continue
            if any(b["className"] == "sink" for b in bxs) and not (
                any(b["className"] == "faucet" for b in bxs) or "faucet" in negs.get(k, set())
            ):
                continue
            picked[k] = make_oi_row(*k, creators[k], bxs, False, False)
            cnt.update({b["className"] for b in bxs})
    return list(picked.values())


def main():
    prev, ids, a_urls, a_names = expanded_blocklists()
    rows = select_more_oi(ids, a_urls, a_names)
    out = Path(".detector-data/fresh-holdout-v2-candidates/openimages-expansion-v3")
    out.mkdir(parents=True, exist_ok=True)
    classes = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    valid, failed = acquire(rows, out, classes)
    grouped = group_records(
        [dict(r, cohort="old") for r in prev if r.get("sha256") and r.get("dhash") is not None]
        + [dict(r, cohort="new") for r in valid]
    )
    old_g = {r["leakageGroup"] for r in grouped if r["cohort"] == "old"}
    clean = [r for r in grouped if r["cohort"] == "new" and r["leakageGroup"] not in old_g]
    summary = {
        "requested": len(rows), "downloadedValid": len(valid), "failed": len(failed),
        "cleanNonOverlapping": len(clean),
        "perClass": dict(Counter(c for r in clean for c in {b["className"] for b in r["boxes"]})),
    }
    (EV / "openimages-holdout-expansion-v3.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
