"""Acquire appliance-brand Openverse photos for remaining blender/washer/fan/AC fresh gaps."""
import json, time
from urllib import error
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_scarce_v2 import query_page

BRAND_QUERIES = {
    "blender": ["vitamix", "nutribullet", "ninja blender", "oster blender", "hamilton beach blender", "blendtec"],
    "washing_machine": ["whirlpool washer", "lg washing machine", "miele washing machine", "bosch washing machine", "front load washer"],
    "ceiling_fan": ["hunter ceiling fan", "ceiling fan bedroom", "modern ceiling fan"],
    "air_conditioner": ["daikin", "carrier air conditioner", "mitsubishi air conditioner", "mini split air conditioner"],
}


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "ov-v3/images").mkdir(parents=True, exist_ok=True)
    targets = {"blender": 48, "washing_machine": 30, "ceiling_fan": 20, "air_conditioner": 22}
    recs, stop = [], None
    for cls, qs in BRAND_QUERIES.items():
        for q in qs:
            for page in (1, 2, 3):
                if (got := sum(1 for r in recs if r["focusClass"] == cls)) >= targets[cls] or stop:
                    break
                try:
                    added, last_pg = query_page(cls, q, page, targets[cls] - got, ids, a_urls, a_names, img_dir)
                    recs.extend(added); time.sleep(0.65)
                    if last_pg:
                        break
                except error.HTTPError as e:
                    stop = f"HTTP_{e.code}" if e.code == 429 else stop; break
                except Exception:
                    time.sleep(1.0); break
    clean = filter_new_clean(prev, recs)
    render_sheets(clean, "ov-v3", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v3-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
