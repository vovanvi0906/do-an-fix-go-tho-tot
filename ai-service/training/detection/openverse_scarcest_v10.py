"""Acquire final buffer Openverse v10 candidates for blender and washing_machine."""
import json, time
from urllib import error
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_deep_v5 import query_v5_page
from .openverse_final_v9 import EXTRA_SKIP

V10_QUERIES = {
    "blender": [
        ("mini blender", range(1, 5)), ("portable blender", range(1, 5)),
        ("table blender", range(1, 5)), ("juicer blender", range(1, 5)),
        ("batidora", range(1, 6)), ("standmixer", range(3, 8)),
        ("mixeur", range(3, 8)), ("blender", range(25, 45)),
    ],
    "washing_machine": [
        ("launderette", range(7, 13)), ("coin laundry", range(1, 5)),
        ("waschsalon", range(3, 8)), ("lavanderia", range(7, 12)),
    ],
}


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "ov-v10/images").mkdir(parents=True, exist_ok=True)
    targets = {"blender": 60, "washing_machine": 25}
    recs, stop = [], None
    for cls, specs in V10_QUERIES.items():
        for q, pages in specs:
            for page in pages:
                if (got := sum(1 for r in recs if r["focusClass"] == cls)) >= targets[cls] or stop:
                    break
                try:
                    added, last_pg = query_v5_page(cls, q, page, targets[cls] - got, ids, a_urls, a_names, img_dir, EXTRA_SKIP)
                    recs.extend(added); time.sleep(0.6)
                    if last_pg:
                        break
                except error.HTTPError as e:
                    stop = f"HTTP_{e.code}" if e.code == 429 else stop; break
                except Exception:
                    time.sleep(1.0); break
    clean = filter_new_clean(prev, recs)
    render_sheets(clean, "ov-v10", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v10-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
