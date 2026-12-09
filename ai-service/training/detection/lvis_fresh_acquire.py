"""Acquire permissive LVIS v1 candidates with verified Flickr oEmbed attribution."""
import json, time
from collections import Counter
from urllib import error
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .holdout_overlap_audit import photo_ids
from .lvis_scan_helper import download_and_validate, fetch_oembed, scan_lvis_candidates
from .mc_sheets import draw_tile
from .oi_fresh_expand_v2 import REC
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists


def wants_candidate(bxs, fan_only, quotas, cnt):
    if fan_only:
        return cnt["fan_cand"] < 14
    return any(b["className"] in quotas and cnt[b["className"]] < quotas[b["className"]] and b["xywh"][2] * b["xywh"][3] >= 0.008 for b in bxs)


def pick_and_acquire(img_boxes, fan_imgs, lic_idx, ids, a_urls, a_names, allowed):
    quotas = {"air_conditioner": 45, "power_outlet": 34, "microwave": 26, "blender": 12,
              "washing_machine": 6, "toilet": 16, "refrigerator": 10}
    picked, cnt, img_dir = [], Counter(), OUT / "lvis-v3/images"
    img_dir.mkdir(parents=True, exist_ok=True)
    cached = {p.stem.removeprefix("coco-") for p in img_dir.glob("coco-*.jpg")}
    pool = [(iid, img_boxes[iid], False) for iid in sorted(img_boxes, key=lambda x: (x not in cached, x))] + [
        (iid, [], True) for iid in sorted(fan_imgs, key=lambda x: (x not in cached, x)) if iid not in img_boxes
    ]
    for iid, bxs, fan_only in pool:
        if not wants_candidate(bxs, fan_only, quotas, cnt):
            continue
        if all(cnt[c] >= n for c, n in quotas.items()) and cnt["fan_cand"] >= 14:
            break
        meta = lic_idx[iid]
        try:
            oe = fetch_oembed(meta["flickr_url"])
        except error.HTTPError as e:
            if e.code == 429: break
            continue
        except Exception: continue
        time.sleep(0.65)
        au, an = oe.get("author_url") or "", (oe.get("author_name") or "").strip().lower()
        if not an or au in a_urls or an in a_names: continue
        try: rec, _ = download_and_validate(iid, meta, oe, bxs, img_dir, allowed, fan_only)
        except Exception: rec = None
        if rec:
            picked.append(rec); ids.update([iid, *photo_ids(meta)]); a_names.add(an)
            if au: a_urls.add(au)
            cnt.update(["fan_cand"] if fan_only else {b["className"] for b in bxs})
    return picked


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    allowed = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    img_boxes, fan_imgs, lic_idx = scan_lvis_candidates(ids)
    picked = pick_and_acquire(img_boxes, fan_imgs, lic_idx, ids, a_urls, a_names, allowed)
    clean = filter_new_clean(prev, picked)
    boxed, fans = [r for r in clean if r["boxes"]], [r for r in clean if not r["boxes"]]
    render_sheets(boxed, "lvis-boxed", lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, OUT / "sheets")
    render_sheets(fans, "lvis-fan-reticle", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"valid": len(picked), "clean": len(clean), "boxed": len(boxed), "fanReticle": len(fans),
               "byClass": dict(Counter(c for r in boxed for c in {b["className"] for b in r["boxes"]}))}
    (OUT / "lvis-v3-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
