"""Acquire multilingual and deep-page Openverse photos for scarce blender/washing_machine/AC/fan."""
import json, time
from urllib import error, parse, request
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .holdout_overlap_audit import photo_ids
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists
from .openverse_deep_v4 import SKIP_TITLES
from .openverse_scarce_v2 import SOURCES, UA, fetch_ov_image

ML_QUERIES = {
    "washing_machine": [
        ("waschmaschine", range(1, 3)), ("lavadora", range(1, 3)), ("洗濯機", range(1, 2)),
        ("machine a laver", range(1, 2)), ("lave-linge", range(1, 2)), ("washing machine", range(5, 13)),
        ("washer dryer", range(1, 5)), ("laundromat", range(1, 4)),
    ],
    "blender": [
        ("standmixer", range(1, 3)), ("breville", range(1, 3)), ("licuadora", range(1, 2)),
        ("magic bullet", range(1, 3)), ("kitchenaid", range(1, 4)), ("cuisinart", range(1, 4)),
        ("blender", range(4, 13)), ("food processor", range(1, 4)),
    ],
    "air_conditioner": [("aire acondicionado", range(1, 4)), ("klimaanlage", range(1, 3))],
    "ceiling_fan": [("ceiling fan", range(4, 10)), ("fan light", range(1, 4))],
}


def query_v5_page(cls, q, page, need, ids, a_urls, a_names, img_dir, skip_titles=SKIP_TITLES):
    qs = parse.urlencode({"q": q, "license": "cc0,by,by-sa", "source": SOURCES, "page_size": 20, "page": page})
    with request.urlopen(request.Request(f"https://api.openverse.org/v1/images/?{qs}", headers=UA), timeout=25) as r:
        items = json.loads(r.read().decode()).get("results", [])
    rows = []
    for it in items:
        if len(rows) >= need:
            break
        if any(w in (it.get("title") or "").lower() for w in skip_titles):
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
    (img_dir := OUT / "ov-v5/images").mkdir(parents=True, exist_ok=True)
    targets = {"washing_machine": 65, "blender": 65, "air_conditioner": 25, "ceiling_fan": 25}
    recs, stop = [], None
    for cls, specs in ML_QUERIES.items():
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
    render_sheets(clean, "ov-v5", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "ov-v5-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
