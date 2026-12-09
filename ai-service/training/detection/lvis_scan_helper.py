"""Scan permissive unused LVIS v1 candidates and fetch Flickr oEmbed attribution."""
import hashlib, json, zipfile
from collections import defaultdict
from pathlib import Path
from urllib import parse, request
from .holdout_overlap_audit import photo_ids
from .mc_sources_coco_lvis import LVIS_CLS
from .mc_validate import validate_row

LVIS_DIR = Path(".detector-data/lvis")
UA = {"User-Agent": "FixGoResearchAudit/1.0"}


def scan_lvis_candidates(ids):
    lic_idx = json.loads((LVIS_DIR / "image-license-index.json").read_text())["images"]
    img_boxes, fan_imgs = defaultdict(list), {}
    for zname, jname in [("lvis_v1_val.json.zip", "lvis_v1_val.json"), ("lvis_v1_train.json.zip", "lvis_v1_train.json")]:
        with zipfile.ZipFile(LVIS_DIR / zname) as zf:
            data = json.loads(zf.read(jname))
        cats = {c["id"]: c["name"] for c in data["categories"]}
        imgs = {im["id"]: im for im in data["images"]}
        for a in data["annotations"]:
            iid, cname = str(a["image_id"]), cats.get(a["category_id"], "")
            meta = lic_idx.get(iid)
            if not meta or meta.get("license") not in (4, 5, 7, 8) or iid in ids or (photo_ids(meta) & ids):
                continue
            im = imgs[a["image_id"]]
            x, y, w, h = a["bbox"]
            W, H = im["width"], im["height"]
            if cname in LVIS_CLS:
                img_boxes[iid].append({"className": LVIS_CLS[cname], "xywh": [(x + w / 2) / W, (y + h / 2) / H, w / W, h / H]})
            elif cname == "fan" and (y / H) < 0.35 and (w * h) / (W * H) >= 0.015:
                fan_imgs[iid] = meta
    return img_boxes, fan_imgs, lic_idx


def fetch_oembed(flickr_url):
    qs = parse.urlencode({"format": "json", "url": flickr_url})
    with request.urlopen(request.Request(f"https://www.flickr.com/services/oembed/?{qs}", headers=UA), timeout=15) as r:
        return json.loads(r.read().decode())


def download_and_validate(iid, meta, oe, boxes, img_dir, allowed, fan_only=False):
    p = img_dir / f"coco-{iid}.jpg"
    if not p.exists():
        with request.urlopen(request.Request(meta["coco_url"], headers=UA), timeout=20) as r:
            p.write_bytes(r.read())
    row = {"id": f"coco-{iid}", "imageId": iid, "sourceId": "coco-lvis-2017", "status": "READY",
           "licenseId": meta["license"], "cocoUrl": meta["coco_url"], "flickrUrl": meta["flickr_url"],
           "landingURL": oe.get("web_page") or meta["flickr_url"], "author": oe.get("author_name") or "",
           "authorUrl": oe.get("author_url") or "", "focusClass": "ceiling_fan" if fan_only else boxes[0]["className"],
           "path": str(p.resolve()), "sha256": hashlib.sha256(p.read_bytes()).hexdigest(),
           "boxes": [] if fan_only else boxes, "negative": fan_only, "cohort": "fresh",
           "reviewStatus": "RETICLE_BOX_REQUIRED" if fan_only else "LVIS_BOX_REVIEW_REQUIRED",
           "modelInferencePerformed": False}
    rec, err = validate_row(row, allowed, set(), set())
    if rec and fan_only:
        rec["negative"] = False
    return rec, err
