"""Acquire high-precision Openverse v6 appliances for remaining washing_machine and blender gaps."""
import json, time
from urllib import error
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_deep_v5 import query_v5_page

V6_QUERIES = {
    "washing_machine": [
        ("コインランドリー", range(1, 5)), ("洗濯機", range(2, 6)), ("洗濯乾燥機", range(1, 2)),
        ("speed queen", range(1, 4)), ("kenmore washer", range(1, 4)), ("maytag washer", range(1, 4)),
        ("hotpoint washing machine", range(1, 3)), ("zanussi washing machine", range(1, 3)),
        ("electrolux washing machine", range(1, 4)),
    ],
    "blender": [
        ("osterizer", range(1, 6)), ("blendtec", range(1, 4)), ("cuisinart blender", range(1, 3)),
        ("kitchenaid blender", range(1, 3)), ("waring blender", range(1, 2)),
        ("hamilton beach blender", range(1, 4)), ("ミキサー", range(1, 3)), ("vitamix", range(2, 6)),
    ],
}


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "ov-v6/images").mkdir(parents=True, exist_ok=True)
    targets = {"washing_machine": 70, "blender": 70}
    recs, stop = [], None
    for cls, specs in V6_QUERIES.items():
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
    render_sheets(clean, "ov-v6", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v6-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
