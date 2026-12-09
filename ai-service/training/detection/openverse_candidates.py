"""Collect CC0/CC-BY Openverse non-Flickr/Wikimedia photos for scarce holdout classes."""
import hashlib, io, json, time
from pathlib import Path
from urllib import error, parse, request
from PIL import Image, ImageOps
from .oi_fresh_expand_v3 import EV, expanded_blocklists

SOURCES = "wordpress,stocksnap,rawpixel,geographorguk,nappy,nasa,thingiverse"
QUERIES = {"air_conditioner": ["air conditioner", "ac unit", "air conditioning"],
           "ceiling_fan": ["ceiling fan", "ceiling fan room"],
           "washing_machine": ["washing machine", "laundry washer"],
           "blender": ["blender", "kitchen blender"]}
OUT = Path(".detector-data/fresh-holdout-v2-candidates/openverse")
UA = {"User-Agent": "FixGoResearchAudit/1.0"}


def save_photo(item, dst_dir, focus_cls):
    url = item.get("url") or ""
    if any(b in url.lower() for b in ("flickr.com", "staticflickr", "wikimedia.org")):
        return None, "EXCLUDED_HOST"
    with request.urlopen(request.Request(url, headers=UA), timeout=20) as r:
        raw = r.read()
    with Image.open(io.BytesIO(raw)) as im:
        if "A" in im.getbands() and min(im.getchannel("A").getextrema()) < 250:
            return None, "TRANSPARENT_CUTOUT"
        rgb = ImageOps.exif_transpose(im).convert("RGB")
        if min(rgb.size) < 240:
            return None, "TOO_SMALL"
        out_path = dst_dir / f"ov-{item['id']}.jpg"
        rgb.save(out_path, format="JPEG", quality=92)
    gray = rgb.resize((9, 8)).convert("L")
    px = list(gray.get_flattened_data() if hasattr(gray, "get_flattened_data") else gray.getdata())
    dhash = sum((px[y * 9 + x] > px[y * 9 + x + 1]) << (y * 8 + x) for y in range(8) for x in range(8))
    return {"id": f"ov-{item['id']}", "imageId": item["id"], "sourceId": f"openverse-{item.get('source')}",
            "focusClass": focus_cls, "title": item.get("title") or "", "author": item.get("creator") or "",
            "authorUrl": item.get("creator_url") or "", "license": (item.get("license") or "").upper(),
            "licenseUrl": item.get("license_url") or "", "attribution": item.get("attribution") or "",
            "landingURL": item.get("foreign_landing_url") or url, "sourceImageUrl": url,
            "path": str(out_path.resolve()), "sha256": hashlib.sha256(out_path.read_bytes()).hexdigest(),
            "pixelSha256": hashlib.sha256(f"{rgb.size}:".encode() + rgb.tobytes()).hexdigest(),
            "dhash": dhash, "boxes": [], "negative": False, "cohort": "fresh",
            "reviewStatus": "NOT_APPROVED_ALL_CLASSES", "modelInferencePerformed": False}, None


def collect_for_query(cls, q, needed, ids, a_urls, a_names, seen, img_dir):
    qs = parse.urlencode({"q": q, "license": "cc0,by,by-sa", "source": SOURCES, "page_size": 20, "page": 1})
    with request.urlopen(request.Request(f"https://api.openverse.org/v1/images/?{qs}", headers=UA), timeout=15) as r:
        items = json.loads(r.read().decode()).get("results", [])
    records, skipped = [], {}
    for item in items:
        if len(records) >= needed:
            break
        iid, aurl = item.get("id"), item.get("creator_url") or ""
        author = (item.get("creator") or "").strip().lower()
        if not iid or iid in seen or iid in ids or (author and author in a_names) or (aurl and aurl in a_urls):
            continue
        seen.add(iid)
        try:
            rec, err = save_photo(item, img_dir, cls)
        except Exception as e:
            rec, err = None, type(e).__name__
        if rec:
            records.append(rec)
            if author:
                a_names.add(author)
        elif err:
            skipped[iid] = err
    return records, skipped


def run(per_class_limit=24):
    _, ids, a_urls, a_names = expanded_blocklists()
    (img_dir := OUT / "images").mkdir(parents=True, exist_ok=True)
    records, skipped, stop_reason, seen = [], {}, None, set()
    for cls, qs in QUERIES.items():
        for q in qs:
            got = sum(1 for r in records if r["focusClass"] == cls)
            if got >= per_class_limit or stop_reason:
                break
            try:
                recs, sk = collect_for_query(cls, q, per_class_limit - got, ids, a_urls, a_names, seen, img_dir)
                records.extend(recs)
                skipped.update(sk)
            except error.HTTPError as e:
                skipped[q] = f"HTTP_{e.code}"
                stop_reason = "OPENVERSE_HTTP429_STOPPED_NO_RETRY" if e.code == 429 else stop_reason
                break
            except Exception as e:
                skipped[q] = type(e).__name__
            time.sleep(0.9)
    per_cls = {c: sum(1 for r in records if r["focusClass"] == c) for c in QUERIES}
    report = {"status": "CANDIDATES_COLLECTED_REVIEW_REQUIRED", "modelInferencePerformed": False,
              "stopReason": stop_reason, "collected": len(records), "skippedCount": len(skipped),
              "perClass": per_cls, "records": records}
    (EV / "openverse-holdout-candidates.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({k: v for k, v in report.items() if k != "records"}, indent=2))


if __name__ == "__main__":
    run()
