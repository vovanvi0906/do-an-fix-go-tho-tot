"""Acquire final Openverse v7 candidates for washing_machine and blender."""
import json, time
from urllib import error
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_deep_v5 import query_v5_page

V7_QUERIES = {
    "washing_machine": [
        ("twin tub", range(1, 5)), ("samsung washer", range(1, 3)), ("buanderie", range(1, 6)),
        ("waschsalon", range(1, 3)), ("launderette", range(1, 7)), ("lavanderia", range(1, 7)),
        ("haier washing", range(1, 2)), ("beko washing", range(1, 2)),
    ],
    "blender": [
        ("electric blender", range(1, 5)), ("kitchen appliance blender", range(1, 3)),
        ("food blender", range(1, 8)), ("mixeur", range(1, 3)), ("personal blender", range(1, 4)),
        ("nutribullet", range(2, 6)), ("ninja blender", range(2, 6)), ("smoothie maker", range(1, 4)),
    ],
}


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "ov-v7/images").mkdir(parents=True, exist_ok=True)
    targets = {"washing_machine": 80, "blender": 80}
    recs, stop = [], None
    for cls, specs in V7_QUERIES.items():
        for q, pages in specs:
            for page in pages:
                if (got := sum(1 for r in recs if r["focusClass"] == cls)) >= targets[cls] or stop:
                    break
                try:
                    added, last_pg = query_v5_page(cls, q, page, targets[cls] - got, ids, a_urls, a_names, img_dir)
                    recs.extend(added); time.sleep(0.65)
                    if last_pg:
                        break
                except error.HTTPError as e:
                    stop = f"HTTP_{e.code}" if e.code == 429 else stop; break
                except Exception:
                    time.sleep(1.0); break
    clean = filter_new_clean(prev, recs)
    render_sheets(clean, "ov-v7", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v7-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
