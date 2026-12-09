"""Acquire final scarce washing_machine & blender candidates from unused LVIS subset with Flickr oEmbed."""
import json, time
from collections import Counter
from urllib import error
from PIL import ImageDraw
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .holdout_overlap_audit import photo_ids
from .lvis_scan_helper import LVIS_DIR, download_and_validate, fetch_oembed
from .mc_sources_coco_lvis import LVIS_CLS
from .oi_fresh_expand_v2 import REC
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists


def draw_boxed_grid(r):
    im = draw_grid_tile(r)
    d = ImageDraw.Draw(im)
    for b in r.get("boxes", []):
        cx, cy, w, h = b["xywh"]
        x1, y1, x2, y2 = int((cx - w / 2) * 720), int((cy - h / 2) * 540), int((cx + w / 2) * 720), int((cy + h / 2) * 540)
        d.rectangle([x1, y1, x2, y2], outline="#00FF66", width=2)
        d.text((max(2, x1 + 3), max(2, y1 + 3)), b["className"], fill="#00FF66")
    return im


def select_lvis4_pool(ids):
    sub = json.loads((LVIS_DIR / "lvis_fixgo_subset.json").read_text())
    lic = json.loads((LVIS_DIR / "image-license-index.json").read_text())["images"]
    pool = []
    for sp in ("val", "train"):
        for iid, row in sorted(sub[sp].items()):
            meta = lic.get(iid)
            if not meta or meta.get("license") in (3, 6) or iid in ids or (photo_ids(meta) & ids):
                continue
            bxs = [{"className": LVIS_CLS[a["cls"]], "xywh": [(a["bbox"][0] + a["bbox"][2] / 2) / row["w"], (a["bbox"][1] + a["bbox"][3] / 2) / row["h"], a["bbox"][2] / row["w"], a["bbox"][3] / row["h"]]}
                   for a in row.get("anns", []) if a["cls"] in LVIS_CLS]
            cs = {b["className"] for b in bxs}
            if cs & {"blender", "washing_machine"}:
                pri = (0 if meta["license"] in (4, 5, 7, 8) else 1, 0 if sp == "val" else 1, 0 if "washing_machine" in cs else 1, iid)
                pool.append((pri, iid, meta, bxs))
    return sorted(pool)


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    allowed = set(json.loads((REC / "multiclass-dataset-manifest.json").read_text())["classes"])
    (img_dir := OUT / "lvis-v4/images").mkdir(parents=True, exist_ok=True)
    picked, cnt, stop = [], Counter(), None
    for _, iid, meta, bxs in select_lvis4_pool(ids):
        if cnt["washing_machine"] >= 18 and cnt["blender"] >= 32:
            break
        try: oe = fetch_oembed(meta["flickr_url"])
        except error.HTTPError as e:
            if e.code == 429: stop = "HTTP_429"; break
            continue
        except Exception: continue
        time.sleep(0.65)
        au, an = oe.get("author_url") or "", (oe.get("author_name") or "").strip().lower()
        if not an or au in a_urls or an in a_names: continue
        try: rec, _ = download_and_validate(iid, meta, oe, bxs, img_dir, allowed, False)
        except Exception: rec = None
        if rec:
            picked.append(rec); ids.update([iid, *photo_ids(meta)]); a_names.add(an)
            if au: a_urls.add(au)
            cnt.update({b["className"] for b in bxs})
    clean = filter_new_clean(prev, picked)
    render_sheets(clean, "lvis-v4", draw_boxed_grid, 2, 720, 540, OUT / "sheets")
    summary = {"valid": len(picked), "clean": len(clean), "stop": stop,
               "byClass": dict(Counter(c for r in clean for c in {b["className"] for b in r["boxes"]}))}
    (OUT / "lvis-v4-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
