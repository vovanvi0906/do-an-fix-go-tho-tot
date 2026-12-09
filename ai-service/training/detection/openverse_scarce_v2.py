"""Acquire remaining scarce-class fresh candidates from Openverse (CC0/BY/BY-SA)."""
import hashlib, io, json, time
from urllib import error, parse, request
from PIL import Image, ImageOps
from .fresh_holdout_screen import draw_grid_tile, render_sheets
from .holdout_overlap_audit import photo_ids
from .oi_fresh_expand_v4 import OUT, filter_new_clean, fresh_v3_blocklists

SOURCES = "wordpress,stocksnap,rawpixel,geographorguk,nappy,nasa,flickr"
BAD_WORDS = ("clipart", "vector", "icon", "cartoon", "sticker", "illustration", "sketch", "logo", "diagram", "3d render")
QUERIES = {
    "washing_machine": ["front load washing machine", "washing machine laundry", "washing machine", "laundromat washer"],
    "blender": ["kitchen blender", "smoothie blender", "countertop blender", "glass blender"],
    "ceiling_fan": ["ceiling fan living room", "bedroom ceiling fan", "ceiling fan light", "ceiling fan"],
    "air_conditioner": ["split air conditioner", "wall air conditioner", "window air conditioner", "air conditioner unit"],
}
UA = {"User-Agent": "FixGoResearchAudit/1.0"}

def fetch_ov_image(item, dst_dir, focus_cls):
    url = item.get("url") or ""
    if "wikimedia.org" in url.lower() or any(w in (item.get("title") or "").lower() for w in BAD_WORDS):
        return None, "FILTERED"
    with request.urlopen(request.Request(url, headers=UA), timeout=20) as r:
        raw = r.read()
    with Image.open(io.BytesIO(raw)) as im:
        if "A" in im.getbands() and min(im.getchannel("A").getextrema()) < 250:
            return None, "TRANSPARENT"
        if im.getexif().get(274, 1) != 1:
            return None, "EXIF_ROTATED"
        rgb = ImageOps.exif_transpose(im).convert("RGB")
        if min(rgb.size) < 240 or max(rgb.size) > 4500:
            return None, "BAD_SIZE"
        p = dst_dir / f"ov2-{item['id']}.jpg"; rgb.save(p, format="JPEG", quality=92)
    g = rgb.resize((9, 8)).convert("L")
    px = list(g.get_flattened_data() if hasattr(g, "get_flattened_data") else g.getdata())
    dhash = sum((px[y * 9 + x] > px[y * 9 + x + 1]) << (y * 8 + x) for y in range(8) for x in range(8))
    return {"id": f"ov2-{item['id']}", "imageId": item["id"], "sourceId": f"openverse-{item.get('source')}",
            "focusClass": focus_cls, "title": item.get("title") or "", "author": item.get("creator") or "",
            "authorUrl": item.get("creator_url") or "", "license": (item.get("license") or "").upper(),
            "licenseUrl": item.get("license_url") or "", "attribution": item.get("attribution") or "",
            "landingURL": item.get("foreign_landing_url") or url, "sourceImageUrl": url,
            "path": str(p.resolve()), "sha256": hashlib.sha256(p.read_bytes()).hexdigest(),
            "pixelSha256": hashlib.sha256(f"{rgb.size}:".encode() + rgb.tobytes()).hexdigest(),
            "dhash": dhash, "boxes": [], "negative": False, "cohort": "fresh",
            "reviewStatus": "RETICLE_BOX_REQUIRED", "modelInferencePerformed": False}, None

def query_page(cls, q, page, need, ids, a_urls, a_names, img_dir):
    qs = parse.urlencode({"q": q, "license": "cc0,by,by-sa", "source": SOURCES, "page_size": 20, "page": page})
    with request.urlopen(request.Request(f"https://api.openverse.org/v1/images/?{qs}", headers=UA), timeout=25) as r:
        items = json.loads(r.read().decode()).get("results", [])
    rows = []
    for it in items:
        if len(rows) >= need:
            break
        iid, au = it.get("id"), it.get("creator_url") or ""
        an = (it.get("creator") or "").strip().lower()
        pids = photo_ids({"landingURL": it.get("foreign_landing_url") or "", "originalUrl": it.get("url") or ""})
        if not iid or not an or iid in ids or (pids & ids) or (au and au in a_urls) or an in a_names:
            continue
        ids.add(iid)
        try:
            rec, _ = fetch_ov_image(it, img_dir, cls)
        except Exception:
            rec = None
        if rec:
            rows.append(rec)
            ids.update(pids)
            a_names.add(an)
            if au:
                a_urls.add(au)
    return rows, len(items) < 20

def main():
    prev, ids, a_urls, a_names = fresh_v3_blocklists()
    (img_dir := OUT / "openverse-v2/images").mkdir(parents=True, exist_ok=True)
    targets = {"washing_machine": 82, "blender": 72, "ceiling_fan": 55, "air_conditioner": 36}
    recs, stop = [], None
    for cls, qs in QUERIES.items():
        for q in qs:
            for page in (1, 2, 3):
                if (got := sum(1 for r in recs if r["focusClass"] == cls)) >= targets[cls] or stop:
                    break
                try:
                    added, last_pg = query_page(cls, q, page, targets[cls] - got, ids, a_urls, a_names, img_dir)
                    recs.extend(added); time.sleep(0.65)
                    if last_pg: break
                except error.HTTPError as e:
                    stop = f"HTTP_{e.code}" if e.code == 429 else stop; break
                except Exception:
                    time.sleep(1.0); break
    clean = filter_new_clean(prev, recs)
    render_sheets(clean, "ov-v2", draw_grid_tile, 2, 720, 540, OUT / "sheets")
    summary = {"collected": len(recs), "clean": len(clean), "stop": stop,
               "perClass": {c: sum(1 for r in clean if r["focusClass"] == c) for c in targets}}
    (OUT / "openverse-v2-manifest.json").write_text(json.dumps({**summary, "records": clean}, indent=2) + "\n")
    print(json.dumps(summary, indent=2))
if __name__ == "__main__": main()
