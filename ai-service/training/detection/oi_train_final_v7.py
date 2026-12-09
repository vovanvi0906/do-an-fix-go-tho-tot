"""Acquire final unused Open Images train-fixgo candidates for blender and washing_machine."""
import json
from collections import Counter
from .fresh_holdout_screen import render_sheets
from .mc_holdout_candidates import acquire
from .mc_sheets import draw_tile
from .mc_sources_oi import load_oi_data, make_oi_row
from .oi_fresh_expand_v4 import OUT, REC, filter_new_clean, fresh_v3_blocklists


def select_v7_oi(ids, a_urls, a_names):
    """Select remaining unused OI train candidates for blender (all) and washing_machine (up to 18)."""
    creators, negs, boxes, _ = load_oi_data()
    quotas = {"blender": 20, "washing_machine": 18}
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
            ids.add(k[1]); a_urls.add(au)
            if an:
                a_names.add(an)
            cnt.update({b["className"] for b in bxs})
    return list(picked.values())


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    rows = select_v7_oi(ids, a_urls, a_names)
    (oi_dir := OUT / "openimages-v7").mkdir(parents=True, exist_ok=True)
    classes = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    valid, failed = acquire(rows, oi_dir, classes)
    clean = filter_new_clean(prev, valid)
    render_sheets(clean, "oi-v7", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, OUT / "sheets")
    summary = {"requested": len(rows), "valid": len(valid), "failed": len(failed), "clean": len(clean),
               "perClass": dict(Counter(c for r in clean for c in {b["className"] for b in r["boxes"]}))}
    (OUT / "oi-v7-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
