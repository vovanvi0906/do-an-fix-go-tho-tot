"""Acquire remaining unused OI Train CC BY 2.0 scarce positives for fresh holdout."""
import csv, json
from collections import Counter
from pathlib import Path
from .fresh_holdout_screen import render_sheets
from .mc_holdout_candidates import acquire
from .mc_sheets import draw_tile
from .mc_sources_oi import make_oi_row
from .oi_fresh_expand_v2 import REC
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .v2_recover_helpers import POS_MAP


def select_scarce_oi_train(ids, a_urls, a_names):
    root = Path(".detector-data/openimages")
    with (root / "train-fixgo-images.csv").open() as f:
        meta = {r["ImageID"]: r for r in csv.DictReader(f) if "creativecommons.org/licenses/by/2.0" in r.get("License", "").lower()}
    by_img = {}
    with (root / "train-fixgo-bbox.csv").open() as f:
        for r in csv.DictReader(f):
            if r["IsDepiction"] != "1" and r["IsGroupOf"] != "1":
                by_img.setdefault(r["ImageID"], []).append(r)
    quotas = {"washing_machine": 27, "blender": 5, "ceiling_fan": 2, "power_outlet": 15, "microwave": 24, "toilet": 18}
    picked, cnt = [], Counter()
    for cls, lim in quotas.items():
        for iid in sorted(by_img):
            if cnt[cls] >= lim or iid in ids or iid not in meta:
                continue
            im = meta[iid]
            an, au = im.get("Author", "").strip().lower(), im.get("AuthorProfileURL", "")
            if not an or an in a_names or au in a_urls:
                continue
            bxs = [{"className": POS_MAP[r["LabelName"]], "xywh": [(float(r["XMin"]) + float(r["XMax"])) / 2, (float(r["YMin"]) + float(r["YMax"])) / 2, float(r["XMax"]) - float(r["XMin"]), float(r["YMax"]) - float(r["YMin"])]}
                   for r in by_img[iid] if r["LabelName"] in POS_MAP]
            if not any(b["className"] == cls and b["xywh"][2] * b["xywh"][3] >= 0.005 for b in bxs):
                continue
            picked.append(make_oi_row("train", iid, (au, im["Author"], "creativecommons.org/licenses/by/2.0"), bxs, False, False))
            ids.add(iid); a_names.add(an)
            if au: a_urls.add(au)
            cnt.update({b["className"] for b in bxs})
    return picked


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    rows = select_scarce_oi_train(ids, a_urls, a_names)
    (oi_dir := OUT / "oi-v5").mkdir(parents=True, exist_ok=True)
    classes = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    valid, failed = acquire(rows, oi_dir, classes)
    clean = filter_new_clean(prev, valid)
    render_sheets(clean, "oi-v5", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, OUT / "sheets")
    summary = {"requested": len(rows), "valid": len(valid), "failed": len(failed), "clean": len(clean),
               "perClass": dict(Counter(c for r in clean for c in {b["className"] for b in r["boxes"]}))}
    (OUT / "oi-v5-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
