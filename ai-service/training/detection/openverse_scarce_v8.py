"""Acquire Openverse v8 candidates for air_conditioner, blender, power_outlet, washer, microwave."""
import json, time
from urllib import error
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_deep_v5 import query_v5_page

V8_QUERIES = {
    "air_conditioner": [
        ("split air conditioner", range(2, 6)), ("air conditioner unit", range(1, 5)),
        ("window air conditioner", range(1, 5)), ("wall mounted air conditioner", range(1, 4)),
        ("daikin", range(1, 5)), ("mitsubishi air conditioner", range(1, 4)), ("midea", range(1, 4)),
        ("climatiseur", range(1, 6)), ("aire acondicionado", range(1, 6)),
        ("condizionatore", range(1, 5)), ("klimaanlage", range(1, 5)), ("ar condicionado", range(1, 5)),
    ],
    "blender": [
        ("vitamix", range(2, 8)), ("blendtec", range(1, 5)), ("kitchen blender", range(2, 6)),
        ("countertop blender", range(2, 6)), ("hamilton beach blender", range(1, 4)),
        ("cuisinart blender", range(1, 4)), ("smoothie blender", range(1, 5)),
        ("licuadora", range(1, 7)), ("frullatore", range(1, 6)),
        ("standmixer", range(1, 6)), ("liquidificador", range(1, 6)),
    ],
    "power_outlet": [
        ("electrical outlet", range(2, 6)), ("wall outlet", range(1, 5)),
        ("power socket", range(1, 5)), ("schuko", range(1, 4)), ("plug socket", range(1, 4)),
    ],
    "washing_machine": [
        ("lavadora", range(1, 5)), ("lave-linge", range(1, 5)),
        ("lavatrice", range(1, 5)), ("waschmaschine", range(1, 5)), ("front load washer", range(1, 4)),
    ],
    "microwave": [("microwave oven", range(1, 4)), ("micro-ondes", range(1, 4))],
}


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "ov-v8/images").mkdir(parents=True, exist_ok=True)
    targets = {"air_conditioner": 75, "blender": 85, "power_outlet": 35, "washing_machine": 35, "microwave": 15}
    recs, stop = [], None
    for cls, specs in V8_QUERIES.items():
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
    render_sheets(clean, "ov-v8", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v8-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
