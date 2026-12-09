"""Acquire final Openverse v9 candidates for air_conditioner, blender, washing_machine."""
import json, time
from urllib import error
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_deep_v4 import SKIP_TITLES
from .openverse_deep_v5 import query_v5_page

EXTRA_SKIP = SKIP_TITLES + ("band", "concert", "guitar", "singer", "rock", "bicycle", "bike", "pedal",
                            "cake", "pie", "taco", "pizza", "noodles", "curry", "milkshake", "poster")
V9_QUERIES = {
    "air_conditioner": [
        ("carrier air conditioner", range(1, 3)), ("fujitsu air", range(1, 3)),
        ("panasonic air conditioner", range(1, 3)), ("lg air conditioner", range(1, 3)),
        ("split ac", range(1, 3)), ("portable air conditioner", range(1, 3)),
    ],
    "washing_machine": [
        ("bosch washing", range(1, 3)), ("miele washing", range(1, 3)),
        ("whirlpool washing", range(1, 3)), ("indesit", range(1, 3)),
        ("zanussi", range(1, 3)), ("top load washer", range(1, 4)),
    ],
    "blender": [
        ("waring blender", range(1, 5)), ("sunbeam blender", range(1, 4)),
        ("philips blender", range(1, 4)), ("braun blender", range(1, 3)),
        ("moulinex", range(1, 4)), ("kenwood blender", range(1, 4)),
        ("smeg blender", range(1, 3)), ("glass blender", range(1, 4)),
        ("commercial blender", range(1, 5)), ("countertop blender", range(6, 12)),
        ("licuadora", range(7, 15)), ("frullatore", range(6, 12)),
        ("blender", range(13, 25)), ("smoothie maker", range(4, 9)),
    ],
}


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "ov-v9/images").mkdir(parents=True, exist_ok=True)
    targets = {"air_conditioner": 25, "washing_machine": 25, "blender": 85}
    recs, stop = [], None
    for cls, specs in V9_QUERIES.items():
        for q, pages in specs:
            for page in pages:
                if (got := sum(1 for r in recs if r["focusClass"] == cls)) >= targets[cls] or stop:
                    break
                try:
                    added, last_pg = query_v5_page(cls, q, page, targets[cls] - got, ids, a_urls, a_names, img_dir, EXTRA_SKIP)
                    recs.extend(added); time.sleep(0.65)
                    if last_pg:
                        break
                except error.HTTPError as e:
                    stop = f"HTTP_{e.code}" if e.code == 429 else stop; break
                except Exception:
                    time.sleep(1.0); break
    clean = filter_new_clean(prev, recs)
    render_sheets(clean, "ov-v9", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v9-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
