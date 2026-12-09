"""Acquire deep clean photograph-filtered Openverse candidates for washing_machine and blender."""
import json, time
from urllib import error, parse, request
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .holdout_overlap_audit import photo_ids
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_scarce_v2 import SOURCES, UA, fetch_ov_image

SKIP_TITLES = (
    "smoothie", "recipe", "soup", "juice", "fruit", "berry", "mango", "banana", "drink", "cup",
    "bowl", "salad", "dip", "salsa", "flavour", "ice cream", "cocktail", "spoon", "fork", "3d",
    "render", "blender 3d", "lego", "toy", "cartoon", "vector", "clipart", "cat", "dog", "snake",
    "sock", "detergent", "soap", "warning", "sticker", "pcb", "board", "hose", "drum inside", "sign",
    "vintage", "antique", "195", "194", "193", "192", "advertisement", "ad ", "mule", "boat",
)
DEEP_QUERIES = {
    "washing_machine": [
        ("washing machine", range(4, 12)), ("laundry room", range(1, 7)), ("front load washer", range(1, 6)),
        ("electrolux washing machine", range(1, 3)), ("siemens washing machine", range(1, 3)),
        ("maytag washer", range(1, 4)), ("kenmore washer", range(1, 4)), ("clothes washer", range(1, 4)),
    ],
    "blender": [
        ("kitchen blender", range(2, 8)), ("countertop blender", range(1, 6)), ("vitamix blender", range(1, 6)),
        ("oster blender", range(1, 5)), ("ninja blender", range(1, 5)), ("cuisinart blender", range(1, 4)),
        ("kitchenaid blender", range(1, 4)), ("philips blender", range(1, 4)), ("blender appliance", range(1, 4)),
    ],
}


def query_deep_page(cls, q, page, need, ids, a_urls, a_names, img_dir):
    qs = parse.urlencode({
        "q": q, "license": "cc0,by,by-sa", "source": SOURCES, "category": "photograph",
        "page_size": 20, "page": page,
    })
    with request.urlopen(request.Request(f"https://api.openverse.org/v1/images/?{qs}", headers=UA), timeout=25) as r:
        items = json.loads(r.read().decode()).get("results", [])
    rows = []
    for it in items:
        if len(rows) >= need:
            break
        title = (it.get("title") or "").lower()
        if any(w in title for w in SKIP_TITLES):
            continue
        iid, au, an = it.get("id"), it.get("creator_url") or "", (it.get("creator") or "").strip().lower()
        pids = photo_ids({"landingURL": it.get("foreign_landing_url") or "", "originalUrl": it.get("url") or ""})
        if not iid or not an or iid in ids or (pids & ids) or (au and au in a_urls) or an in a_names:
            continue
        ids.add(iid)
        try:
            rec, _ = fetch_ov_image(it, img_dir, cls)
        except Exception:
            rec = None
        if rec:
            rows.append(rec); ids.update(pids); a_names.add(an)
            if au: a_urls.add(au)
    return rows, len(items) < 20


def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "ov-v4/images").mkdir(parents=True, exist_ok=True)
    targets = {"washing_machine": 65, "blender": 65}
    recs, stop = [], None
    for cls, specs in DEEP_QUERIES.items():
        for q, pages in specs:
            for page in pages:
                if (got := sum(1 for r in recs if r["focusClass"] == cls)) >= targets[cls] or stop:
                    break
                try:
                    added, last_pg = query_deep_page(cls, q, page, targets[cls] - got, ids, a_urls, a_names, img_dir)
                    recs.extend(added); time.sleep(0.65)
                    if last_pg:
                        break
                except error.HTTPError as e:
                    stop = f"HTTP_{e.code}" if e.code == 429 else stop; break
                except Exception:
                    time.sleep(1.0); break
    clean = filter_new_clean(prev, recs)
    render_sheets(clean, "ov-v4", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v4-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
