"""Acquire remaining unused Open Images validation/test candidates for scarce classes."""
import json
from collections import Counter
from .fresh_holdout_screen import render_sheets
from .mc_holdout_candidates import acquire
from .mc_sheets import draw_tile
from .mc_sources_oi import load_oi_data, make_oi_row
from .oi_fresh_expand_v4 import OUT, REC, filter_new_clean, fresh_v3_blocklists


def select_v6_oi(ids, a_urls, a_names):
    """Select unused OI validation/test rows for washing_machine, power_outlet, microwave."""
    creators, negs, boxes, _ = load_oi_data()
    quotas = {"washing_machine": 30, "power_outlet": 20, "microwave": 20}
    picked, cnt = {}, Counter()
    for cls, lim in quotas.items():
        for (sp, iid), bxs in sorted(boxes.items()):
            k = (sp, iid)
            if sp not in ("test", "validation") or cnt[cls] >= lim or k in picked or k not in creators:
                continue
            au, an = creators[k][0], creators[k][1].strip().lower()
            if iid in ids or au in a_urls or (an and an in a_names):
                continue
            if not any(b["className"] == cls and b["xywh"][2] * b["xywh"][3] >= 0.004 for b in bxs):
                continue
            if any(b["className"] == "sink" for b in bxs) and not (
                any(b["className"] == "faucet" for b in bxs) or "faucet" in negs.get(k, set())
            ):
                continue
            picked[k] = make_oi_row(sp, iid, creators[k], bxs, False, False)
            ids.add(iid); a_urls.add(au)
            if an:
                a_names.add(an)
            cnt.update({b["className"] for b in bxs})
    return list(picked.values())


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    rows = select_v6_oi(ids, a_urls, a_names)
    (oi_dir := OUT / "openimages-v6").mkdir(parents=True, exist_ok=True)
    classes = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    valid, failed = acquire(rows, oi_dir, classes)
    clean = filter_new_clean(prev, valid)
    render_sheets(clean, "oi-v6", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, OUT / "sheets")
    summary = {"requested": len(rows), "valid": len(valid), "failed": len(failed), "clean": len(clean),
               "perClass": dict(Counter(c for r in clean for c in {b["className"] for b in r["boxes"]}))}
    (OUT / "oi-v6-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
